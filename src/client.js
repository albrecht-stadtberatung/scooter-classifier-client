import { Client } from '@gradio/client'
import { LABEL_DE, MESSAGES } from './labels.js'

// Our own server since 0.4.0. The Hugging Face Space still answers the same way: pass
// { server: 'albrecht-stadtberatung/scooter-parking-compliance' } to use it instead.
export const SERVER = 'https://classifier.albrecht-stadtberatung.de/'

/**
 * Classify a photo of a parked scooter.
 *
 * @param {File|Blob} image
 * @param {{ timeout?: number, server?: string }} options  timeout in ms, default 120 000; server: the classifier's
 *   URL or a Hugging Face Space name, default SERVER
 * @returns {Promise<ClassifyResult>}
 *
 * @typedef {'accept'|'reject'|'cant_tell'} Verdict
 * @typedef {{ verdict: Verdict, ok: boolean, cantTell: 'invalid'|'insufficient_context'|null, message: string,
 *   messageDe: string, obstructing: number, labels: Label[], reasons: Reason[], warnings: string[],
 *   release: { date: string, seed: number }, ruleSets: RuleSetResult[] }} ClassifyResult
 * @typedef {{ id: number, name: string, nameDe: string, probability: number, present: boolean }} Label
 * @typedef {{ id: number, name: string, nameDe: string }} Reason
 * @typedef {{ key: string, name: string, description: string|null, outcome: 'fine'|'obstructing'|'retake',
 *   verdict: Verdict, ok: boolean, reason: string|null, labels: Reason[], unseen: Reason[] }} RuleSetResult
 */
export async function classify (image, { timeout = 120_000, server = SERVER } = {}) {
  let timer
  const timedOut = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timed out')), timeout)
  })
  try {
    return toResult(await Promise.race([_predict(image, server), timedOut]))
  } finally {
    clearTimeout(timer)
  }
}

// A rule set's outcome under the client's verdict names, so callers can style both alike.
const OUTCOME_VERDICT = { fine: 'accept', obstructing: 'reject', retake: 'cant_tell' }

/**
 * The classifier's answer (scooter_classifier.py's result) as a ClassifyResult.
 *
 * @param {object} raw
 * @returns {ClassifyResult}
 */
export function toResult (raw) {
  if (!raw?.verdict) throw new Error('Empty response from classifier')
  const germanName = label => LABEL_DE[label.id] ?? label.name
  const labels = (raw.labels ?? []).map(l => ({
    id: l.id, name: l.name, nameDe: germanName(l), probability: l.probability, present: l.present,
  }))
  const byId = new Map(labels.map(l => [l.id, l]))
  const named = ({ id, name }) => {
    const label = byId.get(id)
    const english = label?.name ?? name ?? String(id)
    return { id, name: english, nameDe: LABEL_DE[id] ?? english }
  }
  const message = MESSAGES[raw.verdict === 'cant_tell' ? `cant_tell_${raw.cant_tell_reason}` : raw.verdict]
  return {
    verdict: raw.verdict,
    ok: raw.verdict === 'accept',
    cantTell: raw.verdict === 'cant_tell' ? raw.cant_tell_reason : null,
    message: message?.en ?? raw.verdict,
    messageDe: message?.de ?? raw.verdict,
    obstructing: raw.obstructing,
    labels,
    reasons: (raw.reasons ?? []).map(id => {
      const label = byId.get(id) ?? { id, name: String(id) }
      return { id, name: label.name, nameDe: label.nameDe ?? label.name }
    }),
    warnings: raw.warnings ?? [],
    release: raw.release ?? null,
    ruleSets: (raw.rule_sets ?? []).map(rs => ({
      key: rs.key,
      name: rs.name,
      description: rs.description ?? null,
      outcome: rs.outcome,
      verdict: OUTCOME_VERDICT[rs.outcome],
      ok: rs.outcome === 'fine',
      reason: rs.reason ?? null,
      labels: (rs.label_ids ?? []).map(id => named({ id })),
      unseen: (rs.unseen ?? []).map(named),
    })),
  }
}

async function _predict (image, server) {
  const client = await Client.connect(server)
  const result = await client.predict('/classify', { image })
  return result.data?.[0]
}
