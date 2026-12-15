# Tajweed Challenge pre-launch review

This runbook applies to `feat/tajweed-challenge-funnel` and draft PR #161. Keep the production approval switch off until the original PDFs have been reviewed and the launch has been approved.

## Original PDFs

Place the two originals in the following folder, alongside the landing-page checkout.

```text
C:\Users\nabil\OneDrive\Documents\ChatGPT\QariAI\tajweed-review-assets\QariAI-Tajweed-Checklist.pdf
C:\Users\nabil\OneDrive\Documents\ChatGPT\QariAI\tajweed-review-assets\QariAI-7-Day-Challenge.pdf
```

Each file must be a PDF of no more than 4 MB. Keep the files outside the checkout and out of Git and Vercel until approved. For local review, set `TAJWEED_LOCAL_REVIEW_PASSWORD` privately in the shell and run `node scripts/preview-tajweed.js 4174 --review` from the checkout. Open `http://127.0.0.1:4174/tajweed-challenge` and sign in as `review` with that password. This mode requires both PDFs at startup. For a password-protected run with clearly labelled/sample PDFs, use `--protected` instead. Both modes run on loopback and use in-memory provider mocks.

For teacher review, check the rule names, examples, Arabic text and recitation instructions in both files and review any copy that references them. Record reviewer, date, file version and SHA-256 for the two exact PDFs. Compare the hashes again before publishing.

## Brevo

Current check. The landing-page Vercel project has a production-only `BREVO_API_KEY`, also used by existing site integrations. Brevo account access, sender verification, list IDs and active workflows require an account-side check. Leave the existing key and current automations in place.

1. In **Settings → Senders, Domains, IPs → Senders**, verify that **QariAI** is an authenticated sender and that `salam@qariai.app` is available as the reply-to address. Use the already-approved sender address if it differs.
2. In **CRM → Contacts → Lists**, select **Create a folder** and call it **QariAI Campaigns** if a suitable folder does not exist. Select **Create a list**, enter **QariAI Tajweed Challenge — Confirmed**, and save it empty. Repeat for **QariAI Tajweed Challenge — Staging only**. Use each list's **⋯ → List settings** to add the corresponding description below. Record each list ID from its dashboard URL or list details. Keep imports, existing subscriber lists, manual enrollment and other workflows out of these lists.
3. Under **Marketing → Templates → Email → Create a template**, choose the existing verified sender and enter the subject from the manifest below. Select **HTML custom code** and upload the corresponding file. Use its preview text in the dashboard if the editor has a separate preview text field. Save drafts and check mobile preview. For the API-based DOI template, preserve `{{ params.DOIurl }}` as the button URL. For every lesson, preserve `{{unsubscribe}}` and verify Brevo renders a working unsubscribe URL.
4. For a controlled staging test, duplicate the six templates under staging names, point lesson links back to the protected staging branch where appropriate, and approve access for the tester. Activate the staging templates only when ready to test. Leave production course drafts and its workflow inactive. Disable opens/click tracking on the test DOI template where the account permits, or verify the account's per-contact tracking setting honours the API's false preference. Avoid changing account-wide settings that affect existing campaigns.
5. In **Automations → Workflows → Create an automation → Start from scratch**, name the workflow **QariAI Tajweed Challenge — Staging**. Under **Triggers**, add **Contact added to list** and select the staging list only. Set contact filters to email-subscribed status and the nominated test inbox where available. Under **Settings → Audience**, turn re-entry off and add an exit condition for **Unsubscribed from emails**. If offered, also exit on removal from the target list.
6. Under **Rules**, add a **Conditional split** before each send. Set the sending branch to a contact who is still subscribed to email and still belongs to that exact list. Leave the other branch at **End**. Under **Actions**, add **Send an email** and select the matching Day 1 template. Add **Time delay → 1 day**, then repeat the split and send for Days 2–5. Day 1 goes out immediately after confirmation. Use the shortened delays only in an isolated staging copy if the owner wants a faster unsubscribe test. Keep the production workflow inactive with the full daily delays and the confirmed production list selected.
7. Before enabling any staging sends, verify with the owner that the nominated inbox belongs to the team and has no existing subscriber record. Check both the inbox and the workflow logs. Confirm that an unchecked box sends no email, a checked box sends one DOI, membership starts after confirmation, and unsubscribing after Day 1 stops Days 2–5. Check that duplicate requests do not restart the course. Start a fresh controlled test for the full five-message path and confirm one message per step. This review phase prepares the test and sends no email.

