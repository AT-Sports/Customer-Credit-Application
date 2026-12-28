# AT Sports Credit Application

Online version of the AT Sports Credit Application PDF. Applicants fill in five steps, upload their state tax exempt forms if they are tax exempt, sign on screen and submit. Each submission:

1. saves the signed PDF and any tax exempt files to Dropbox, in a folder named after the company (later applications from the same company go in the same folder; each file name carries its reference number), and
2. emails **credit@atsports.com** a short summary with a link to that folder.

Built from the Product Issue Report (same look, upload and signature code): Next.js, Tailwind, react-hook-form + zod, @react-pdf/renderer, Dropbox, Resend, hosted on Vercel.

## Rules built in

- **Tax Exempt** requires at least one tax exempt file (PDF, Word or photo; 10 files, 25 MB each). The server checks that the file arrived.
- **LLC** requires a personal guaranty. Other companies can add one.
- P.O. number required = Yes asks for the names authorized to order.
- Signatures are dated by the server, with the time and IP address printed on the PDF.

## Handling of sensitive details

- Emails never contain the tax ID, bank details or the PDF.
- The tax ID, account number, files and signatures are never saved in the applicant's browser.
- The applicant's downloaded copy shows only the last 4 digits of the tax ID and account number. The Dropbox copy is complete.
- Social Security numbers are not collected. The PDF form asks guarantors for one; collect it by phone if it is needed.
- **Set `DROPBOX_ROOT_PATH` to a folder only the credit team can open.** The app won't run in production without it.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Required | Description |
| --- | --- | --- |
| `DROPBOX_APP_KEY`, `DROPBOX_APP_SECRET`, `DROPBOX_REFRESH_TOKEN` | yes | See Dropbox setup. The Issue Report's values work if that Dropbox account can open the folder |
| `DROPBOX_ROOT_PATH` | yes | Restricted folder for applications |
| `RESEND_API_KEY` | yes | From Resend → API Keys |
| `NOTIFY_EMAIL` | no | Default `credit@atsports.com`. Comma-separate several |
| `EMAIL_FROM` | no | Default `AT Sports Credit Application <forms@atsports.com>` |
| `SEND_CUSTOMER_COPY` | no | `true` emails the applicant a receipt (no PDF) |
| `SUBMISSION_SECRET` | recommended | Any long random string |
| `TURNSTILE_ENABLED`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | no | Cloudflare bot check. Add the new domain to the widget in Cloudflare |
| `PUBLIC_SITE_URL` | no | Used for the logo in emails |

Redeploy after changing any of these.

## Run it locally

`npm install`, then `npm run dev`, then open http://localhost:3000. Without keys, submissions are saved to `./.local-dropbox/` and emails to `./.local-dropbox/_outbox/`. Previews (development only): `/api/preview-pdf`, `/api/preview-pdf?masked=1`, `/api/preview-email`.

## Changing the form

- Agreement, guaranty and payment policy wording: `src/lib/agreement.ts` 
- Choices and contact details: `src/lib/options.ts`
- What is required: `src/lib/schema.ts`

## Dropbox setup

The app uses a **scoped Dropbox app** with a **refresh token**, so it keeps working indefinitely (short-lived access tokens expire after a few hours).

1. Go to the [Dropbox App Console](https://www.dropbox.com/developers/apps) and click **Create app**.
2. Choose **Scoped access**, then **Full Dropbox** ("App folder" can't reach team folders). Give it a name, e.g. *AT Sports Credit Applications*.
3. On the **Permissions** tab, tick these and click **Submit**:
   - `files.metadata.read`
   - `files.content.write`
   - `files.content.read`

   (`account_info.read` is always included; the app uses it to find the team space.)
4. On the **Settings** tab, copy the **App key** and **App secret** into `.env.local` as `DROPBOX_APP_KEY` and `DROPBOX_APP_SECRET`.
5. Run:

   ```bash
   npm run dropbox:token
   ```

   It opens Dropbox's permission page. Sign in as someone who can see your credit applications folder, click **Allow**, and paste the code back into the terminal. The script prints `DROPBOX_REFRESH_TOKEN=…` and confirms it can see `DROPBOX_ROOT_PATH`. Add that line to `.env.local`.

   Under the hood this is Dropbox's OAuth code flow with `token_access_type=offline`, which is what returns a refresh token.

**Team spaces:** on Dropbox Business accounts, API paths normally start in the member's own folder. The app detects the team space automatically and uses the team root, so your folder path resolves the same way it does in the Dropbox app.

**Links:** the email links to the folder on dropbox.com, never a public shared link. Only people who already have access to the folder can open it.

**Changing the Dropbox account:** if the person who authorized the app leaves or loses access to the folder, run `npm run dropbox:token` again as someone else and update `DROPBOX_REFRESH_TOKEN` everywhere.

## Review copy

`review/index.html` is a click-through copy with sample answers for leadership. It sends nothing. It is hosted by its own Vercel project (Root Directory `review`), which can be deleted once the review is done.
