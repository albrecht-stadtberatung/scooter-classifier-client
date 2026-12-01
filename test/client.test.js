import { test } from 'node:test'
import assert from 'node:assert/strict'

import { toResult } from '../src/client.js'
import { LABEL_DE, MESSAGES } from '../src/labels.js'

const LABELS = [
  { id: 3, name: 'Where people walk', category: 'placement', probability: 0.91, present: true },
  { id: 30, name: 'In the frontage zone', category: 'placement', probability: 0.2, present: false },
  { id: 33, name: 'Insufficient context', category: 'photo', probability: 0.1, present: false },
  { id: 36, name: 'Invalid', category: 'photo', probability: 0.05, present: false },
]

function answer (overrides) {
  return {
    verdict: 'accept',
    cant_tell_reason: null,
    obstructing: 0.12,
    threshold: 0.47,
    labels: LABELS,
    reasons: [],
    warnings: [],
    release: { date: '2026-11-20', seed: 42 },
    ...overrides,
  }
}

test('an accepted photo', () => {
  const result = toResult(answer({ reasons: [30] }))
  assert.equal(result.verdict, 'accept')
  assert.equal(result.ok, true)
  assert.equal(result.cantTell, null)
  assert.equal(result.messageDe, MESSAGES.accept.de)
  assert.equal(result.message, MESSAGES.accept.en)
  assert.equal(result.obstructing, 0.12)
  assert.deepEqual(result.reasons, [{ id: 30, name: 'In the frontage zone', nameDe: LABEL_DE[30] }])
  assert.deepEqual(result.release, { date: '2026-11-20', seed: 42 })
})

test('a rejected photo names its reasons in German', () => {
  const result = toResult(answer({ verdict: 'reject', obstructing: 0.9, reasons: [3] }))
  assert.equal(result.ok, false)
  assert.equal(result.cantTell, null)
  assert.equal(result.messageDe, MESSAGES.reject.de)
  assert.deepEqual(result.reasons, [{ id: 3, name: 'Where people walk', nameDe: LABEL_DE[3] }])
  assert.deepEqual(result.labels[0], { id: 3, name: 'Where people walk', nameDe: LABEL_DE[3], probability: 0.91, present: true })
})

test("can't tell: no rental vehicle", () => {
  const result = toResult(answer({ verdict: 'cant_tell', cant_tell_reason: 'invalid', reasons: [36] }))
  assert.equal(result.ok, false)
  assert.equal(result.cantTell, 'invalid')
  assert.equal(result.messageDe, MESSAGES.cant_tell_invalid.de)
})

test("can't tell: take a wider photo", () => {
  const result = toResult(answer({ verdict: 'cant_tell', cant_tell_reason: 'insufficient_context', reasons: [33],
    warnings: ['landscape photo: the model was trained on portrait photos'] }))
  assert.equal(result.cantTell, 'insufficient_context')
  assert.equal(result.messageDe, MESSAGES.cant_tell_insufficient_context.de)
  assert.deepEqual(result.warnings, ['landscape photo: the model was trained on portrait photos'])
})

test('an unknown label id falls back to its English name', () => {
  const labels = [...LABELS, { id: 999, name: 'Something new', category: 'problem', probability: 0.8, present: true }]
  const result = toResult(answer({ verdict: 'reject', labels, reasons: [999] }))
  assert.deepEqual(result.reasons, [{ id: 999, name: 'Something new', nameDe: 'Something new' }])
  assert.equal(result.labels.at(-1).nameDe, 'Something new')
})

test('an empty answer throws', () => {
  assert.throws(() => toResult(undefined), /Empty response from classifier/)
  assert.throws(() => toResult({}), /Empty response from classifier/)
})

test('every label of the current labels file has a German name', () => {
  const ids = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 15, 17, 18, 20, 25, 27, 28, 29, 30, 31, 33, 35, 36, 37]
  assert.deepEqual(Object.keys(LABEL_DE).map(Number).sort((a, b) => a - b), ids)
})

const UNSEEN = [{ id: 20, name: 'On a traffic island' }]
const RULE_SETS = [
  { key: 'free_floating', name: 'Free Floating (überall erlaubt)', description: 'Überall.', outcome: 'fine',
    obstructing: 0.1, retake: 0.0, reason: null, label_ids: [30], unseen: UNSEEN },
  { key: 'hannover', name: 'Hannover', description: 'Anlage 3.', outcome: 'obstructing',
    obstructing: 0.9, retake: 0.0, reason: 'Behindert andere', label_ids: [3], unseen: UNSEEN },
  { key: 'hub_only_berlin', name: 'Berlin (nur an Stationen)', description: 'Stationen.', outcome: 'retake',
    obstructing: 0.2, retake: 0.8, reason: 'Das Foto zeigt zu wenig von der Umgebung', label_ids: [33], unseen: UNSEEN },
]

test('rule sets map onto the client verdicts', () => {
  const { ruleSets } = toResult(answer({ rule_sets: RULE_SETS }))
  assert.deepEqual(ruleSets.map(r => [r.key, r.outcome, r.verdict, r.ok]), [
    ['free_floating', 'fine', 'accept', true],
    ['hannover', 'obstructing', 'reject', false],
    ['hub_only_berlin', 'retake', 'cant_tell', false],
  ])
  assert.equal(ruleSets[1].reason, 'Behindert andere')
  assert.equal(ruleSets[0].reason, null)
  assert.equal(ruleSets[2].name, 'Berlin (nur an Stationen)')
  assert.equal(ruleSets[2].description, 'Stationen.')
})

test('rule-set labels and unseen labels carry German names', () => {
  const [, hannover] = toResult(answer({ rule_sets: RULE_SETS })).ruleSets
  assert.deepEqual(hannover.labels, [{ id: 3, name: 'Where people walk', nameDe: LABEL_DE[3] }])
  assert.deepEqual(hannover.unseen, [{ id: 20, name: 'On a traffic island', nameDe: LABEL_DE[20] }])
})

test('an answer without rule_sets', () => {
  assert.deepEqual(toResult(answer()).ruleSets, [])
})
