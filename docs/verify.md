# Verify.MN connection

`src/server/verify-client.ts` is a server-only client for
`https://api.verify.mn/sessions`. It reads the project's existing `API_KEY`
environment variable. Import it dynamically inside a TanStack server-function
handler; never import it into a page or at the top of a server-function module.

`createVerifySession(phone)` normalizes an eight-digit Mongolian mobile number,
generates a cryptographically random message, and creates the session. It
returns the session ID, sender phone, recipient shortcode, message, instructions,
SMS link, and expiry. Text collisions are retried with fresh messages, up to
three attempts. The user sends this message from their own phone; session
creation does not send an OTP to them.

`getVerifyStatus(sessionId)` returns `PENDING`, `VERIFIED`, or `EXPIRED` with
the provider timestamps. Status checks use no API key. `verifyAvailable()`
reports whether the server key is configured. Requests have a ten-second
timeout, reject redirects, and expose only safe errors.

## Font downloads

The reference page's Download action opens `FontDownload` with `download=on`.
This URL state survives refresh and Back. Phone numbers and challenges never
enter page URLs. No account is created and account access is unchanged.

`src/server/downloads.ts` exposes Start, State, and Finish server functions.
`download-data.ts` stores app-created sessions in `download_verifications`,
bound to a hash of the opaque, httpOnly `darmal-download` browser cookie, the
font ID, and its catalogue revision. The server never accepts a provider
session ID or success flag from the browser.

Starts reuse an existing matching session and enforce a one-minute cooldown,
five attempts per phone/hour, ten per browser/hour, and 1,000 total/hour.
A transaction reserves attempts before calling Verify. Attempts older than
24 hours are removed on the next accepted start.

The panel shows the sender, recipient, message, copy actions, an SMS link,
desktop QR generated locally, countdown, and 150 ₮ operator charge. Browsers
poll public status every three seconds while visible; polling pauses when
hidden and stops on completion/unmount or after a one-minute expiry grace.
The grace allows an on-time SMS to finish after network delays; the server
still requires the provider's verified timestamp to be within session expiry.

On success the server rechecks Verify, browser ownership, font publication,
and revision under row locks, then consumes the verification exactly once.
It returns the existing font source link, valid in the panel for ten minutes.
Retries and refresh recover that same grant in the same browser. It cannot
authorize a different font. API keys and provider errors stay on the server.
The public catalogue omits download destinations; Google preview metadata
remains available independently so specimens keep rendering.

This gate controls Darmal's download action. Third-party font sources and
browser-rendered preview bytes remain public; verification is not DRM or a
font purchase. Existing license/purchase terms on the source still apply.

Reference: https://verify.mn/en/docs/session/

Tests: `pnpm exec tsx --test tests/verify-client.test.ts`. These mock the
provider; they do not send messages or create sessions for real phone numbers.
`tests/download-verification.test.ts` additionally exercises the real Postgres
transactions after migrations, rolling back its fixtures. Run `pnpm test` for
the complete suite and `pnpm exec tsx --test tests/download-verification.browser.ts`
for the download panel's mocked-provider browser checks against the preview.
