# Tajweed Challenge launch checklist

See the [pre-launch runbook](tajweed-challenge-prelaunch.md) for the original PDF drop folder, protected review, Brevo templates and dashboard setup.

Run the local preview with Node 20 or later.

```sh
node scripts/preview-tajweed.js
node --test scripts/test-tajweed.js
node scripts/check-routes.js
```

Open http://127.0.0.1:4173/tajweed-challenge. Use an example.test email and try both choices on the course checkbox. The preview uses sample PDFs and in-memory Brevo and Redis responses. It does not contact either provider or send email.

## Before enabling campaign access

- [ ] Supply both original campaign PDFs and record qualified Tajweed teacher approval for the exact versions. Upload them to authenticated storage that returns application/pdf without redirects. Set TAJWEED_GUIDE_URL, TAJWEED_PLANNER_URL, and TAJWEED_PDF_TOKEN on the server. Set TAJWEED_PDFS_APPROVED=true after the review and uploads are complete.
- [ ] Set TAJWEED_SIGNING_SECRET to a random secret of at least 32 characters. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for the shared rate limiter and confirmation deduplication. Verify the client IP Vercel supplies through the site's Cloudflare configuration. Rate limits use a keyed hash of IP addresses for ten minutes. Confirmation deduplication uses a keyed hash of the normalised email for up to 24 hours.
- [ ] Set BREVO_API_KEY, BREVO_TAJWEED_LIST_ID, BREVO_TAJWEED_DOI_TEMPLATE_ID, and TAJWEED_PUBLIC_ORIGIN. Use separate list IDs and a test sender for any provider verification. The DOI template must include the Brevo confirmation link. Disable DOI open and click tracking at the account or template level where per-contact tracking controls are unavailable. [Brevo DOI API](https://developers.brevo.com/reference/create-doi-contact)
- [ ] Configure the workflow on the dedicated confirmed list. Trigger on list entry after DOI, disable re-entry, send Day 1 immediately, and insert a one-day wait before each of Days 2–5. Use marketing email with the Brevo unsubscribe link on every lesson. Exit on unsubscribe and check suppression before each send. Test a controlled inbox by confirming, receiving Day 1, unsubscribing, and checking that Days 2–5 are skipped. [Brevo automation triggers](https://help.brevo.com/hc/en-us/articles/15445989568402-Available-triggers-actions-and-rules-in-an-automation) · [Unsubscribe links](https://help.brevo.com/hc/en-us/articles/9741388688402-Do-I-need-to-add-an-unsubscribe-link-to-my-emails)
- [ ] Review the privacy notice for the campaign's providers, use and retention. Confirm that the Vercel ingress, Redis, private PDFs and Brevo work together in a protected preview before enabling the public campaign.

## Email course switch

The five-day course opt-in is hidden and refused by the API until `TAJWEED_EMAIL_COURSE=true` is set together with `BREVO_API_KEY`, `BREVO_TAJWEED_LIST_ID`, `BREVO_TAJWEED_DOI_TEMPLATE_ID` and `TAJWEED_PUBLIC_ORIGIN`. The page asks `GET /api/tajweed-challenge?status=1` and shows the checkbox only when it returns `course: true`. Preview still accepts only the nominated test inbox with list 45 and template 57. Leave the switch unset in Production until the staging DOI, Day 1 and unsubscribe checks pass.

## Five-day email workflow

Use the reviewed campaign materials as the source for the final daily copy. The workflow topics below are ready to map to Brevo templates.

| Delay | Subject | Practice prompt |
| --- | --- | --- |
| Immediately after confirmation | Day 1 · Make time for Tajweed | Pick a short passage, record a baseline and write down a time for daily practice. |
| 1 day | Day 2 · Listen, then repeat | Listen to a qualified reciter, pause, and repeat the same short passage. |
| 1 day | Day 3 · Focus on one sound | Use the reviewed guide to pick one sound, then practise it with a teacher's example. |
| 1 day | Day 4 · Compare two recitations | Listen to your first recording and a new recording. Write down one question for a teacher. |
| 1 day | Day 5 · Plan your next two days | Choose one passage for each remaining day and use the planner to record what you practised. |

## Measurement

Tag YouTube links with campaign slugs such as utm_source=youtube, utm_medium=organic_video, and utm_campaign=tajweed_challenge. Use campaign labels in UTMs and keep personal data out of all URLs. The funnel preserves supported slug values across sign-up and appends them as the encoded Google Play referrer. GA4 loads after separate analytics permission and receives lead_landing_view, lead_signup_success, lead_pdf_download and lead_play_click. Sign-up success measures the PDF flow, including people who decline the course. Use confirmed Brevo list membership for the 100-subscriber goal.

Google Play clicks measure visits to the store. To report the 30 attributed install target, use Play Console campaign reporting where available and verify any existing app-side install referrer or first-open reporting with the Android owner. This web funnel passes the referrer and cannot observe whether a click became an install. Keep paid media spend at £0 for the 30-day experiment. [Google Play Install Referrer](https://developer.android.com/google/play/installreferrer)