### List configuration

| Environment | List name | Description |
| --- | --- | --- |
| Production | QariAI Tajweed Challenge — Confirmed | Five-day Tajweed course. Entry through the campaign API and confirmed double opt-in only. Keep empty before launch. |
| Preview | QariAI Tajweed Challenge — Staging only | Isolated QA list. One nominated new team-controlled test inbox. No subscriber imports. |

### Template manifest

| File | Template name | Subject | Preview text |
| --- | --- | --- | --- |
| [confirm.html](../outreach/tajweed-challenge/confirm.html) | QariAI Tajweed Challenge · Confirm email | Confirm your QariAI Tajweed course | Confirm your email to start five days of Tajweed practice. |
| [day-1.html](../outreach/tajweed-challenge/day-1.html) | QariAI Tajweed Challenge · Day 1 | Day 1 · Make time for Tajweed | Choose a short passage and make a starting recording. |
| [day-2.html](../outreach/tajweed-challenge/day-2.html) | QariAI Tajweed Challenge · Day 2 | Day 2 · Listen, then repeat | Hear the passage clearly before you repeat it. |
| [day-3.html](../outreach/tajweed-challenge/day-3.html) | QariAI Tajweed Challenge · Day 3 | Day 3 · Focus on one sound | Choose one sound and practise it in a short phrase. |
| [day-4.html](../outreach/tajweed-challenge/day-4.html) | QariAI Tajweed Challenge · Day 4 | Day 4 · Compare two recitations | Listen back to your first recording and today’s recitation. |
| [day-5.html](../outreach/tajweed-challenge/day-5.html) | QariAI Tajweed Challenge · Day 5 | Day 5 · Plan your next two days | Finish your seven-day challenge with a clear practice plan. |

