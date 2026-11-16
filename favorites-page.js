(()=>{'use strict';
const $=id=>document.getElementById(id),api=window.TokuyoFavorites;
const NOTE_KEY='tokuyo-favorites-personal-note-v1',SHARED_VIS_KEY='tokuyo-favorites-show-shared-v1',PERSONAL_VIS_KEY='tokuyo-favorites-show-personal-v1';
let live=new Map(),photoUrls=new Map(),memoBodies=new Map(),authReady=false,authAllowed=false,firestore=null,auth=null;
const rooms={unit:'ユニット型個室',private:'従来型個室',shared:'従来型多床室'};
function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value??'';if(cls)e.className=cls;return e}
function link(url,label){if(!/^https?:\/\//i.test(url||''))return null;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;return a}
function updateMemoVisibility(){document.body.classList.toggle('hide-shared',!$('show-shared').checked);document.body.classList.toggle('hide-personal',!$('show-personal').checked);try{localStorage.setItem(SHARED_VIS_KEY,$('show-shared').checked?'1':'0');localStorage.setItem(PERSONAL_VIS_KEY,$('show-personal').checked?'1':'0')}catch(e){}}
try{$('show-shared').checked=localStorage.getItem(SHARED_VIS_KEY)!=='0';$('show-personal').checked=localStorage.getItem(PERSONAL_VIS_KEY)!=='0';$('personal-note').value=localStorage.getItem(NOTE_KEY)||''}catch(e){}$('print-memo-text').textContent=$('personal-note').value;
$('show-shared').addEventListener('change',updateMemoVisibility);$('show-personal').addEventListener('change',updateMemoVisibility);updateMemoVisibility();
$('personal-note').addEventListener('input',()=>{$('print-memo-text').textContent=$('personal-note').value;try{localStorage.setItem(NOTE_KEY,$('personal-note').value);$('note-status').textContent='保存済み'}catch(e){$('note-status').textContent='保存に失敗しました。ブラウザの空き容量を確認してください。'}});
function clearAll(){const n=Object.keys(api.read()).length,hasNote=!!$('personal-note').value;if(!n&&!hasNote)return alert('解除するお気に入りはありません。');if(!confirm(n+'件のお気に入り登録と個人メモをすべて削除しますか？\nこの操作は元に戻せません。'))return;try{api.clear();localStorage.removeItem(NOTE_KEY);$('personal-note').value='';$('print-memo-text').textContent='';$('note-status').textContent='個人メモをクリアしました';render()}catch(e){alert('一括解除に失敗しました：'+e.message)}}
$('clear').addEventListener('click',clearAll);$('print').addEventListener('click',()=>{const el=$('personal-note');el.style.height='auto';el.style.height=Math.max(48,el.scrollHeight)+'px';window.print()});
window.addEventListener('afterprint',()=>{$('personal-note').style.height='' });
function render(){
 const entries=Object.values(api.read()).filter(x=>x&&x.id);const query=$('search').value.trim().toLocaleLowerCase();let items=entries.map(s=>({...s,...(live.get(api.idFor(s))||{}),savedAt:s.savedAt,website:s.website||live.get(api.idFor(s))?.website||''})).filter(x=>(x.name+' '+x.address).toLocaleLowerCase().includes(query));
 if($('sort').value==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'ja'));else if($('sort').value==='wait')items.sort((a,b)=>(a.wait==null?Infinity:Number(a.wait))-(b.wait==null?Infinity:Number(b.wait)));else items.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)));
 $('count').textContent=entries.length+'件登録';$('clear').disabled=!entries.length&&!$('personal-note').value;$('cards').replaceChildren();$('status').replaceChildren();if(!items.length){$('status').append(text('div',entries.length?'検索条件に一致する施設はありません。':'まだお気に入り登録された施設はありません。','empty'));return}
 for(const f of items){const c=document.createElement('article');c.className='card';
 const photo=photoUrls.get(api.idFor(f));
 if(photo){const wrap=document.createElement('div');wrap.className='facility-photo-wrap';const im=document.createElement('img');im.className='facility-photo';im.src=photo;im.alt=f.name+'の施設写真';im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.addEventListener('error',()=>wrap.remove(),{once:true});wrap.append(im);c.append(wrap)}
 c.append(text('h2',f.name),text('div',f.type||'特別養護老人ホーム','category'),text('span',f.wait==null?'待機人数：不明':'待機人数：'+f.wait+'人','wait'));
 const dl=document.createElement('dl');dl.className='fields';for(const [label,v] of [['住所',f.address||'—'],['電話',f.phone||'—'],['定員',Number(f.capacity)>0?f.capacity+'人':'未確認'],['居室',(f.roomTypes||[]).map(x=>rooms[x]||x).join('・')||'未確認'],['厚労省公表日',f.publishedAt||'未取得']]){dl.append(text('dt',label),text('dd',String(v)))}c.append(dl);
 const key=api.idFor(f).replace(':','_');const memo=document.createElement('section');memo.className='shared-note';memo.append(text('h3','共有メモ'));const body=text('div',memoBodies.has(key)?memoBodies.get(key):'読み込み中…','memo-body');body.dataset.key=key;memo.append(body);c.append(memo);
 const links=document.createElement('div');links.className='links';const a=link(f.website,'施設の公式サイト ↗');if(a)links.append(a);const m=document.createElement('a');m.href='./index.html';m.textContent='マップを開く';m.target='_blank';m.rel='noopener noreferrer';links.append(m);c.append(links);
 const remove=text('button','♥ お気に入り解除','remove');remove.type='button';remove.addEventListener('click',()=>{try{api.set(f,false);render()}catch(e){alert('解除できませんでした：'+e.message)}});c.append(remove);$('cards').append(c);
 }
}
$('search').addEventListener('input',render);$('sort').addEventListener('change',render);
$('personal-note').addEventListener('input',()=>{$('clear').disabled=!Object.keys(api.read()).length&&!$('personal-note').value});
window.addEventListener('storage',e=>{if(e.key===api.STORAGE_KEY)render();if(e.key===NOTE_KEY){$('personal-note').value=e.newValue||'';$('print-memo-text').textContent=$('personal-note').value}});window.addEventListener('tokuyo-favorites-changed',render);
render();
fetch('./facilities.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('施設データを取得できません');return r.json()}).then(d=>{live=new Map((d.facilities||[]).map(f=>[api.idFor(f),f]));render()}).catch(e=>console.info('登録時の施設情報を使用します',e.message));
// Optional curated image index; never blocks favorite cards or shared memo loading.
fetch('./facility-images.json',{cache:'force-cache'}).then(r=>r.ok?r.json():{}).then(data=>{
 const entries=data&&typeof data==='object'?(data.images||data):{};
 photoUrls=new Map(Object.entries(entries).filter(([key,url])=>/^\d{10}:\d+$/.test(key)&&typeof url==='string'&&/^(https:\/\/|\.\/images\/)/i.test(url)));
 if(photoUrls.size)render();
}).catch(e=>console.info('施設画像インデックスを読み込めませんでした（画像なしで表示）',e.message));
// Read-only shared memo viewer. The same Firestore document keys as the map are used.
async function initializeSharedMemos(){
 const out=$('auth-status');const cfg=window.TOKUYO_FIREBASE_CONFIG;
 if(!cfg?.projectId||!window.firebase){out.textContent='施設メモ：接続設定がありません';return}
 try{
 const app=firebase.apps.length?firebase.app():firebase.initializeApp(cfg);auth=app.auth();firestore=app.firestore();
 await new Promise(resolve=>{const unsubscribe=auth.onAuthStateChanged(()=>{unsubscribe();resolve()},()=>resolve())});
 const user=auth.currentUser,expected=String(window.TOKUYO_SHARED_LOGIN_EMAIL||'').toLowerCase();
 const grant=Number(localStorage.getItem('tokuyo_entry_verified_until_v1')||0);
 if(!user||!expected||user.email?.toLowerCase()!==expected||!(grant>Date.now()&&grant<=Date.now()+86400000)){
   out.textContent='施設の共有メモを表示するには、マップにログインしてください。';memoBodies=new Map();render();replaceLoadingWith('ログイン後に再表示');return;
 }
 const member=await firestore.collection('staff').doc(user.uid).get();
 if(!member.exists||member.data().active!==true){out.textContent='施設の共有メモの閲覧権限がありません';replaceLoadingWith('表示できません');return}
 authReady=true;authAllowed=true;out.textContent='';
 await loadMemoBodies();
 }catch(e){console.warn('お気に入り共有メモ読み込み失敗',e);out.textContent='共有メモを取得できません。マップでログイン状態を確認してください。';replaceLoadingWith('読み込み失敗')}
}
function replaceLoadingWith(value){document.querySelectorAll('.shared-note .memo-body').forEach(el=>{if(el.textContent==='読み込み中…')el.textContent=value})}
async function loadMemoBodies(){
 const entries=Object.values(api.read()).filter(x=>x&&x.id);
 const keys=[...new Set(entries.map(f=>api.idFor(f).replace(':','_')))];
 // Batch individually with limited concurrency, and never write to Firestore.
 const queue=keys.slice();const workers=Array.from({length:Math.min(4,queue.length)},async()=>{
  while(queue.length){const key=queue.shift();try{const snap=await firestore.collection('facilityMemos').doc(key).get();memoBodies.set(key,snap.exists?String(snap.data().body||''):'')}catch(e){memoBodies.set(key,'取得できませんでした')}}
 });await Promise.all(workers);render();
}
window.addEventListener('focus',()=>{if(authReady&&authAllowed)loadMemoBodies().catch(console.warn)});
window.addEventListener('storage',e=>{if(e.key===api.STORAGE_KEY&&authReady)loadMemoBodies().catch(console.warn)});
initializeSharedMemos();
})();
