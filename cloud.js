/* Beyond accounts and online sync (Firebase).
   - Sign in with email + password or Google.
   - Everything you log is saved on the phone first and uploaded when online (works offline).
   - Each person's data is private to them. The developer can view it only while
     "developer access" is switched on, and every user is shown whether it is on or off.
   If firebase-config.js is empty, none of this runs and the app saves on the phone only. */
(function(){
const CFG=window.BEYOND_FIREBASE||{};
const ADMIN=String(window.BEYOND_ADMIN_EMAIL||'').toLowerCase().trim();
const DEV=window.BEYOND_DEVELOPER_NAME||'the developer';
const ok=!!(CFG.apiKey&&CFG.projectId&&window.firebase&&firebase.initializeApp);
const C=window.BeyondCloud={configured:ok};
if(!ok)return;

firebase.initializeApp(CFG);
/* App Check: proves requests come from the real Beyond site, so copies and bots can't use this Firebase. Runs only once a site key is set in firebase-config.js. */
try{if(CFG.appCheckSiteKey&&firebase.appCheck)firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(CFG.appCheckSiteKey),true)}catch(e){}
const auth=firebase.auth(),db=firebase.firestore();
if(window.BEYOND_EMULATORS){auth.useEmulator('http://127.0.0.1:9099');db.useEmulator('127.0.0.1',8080)}
db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
let analytics=null;try{if(CFG.measurementId&&firebase.analytics)analytics=firebase.analytics()}catch(e){}
const logEv=(n,p)=>{try{analytics&&analytics.logEvent(n,p||{})}catch(e){}};
const TS=()=>firebase.firestore.FieldValue.serverTimestamp();

let user=null,unsub=null,unblk=null,lastStats='',statsT=0,booted=false,privacy={adminCanView:false,known:false};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const isAdmin=()=>!!(user&&ADMIN&&String(user.email||'').toLowerCase()===ADMIN);
const entries=uid=>db.collection('users').doc(uid).collection('entries');
const docId=id=>String(id).replace(/\//g,'|');
const clean=v=>JSON.parse(JSON.stringify(v));
const H=s=>esc(s);
const when=d=>{if(!d)return '—';const t=d.toDate?d.toDate():new Date(d);return isNaN(t)?'—':t.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})};
const online=()=>navigator.onLine!==false;

/* ---------- privacy status (public, so every user can see it) ---------- */
db.doc('config/privacy').onSnapshot(s=>{
  const d=s.exists?s.data():{};privacy={adminCanView:!!d.adminCanView,changedAt:d.changedAt||null,known:true};
  noticeCheck();refreshBoxes();
  const gp=document.querySelector('#acct-gate .ag-priv p');if(gp)gp.innerHTML=privLine();
},()=>{});
const privLine=()=>privacy.adminCanView
  ?`<b>Developer access is on.</b> ${H(DEV)}, who makes Beyond, can view what you log and your email to understand how the app is used and improve it.`
  :`<b>Developer access is off.</b> The app doesn't let anyone but you open what you log, including ${H(DEV)}, who makes Beyond. ${H(DEV)} can still see your name, email and how much you use Beyond (not what you log), to stop misuse.`;
