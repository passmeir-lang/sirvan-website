# Compact homepage experiences and contact alignment

## Scope
- Replace the existing homepage proof strip (not add a second duplicate gallery) with
  four existing registered fleet photos plus up to two approved public user comments.
- Images open the existing interactive gallery lightbox, with previous/next, Escape,
  focus restoration/trapping and background-scroll lock. Full gallery remains linked.
- The homepage form is collapsed in a native details control, posts to the same moderated
  experience topic and requires publication consent. It never publishes optimistically.
- No invented names, seeded production reviews, fake stars, verified-customer claims,
  stock customer images or synthetic testimonial videos are included. No real customer
  video was provided. Display names are not identity/transaction verification.
- Empty, loading and failure states are supported. Homepage previews are limited to the
  first two approved rows in the current public API page; full pagination is on /reviews/.
  Public comments remain client-loaded; do not promise indexable testimonials/rich stars.
- Global contact actions no longer have margin-inline:auto. Group containers determine
  alignment. Existing compact widths, number wrapping and the dedicated hero layout remain.
- Customer-facing form copy is shorter, and the privacy page explains retention and
  hosting/communications processing without provider names or operational configuration.
  Actual processing and the working email service are unchanged, not hidden behind a
  claim that no service provider receives information.

## Deploy
The adaptive ZIP supports either the previous sirvan-tehran-comments release or the
working sirvan-mail-service baseline. If the Tehran/comments release is missing, the
cumulative candidate includes it. Do not install both ZIPs or manually force a mismatch.
Native mailer source, bindings, secrets, Access, DNS and KV configuration are untouched.
Use Publish-Sirvan.ps1, review/merge the PR and wait for successful Production deployment.
No new Cloudflare account, secret, Worker or database is required.

## Owner acceptance
1. Home: inspect desktop/mobile, open/step/close a photo with mouse and keyboard; no
   autoplay or forced motion. There must be no fabricated reviews when KV is empty.
2. Open the compact form, submit one harmless comment, check pending acknowledgement
   and invisibility publicly; approve in /admin/comments/, then refresh home/reviews.
   Remove the test after checking. Eventual KV propagation may delay changes.
3. Check contact, reviews, CTA bands, expert pages, estimator, comparison and hero actions
   stay grouped and usable. Verify real phone/WhatsApp destinations without sending tests.
4. Check form/privacy wording; request-retention and publication-consent information remain.
5. Use genuine, permissioned feedback and real supplied media only. Moderation must apply
   the same respectful-content criteria to positive and negative comments.

## Refreshing the Windows checkout safely
The separately provided Sync-Sirvan.ps1 is for the exact default path:
C:\Users\parko\Downloads\Compressed\sirvan-website_2\sirvan
It downloads current GitHub main to a new sibling folder BEFORE touching the old folder.
After verification and typing UPDATE, it renames the entire old folder to a timestamped
backup and moves the clean checkout into the original location. It never resets, deletes,
stashes or pushes local work. Local branches, ignored files and dependencies stay in the
backup, not copied into the new checkout. Only explicit non-secret local author/line-ending
settings carry over. The backup may use substantial disk space; it is not auto-deleted.
Close editors/dev servers using the folder and run PowerShell from your home directory.
A failed clone leaves the original untouched. A failed final move attempts restoration;
if restoration is blocked, the script prints the backup/download paths for manual review.
Do not retry blindly after an error. This script has not been executed on the owner's PC;
Windows file locks, credentials and network access must be confirmed there.

Run Sync before installing this release if the local folder is stale. It syncs only what
is already on GitHub main; it cannot include an unmerged release. Publish-Sirvan then
applies the update on a new branch. After merge, rerun Sync if you want the local checkout
on the final main commit as well (a new full backup is retained each time).
