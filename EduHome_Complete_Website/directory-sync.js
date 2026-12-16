import {db} from './firebase-config.js';
import {doc,getDoc,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined && obj[k] !== null).map(k => [k, obj[k]]));
const toArray = value => Array.isArray(value) ? value : (typeof value === 'string' ? value.split(/[,;|]/).map(x=>x.trim()).filter(Boolean) : []);
const tutorKeys = ['name','city','area','qualification','specialization','experience','subjects','levels','modes','fee','feeType','bio','demoVideo','availableDays','availableFrom','availableTo','photoURL','profileStatus'];
const parentKeys = [
  'name','photoURL','city','area','childClass',
  'subjects','tuitionMode','requirements',
  'preferredDays','preferredTime'
];
export async function syncMyDirectoryProfile(uid) {
  const userSnap = await getDoc(doc(db,'users',uid));
  if (!userSnap.exists()) return;
  const user = userSnap.data();
  if (user.role === 'tutor') {
    const oldSnap = await getDoc(doc(db,'tutors',uid));
    const source = {...(oldSnap.exists()?oldSnap.data():{}), ...user};
    const publicData = {...pick(source,tutorKeys), uid, role:'tutor',
      subjects:toArray(source.subjects), levels:toArray(source.levels),
      modes:toArray(source.modes || source.teachingMode),
      experience:Number(source.experience || 0), fee:Number(source.fee || 0),
      demoVideo:source.demoVideo || source.videoURL || '',
      profileStatus:'Active', updatedAt:serverTimestamp()};
    await setDoc(doc(db,'publicTutors',uid), publicData, {merge:true});
  } else if (user.role === 'parent') {
    const publicRef = doc(db,'publicParents',uid);
    const existingPublic = await getDoc(publicRef);
    if (existingPublic.exists()) return; // preserve the parent's hide/show choice
    const oldSnap = await getDoc(doc(db,'parents',uid));
    const source = {...(oldSnap.exists()?oldSnap.data():{}), ...user};
    const publicData = {...pick(source,parentKeys), uid, role:'parent', isVisible:true, updatedAt:serverTimestamp()};
    await setDoc(publicRef, publicData, {merge:true});
  }
}
