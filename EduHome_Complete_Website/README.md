# EduHome — complete Firebase website

Responsive HTML/CSS/vanilla JavaScript website using Firebase Authentication, Cloud Firestore and Firebase Storage. It does not require Node.js, a backend server, Java or Spring Boot.

## Included pages and features
- `index.html`: home page and responsive navigation.
- `signup.html`: choose Parent or Tutor account.
- `parent-register.html`: parent and child learning requirements.
- `tutor-register.html`: tutor profile, subjects, classes, teaching modes, fees and optional photo.
- `login.html`: Firebase email/password login.
- `tutors.html`: live tutor directory with subject/location filters.
- `tutor-profile.html`: public tutor details and message action.
- `dashboard.html`: role-aware dashboard and conversation summary.
- `inbox.html`: live parent/tutor conversation list and real-time two-way messaging.
- `firestore.rules`, `storage.rules`: matching security rules.

## 1. Extract and open in VS Code
1. Extract the ZIP to a normal folder.
2. Open that extracted folder in VS Code (File → Open Folder).
3. Open `index.html` using the VS Code Live Server extension (or Five Server). Do not open the HTML as a `file://` URL. If the Live Server WebSocket reports `ERR_CONNECTION_REFUSED`, stop the server and start it again; this is the editor live-reload connection, not a Firestore permission error.

## 2. Firebase Console setup (required once)
The project config in `firebase-config.js` uses the EduHome web app already present in the supplied project: `eduhome-e6e44`.
1. Firebase Console → Authentication → Sign-in method → enable **Email/Password**.
2. Firebase Console → Firestore Database → create/enable the database.
3. Firestore → Rules → replace the rules with the complete contents of this folder's `firestore.rules` → Publish.
4. Firebase Console → Storage → Get started (if not already enabled) → Rules → replace with `storage.rules` → Publish.
5. Authentication → Settings → Authorized domains: make sure `localhost` is listed (add it if absent). For hosted deployment, add that hosting domain too.

## 3. Create and test accounts
1. Open `signup.html` and create a parent account using an email you can access.
2. Log out. Create a separate tutor account using a different email.
3. Log in as the parent → Find tutors → open a tutor profile → Message tutor.
4. Log out and log in as the tutor → Dashboard → Inbox → open the parent conversation and reply.
5. Log back in as the parent to confirm the reply appears live.

## Firestore data model
- `users/{uid}`: private account and role profile; only that user can read it.
- `parents/{uid}`: parent profile; owner-only.
- `publicTutors/{uid}`: public teaching profile used by tutor search; excludes phone number and exact address. Legacy `tutors/{uid}` documents are owner-only.
- `conversations/{parentUid_tutorUid}`: parent/tutor pair, participants, display names and latest message summary.
- `conversations/{conversationId}/messages/{messageId}`: individual messages; only the two participants can read/create.

## Important notes
- Both parent and tutor must register through this website so their Firebase Authentication UID matches the Firestore profile document ID.
- The tutor directory reads only the separate `publicTutors` collection, which intentionally displays only public teaching details and approximate locality. When an existing tutor logs in, the dashboard copies only safe teaching fields from their private profile into this public collection. Phone number and full address are not included in public tutor documents.
- A parent starts a conversation from the tutor directory/profile. The tutor replies from Inbox. The conversation is then available to both accounts.
- The Firestore rules deny access by default outside the listed collections. Do not add duplicate broad `match` rules for the same collections; overlapping Firestore matches combine permissions.
- Firebase rules are deployed in your Firebase project, not by opening this local folder. You must publish both rule files once in Firebase Console.
- The included Firebase web config is client-side configuration, not an Admin SDK/service-account credential. Never put a service-account private key in this website.

