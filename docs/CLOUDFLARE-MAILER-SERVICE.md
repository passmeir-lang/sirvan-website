# Internal Cloudflare mailer

The proven native email binding runs in a separate Worker, not in Pages.
Production flow: saved lead -> Pages `LEAD_MAILER.fetch()` Service Binding ->
`sirvan-lead-mailer` -> native `LEAD_EMAIL.send({from,to,subject,text})`.

## Deployment order

1. Merge this website update into main. Build success alone does NOT activate the mailer.
2. Deploy `workers/lead-mailer/worker.mjs` using its adjacent Wrangler configuration
   under account `0eb4ee308eadb087a93c428f669d45a5`. If deploying through the API/dashboard,
   explicitly apply the equivalent settings; do not rely on automatic defaults.
3. Worker name: `sirvan-lead-mailer`. Module entry point: `worker.mjs`.
   Email binding: `LEAD_EMAIL` (`send_email`), allowed destinations exactly
   `mkhaledian45@gmail.com`, `passme.ir@gmail.com`.
4. Disable workers.dev AND preview URLs; use no domain routes and no cron triggers.
   This Worker is an internal service, not an authenticated public web endpoint.
   No POC_TEST_TOKEN, REST API token, Account ID secret or new mail account is needed.
5. Pages project `sirvan-website`, PRODUCTION only:
   add Service Binding `LEAD_MAILER` -> Worker `sirvan-lead-mailer` (production/default).
   Preserve all existing bindings, especially PRICING_KV, and all Access settings.
6. Set production plain variables:
   - `LEAD_EMAIL_PROVIDER=cloudflare`
   - `LEAD_EMAIL_TRANSPORT=service`
   - `LEAD_EMAIL_FROM=forms@sirvankhodrobar.ir`
   - `LEAD_EMAIL_TO=mkhaledian45@gmail.com,passme.ir@gmail.com`
7. Recheck that `leadsettings:notifications:v1` is absent. If present, STOP before
   changing recipients: encrypted panel settings override environment variables.
   Do not delete/overwrite them or rotate/create LEAD_SETTINGS_KEY automatically.
8. Redeploy CURRENT main after bindings/configuration are saved. Do not send a test
   from a Preview deployment. Never bind previews to this production mailer.
9. In the Access-protected `/admin/notifications/` page, confirm the internal
   Worker notice and both recipients, then use the existing explicit test ONCE.
   No need to save panel settings or create a lead. Check both per-recipient results
   and ask each recipient to confirm receipt (Inbox and Spam).

## Safety / behavior

- When LEAD_MAILER is available, Cloudflare mail never uses REST credentials.
- `LEAD_EMAIL_TRANSPORT=service` fails closed if the Service Binding is missing.
  There is no automatic REST fallback after a failed/ambiguous service attempt.
- One native call per recipient; one failure does not prevent sending to the other.
- Accepted previous targets are skipped on a normal lead retry. Provider acceptance
  is not inbox-delivery confirmation. Send/status-save failures and concurrent
  retries can still cause duplicates: no exactly-once guarantee or automatic retry.
- Service wait budget is 15 seconds; timeout/connection failures are ambiguous.
- Worker sender and allowed recipients are fixed in source; native binding also
  restricts recipients. Unknown destinations, oversized body, CRLF subject, malformed
  input, GET, and missing email binding fail without sending.
- Never expose this Worker through public routes or preview URLs. Any Worker granted
  a Service Binding to it is a trusted caller; grant the binding only to production Pages.
- Logs include only fixed error codes/status, not addresses, message content or secrets.
- Public form persistence, Access protection, Telegram, pricing and site styling remain.

## Later admin-panel changes

Encrypted panel settings remain optional. Saving them requires LEAD_SETTINGS_KEY;
using/testing environment settings does not. With a Service Binding present, panel
Cloudflare settings no longer require REST credentials. The admin notice explains
that a new recipient also needs verification and updates to BOTH the Worker allowlist
and native email binding. Arbitrary-recipient support is not promised.

## Cleanup after successful production test

Revoke the dedicated old Email Sending API token if nothing else uses it. Remove only
obsolete CLOUDFLARE_EMAIL_TOKEN and CLOUDFLARE_ACCOUNT_ID from this Pages project after
checking their other uses. Do not delete unrelated Cloudflare variables.
Remove only `poc-email-binding`, its test secret, test routes and workers.dev endpoint.
If any deletion is denied, do not retry; report the exact manual cleanup step.
Do not delete `sirvan-lead-mailer` or its production Service Binding.

## Verification

Local tests mock native sending; they do not send live emails. The earlier isolated
proof-of-concept was received by the user, but this production integration still needs
its real deployment and a single explicit end-to-end test.
