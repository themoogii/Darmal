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

The client is prepared for integration; no user flow has been changed yet.
The product must choose whether verification belongs to account access,
account phone linking, or font submissions. When connecting that flow:

- Store the app-created session ID and normalized phone in Postgres, bound to
  the requesting account or an opaque browser challenge.
- Rate-limit session creation. Render the SMS instructions, operator charge,
  expiry countdown, and restart/check actions.
- Poll public provider status every three seconds while pending; stop on
  completion, expiry, or unmount. Never put a phone number or challenge in a URL.
- Finalize on the server using the stored session, recheck `VERIFIED`, and
  atomically consume it once. Never trust a browser's claimed phone or status.
- Existing account roles, password access, and preview QA sign-in must remain
  intact unless a separate access change is explicitly requested.

Reference: https://verify.mn/en/docs/session/

Tests: `pnpm exec tsx --test tests/verify-client.test.ts`. These mock the
provider; they do not send messages or create sessions for real phone numbers.