## Troubleshooting
- `Missing or insufficient permissions`: confirm the rules were published; sign out/in after changing rules; check that the parent and tutor accounts were created through these forms; inspect that `users/{uid}` exists with the correct role and `tutors/{tutorUid}` exists for a tutor.
- Tutor list empty: register a tutor and confirm `tutors/{uid}.profileStatus` is `Active`.
- Image upload blocked: confirm Firebase Storage is enabled and publish `storage.rules`; profile photos are optional.
- `localhost:5500/fsws ERR_CONNECTION_REFUSED`: restart Five Server/Live Server. This message concerns live reload only; Firebase errors appear separately in the console.
- If the Firebase project has a different Storage bucket or web app, copy the matching Web App config from Firebase Console → Project settings → Your apps into `firebase-config.js`.


## Tutor: find nearby students
Parents can optionally tick **Let tutors discover my learning request** during registration. This creates a limited `publicParents` listing visible only to signed-in tutors. Tutors can filter by city/area, class and subject and message a parent. The child's name, phone, email and exact address are not published. Location matching uses typed locality, not GPS.

## No admin approval
New tutor profiles are marked Active automatically. No admin approval step is required. Parents decide whether their learning request is discoverable.

## Firebase and errors
Firebase is the backend for login, database and optional photo storage; it is not shown as a separate account or service page to users. Common failures now display plain-language retry messages; technical details remain in the browser console. Inbox updates live while the website is open. Firebase Cloud Messaging/push notifications are not required for this version.

## Firebase setup
1. Authentication → Sign-in method → enable **Email/Password**.
2. Firestore Database → create/enable database.
3. Firestore → Rules → replace the entire ruleset with `firestore.rules` → Publish. Do not append duplicate rules.
4. Storage → Get started (optional for profile photos) → publish `storage.rules`.
5. Authentication → Settings → Authorized domains → ensure `localhost` and your deployed domain are listed.
6. Project settings → Your apps → verify `firebase-config.js` matches the web app in `eduhome-e6e44`.
7. Do not add service-account JSON/private keys to this frontend. No Cloud Messaging setup is needed for the live inbox.

Limitations: nearby matching uses city/area text, not GPS. Parents who do not opt in are not listed. A parent can remove a shared listing by deleting `publicParents/{uid}` in Firestore. No static site can guarantee zero downtime during internet/Firebase outages.


## Updated directory, upload and messaging behavior

- Tutor profiles are published automatically after tutor registration and appear in the parent-facing tutor directory without a search.
- Parent learning requests are published automatically after parent registration and appear in the tutor-facing student directory without a search.
- Search fields are optional filters. Keyword search matches names, subjects, class/level, locality and profile descriptions.
- Parents can hide or re-enable their learning request from the dashboard. The public listing never includes a child's name, email, phone number or exact street address.
- Tutor registration includes an optional profile-photo upload. Parent registration now also includes an optional profile-photo upload. Images are stored in Firebase Storage.
- Both account types have an Inbox. Parents can message tutors from tutor cards/profile pages; tutors can message parents from the student directory. Messages are stored in Firestore conversations and messages.

## Firebase setup required before testing

1. Open the Firebase project configured in `firebase-config.js` (`eduhome-e6e44`).
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. In **Firestore Database → Rules**, publish the contents of `firestore.rules`.
4. In **Storage → Rules**, publish the contents of `storage.rules`.
5. Confirm Firebase Storage is created/enabled for this project.
6. Run the site from a local web server (for example, VS Code Live Server). Do not open HTML files directly using `file://`.
7. Test with two separate accounts: one parent and one tutor. Register both, then confirm each directory shows the other role's listing and start a message.

If messaging or uploads show `permission-denied`, check that the matching Firestore and Storage rules in this ZIP have actually been published in the Firebase Console. The ZIP cannot publish rules to your Firebase project automatically.

## Privacy note

The tutor directory is public. The student directory is readable only by signed-in tutor accounts. Public parent records contain limited learning-request details only. Do not add phone numbers, email addresses, exact addresses or children's names to `publicParents`.


## Important: automatic all-profile directories (updated)

