/* Beyond: supersets.
   Exercises in the same superset share a group key (x.ss). They sit next to each other, get a coloured
   bar and a "Superset A" label, and the rest timer only starts after the last exercise in the group,
   so you go straight from one to the next. Saved on the workout and on routines.
   Loaded after health.js (which makes HA) and before app2.js. */
const SSC=['#7c5cff','#2bb673','#e0a100','#ff5d8f','#1fa2d6'];
/* letter and colour for each group, in the order groups appear */
function ssInfo(L){const m={};let k=0;L.forEach(x=>{if(x.ss&&!m[x.ss]){m[x.ss]={l:String.fromCharCode(65+k%26),c:SSC[k%SSC.length]};k++}});return m}
const ssTag=(L,x)=>{if(!x.ss)return '';const g=ssInfo(L)[x.ss];return g?`<span class="sstag" style="--ssc:${g.c}">Superset ${g.l}</span>`:''};
/* drop groups left with one exercise, and keep each group's exercises together */
function ssFix(L){const n={};L.forEach(x=>{if(x.ss)n[x.ss]=(n[x.ss]||0)+1});L.forEach(x=>{if(x.ss&&n[x.ss]<2)x.ss=''});
  const out=[],seen=new Set();L.forEach(x=>{if(!x.ss){out.push(x);return}if(seen.has(x.ss))return;seen.add(x.ss);out.push(...L.filter(y=>y.ss===x.ss))});
  L.splice(0,L.length,...out);return L}
/* no rest between exercises of a superset: only after the last one in the group */
function ssSkipRest(i){const L=live?.ex||[],x=L[i];return !!(x&&x.ss&&L[i+1]&&L[i+1].ss===x.ss)}
function ssMenu(i){const L=live.ex,x=L[i];const others=L.map((y,j)=>[y,j]).filter(([y,j])=>j!==i&&!(x.ss&&y.ss===x.ss));
  sheet(`<h2>Superset ${esc(x.n)} with…</h2><p class="mute">You’ll do one set of each, back to back, and rest after the last one.</p>
  <div class="menu">${others.map(([y,j])=>`<button data-act="ss-with" data-ei="${i}" data-j="${j}">${esc(y.n)}${y.ss?` <span class="mute">· ${esc(ssTag(L,y).replace(/<[^>]+>/g,''))}</span>`:''}</button>`).join('')||'<p class="mute">Add another exercise to this workout first.</p>'}</div>
  <button class="big" data-act="ss-add" data-ei="${i}">${IC.plus} Add a new exercise to superset</button>`)}
function ssJoin(i,j){const L=live.ex,a=L[i],b=L[j];const g=b.ss||a.ss||('s'+uid());
  if(a.ss&&b.ss&&a.ss!==b.ss){const old=a.ss;L.forEach(x=>{if(x.ss===old)x.ss=g})}
  a.ss=g;b.ss=g;ssFix(L)}
HA['ss-menu']=b=>{if(live)ssMenu(+b.dataset.ei)};
HA['ss-with']=b=>{if(!live)return;ssJoin(+b.dataset.ei,+b.dataset.j);closeSheet();renderLive();saveLive()};
HA['ss-leave']=b=>{if(!live)return;const L=live.ex,x=L[+b.dataset.ei];if(x){const g=x.ss;x.ss='';const rest=L.filter(y=>y.ss===g);if(rest.length){L.splice(L.indexOf(x),1);L.splice(L.indexOf(rest.at(-1))+1,0,x)}ssFix(L)}closeSheet();renderLive();saveLive()};
/* pick a new exercise; it's added to the workout and joined to this superset */
let ssPending=null;
HA['ss-add']=b=>{if(!live)return;ssPending=live.ex[+b.dataset.ei];pickExercises()};
function ssAfterAdd(added){const t=ssPending;ssPending=null;if(!t||!live||live.ex.indexOf(t)<0)return;
  added.forEach(x=>{const j=live.ex.indexOf(x);if(j>=0)ssJoin(live.ex.indexOf(t),j)})}