function noticeCheck(){
  if(!user||!privacy.known)return;
  const k='beyond-privacy-seen-'+user.uid,now=privacy.adminCanView?'on':'off',was=lsGet(k);
  if(was===null){lsSet(k,now);return}
  if(was!==now&&$('sheet')&&$('sheet').hidden){lsSet(k,now);
    sheet(`<h2>Privacy update</h2><p>${privLine()}</p><p class="mute">You can read the full privacy note any time in Goals and settings → Account.</p><div class="btns"><button class="go" id="pv-ok">OK</button><button class="ghost" id="pv-read">Read privacy note</button></div>`,()=>{$('pv-ok').onclick=closeSheet;$('pv-read').onclick=privacyNote});
  }
}
function privacyNote(){
  sheet(`<h2>Privacy note</h2>
  <p class="lbl">Right now</p><p>${privLine()}</p>
  <p class="lbl">What Beyond saves online</p><p>What you log (workouts, food, water, sleep, weight, supplements, goals and settings), plus your email, name, when you signed up and last used the app, and a count of how many things of each kind you've logged. Your background photo stays on your phone only.</p>
  <p class="lbl">Where it's kept</p><p>On Google Firebase servers, linked to your account. It's also kept on your phone so the app works offline.</p>
  <p class="lbl">Who can see it</p><p>You. ${H(DEV)}, who makes Beyond, can always see basic account info: your name, email, when you joined and last used Beyond, and how many things of each kind you've logged (for example "12 workouts"), but not what they are. This is only used to spot misuse, such as fake accounts or someone reselling Beyond, and accounts used for misuse can be blocked.</p><p>What you log itself: ${H(DEV)} can view it only while developer access is on, as shown above, and uses it only to understand how Beyond is used and improve it. It isn't sold or shared with anyone else. If developer access is switched on or off, Beyond tells you the next time you open it. While it's off, the app blocks ${H(DEV)} from your data. To be fully open with you: as the owner of Beyond's Google Firebase account, ${H(DEV)} could still technically reach stored data through Google's own admin tools, and commits not to do that while developer access is off.</p>
  <p class="lbl">Usage stats</p><p>Beyond uses Google Analytics to count things like how many people open the app, which screens they use and what kind of phone they have. This doesn't include what you log.</p>
  <p class="lbl">Deleting your data</p><p>Goals and settings → Account → Delete account removes your account and everything you've logged from Beyond's servers.</p>
  <div class="btns"><button class="go" id="pn-ok">Done</button></div>`,()=>{$('pn-ok').onclick=closeSheet});
}
C.privacyNote=privacyNote;

/* ---------- sign-in screen ---------- */
const AUTH_ERR={
  'auth/invalid-email':'That email address doesn\'t look right.',
  'auth/missing-password':'Type your password.',
  'auth/weak-password':'Use a password with at least 6 characters.',
  'auth/email-already-in-use':'There\'s already an account with this email. Sign in instead.',
  'auth/invalid-credential':'Wrong email or password.',
  'auth/wrong-password':'Wrong email or password.',
  'auth/user-not-found':'No account with this email. Create one instead.',
  'auth/too-many-requests':'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed':'No internet connection. Connect and try again.',
  'auth/popup-closed-by-user':'Google sign-in was closed before it finished.',
  'auth/unauthorized-domain':'Google sign-in isn\'t allowed on this web address yet. Add it in Firebase → Authentication → Settings → Authorized domains.',
  'auth/operation-not-allowed':'This sign-in method is turned off in Firebase → Authentication.'
};
const errText=e=>AUTH_ERR[e&&e.code]||((e&&e.message)||'Something went wrong. Try again.').replace(/^Firebase:\s*/,'');
let gateMode='in';
function gate(msg){
  let g=$('acct-gate');
  if(!g){g=document.createElement('div');g.id='acct-gate';document.body.appendChild(g)}
  const up=gateMode==='up';
  g.innerHTML=`<div class="ag-in">
    <h1>Beyond</h1><p class="sub">${up?'Create your account. What you log is saved online, so it\'s safe if you change phones.':'Sign in to see your workouts, food and sleep on any phone.'}</p>
    <button class="ghost wide ag-google" id="ag-google" type="button"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>Continue with Google</button>
    <p class="ag-or mute">or with email</p>
    <form id="ag-form" class="ag-form">
      ${up?'<label>Your name<input id="ag-name" autocomplete="name" placeholder="e.g. Ojasvi"></label>':''}
      <label>Email<input id="ag-email" type="email" autocomplete="email" inputmode="email" required></label>
      <label>Password<input id="ag-pass" type="password" autocomplete="${up?'new-password':'current-password'}" ${up?'minlength="6"':''} required></label>
      <p class="ag-msg" id="ag-msg" role="alert">${msg?H(msg):''}</p>
      <button class="go wide" id="ag-go">${up?'Create account':'Sign in'}</button>
    </form>
    ${up?'':'<button class="linkb" id="ag-forgot" type="button">Forgot password?</button>'}
    <p class="ag-switch">${up?'Already have an account?':'New to Beyond?'} <button class="linkb" id="ag-mode" type="button">${up?'Sign in':'Create an account'}</button></p>
    <div class="ag-priv"><p>${privacy.known?privLine():'Checking privacy status…'}</p><button class="linkb" id="ag-pn" type="button">Read the privacy note</button></div>
    <button class="linkb mute" id="ag-guest" type="button">Use without an account (saved on this phone only)</button>
  </div>`;
  g.hidden=false;document.body.classList.add('lock');
  const say=t=>{$('ag-msg').textContent=t};
  const busy=b=>{['ag-go','ag-google'].forEach(i=>{const x=$(i);if(x)x.disabled=b})};
  $('ag-mode').onclick=()=>{gateMode=up?'in':'up';gate()};
  $('ag-pn').onclick=privacyNote;
  $('ag-guest').onclick=()=>{lsSet('beyond-guest','1');hideGate();startGuest()};
  if($('ag-forgot'))$('ag-forgot').onclick=async()=>{
    const em=$('ag-email').value.trim();if(!em){say('Type your email above, then tap "Forgot password?" again.');return}
    try{await auth.sendPasswordResetEmail(em);say('Check your email for a link to set a new password (look in spam too).')}catch(e){say(errText(e))}};
  $('ag-google').onclick=async()=>{
    busy(true);say('');const p=new firebase.auth.GoogleAuthProvider();
    try{const r=await auth.signInWithPopup(p);logEv(r.additionalUserInfo&&r.additionalUserInfo.isNewUser?'sign_up':'login',{method:'google'})}
    catch(e){
      if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/cancelled-popup-request'].includes(e.code)){try{await auth.signInWithRedirect(p);return}catch(e2){say(errText(e2))}}
      else say(errText(e));
    }
    busy(false)};
  $('ag-form').onsubmit=async e=>{
    e.preventDefault();busy(true);say('');
    const em=$('ag-email').value.trim(),pw=$('ag-pass').value;
    try{
      if(up){
        const r=await auth.createUserWithEmailAndPassword(em,pw);
        const nm=($('ag-name')&&$('ag-name').value.trim())||'';
        if(nm)await r.user.updateProfile({displayName:nm});
        r.user.sendEmailVerification().catch(()=>{});logEv('sign_up',{method:'email'});
        saveProfile(r.user,true);
      }else{await auth.signInWithEmailAndPassword(em,pw);logEv('login',{method:'email'})}
    }catch(err){say(errText(err));busy(false)}
  };
}
function hideGate(){const g=$('acct-gate');if(g){g.hidden=true;g.innerHTML=''}if($('sheet').hidden&&$('live').hidden)document.body.classList.remove('lock')}
C.showGate=()=>{closeSheet();gateMode='in';gate()};

