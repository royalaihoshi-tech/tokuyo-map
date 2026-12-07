/* Manual waiting counts: separate staff-only Firestore overrides. Do not alter official data. */
(()=>{'use strict';
const cfg=window.TOKUYO_FIREBASE_CONFIG;
let auth=null,db=null,unsub=null,records=new Map(),subscribers=new Set(),allowed=false;
const collection='facilityWaitingOverrides';
const k=(id,code)=>`${id}_${code||510}`;
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function broadcast(){subscribers.forEach(fn=>{try{fn()}catch(e){console.warn(e)}})}
function canEdit(){const u=auth?.currentUser,expected=String(window.TOKUYO_SHARED_LOGIN_EMAIL||'').toLowerCase();let exp=0;try{exp=Number(localStorage.getItem('tokuyo_entry_verified_until_v1'))}catch(e){}return allowed&&!!u&&u.email?.toLowerCase()===expected&&exp>Date.now()&&exp<=Date.now()+86400000}
function read(f){return records.get(k(f.id,f.serviceCode))||null}
function apply(f){const r=read(f);return r&&Number.isInteger(r.wait)&&r.wait>=0?{...f,wait:r.wait,manualWaitUpdatedAt:r.updatedAt||null,manualWait:true}:f}
function showDate(v){if(!v)return '保存直後（時刻確認中）';let d=v.toDate?.()||new Date(v);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Tokyo'}).format(d):'確認中'}
function setup(){if(!cfg||!window.firebase)return;try{const app=firebase.apps.length?firebase.app():firebase.initializeApp(cfg);auth=app.auth();db=app.firestore();auth.onAuthStateChanged(async u=>{
 if(unsub){unsub();unsub=null}records=new Map();allowed=false;broadcast();
 if(!u||u.email?.toLowerCase()!==String(window.TOKUYO_SHARED_LOGIN_EMAIL||'').toLowerCase())return;
 try{const staff=await db.collection('staff').doc(u.uid).get();if(auth.currentUser?.uid!==u.uid)return;allowed=staff.exists&&staff.data().active===true;if(!allowed)return;
 unsub=db.collection(collection).onSnapshot(snap=>{records=new Map(snap.docs.map(d=>[d.id,d.data()]));broadcast()},err=>{console.warn('手動待機人数の読込が許可されていません。Firestoreルールを確認してください',err);records=new Map();broadcast()});
 }catch(e){console.warn('手動待機人数の認証に失敗',e)}
 });}catch(e){console.warn('手動待機人数の初期化に失敗',e)}}
async function set(f,wait){if(!canEdit())throw Error('スタッフログインの権限を確認してください');if(!Number.isSafeInteger(wait)||wait<0||wait>100000)throw Error('0～100000の整数を入力してください');const user=auth.currentUser;const ref=db.collection(collection).doc(k(f.id,f.serviceCode));await ref.set({wait,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:user.uid,updatedEmail:user.email||'',facilityName:f.name,serviceCode:Number(f.serviceCode||510)});}
async function clear(f){if(!canEdit())throw Error('スタッフログインの権限を確認してください');await db.collection(collection).doc(k(f.id,f.serviceCode)).delete()}
function mount(container,f){const host=container.querySelector('.manual-wait-host');if(!host)return;let open=false,editing=false;
 // Prevent buttons and form fields from bubbling clicks to the Leaflet map, which closes the popup.
 if(window.L?.DomEvent){L.DomEvent.disableClickPropagation(host);L.DomEvent.disableScrollPropagation(host)}
 for(const type of ['click','dblclick','mousedown','touchstart','pointerdown'])host.addEventListener(type,e=>e.stopPropagation());
 function paint(){const r=read(f);host.replaceChildren();
  const line=document.createElement('div');line.className='manual-wait-line';
  if(r){const label=document.createElement('span');label.textContent='手動更新日時：'+showDate(r.updatedAt)+' ／ '+r.wait+'人';line.append(label)}
  const edit=document.createElement('button');edit.type='button';edit.className='manual-wait-edit';edit.textContent=r?'✎ 待機人数を修正':'✎ 待機人数を手動入力';edit.disabled=!canEdit();edit.title=canEdit()?'':'スタッフログインが必要です';edit.onclick=e=>{e.stopPropagation();open=!open;paint()};line.append(edit);host.append(line);
  if(!open)return;
  const form=document.createElement('form');form.className='manual-wait-form';const label=document.createElement('label');label.textContent='施設に確認した待機人数（人）';const input=document.createElement('input');input.type='number';input.min='0';input.max='100000';input.step='1';input.required=true;input.value=r?String(r.wait):'';const actions=document.createElement('div');const save=document.createElement('button');save.type='submit';save.textContent='手動値を保存';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='キャンセル';cancel.onclick=e=>{e.stopPropagation();open=false;paint()};actions.append(save,cancel);
  if(r){const reset=document.createElement('button');reset.type='button';reset.textContent='手動設定を解除';reset.onclick=async e=>{e.stopPropagation();if(!confirm('手動の待機人数を解除し、自動収集値に戻しますか？'))return;try{reset.disabled=true;await clear(f);open=false;paint()}catch(e){status.textContent='解除に失敗：'+e.message;reset.disabled=false}};actions.append(reset)}
  const status=document.createElement('div');status.className='manual-wait-status';form.append(label,input,actions,status);host.append(form);
  form.onsubmit=async e=>{e.preventDefault();e.stopPropagation();if(editing)return;editing=true;save.disabled=true;status.textContent='共有データに保存中…';try{await set(f,Number(input.value));open=false;paint()}catch(err){status.textContent='保存に失敗：'+(err.message||err);save.disabled=false}finally{editing=false}};
 }
 paint();const off=onChange(()=>{if(container.isConnected)paint()});const offAuth=()=>{if(container.isConnected)paint()};document.addEventListener('tokuyo-auth-changed',offAuth);
 // remove observers on popup close to avoid persistent registrations
 const popup=container.closest('.leaflet-popup');const observer=new MutationObserver(()=>{if(!container.isConnected){off();document.removeEventListener('tokuyo-auth-changed',offAuth);observer.disconnect()}});if(popup?.parentNode)observer.observe(popup.parentNode,{childList:true});
}
function onChange(fn){subscribers.add(fn);return()=>subscribers.delete(fn)}
window.TokuyoManualWaiting={get:read,apply,onChange,mount,isEditable:canEdit};setup();
})();