[Templates](https://help.brevo.com/hc/en-us/articles/360019787120-Create-an-email-template) · [API confirmation link](https://developers.brevo.com/reference/create-doi-contact) · [List settings](https://help.brevo.com/hc/en-us/articles/17470494783890-Manage-your-list-settings) · [Workflow entry and exit](https://help.brevo.com/hc/en-us/articles/19649907878546-Define-and-manage-the-audience-entry-and-exit-conditions-for-an-automation)

## Phase 3 Upstash verification

**PASS, 3 December 2026.** The owner reported that the live staging setup runner completed with “Verification passed.” Both sample PDFs are stored in private Upstash Blob storage and verified. Live Redis PING and EVAL, cookie-gated downloads, signed reads for both PDFs, anonymous read rejection, and duplicate prevention passed. The runner mocked Brevo. Real DOI, email delivery, and hosted Preview acceptance remain pending.

## Vercel, storage and Redis

1. Open **Vercel → qariais-projects → landing-page → Settings → Git**. Verify the repository is **qariAI/landing-page** and the Production Branch is **main**. Under **Deployments**, filter by `feat/tajweed-challenge-funnel` and check the deployment environment says **Preview**.
2. In **Settings → Deployment Protection → Vercel Authentication**, enable **(Legacy) Only Preview Deployments** only with the owner's approval for all branch previews. This keeps production URLs public. If only **Standard Protection** is available, stop for review because it also affects generated production URLs. Before entering branch-scoped settings, open the staging URL in a signed-out browser and verify it prompts for Vercel access. Verify the production homepage still loads publicly. [Vercel protection scopes](https://vercel.com/docs/deployment-protection)
3. Check **Vercel → Storage** and **Upstash Console → Redis** for an approved existing dev/test database. Verify quotas, permissions and that it supports write commands and EVAL. Use the database's **REST API** details. If managed through Vercel, open the existing resource's **Settings → Projects** and inspect its current environment connections before changing them. No Redis variables appeared on the landing-page project during inspection. Do not add an integration that creates a paid database. [Upstash integration](https://upstash.com/docs/redis/howto/vercelintegration)
4. Reuse the verified private Upstash Blob bucket and the two labelled samples. Keep the bucket token server-side and verify both samples with the masked runner below. Keep the original PDFs out of staging until they have teacher approval.
5. In **Vercel → landing-page → Settings → Environment Variables → Add**, choose **Preview** and select **feat/tajweed-challenge-funnel** for each variable below. Use **Sensitive** for credentials where available. Enter secret values directly in the dashboard. Leave production values in place. Use a separate signing secret from production so Redis keys also remain distinct if an approved database is shared. Verify Vercel automatically exposes system variables so the server can distinguish Preview from Production.
6. Once protection and branch settings are verified and the signed-read revision is available, redeploy the matching **Preview** commit. Verify the deployment's commit and environment. Keep the sample gate off while preparing the deployment. Enable it only for the exact protected branch and verified samples after the approval checkpoint. Leave `TAJWEED_PDFS_APPROVED` off in production until review and approval are recorded. [Branch-scoped environment variables](https://vercel.com/docs/environment-variables#preview-environment-variables)

| Preview variable | Value to enter |
| --- | --- |
| `TAJWEED_SIGNING_SECRET` | Fresh Preview-only value from 32 cryptographically random bytes, encoded as 64 hex characters |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Existing approved test database REST values |
| `BREVO_API_KEY` | Approved staging API credential from **Brevo → Settings → SMTP & API → API Keys**, after confirming permission and isolation |
| `BREVO_TAJWEED_LIST_ID`, `BREVO_TAJWEED_DOI_TEMPLATE_ID` | Staging list and staging API DOI template IDs |
| `TAJWEED_PUBLIC_ORIGIN` | HTTPS staging branch origin with no path |
| `TAJWEED_STAGING_TEST_EMAIL` | One new controlled inbox, verified by the account owner |
| `TAJWEED_PDF_STORAGE` | `upstash-blob` for the dedicated staging bucket |
| `UPSTASH_BLOB_TOKEN` | Secret token from the private `qariai-tajweed-pdfs-staging` bucket |
| `TAJWEED_PDFS_APPROVED` | Keep unset or false during preparation. Enable only for approved live testing of the two samples on the protected branch. |

### Runtime Brevo key and Preview acceptance

In the existing Brevo account, open **Settings → SMTP & API → API Keys → Generate a new API key**. Use a separate standard API key named **QariAI Tajweed Challenge Preview runtime**. Choose **Restricted**, grant **Contacts → All** (Brevo's lowest Contacts tier that permits POST), and leave other resources at **None**. Live DOI permission verification requires approval. Brevo may send the account owner an automatic security notification when the key is created. The application calls `GET /v3/contacts/{identifier}` and `POST /v3/contacts/doubleOptinConfirmation`. Transfer the key directly to Vercel as the branch-scoped, Sensitive `BREVO_API_KEY`. Confirm the list ID is for **Staging only**, the template ID is for the staging DOI template, and the nominated inbox is team-controlled. Keep workflow #3 inactive. [Brevo key setup](https://help.brevo.com/hc/en-us/articles/40159485019794-Create-and-manage-your-API-keys) · [DOI API](https://developers.brevo.com/reference/create-doi-contact)

Before requesting approval for live testing:

- [ ] Confirm the exact signed-read commit is deployed to Preview, and confirm the production branch is `main`.
- [ ] Confirm Vercel Authentication covers the branch alias and exact deployment URL with no public exception. Verify the signed-out authentication challenge and public production homepage using page requests only.
- [ ] Verify all environment variable scopes and names in Vercel without revealing their values. Confirm the staging DOI list and template IDs, branch HTTPS origin, exact inbox, and that workflow #3 is inactive.
- [ ] Record the Preview commit and approval to begin live end-to-end testing. Keep the sample gate off and avoid signup submissions before approval.

After approval, verify an unapproved inbox is rejected before Brevo is called. Verify the unchecked consent path sends no email and both PDFs require a valid access cookie. Verify signed private downloads match both sample files. Verify the nominated inbox receives one DOI, concurrent duplicates do not trigger a second, and list membership follows confirmation. Check the return URL, production GA4 isolation, and credential redaction in client responses and logs. Keep course delivery and unsubscribe checks pending until separately authorised for an isolated workflow. Production release also requires both teacher-approved originals.

Generate the signing secret just before entering it in Vercel. From your own PowerShell session, run:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

Paste it directly into the Sensitive `TAJWEED_SIGNING_SECRET` field. Clear the clipboard after saving. If Windows clipboard history or sync is enabled, use a password manager's generator and secure paste instead.

### Recheck the existing Upstash samples

The Upstash mode is available only where `VERCEL_ENV=preview`. It reads the two fixed sample paths using the server SDK and serves bytes through the existing cookie-gated API. Production uses its original PDF URL and bearer-token configuration and retains its own approval gate.

Run the following from the landing-page directory using Node 20 or later and PowerShell 7.

```powershell
npm ci --ignore-scripts
pwsh -NoProfile -File ./scripts/Setup-TajweedUpstashStaging.ps1
```

Enter the staging Redis and private Blob tokens at the masked prompts. The runner prints a credential-free report covering sample hashes, signed readback, anonymous rejection, Redis `PING` and `EVAL`, and duplicate suppression with Brevo mocked. This invocation performs no Blob writes. For an empty staging bucket, `-UploadSamples` creates only missing labelled fixtures with overwrite disabled.

## Phase 3 staging acceptance

Use only the owner-nominated team inbox, verified by a read-only Brevo lookup to have no existing contact record. The Preview API accepts that inbox for marketing requests, requires list **45** and DOI template **57**, and suppresses DOI for existing contacts. Before a live test, also add an exact-email filter to workflow **3** and verify that list **45** is isolated. Templates **57** and **59–63** are inactive. Brevo requires the linked lesson templates to be active to send. Check template readiness and obtain approval before enabling any live sends or activating the workflow.

| Check | Expected result and evidence |
| --- | --- |
| Preview isolation | Branch is `feat/tajweed-challenge-funnel` and environment is Preview. A signed-out browser cannot open it. The production homepage and existing routes still respond. |
| Signup and consent off | Use the nominated inbox with the course box unchecked. The thank-you screen and both sample PDFs work. Brevo logs show no DOI send, new contact or list enrollment. |
| PDF delivery | Both files return PDF attachments after signup. A fresh browser without the signup cookie is denied. Match the downloaded SHA-256 hashes to the staged samples. Confirm that the server SDK can read both files and the unsigned storage requests are denied. |
| DOI and recipient isolation | With approval, tick the course box for the nominated inbox. Expect one DOI from template 57. The inbox joins list 45 only after following the confirmation link, which returns to the protected Preview origin. A different synthetic address must receive a local Preview rejection before any Brevo request. |
| Day 1 and duplicates | Check workflow history for one entry and one Day 1 email from template 59, with no delay after confirmation. Retry the nominated address with case and whitespace variations before and after confirmation. Expect no additional DOI or restarted course. |
| Unsubscribe | Use Day 1’s unsubscribe link. Verify the contact exits workflow 3, then verify no Day 2–5 sends in the workflow and email logs across the scheduled delivery windows. |
| Attribution | Open Preview with `utm_source=youtube&utm_medium=organic_video&utm_campaign=tajweed_challenge`. Inspect the local data layer before and after analytics consent. Expect the landing, signup, PDF and Play click events only after consent, preserved campaign slugs, and the same slugs in the decoded Play referrer. Verify no GA4 network collection from Preview and no email address in URLs or events. |
| Production boundary | Use read-only checks of production URLs and provider configuration. Verify list 44 and the Firebase Master List were not selected, and confirm the nominated inbox appears only in list 45 following DOI. Never submit a production signup to test isolation. |

After an approved test, restore the staging workflow and templates to their inactive pre-test state. Any separate full-course run needs a fresh owner-approved test identity or an explicitly approved reset of the staging test contact. Keep production subscribers out of the reset.

## Release checklist

- [x] Six complete Brevo HTML drafts and list/workflow settings prepared for review.
- [x] Protected local sample preview and mocked integration checks in place.
- [ ] Drop both original PDFs into the review folder and inspect exact versions.
- [ ] Record qualified teacher approval before public distribution.
- [x] Record successful live Upstash staging verification with Brevo mocked.
- [ ] Verify the Brevo sender and staging workflow isolation in the provider dashboard.
- [ ] Verify protected hosted staging with preview-scoped configuration and run real DOI, delivery, and unsubscribe checks using the dedicated test inbox.
- [ ] Obtain launch approval before any production configuration, deployment, or course activation.

The real GA4 property receives events only on `qariai.app` after consent. Staging checks inspect event payloads locally. In GA4 and Play Console keep store clicks separate from actual installs. See the [measurement plan](tajweed-challenge.md#measurement).