/* ---------- running the app with or without an account ---------- */
function startGuest(){
  local.load();store=local;status('Saved on this phone only. Sign in from Goals and settings → Account to keep it safe online.');restoreLive();render();
}
function saveProfile(u,isNew){
  const p={email:u.email||'',name:u.displayName||'',provider:(u.providerData[0]&&u.providerData[0].providerId)||'password',
    createdAt:u.metadata&&u.metadata.creationTime?new Date(u.metadata.creationTime):TS(),lastSeen:TS()};
  db.collection('users').doc(u.uid).set(p,{merge:true}).catch(()=>{});
}
function startUser(u){
  if(unsub){unsub();unsub=null}
  if(unblk){unblk();unblk=null}
  user=u;lsSet('beyond-guest',null);lastStats='';
  unblk=db.doc('blocked/'+u.uid).onSnapshot(b=>{if(b.exists)showBlocked()},()=>{});
  E=new Map();restored=false;live=null;
  const col=entries(u.uid);
  store={
    async put(id,o,q){const v={...o,id};E.set(id,v);q||render();col.doc(docId(id)).set(clean(v)).catch(()=>status('Could not save to your account. It\'ll try again when you reopen Beyond.'))},
    async del(id,q){E.delete(id);q||render();col.doc(docId(id)).delete().catch(()=>status('Could not delete from your account. Try again later.'))}
  };
  status(online()?'Loading your data…':'Offline. Showing what\'s saved on this phone.');
  let first=true;
  unsub=col.onSnapshot({includeMetadataChanges:true},s=>{
    E=new Map(s.docs.map(d=>{const v=d.data();const id=v.id||d.id;return [id,{...v,id}]}));
    restoreLive();render();
    const pend=s.metadata.hasPendingWrites;
    status(!online()?'Offline. Changes will upload when you\'re back online.':pend?'Saving…':'');
    if(!s.metadata.fromCache&&!pend){clearTimeout(statsT);statsT=setTimeout(pushStats,3000)}
    if(first&&!s.metadata.fromCache){first=false;offerLocal()}
    else if(first&&!online()){first=false}
  },e=>status('Could not load your data. Check your connection and reopen Beyond.'));
  saveProfile(u);noticeCheck();refreshBoxes();
}
/* How much this person uses Beyond (counts only, never what they logged), for the admin list. */
function pushStats(){
  if(!user)return;const by={};E.forEach(e=>{if(!e||e.sample)return;const t=e.type||'other';by[t]=(by[t]||0)+1});
  const k=JSON.stringify(by);if(k===lastStats)return;lastStats=k;
  const total=Object.values(by).reduce((a,b)=>a+b,0);
  db.collection('users').doc(user.uid).set({stats:{total,byType:by,updatedAt:TS()}},{merge:true}).catch(()=>{});
}
function showBlocked(){
  if(unsub){unsub();unsub=null}
  let g=$('acct-gate');if(!g){g=document.createElement('div');g.id='acct-gate';document.body.appendChild(g)}
  g.innerHTML=`<div class="ag-in"><h1>Beyond</h1><p class="sub">This account has been blocked by ${H(DEV)}, who makes Beyond, so it can't save or load anything.</p><p class="mute">If you think this is a mistake, contact ${H(DEV)}.</p><button class="go wide" id="bk-out" type="button">Sign out</button></div>`;
  g.hidden=false;document.body.classList.add('lock');$('bk-out').onclick=signOut;
}
addEventListener('online',()=>{if(user)status('')});
addEventListener('offline',()=>{if(user)status('Offline. Changes will upload when you\'re back online.')});

