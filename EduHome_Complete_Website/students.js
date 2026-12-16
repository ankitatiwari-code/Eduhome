import {auth,db} from './firebase-config.js';
import {collection,getDocs,query,where,doc,getDoc} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js';
import {$,esc} from './common.js';
import {syncMyDirectoryProfile} from './directory-sync.js';
let requests=[];const root=$('studentContainer');const ids=['studentSearch','studentClass','studentSubject'];
function render(){const term=($('studentSearch')?.value||'').trim().toLowerCase(),cls=$('studentClass')?.value||'',sub=$('studentSubject')?.value||'';
const rows=requests.filter(r=>(!term||`${r.name||''} ${r.city||''} ${r.area||''} ${r.childClass||''} ${(r.subjects||[]).join(' ')} ${r.requirements||''}`.toLowerCase().includes(term))&&(!cls||r.childClass===cls)&&(!sub||(r.subjects||[]).includes(sub)||(r.subjects||[]).includes('All subjects')));
root.innerHTML=rows.length?rows.map(r=>`<article class="tutor-card"><div class="tutor-body">
    
   <div style="display:flex;align-items:center;gap:12px;margin-bottom:15px">

  <img
    src="${esc(r.photoURL || 'default-avatar.png')}"
    onerror="this.src='default-avatar.png'"
    style="width:60px;height:60px;border-radius:50%;object-fit:cover">

  <div>
    <span class="eyebrow">PARENT LEARNING REQUEST</span>
    <h3>${esc(r.name || 'Parent')}</h3>
  </div>

</div>
    
    ${esc(r.name||'Parent')}</h3><div class="muted">📍 ${esc([r.area,r.city].filter(Boolean).join(', ')||'Location not shared')}</div><div class="tag-row">${(r.subjects||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div><p><strong>Class:</strong> ${esc(r.childClass||'Not specified')}</p><p><strong>Mode:</strong> ${esc((r.tuitionMode||[]).join(', ')||'Flexible')}</p><p><strong>Preferred schedule:</strong> ${esc([r.preferredDays,r.preferredTime].filter(Boolean).join(' · ')||'To be discussed')}</p><p class="muted">${esc(r.requirements||'No extra details provided.')}</p><div class="tutor-actions"><button class="btn" data-contact="${esc(r.uid)}">Message parent</button></div></div></article>`).join(''):'<div class="empty"><h3>No shared learning requests found</h3><p>Try another keyword, locality, class or subject. Parents can hide their learning request from their dashboard.</p></div>';
root.querySelectorAll('[data-contact]').forEach(b=>b.addEventListener('click',()=>location.href=`inbox.html?parent=${encodeURIComponent(b.dataset.contact)}`));}
onAuthStateChanged(auth,async user=>{if(!user){location.replace('login.html');return;}try{const me=await getDoc(doc(db,'users',user.uid));if(!me.exists()||me.data().role!=='tutor'){root.innerHTML='<div class="empty">This directory is available to tutor accounts.</div>';return;}await syncMyDirectoryProfile(user.uid);const snap=await getDocs(query(collection(db,'publicParents'),where('isVisible','==',true)));requests=snap.docs.map(d=>({uid:d.id,...d.data()}));render();}catch(e){console.error('Student search failed:',e);root.innerHTML='<div class="empty">Learning requests are temporarily unavailable. Please refresh and try again.</div>';}});ids.forEach(id=>$(id)?.addEventListener('input',render));$('clearStudentFilters')?.addEventListener('click',()=>{ids.forEach(id=>{if($(id))$(id).value='';});render();});
