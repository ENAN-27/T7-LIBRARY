# T7 Library — Phase 2: Firebase Functions to Netlify Functions

This patch moves the app's callable backend actions to `/.netlify/functions/api` while keeping Firebase Authentication and Firestore as the identity/database layer. It includes the Phase 1 Google Drive PDF fields and UI changes so this patch can be applied directly to the original project ZIP.

## Important architecture and costs

- Firebase Spark remains in use for Firebase Authentication and Firestore.
- Netlify Functions execute server-side code. Netlify Functions require a deployable Netlify site and have plan/usage limits; monitor the current Netlify plan and usage.
- The backend uses Firebase Admin SDK. It needs a Firebase service-account JSON secret in Netlify environment variables. Never commit it, put it in VITE_ variables, or upload it to GitHub.
- Google Drive files must be shared as **Anyone with the link — Viewer**. The backend verifies the signed-in user's purchase before revealing the Drive URL, but Google Drive's URL itself is not expiring or DRM-protected. A customer can share a copied link. Do not advertise this as fully private DRM delivery.
- Personal bKash remains manual: the admin must independently verify the payment in bKash before approving. TrxID format and amount matching alone do not prove payment.
- Official bKash API actions are included as optional endpoints and require valid merchant API credentials. For a personal Send Money account, keep using manual verification; do not enter personal account credentials as merchant API credentials.
- Existing Firebase Storage cover/preview upload code has not been migrated in this phase. New cover/preview uploads may still depend on the project's Storage billing configuration. Existing cover URLs remain intact.
- Legacy `pdfStoragePath` files are not served by this Netlify backend. Use the Google Drive PDF File ID field for new and migrated PDF books.

## Files in this patch

Copy the contents of this patch's `t7-library/` folder over the same paths in your existing project. It includes all Phase 1 changed files plus the Phase 2 API function, frontend API client, package configuration, and Netlify configuration. Do not replace `.env`, `.venv`, `node_modules`, or your local Firebase project configuration.

## Required Netlify environment variables

Set these in Netlify Site configuration → Environment variables (Functions scope):

- `FIREBASE_SERVICE_ACCOUNT_JSON`: complete JSON contents of a service account key for the same Firebase project used by the website. Create a dedicated service account with least privilege. Keep this secret private.
- `INITIAL_ADMIN_EMAIL`: the exact email address that should bootstrap the first admin. Set it before the first admin setup. Once an admin exists, only an existing admin can grant/revoke admin access.
- `SMTP_HOST`: `smtp.gmail.com`
- `SMTP_PORT`: `587`
- `SMTP_USER`: the Gmail address used to send transactional messages
- `SMTP_PASS`: a Google App Password (not the normal Gmail password); only if 2-Step Verification and App Passwords are available for that account.

The existing `VITE_FIREBASE_*` variables must also be set in Netlify for the browser app to connect to Firebase. These are public Firebase web configuration values, not service-account secrets.

## Apply and test locally

1. Merge this patch into the original project folder.
2. Keep your existing `.env` file; verify its `VITE_FIREBASE_*` values are correct.
3. Run `npm install` in the project root.
4. Run `npm run build`.
5. Install Netlify CLI if needed, then set local Netlify environment variables securely and run `netlify dev` to test the Functions endpoint. Do not place the service-account JSON in a committed file.
6. Test with a non-production Firebase project first: customer login, order creation, manual bKash submission, admin approval/rejection, My Library access, download-limit enforcement, revoked access, admin suspension, and audit logs.
7. Only after all tests pass, deploy the site and re-run the same tests in production.

## First admin bootstrap

1. Set `INITIAL_ADMIN_EMAIL` in Netlify before deploying.
2. Create/sign in to that exact email account through the website.
3. In the admin login flow, use the existing admin grant/bootstrap action if exposed by the current UI. After a successful grant, sign out and sign back in so Firebase refreshes the custom claim.
4. Verify `/admin` is accessible. Never share the service account key or Admin credentials.

## Known next phase items

- Move cover and preview image uploads off Firebase Storage to a Spark-compatible storage provider or use Drive image links.
- Decide whether official bKash API credentials are available; otherwise keep manual approval.
- Consider a controlled download proxy/provider if revocable, expiring file delivery is required. A public Drive share URL cannot provide that guarantee.
- Add automated integration tests and rate limiting/abuse controls before public launch.