/* Data logged on this phone before signing in: offer to add it to the account, once.
   It's only ever offered to the first account that accepts it, so a friend signing in
   on your phone can't take your data. */
function offerLocal(){
  if(!user)return;
  let a=[];try{a=JSON.parse(lsGet(LKEY)||'[]')}catch(e){}
  a=a.filter(e=>e&&e.id&&!e.sample);
  const owner=lsGet('beyond-local-owner'),askedK='beyond-local-asked-'+user.uid;
  if(!a.length||owner||lsGet(askedK))return;
  const add=a.filter(e=>!E.has(e.id));if(!add.length){lsSet('beyond-local-owner',user.uid);return}
  sheet(`<h2>Add this phone's data to your account?</h2><p>Found ${add.length} thing${add.length>1?'s':''} you logged on this phone before signing in. Add ${add.length>1?'them':'it'} to <b>${H(user.email||'your account')}</b>?</p><p class="mute">Only say yes if this is your data. The copy on this phone isn't deleted.</p><div class="btns"><button class="go" id="ol-yes">Add to my account</button><button class="ghost" id="ol-no">Not now</button></div>`,()=>{
    $('ol-no').onclick=()=>{lsSet(askedK,'1');closeSheet()};
    $('ol-yes').onclick=async()=>{
      $('ol-yes').disabled=true;const col=entries(user.uid);
      for(let i=0;i<add.length;i+=400){const b=db.batch();add.slice(i,i+400).forEach(e=>b.set(col.doc(docId(e.id)),clean(e)));b.commit().catch(()=>{})}
      lsSet('beyond-local-owner',user.uid);closeSheet();status('Adding your data… It finishes uploading in the background.');logEv('import_local',{count:add.length});
    };
  });
}

C.boot=function(){
  if(booted)return;booted=true;
  status('');
  auth.getRedirectResult().then(r=>{if(r&&r.user)logEv(r.additionalUserInfo&&r.additionalUserInfo.isNewUser?'sign_up':'login',{method:'google'})}).catch(e=>{if(!user)gate(errText(e))});
  auth.onAuthStateChanged(u=>{
    if(u){hideGate();startUser(u)}
    else{if(unsub){unsub();unsub=null}user=null;
      if(lsGet('beyond-guest')==='1')startGuest();else{E=new Map();store=null;render();gateMode='in';gate()}}
  });
};

