# T7 Library — Phase 3: Firebase, Gmail & Netlify Configuration
বাংলা সেটআপ গাইড | Phase 3

## এই Phase-এর উদ্দেশ্য

Phase 1 ও Phase 2 patch merge করার পর Firebase Spark, Netlify Functions এবং Gmail-এর configuration প্রস্তুত করা। এই ZIP-এ কোনো account secret, service-account key বা password নেই।

**গুরুত্বপূর্ণ:** Phase 2-এর `npm run build` সফল না হওয়া পর্যন্ত production deploy করবেন না। Phase 3 নিজে website deploy করে না।

## A. আগে local project প্রস্তুত করুন

1. Original `t7-library` folder-এর একটি backup রাখুন।
2. Phase 1 এবং Phase 2-এর patch একই project root-এ merge করুন।
3. নিজের `.env` ফাইল replace করবেন না।
4. `package.json`-এ `firebase-admin` ও `nodemailer` dependencies আছে কি না দেখুন।
5. Project root-এ চালান:

```bash
npm install
npm run build
```

Build fail হলে error message দেখে fix না করে পরের ধাপে যাবেন না। Error log share করলে `.env`, passwords বা private keys বাদ দিয়ে শুধু error text পাঠাবেন।

## B. Firebase Authentication প্রস্তুত করুন

Firebase Console:
https://console.firebase.google.com/

1. `t7-library`-এর সঠিক Firebase project খুলুন।
2. Authentication → Sign-in method খুলুন।
3. Website-এ যে sign-in পদ্ধতি ব্যবহার হয়, সেটি enable করুন। Email/Password ব্যবহার করলে Email/Password enable করুন।
4. Authentication → Settings → Authorized domains-এ Netlify site domain যোগ করতে হবে। Netlify site তৈরি হওয়ার পর Phase 4-এ এটি করবেন।
5. Firebase Authentication → Users-এ নিজের অনুমোদিত Admin account তৈরি/নিশ্চিত করুন।

**Admin email:** যে email-কে প্রথম Admin করবেন, সেটি `INITIAL_ADMIN_EMAIL`-এ হুবহু ব্যবহার করতে হবে। অন্য কারও email ব্যবহার করবেন না।

## C. Firebase Service Account JSON তৈরি করুন

Official guide:
https://firebase.google.com/docs/admin/setup

1. Firebase Console → Project settings (gear icon) → Service accounts খুলুন।
2. Firebase Admin SDK tab-এ যান।
3. Generate new private key চাপুন এবং JSON ফাইলটি নিরাপদে সংরক্ষণ করুন।
4. JSON ফাইলটি কাউকে পাঠাবেন না; ChatGPT, GitHub, email, screenshot বা public folder-এ দেবেন না।
5. JSON ফাইলটি `.env`, source code বা Git repository-তে রাখবেন না।
6. Phase 4-এ Netlify Environment Variables-এ সম্পূর্ণ JSON-টি `FIREBASE_SERVICE_ACCOUNT_JSON` নামে server-side variable হিসেবে বসাবেন।

সতর্কতা: Service-account key পুরো Firebase project-এ privileged access দিতে পারে। এটি শুধু অনুমোদিত প্রাপ্তবয়স্ক account owner/administrator-এর নিয়ন্ত্রণে রাখুন। সন্দেহ হলে key revoke করে নতুন key তৈরি করুন।

## D. Gmail App Password প্রস্তুত করুন (ঐচ্ছিক)

Official Google guide:
https://support.google.com/mail/answer/185833

1. Transactional email পাঠানোর জন্য dedicated Gmail account ব্যবহার করা ভালো।
2. Google Account-এ 2-Step Verification চালু থাকতে হবে।
3. App Passwords option পাওয়া গেলে একটি App Password তৈরি করুন।
4. Normal Gmail password ব্যবহার করবেন না।
5. App Password কাউকে দেবেন না; এটি Phase 4-এ Netlify-তে `SMTP_PASS` হিসেবে বসবে।

যদি App Password option না থাকে, Gmail SMTP setup আপাতত বাদ দিন। Website-এর order/payment flow email ছাড়া পরীক্ষা করা যাবে; email notification পরের ধাপে সম্পন্ন হবে।

## E. Netlify environment variables — Phase 4-এ বসাবেন

Netlify dashboard:
https://app.netlify.com/

Site তৈরি হওয়ার পর Project configuration → Environment variables-এ নিচের variables যোগ করবেন। Secret values কখনো repository-তে রাখবেন না।

