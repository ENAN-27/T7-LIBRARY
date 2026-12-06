# T7 Library — Google Drive PDF migration (Phase 1)

This patch changes the Admin Books form so new books can reference a PDF stored in Google Drive instead of uploading the PDF to Firebase Storage.

## Add a PDF to a book

1. Upload the PDF to the Google Drive account that owns T7 Library's book files.
2. In Drive, open the file's **Share** dialog.
3. Set **General access** to **Anyone with the link — Viewer**.
4. Copy the link and paste it into Admin → Books → Google Drive PDF Share Link.
5. Save the book.

The app extracts and stores only the Drive file ID in Firestore. On download, the existing Firebase callable function still checks the signed-in user's purchased-book record and download limit before returning a Drive download URL. Older books using `pdfStoragePath` continue through the legacy Firebase Storage signed-URL path.

## Important privacy limitation

Google Drive's "Anyone with the link" setting is not a private paid-download system. Once a customer receives the URL, they may share it with others, and the link does not expire. The app's purchase check controls whether the app reveals the link, but cannot revoke a link already copied by someone. Do not describe this delivery mode as DRM or fully secure.

## Deployment limitation — do not launch from this patch alone

The current project still calls Firebase Cloud Functions for order creation, bKash payment submission/approval, admin operations, and PDF authorization. Firebase Cloud Functions deployment is not available on the Firebase Spark plan. This Phase 1 patch does **not** migrate those callable functions to Netlify Functions. Complete and test that backend migration before relying on the Spark-only production deployment.

The existing cover-image and sample-preview upload controls still use Firebase Storage. New uploads through those controls may also require a Firebase billing upgrade depending on the project's Storage bucket status. Existing image URLs are not changed by this patch.

## Files changed

- `src/types/index.ts`
- `src/pages/admin/AdminBooksPage.tsx`
- `src/pages/storefront/MyLibraryPage.tsx`
- `src/pages/storefront/OrderConfirmationPage.tsx`
- `functions/src/controllers/downloadController.ts`
