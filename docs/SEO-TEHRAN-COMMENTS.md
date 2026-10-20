# Tehran, hero and moderated comments release

## What changes
- Homepage hero: one action group with one call, one WhatsApp and one estimate link;
  local CSS removes inherited auto margins. Narrow screens stack the three actions.
- Four distinct guides, 700+ Persian words in main paragraphs each: comparing quotes,
  describing a motorway location safely, arranging repair-shop delivery, and low-clearance
  vehicle transport. Each has unique metadata, FAQs, contextual links and an actual
  release date (2026-10-20), not invented operational examples or pricing.
- Existing /coverage/ becomes a stronger Tehran coordination hub, with regional links,
  practical guides and existing contact-request form. No mass-generated neighborhood
  doorway pages, invented branch addresses or fake reviews/ratings.
- Homepage links to existing Tehran region pages, whose time estimates now have a
  prominent disclaimer. No SEO ranking or customer-volume guarantee is made.
- /reviews/ provides public experiences/questions, and articles have their own comment
  section. No account, email or phone is required. Names are display names, not verified
  customer identities. Positive and respectful negative comments follow the same rules.
- /admin/comments/ provides Access-protected review, approve, reject, reply and permanent
  delete. A link appears in /admin/leads/. New comments are pending, never auto-approved.
- Comment APIs and admin pages are noindex/no-store. No Review or AggregateRating markup
  is added for self-serving business reviews. Public comments load client-side and are
  NOT promised to be crawlable/indexed content; the static articles are the SEO content.

## Deploy / preserve working email
Apply only on the previously delivered sirvan-mail-service update. This release does
NOT modify server/lead-notifications.ts, env.d.ts, worker source/configuration or native
mail bindings. Preserve LEAD_MAILER, LEAD_EMAIL_TRANSPORT=service, PRICING_KV, all secrets,
Access configuration, maps keys and existing production variables. No new KV namespace,
secret, DNS record, external account or cron is required.

Merge PR and wait for a successful Production deployment of current main. Pages Functions
must deploy alongside static export (existing project already does this). The existing
PRICING_KV production binding stores the new comments with a separate comment:v1: prefix.
Do not delete unrelated KV records. Verify existing Cloudflare Access covers /admin/*,
including /admin/comments/, without weakening its policies. API independently verifies JWT.

## Manual acceptance
1. On home at desktop/mobile: three correctly aligned hero links, proper phone/WhatsApp/
   estimate destinations, no overlap or horizontal scrolling at normal and larger text.
2. Visit /coverage/ and all four new /blog/.../ guides; check links, map and request form.
3. Submit ONE harmless comment at /reviews/. It must show a pending acknowledgement and
   not appear in the public list. No real email is sent by comment submission.
4. Enter /admin/comments/ through existing Access; approve the comment, refresh public
   page and confirm visibility. Add a reply, then reject/delete the test and confirm it
   disappears after KV propagation. Also test an article-specific comment.
5. Anonymous requests to /api/admin/comments must be denied; pending/rejected comments
   and moderation status must never be returned by the public endpoint.
6. Run the existing notification test ONCE if a live mail regression check is desired;
   it sends to both real recipients. Never repeatedly retry an ambiguous send.

## Retention / abuse limitations
- Pending: 30 days; rejected: 7 days after moderation; approved: 365 days after last
  moderation action. Replies/public text can be removed through the admin interface.
- No raw IP/email/phone stored with comments. An hourly SHA-256 IP-derived rate key is
  kept up to one hour. This is pseudonymous abuse data, not a claim of anonymity.
- Honeypot, consent, bounded fields/body, blocked links/contact details, same-origin JSON
  writes, no HTML rendering and a soft limit of 3 submissions/hour/IP. KV throttling is
  best-effort and NOT atomic or protection against a distributed attack. If abuse grows,
  add Cloudflare WAF rate limiting or a separately configured challenge after review.
- KV is eventually consistent. Publication, rejection, deletion and moderation reads may
  show propagation delay, typically at least the cache window. Concurrent moderation is
  last-write-wins; refresh before another moderator changes the same record.
- Lists scan at most 30 records per page to stay within reasonable free-tier subrequest
  budgets. A page may contain no approved/matching rows but still have a next-page cursor.
- Moderation is manual; this release does not email staff for every submitted comment.

## Tehran customer-acquisition follow-up (manual, not automatically performed)
- In Search Console submit the existing sitemap and inspect the coverage hub and four
  articles. Compare Tehran-intent queries and leads after enough impressions accrue;
  do not assume an immediate ranking change.
- Use consistent real business name, phone and service region on existing map/listing
  profiles. Do not invent offices or neighborhood branches. No new accounts are created.
- Use tagged links for existing channels, for example:
  https://sirvankhodrobar.ir/coverage/?utm_source=divar&utm_medium=listing&utm_campaign=tehran
  https://sirvankhodrobar.ir/coverage/?utm_source=instagram&utm_medium=bio&utm_campaign=tehran
  SourceTracker already attributes visit/call-click/form source; a click is not a completed
  call or paying customer. Check /admin/leads/ and validate actual qualified requests.
- After real completed jobs, invite voluntary honest feedback; do not prefill positive
  reviews, fabricate customer identities or promise review stars in search.
- Both .ir and .com currently exist. Canonicals continue to .ir. Review any host-wide
  redirect separately in Cloudflare before changing it; this patch changes no DNS/routes.

## Sources consulted
- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/appearance/structured-data/local-business
- https://www.gov.uk/guidance/the-highway-code/breakdowns-and-incidents-274-to-287
  (general safety principles only, not UK rules presented as Iranian law)
- https://www.tesla.com/ownersmanual/model3/en_us/GUID-FA9E3DC9-805C-45BD-A64D-C4B3F491B8C0.html
  (model-specific example, never generalized to all vehicles)