/* ---------- Account box in Goals and settings ---------- */
function boxHTML(){
  if(!user)return `<p class="lbl">Account</p><div class="card acct"><p>You're using Beyond without an account, so everything is saved on this phone only. If you lose the phone or delete the app, it's gone.</p><div class="btns"><button type="button" class="go" data-cloud="signin">Sign in or create account</button><button type="button" class="ghost" data-cloud="privacy">Privacy note</button></div></div>`;
  const pw=user.providerData.some(p=>p.providerId==='password');
  return `<p class="lbl">Account</p><div class="card acct">
    <p><b>${H(user.displayName||user.email)}</b>${user.displayName?`<br><span class="mute">${H(user.email)}</span>`:''}</p>
    <p class="mute">Everything you log is saved to this account and works offline too.</p>
    ${pw&&!user.emailVerified?`<p class="note">Your email isn't verified yet. <button type="button" class="linkb" data-cloud="verify">Send the link again</button></p>`:''}
    <p class="note acct-priv">${privLine()}</p>
    <div class="btns"><button type="button" class="ghost" data-cloud="privacy">Privacy note</button><button type="button" class="ghost" data-cloud="signout">Sign out</button></div>
    ${isAdmin()?'<div class="btns"><button type="button" class="go" data-cloud="admin">Admin: users and data</button></div>':''}
    <button type="button" class="linkb danger" data-cloud="delete">Delete account and all my data</button>
  </div>`;
}
const boxes=new Set();
function refreshBoxes(){boxes.forEach(el=>{if(!document.body.contains(el)){boxes.delete(el);return}el.innerHTML=boxHTML()})}
C.mountSettings=function(el){if(!el)return;boxes.add(el);el.innerHTML=boxHTML();el.onclick=e=>{const b=e.target.closest('[data-cloud]');if(!b)return;act(b.dataset.cloud,b)}};
async function act(a,b){
  if(a==='signin')return C.showGate();
  if(a==='privacy')return privacyNote();
  if(a==='verify'){b.disabled=true;try{await user.sendEmailVerification();b.textContent='Sent. Check your email.'}catch(e){b.textContent=errText(e)}return}
  if(a==='signout'){if(await ask('Sign out of Beyond?','Sign out'))signOut();return}
  if(a==='delete')return deleteAccount();
  if(a==='admin')return adminHome();
}
async function signOut(){
  if(unsub){unsub();unsub=null}
  try{await auth.signOut()}catch(e){}
  try{await db.terminate();await db.clearPersistence()}catch(e){}
  location.reload();
}
async function deleteAccount(){
  if(!user)return;
  const last=new Date(user.metadata.lastSignInTime||0).getTime();
  if(Date.now()-last>4*60000){
    sheet(`<h2>Sign in again first</h2><p>For your safety, deleting your account needs a fresh sign-in. Sign out, sign back in, then come back here and tap Delete account within a few minutes.</p><div class="btns"><button class="go" id="da-out">Sign out now</button><button class="ghost" id="da-no">Cancel</button></div>`,()=>{$('da-out').onclick=signOut;$('da-no').onclick=closeSheet});return;
  }
  if(!await ask('Delete your account and everything you\'ve logged? This can\'t be undone.','Delete everything'))return;
  status('Deleting your account…');
  try{
    const uid=user.uid,col=entries(uid),s=await col.get();
    for(let i=0;i<s.docs.length;i+=400){const b=db.batch();s.docs.slice(i,i+400).forEach(d=>b.delete(d.ref));await b.commit()}
    await db.collection('users').doc(uid).delete();
    await user.delete();
    lsSet('beyond-local-owner',null);logEv('delete_account');
    try{await db.terminate();await db.clearPersistence()}catch(e){}
    location.reload();
  }catch(e){status('Could not delete your account: '+errText(e))}
}

/* ---------- Admin (only for BEYOND_ADMIN_EMAIL) ----------
   Always: the list of users with their basic info and how much they log (counts only), and Block/Unblock.
   Only while developer access is on: what each user has logged, and downloads. */
function download(name,obj){
  const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
}
const TYPE_NAME={workout:'workouts',meal:'food entries',water:'water entries',sleep:'sleep entries',weight:'weigh-ins',steps:'step entries',cardio:'cardio sessions',supplog:'supplement doses',supplist:'supplements',mind:'mind check-ins',vital:'health readings',routine:'routines',customex:'custom exercises',weekplan:'week plans',goals:'goals',active:'live workouts',other:'other'};
const typeRows=by=>Object.entries(by||{}).sort((a,b)=>b[1]-a[1]);
const typeLine=(by,n)=>typeRows(by).filter(([t])=>!['goals','active','supplist','weekplan'].includes(t)).slice(0,n||3).map(([t,c])=>c+' '+H(TYPE_NAME[t]||t)).join(' · ');
const fmtUser=r=>({...r,createdAt:when(r.createdAt),lastSeen:when(r.lastSeen),stats:r.stats?{total:r.stats.total,byType:r.stats.byType}:null});
async function setViewing(on){
  await db.doc('config/privacy').set({adminCanView:on,changedAt:TS()});
}
async function setBlocked(r,block){
  if(!r||r.uid===user.uid)return false;
  const who=r.name||r.email||'this user';
  if(!await ask(block?`Block ${who}? They won't be able to save or load anything in Beyond until you unblock them. Their data isn't deleted.`:`Unblock ${who}? They'll be able to use Beyond again.`,block?'Block':'Unblock'))return false;
  try{block?await db.doc('blocked/'+r.uid).set({at:TS(),email:r.email||''}):await db.doc('blocked/'+r.uid).delete();logEv(block?'admin_block':'admin_unblock');return true}
  catch(e){status('Could not change it: '+errText(e));return false}
}
async function adminLoad(){
  const [us,bl]=await Promise.all([db.collection('users').get({source:'server'}),db.collection('blocked').get({source:'server'})]);
  const blocked=new Set(bl.docs.map(d=>d.id));
  return us.docs.map(d=>({uid:d.id,...d.data(),blocked:blocked.has(d.id)})).sort((a,b)=>((b.lastSeen&&b.lastSeen.seconds)||0)-((a.lastSeen&&a.lastSeen.seconds)||0));
}
async function adminHome(){
  if(!isAdmin())return;
  const on=privacy.adminCanView;
  sheet(`<h2>Admin</h2>
    <div class="card acct"><p><b>Developer access: ${on?'On':'Off'}</b></p>
    <p class="mute">${on?'You can open what every user has logged. Every user is told this in the app.':'You can see who uses Beyond and how much, but not what they log. Users are told it\'s off. (The Firebase console can still show it, so don\'t open user data there while this is off.)'}</p>
    <div class="btns"><button class="${on?'ghost':'go'}" id="ad-tog">${on?'Turn off (make logs private)':'Turn on'}</button></div>
    <p class="note">Users see a "Privacy update" message the next time they open Beyond after you change this.</p></div>
    <div id="ad-body"><p class="mute">Loading users…</p></div>
    <div class="btns"><button class="ghost" id="ad-close">Close</button></div>`,async()=>{
    $('ad-close').onclick=closeSheet;
    $('ad-tog').onclick=async()=>{
      const next=!on;
      if(!await ask(next?'Turn on developer access? Every user will be told you can view what they log.':'Turn off developer access? You won\'t be able to open anyone else\'s logs until you turn it back on.',next?'Turn on':'Turn off'))return adminHome();
      try{await setViewing(next);privacy.adminCanView=next;logEv('admin_access',{on:next})}catch(e){status('Could not change it: '+errText(e))}
      adminHome();
    };
    try{
      const rows=await adminLoad();
      const wk=Date.now()/1000-7*86400,active=rows.filter(r=>r.lastSeen&&r.lastSeen.seconds>wk).length,nb=rows.filter(r=>r.blocked).length;
      $('ad-body').innerHTML=`<div class="stats"><div class="card"><p class="mute">Users</p><h2>${rows.length}</h2></div><div class="card"><p class="mute">Active this week</p><h2>${active}</h2></div>${nb?`<div class="card"><p class="mute">Blocked</p><h2>${nb}</h2></div>`:''}</div>
        <div class="btns"><button class="ghost" id="ad-list">Download user list</button>${on?'<button class="go" id="ad-all">Download everyone\'s data</button>':''}</div>
        <p class="lbl">Users</p>${rows.map(r=>`<div class="card row"><div><b>${H(r.name||r.email||r.uid)}</b>${r.blocked?' <span class="danger">Blocked</span>':''}${r.uid===user.uid?' <span class="mute">(you)</span>':''}<br><span class="mute">${H(r.email||'')}</span><br><span class="note">Joined ${when(r.createdAt)} · Last used ${when(r.lastSeen)}</span><br><span class="note">${r.stats&&r.stats.total?`${r.stats.total} things logged${typeLine(r.stats.byType)?': '+typeLine(r.stats.byType):''}`:'Nothing logged yet'}</span></div><button class="ghost" data-uid="${H(r.uid)}">Open</button></div>`).join('')||'<p class="mute">No users yet.</p>'}`;
      $('ad-body').onclick=e=>{const b=e.target.closest('[data-uid]');if(b)adminUser(rows.find(r=>r.uid===b.dataset.uid))};
      $('ad-list').onclick=()=>download('beyond-users-'+today()+'.json',{exported:new Date().toISOString(),users:rows.map(fmtUser)});
      if($('ad-all'))$('ad-all').onclick=async()=>{
        $('ad-all').disabled=true;$('ad-all').textContent='Collecting…';
        try{const out=[];for(const r of rows){const s=await entries(r.uid).get({source:'server'});out.push({user:fmtUser(r),entries:s.docs.map(d=>d.data())})}
          download('beyond-all-users-'+today()+'.json',{exported:new Date().toISOString(),users:out})}
        catch(e){status('Could not collect everyone\'s data: '+errText(e))}
        $('ad-all').disabled=false;$('ad-all').textContent='Download everyone\'s data';
      };
    }catch(e){$('ad-body').innerHTML=`<p class="danger">Could not load users: ${H(errText(e))}</p><p class="mute">Check that the security rules from firestore.rules are published and the admin email in them is yours.</p>`}
  });
}
async function adminUser(r){
  if(!r)return;
  const on=privacy.adminCanView,me=r.uid===user.uid;
  sheet(`<h2>${H(r.name||r.email)}</h2><p class="mute">${H(r.email||'')} · joined ${when(r.createdAt)} · last used ${when(r.lastSeen)}${r.provider?' · signs in with '+H(r.provider==='google.com'?'Google':'email'):''}</p>
    ${r.blocked?'<p class="danger"><b>Blocked.</b> This person can\'t save or load anything.</p>':''}
    <div class="card"><p><b>${(r.stats&&r.stats.total)||0}</b> things logged</p>${typeRows(r.stats&&r.stats.byType).map(([t,n])=>`<div class="row"><span>${H(TYPE_NAME[t]||t)}</span><b>${n}</b></div>`).join('')}</div>
    <div id="au-body">${on?'<p class="mute">Loading…</p>':'<p class="note">Turn on developer access to open what they\'ve logged.</p>'}</div>
    <div class="btns">${me?'':`<button class="${r.blocked?'go':'ghost'}" id="au-block">${r.blocked?'Unblock':'Block this user'}</button>`}<button class="ghost" id="au-back">Back</button></div>`,async()=>{
    $('au-back').onclick=adminHome;
    if($('au-block'))$('au-block').onclick=async()=>{if(await setBlocked(r,!r.blocked)){r.blocked=!r.blocked}adminUser(r)};
    if(!on)return;
    try{
      const s=await entries(r.uid).get({source:'server'}),list=s.docs.map(d=>d.data());
      const g=list.find(e=>e.id==='goals');
      $('au-body').innerHTML=`${g?`<div class="card"><p class="lbl">Goals</p><p class="mute">${['kcal','protein','water','sleep','steps'].filter(k=>g[k]!=null).map(k=>H(k)+': '+H(g[k])).join(' · ')}</p></div>`:''}
        <div class="btns"><button class="go" id="au-dl">Download this user's data</button></div>`;
      $('au-dl').onclick=()=>download('beyond-'+String(r.email||r.uid).replace(/[^a-z0-9]+/gi,'-')+'-'+today()+'.json',{user:fmtUser(r),entries:list});
    }catch(e){$('au-body').innerHTML=`<p class="danger">${H(errText(e))}</p>`}
  });
}
})();
