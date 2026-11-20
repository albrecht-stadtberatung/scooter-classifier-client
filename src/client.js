import { Client } from '@gradio/client'
import { LABEL_DE, MESSAGES } from './labels.js'

const SPACE = 'albrecht-stadtberatung/scooter-parking-compliance'

/**
 * Classify a photo of a parked scooter.
 *
 * @param {File|Blob} image
 * @param {{ timeout?: number }} options  timeout in ms, default 120 000
 * @returns {Promise<ClassifyResult>}
 *
 * @typedef {'accept'|'reject'|'cant_tell'} Verdict
 * @typedef {{ verdict: Verdict, ok: boolean, cantTell: 'invalid'|'insufficient_context'|null, message: string,
 *   messageDe: string, obstructing: number, labels: Label[], reasons: Reason[], warnings: string[],
 *   release: { date: string, seed: number } }} ClassifyResult
 * @typedef {{ id: number, name: string, nameDe: string, probability: number, present: boolean }} Label
 * @typedef {{ id: number, name: string, nameDe: string }} Reason
 */
export async function classify (image, { timeout = 120_000 } = {}) {
  let timer
  const timedOut = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timed out')), timeout)
  })
  try {
    return toResult(await Promise.race([_predict(image), timedOut]))
  } finally {
    clearTimeout(timer)
  }
}

/**
 * The Space's answer (scooter_classifier.py's result) as a ClassifyResult.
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
  }
}

async function _predict (image) {
  const client = await Client.connect(SPACE)
  const result = await client.predict('/classify', { image })
  return result.data?.[0]
}