Both directories load all available published profiles immediately when the page opens:
- Parents open **Find tutors** and see all published tutor profiles without entering a search.
- Tutors open **Find students** and see all published parent learning requests without entering a search.
- Search, class, subject and location fields only filter the already-loaded list. Clearing filters restores every available profile.
- Tutor list no longer requires the `profileStatus == Active` query filter, which could hide older records that did not have that exact field.
- On a signed-in user's directory visit, the app attempts to publish that user's own existing profile into the safe public directory document. This helps migrate accounts created by older versions.

### Existing account visibility
Firestore security intentionally prevents one user from reading another user's private `users`, `parents` or `tutors` record. Therefore an old account can only be automatically mirrored when that account next signs in and opens the matching app. Accounts already represented in `publicTutors` or `publicParents` appear immediately. If you need every historical account visible before each user signs in, you must run a one-time trusted Admin SDK migration; never make private collections globally readable to solve this.

### Publish Firebase rules
After extracting, publish the included `firestore.rules` in Firebase Console → Firestore Database → Rules. The app cannot deploy rules to your Firebase project itself.


Parent hide/show now preserves a private `isVisible:false` marker, so automatic profile syncing will not republish a learning request after the parent hides it. Parents can read their own public-listing control document; only signed-in tutors can read other parents' listings.


## One-time migration of ALL previously registered accounts

If older accounts are stored only in the private `users`, `tutors` or `parents` collections and have no matching `publicTutors` / `publicParents` directory document, run the included Admin SDK migration once. This is the reliable way to publish every existing account at once without making private collections readable to everyone.

1. In Firebase Console → Project settings → Service accounts, generate a private key for the Firebase Admin SDK. Keep it private.
2. Save the downloaded JSON in this project folder as `serviceAccountKey.json` (same folder as `migrate-existing-profiles.cjs`). Do not upload it to GitHub or send it to anyone.
3. Install Node.js if needed, then open a terminal in this project folder and run:
   `npm install`
4. Run:
   `npm run migrate:profiles`
5. After the script reports the number of migrated tutor and parent profiles, remove the service-account JSON from any shared/public copy of the project. Keep it stored securely.

The migration copies only safe directory fields. It does not publish emails, phone numbers, children's names, or exact street addresses. Existing parent records explicitly hidden with `isVisible:false` remain hidden. Never make the `users`, `parents` or `tutors` collections globally readable as a shortcut.


## FIX: Old tutor profiles not appearing in Find Tutors

The original EduHome tutor registration code saved records in `tutors/{uid}` only. The current Find Tutors page reads the safe directory collection `publicTutors/{uid}`. These collections are different, so old profiles will not appear until migrated.

This ZIP's updated `migrate-existing-profiles.cjs` now scans BOTH:
- `users/{uid}` where `role` is `tutor` (newer registration format)
- `tutors/{uid}` (the original registration format, including accounts with no `users/{uid}` document)

It also converts old `subjects` and `teachingMode` string values into arrays expected by the current tutor cards. It deliberately does not copy email, mobile, certificate URL, or full address into the public directory.

### Run the one-time tutor migration
1. In Firebase Console → Project settings → Service accounts, generate a Firebase Admin SDK private key.
2. Save that downloaded JSON beside `migrate-existing-profiles.cjs` as `serviceAccountKey.json`.
3. Open a terminal in this extracted project folder.
4. Run `npm install`.
5. Run `npm run migrate:profiles`.
6. Open Firebase Console → Firestore Database → Data → `publicTutors`. Confirm tutor documents have appeared.
7. Reload `tutors.html` using Live Server.

Never share or commit `serviceAccountKey.json`. The migration uses Admin SDK credentials and bypasses Firestore client rules, so keep the key private and delete it from any public/shared project copy after the migration. Do not make the private `tutors` collection publicly readable.


## Messaging permission fix (December 2026)
This package updates conversation creation rules: a signed-in parent can start a conversation with a tutor listed in `publicTutors`; a signed-in tutor can start one with a visible parent request in `publicParents`. The initiating account must still have its own `users/{uid}` document with the matching lowercase `role` (`parent` or `tutor`). Conversation and message reads remain restricted to the two participants. Publish this complete `firestore.rules` file in Firebase Console → Firestore Database → Rules.
