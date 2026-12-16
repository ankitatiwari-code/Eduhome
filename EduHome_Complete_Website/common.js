import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';

export const $ = id => document.getElementById(id);
export const val = id => String($(id)?.value ?? '').trim();
export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const showError = (id, message) => { const el=$(id); if(el){el.textContent=message;el.style.display='block';} };
export const hideMessage = id => { const el=$(id); if(el) el.style.display='none'; };
export const friendlyError = error => {
  const code=error?.code||'';
  if(code.includes('permission-denied')) return 'We could not complete that action right now. Please refresh and try again.';
  if(code.includes('email-already-in-use')) return 'This email already has an account. Please log in.';
  if(code.includes('weak-password')) return 'Use a password with at least 6 characters.';
  if(code.includes('invalid-credential')||code.includes('user-not-found')||code.includes('wrong-password')) return 'Email or password is incorrect.';
  if(code.includes('storage/unauthorized')) return 'Photo upload was blocked. Check Storage rules or continue without a photo.';
  return 'Something went wrong. Please check your connection and try again.';
};
export async function getUserProfile(user){const snap=await getDoc(doc(db,'users',user.uid));return snap.exists()?snap.data():null;}
export function requireUser(callback){return onAuthStateChanged(auth,async user=>{if(!user){location.replace('login.html');return;}try{const profile=await getUserProfile(user);if(!profile){await signOut(auth);location.replace('login.html?missingProfile=1');return;}callback(user,profile);}catch(e){console.error(e);}});}
export function setupNav(){const toggle=$('menuToggle'),links=$('navLinks');toggle?.addEventListener('click',()=>links?.classList.toggle('open'));onAuthStateChanged(auth,async user=>{const area=$('navActions');if(!area)return;if(!user){area.innerHTML='<a class="btn secondary" href="login.html">Log in</a><a class="btn" href="signup.html">Join free</a>';return;}let p=null;try{p=await getUserProfile(user);}catch(e){console.error(e);}area.innerHTML=`<a class="btn secondary" href="dashboard.html">My dashboard</a><button class="btn" id="navLogout">Log out</button>`; $('navLogout')?.addEventListener('click',async()=>{await signOut(auth);location.href='index.html';});});}
setupNav();