### Browser app variables (Vite)

| Key | Value কোথা থেকে |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Project settings → General → Your apps → Web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | একই Web app config |
| `VITE_FIREBASE_PROJECT_ID` | একই Web app config |
| `VITE_FIREBASE_STORAGE_BUCKET` | একই Web app config; legacy config field, PDF Drive migration এটিকে ব্যবহার করে না |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | একই Web app config |
| `VITE_FIREBASE_APP_ID` | একই Web app config |

এগুলো Firebase Web app configuration values; service-account JSON নয়। এগুলো client build-এ ব্যবহৃত হয়, তাই কখনো Admin private key এখানে দেবেন না।

### Server-side Function variables

| Key | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Service-account JSON-এর সম্পূর্ণ contents |
| `INITIAL_ADMIN_EMAIL` | প্রথম Admin-এর exact Firebase Auth email |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | Gmail sender address |
| `SMTP_PASS` | Google App Password |

Netlify environment variable changes কার্যকর করতে নতুন deploy প্রয়োজন। Phase 4-এ deploy করার আগে variables যোগ করে নেবেন।

Netlify documentation:
https://docs.netlify.com/build/functions/environment-variables/

## F. First Admin bootstrap — deploy ও backend config-এর পরে

1. Netlify site deploy এবং server-side variables সেট হওয়ার পর website খুলুন।
2. Firebase Authentication-এ আগে থেকে তৈরি করা exact `INITIAL_ADMIN_EMAIL` account দিয়ে sign in করুন।
3. `/admin/login` খুলুন।
4. “Activate First Admin” action ব্যবহার করুন।
5. Admin claim refresh হলে `/admin` খুলে যায় কি না পরীক্ষা করুন।
6. এরপর sign out করে আবার sign in করে Admin access যাচাই করুন।

শুধু নিজের অনুমোদিত Admin account-কে bootstrap করুন। Admin password কাউকে দেবেন না।

## G. bKash setting

বর্তমান পরিকল্পনা Personal bKash Send Money + manual verification। তাই Phase 3-এ `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD` বা merchant credentials বসাবেন না।

Customer-এর দেওয়া TrxID/amount-কে payment proof ধরে auto-approve করবেন না। Admin-কে নিজের অনুমোদিত bKash channel-এ payment independently যাচাই করে approve করতে হবে। Official merchant API না থাকলে automated verification চালু করা যাবে না।

## H. Google Drive PDF reminder

- PDF-গুলো Drive-এ রাখুন।
- Phase 1 অনুযায়ী বইয়ের Google Drive File ID/URL admin book record-এ যুক্ত করুন।
- Google Drive sharing link যার কাছে থাকবে সে সেটি forward করতে পারে। এটি expiring/DRM download link নয়।
- Drive link access control Google Drive sharing settings-এর ওপর নির্ভর করে; customer-specific access পুরোপুরি enforce করা সম্ভব নয়।
- প্রথমে একটি non-sensitive test PDF দিয়ে end-to-end test করুন।

## I. Security checklist

- [ ] `.env` GitHub-এ commit হয়নি
- [ ] `serviceAccountKey.json` GitHub-এ commit হয়নি
- [ ] Firebase Service Account JSON কখনো `VITE_` variable নয়
- [ ] `FIREBASE_SERVICE_ACCOUNT_JSON` শুধু Netlify server-side environment variable
- [ ] `INITIAL_ADMIN_EMAIL` সঠিক
- [ ] Gmail normal password নয়, App Password (যদি available)
- [ ] Personal bKash-এর জন্য merchant API credentials ব্যবহার করা হয়নি
- [ ] Test order দিয়ে approval/rejection পরীক্ষা হয়েছে
- [ ] Drive link-এর shareability সীমাবদ্ধতা বোঝা হয়েছে

## Phase 3 সম্পন্ন হওয়ার মানদণ্ড

Phase 3 তখনই complete ধরা হবে যখন:
1. Local `npm run build` সফল।
2. Firebase Auth provider enabled।
3. Firebase service-account JSON নিরাপদে তৈরি ও সংরক্ষিত।
4. Gmail App Password তৈরি করা সম্ভব হলে সেটি প্রস্তুত।
5. Netlify site তৈরি হওয়ার পর সব environment variables যোগ করা হয়েছে।
6. First Admin bootstrap এবং login পরীক্ষা সফল।

এরপর Phase 4: Netlify deployment, Firebase authorized domain এবং live smoke test।
