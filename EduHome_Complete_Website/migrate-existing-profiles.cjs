// One-time migration for EduHome tutor profiles from BOTH old and new schemas.
// Run this script from this folder with a Firebase Admin SDK service account.
// Keep serviceAccountKey.json private. Never upload it to GitHub or share it.
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

function toArray(value) {
  if (Array.isArray(value)) return value.map(x => String(x).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(/[,;|]/).map(x => x.trim()).filter(Boolean);
  return [];
}
function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function safeTutorProfile(uid, legacy = {}, user = {}) {
  const source = { ...legacy, ...user };
  const subjects = toArray(source.subjects);
  const modes = toArray(source.modes ?? source.teachingMode);
  const levels = toArray(source.levels ?? source.classes ?? source.classLevels);
  return {
    uid,
    role: 'tutor',
    name: source.name || source.fullName || source.tutorName || 'Tutor',
    city: source.city || '',
    area: source.area || '',
    qualification: source.qualification || source.education || '',
    specialization: source.specialization || '',
    experience: toNumber(source.experience ?? source.experienceYears),
    subjects,
    levels,
    modes,
    fee: toNumber(source.fee ?? source.fees),
    feeType: source.feeType || 'per month',
    bio: source.bio || source.about || source.description || '',
    demoVideo: source.demoVideo || source.videoURL || '',
    availableDays: source.availableDays || '',
    availableFrom: source.availableFrom || '',
    availableTo: source.availableTo || '',
    photoURL: source.photoURL || source.profilePhotoURL || '',
    profileStatus: 'Active',
    createdAt: source.createdAt || admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };
}

async function main() {
  const processed = new Set();
  let migrated = 0;

  // Newer accounts: users/{uid} with role=tutor, optionally enriched by tutors/{uid}.
  const usersSnap = await db.collection('users').get();
  for (const userDoc of usersSnap.docs) {
    const user = userDoc.data() || {};
    if (user.role !== 'tutor') continue;
    const oldSnap = await db.collection('tutors').doc(userDoc.id).get();
    const oldData = oldSnap.exists ? oldSnap.data() : {};
    const profile = safeTutorProfile(userDoc.id, oldData, user);
    await db.collection('publicTutors').doc(userDoc.id).set(profile, { merge: true });
    processed.add(userDoc.id);
    migrated++;
  }

  // Legacy accounts from the original tutor.js: these were saved ONLY in tutors/{uid}
  // and may not have a corresponding users/{uid} document.
  const legacyTutors = await db.collection('tutors').get();
  for (const tutorDoc of legacyTutors.docs) {
    if (processed.has(tutorDoc.id)) continue;
    const userSnap = await db.collection('users').doc(tutorDoc.id).get();
    const user = userSnap.exists ? userSnap.data() : {};
    const oldData = tutorDoc.data() || {};
    const profile = safeTutorProfile(tutorDoc.id, oldData, user);
    await db.collection('publicTutors').doc(tutorDoc.id).set(profile, { merge: true });
    migrated++;
  }

  console.log(`Tutor migration complete. Published/updated ${migrated} tutor profiles.`);
  console.log('Check Firestore → publicTutors. No private email, phone, certificate, or full address was copied.');
}

main().catch(error => {
  console.error('Tutor migration failed:', error);
  process.exitCode = 1;
});
