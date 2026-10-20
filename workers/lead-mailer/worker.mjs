/** Internal-only mailer. Deploy without routes, workers.dev or preview URLs. */
const SENDER = 'forms@sirvankhodrobar.ir'
const RECIPIENTS = new Set(['mkhaledian45@gmail.com', 'passme.ir@gmail.com'])
const json = (value, status = 200) => Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return json({ ok: false, code: 'METHOD_NOT_ALLOWED' }, 405)
    if (new URL(request.url).pathname !== '/send') return json({ ok: false, code: 'NOT_FOUND' }, 404)
    if (!env.LEAD_EMAIL || typeof env.LEAD_EMAIL.send !== 'function') return json({ ok: false, code: 'BINDING_MISSING' }, 503)
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ ok: false, code: 'INVALID_REQUEST' }, 400)
    // Bound reads even if a different internal caller accidentally sends a large body.
    const reader = request.body?.getReader()
    if (!reader) return json({ ok: false, code: 'INVALID_REQUEST' }, 400)
    const chunks = []; let bytes = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        bytes += value.byteLength
        if (bytes > 32768) { await reader.cancel(); return json({ ok: false, code: 'BODY_TOO_LARGE' }, 413) }
        chunks.push(value)
      }
    } catch { return json({ ok: false, code: 'INVALID_REQUEST' }, 400) }
    const raw = new Uint8Array(bytes); let offset = 0
    for (const chunk of chunks) { raw.set(chunk, offset); offset += chunk.byteLength }
    let body
    try { body = JSON.parse(new TextDecoder().decode(raw)) } catch { return json({ ok: false, code: 'INVALID_REQUEST' }, 400) }
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.to !== 'string' || !RECIPIENTS.has(body.to.toLowerCase()) || body.from !== SENDER || typeof body.subject !== 'string' || !body.subject.trim() || body.subject.length > 160 || /[\r\n\x00]/.test(body.subject) || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 16000) return json({ ok: false, code: 'INVALID_REQUEST' }, 400)
    try {
      const result = await env.LEAD_EMAIL.send({ from: SENDER, to: body.to.toLowerCase(), subject: body.subject, text: body.text })
      if (!result || typeof result.messageId !== 'string' || !result.messageId || result.messageId.length > 512) return json({ ok: false, code: 'UNCONFIRMED' }, 502)
      return json({ ok: true, messageId: result.messageId })
    } catch (error) {
      // Match only known provider codes; never echo/log raw exceptions or message content.
      const known = ['E_SENDER_NOT_VERIFIED', 'E_RECIPIENT_NOT_VERIFIED', 'E_SENDING_DISABLED', 'E_RATE_LIMIT_EXCEEDED']
      const code = error && typeof error === 'object' && known.includes(error.code) ? error.code : 'SEND_FAILED'
      console.warn('sirvan_mailer_failure', JSON.stringify({ code }))
      return json({ ok: false, code }, 502)
    }
  },
}
