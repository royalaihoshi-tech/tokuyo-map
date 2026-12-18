/* ケアハウス追加マップ — 独立レイヤー、特養データは変更しない */
(()=>{'use strict';
const sourceLink='https://www.pref.chiba.lg.jp/koufuku/fukushishisetsu/keihi.html';
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=document.createElement('style');css.textContent=`.carehouse-map-icon{display:block;width:23px;height:42px;filter:drop-shadow(0 2px 2px #466d1266)}.carehouse-map-icon svg{display:block;width:23px;height:42px;overflow:visible}.carehouse-map-label{position:absolute;top:44px;left:11.5px;transform:translateX(-50%);width:max-content;max-width:210px;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 7px;border-radius:6px;border:2px solid #9bcc39;background:#f6ffe4;color:#314b19;font-size:12px;font-weight:700;line-height:1.35;box-shadow:0 2px 7px #1b3c2826;pointer-events:none;z-index:1}.carehouse-popup .carehouse-geocode-warning{font-size:11px;color:#945b13;background:#fff6e3;border:1px solid #f1dda8;padding:6px;border-radius:5px}.carehouse-popup .carehouse-kind{color:#087b85;font-weight:800;font-size:12px}.carehouse-popup h3{margin:6px 0 10px;font-size:17px;color:#24564d}.carehouse-popup p{margin:6px 0;line-height:1.55}.carehouse-popup .carehouse-links{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.carehouse-popup .carehouse-links a{border:1px solid #b6dce0;background:#eefaf9;padding:7px 9px;border-radius:7px;color:#075e67;text-decoration:none;font-weight:700;font-size:12px}.carehouse-popup .carehouse-link-editor{display:flex;align-items:center;gap:6px;max-width:100%}.carehouse-popup .carehouse-link-editor input{min-width:0;flex:1}.carehouse-popup .carehouse-link-editor button{font-size:12px;padding:6px}.carehouse-popup .carehouse-favorite{border:1px solid #e4b6c5;border-radius:6px;background:#fff;padding:4px 8px;cursor:pointer;color:#9a5b64}.carehouse-popup .carehouse-favorite.is-favorite{color:#e37d19;background:#fff7e9}.filter-toolbar button.carehouse-toggle{white-space:nowrap;flex:0 0 auto;border:1px solid #74afb0;color:#076f78;background:#fff;font-size:11px;padding:5px 9px;font-weight:800}.filter-toolbar button.carehouse-toggle.is-active{border-color:#008d98;background:#008d98;color:#fff}`;document.head.append(css);
let careData=[];
const layer=L.layerGroup();
// 起動時・再ログイン時は、以前の表示設定にかかわらずケアハウスを非表示にする。
// ON/OFFは現在開いているページ内だけで有効。
let careVisible=false;
// 確認済みの施設地点と施設案内を専用一覧からも開けるようにする。
const careDirectoryLink=document.createElement('a');careDirectoryLink.href='./carehouses-directory.html';careDirectoryLink.target='_blank';careDirectoryLink.rel='noopener noreferrer';careDirectoryLink.textContent='📋 ケアハウス95施設一覧';careDirectoryLink.style.cssText='display:block;margin:7px 12px;padding:8px;border:1px solid #b8d8b7;border-radius:8px;text-align:center;color:#267050;background:#f5fff1;font-size:12px;font-weight:700;text-decoration:none';
const side=document.querySelector('.side');if(side){const h=side.querySelector('.footer');if(h)h.before(careDirectoryLink);else side.append(careDirectoryLink)}
const filterBar=document.querySelector('.toolbar-filters');
const toggle=document.createElement('button');
toggle.type='button';
toggle.className='carehouse-toggle';
toggle.title='ケアハウスのピンを表示・非表示にします';
const filterCount=filterBar?.querySelector('#filtered-facility-count');
if(filterBar)filterBar.insertBefore(toggle,filterCount||null);
// Reuse the existing facility-marker toggle rather than making a second marker lifecycle.
const tokuyoToggle=document.createElement('button');
tokuyoToggle.type='button';tokuyoToggle.className='carehouse-toggle tokuyo-layer-toggle';
tokuyoToggle.title='特養のピンを表示・非表示にします';
if(filterBar)filterBar.insertBefore(tokuyoToggle,toggle);
const mainPinsButton=document.getElementById('toggle-facility-pins');
const tokuyoKey='tokuyo-tokuyo-pins-visible-v1';
function syncTokuyoButton(){
 const visible=map.hasLayer(markers);
 tokuyoToggle.textContent='特養：'+(visible?'ON':'OFF');
 tokuyoToggle.classList.toggle('is-active',visible);
 tokuyoToggle.setAttribute('aria-pressed',String(visible));
 try{localStorage.setItem(tokuyoKey,String(visible))}catch(_e){}
}
tokuyoToggle.addEventListener('click',()=>{mainPinsButton?.click();syncTokuyoButton()});
mainPinsButton?.addEventListener('click',()=>setTimeout(syncTokuyoButton,0));
try{if(localStorage.getItem(tokuyoKey)==='false'&&map.hasLayer(markers))mainPinsButton?.click()}catch(_e){}
syncTokuyoButton();
function update(){
  // Each kind has an independent visibility toggle and marker layer.
  if(careVisible&&!map.hasLayer(layer))layer.addTo(map);
  if(!careVisible&&map.hasLayer(layer))map.removeLayer(layer);
  toggle.classList.toggle('is-active',careVisible);
  toggle.setAttribute('aria-pressed',String(careVisible));
  toggle.textContent='ケアハウス：'+(careVisible?'ON':'OFF');
  map.closePopup();
}
toggle.addEventListener('click',()=>{
  careVisible=!careVisible;
  update();
});
update();
function paint(f){const div=document.createElement('div');div.className='carehouse-popup';const website=window.TokuyoFacilityWebsites?.get(f.id,990)||f.website;
 const site=website&&/^https:\/\//.test(website)?`<a target="_blank" rel="noopener noreferrer" href="${escapeHtml(website)}">🌐 施設の公式サイト ↗</a>`:'<span>公式サイト未登録</span>';
 div.innerHTML=`<span class="carehouse-kind">ケアハウス</span><h3>${escapeHtml(f.name)}</h3><p>📍 ${escapeHtml(f.address)}</p><p>電話：${escapeHtml(f.phone||'未確認')}</p><p>定員：${Number.isFinite(Number(f.capacity))?escapeHtml(f.capacity)+'人':'未確認'}</p>${f.coordinateAddressNote?`<p class="carehouse-geocode-warning">${escapeHtml(f.coordinateAddressNote)}</p>`:''}${f.coordinateStatus&&/住所検索|参考位置|近接番地|暫定位置/.test(f.coordinateStatus)?'<p class="carehouse-geocode-warning">※ このピンは参考位置です。実際の施設所在地を示すものではありません。住所を確認してください。</p>':''}<div class="carehouse-links">${site}<a href="${escapeHtml(sourceLink)}" target="_blank" rel="noopener noreferrer">千葉県の施設一覧 ↗</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(f.lat+','+f.lng)}" target="_blank" rel="noopener noreferrer">施設の位置を確認 ↗</a></div><button type="button" class="carehouse-favorite">♥ お気に入り</button><button type="button" class="carehouse-edit-website" style="margin-left:8px">公式サイトURL編集</button><div class="carehouse-editor-host"></div>`;
 const btn=div.querySelector('.carehouse-favorite');const renderFav=()=>btn.classList.toggle('is-favorite',!!window.TokuyoFavorites?.isFavorite(f));renderFav();btn.onclick=()=>{window.TokuyoFavorites?.set(f,!window.TokuyoFavorites?.isFavorite(f));renderFav()};
 const host=div.querySelector('.carehouse-editor-host');div.querySelector('.carehouse-edit-website').onclick=()=>{if(host.firstChild){host.replaceChildren();return}const frm=document.createElement('form');frm.className='carehouse-link-editor';const input=document.createElement('input');input.type='url';input.placeholder='https://...';input.required=true;input.value=window.TokuyoFacilityWebsites?.get(f.id,990)||f.website||'';const save=document.createElement('button');save.textContent='保存';save.type='submit';const msg=document.createElement('span');msg.style.fontSize='11px';frm.append(input,save,msg);host.replaceChildren(frm);frm.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await window.TokuyoFacilityWebsites.set(f.id,990,input.value,f.website);msg.textContent='保存しました';}catch(err){msg.textContent=err.message||'保存に失敗しました'}finally{save.disabled=false}};};
 const memoHost=document.createElement('div');memoHost.className='carehouse-shared-memo';div.append(memoHost);if(window.TokuyoSharedMemos)window.TokuyoSharedMemos.mount(div,f.id,'990',f.name);
 return div;
}
// Facility coordinates are static; missing locations are not rendered; no address API or localStorage coordinate lookups.
// Coordinates are verified facility map points; shared building/site access points are documented in the catalog.
const markersById=new Map();
function validGeo(lat,lng){return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=34.85&&lat<=36.2&&lng>=139.6&&lng<=141.1}
function addCarePin(f){
 if(markersById.has(f.id)||!validGeo(Number(f.lat),Number(f.lng)))return false;
 const icon=L.divIcon({className:'',html:`<span class="carehouse-map-icon" aria-label="ケアハウス"><svg viewBox="0 0 23 42" role="img" aria-label="ケアハウス"><path d="M11.5 1.5C6.2 1.5 2 5.8 2 11.4c0 8.4 9.5 28.4 9.5 28.4S21 19.8 21 11.4c0-5.6-4.2-9.9-9.5-9.9Z" fill="#b6ee19" stroke="#58791d" stroke-width="1.3"/><circle cx="11.5" cy="11.5" r="3.6" fill="#fff"/></svg><span class="carehouse-map-label">${escapeHtml(f.name)}</span></span>`,iconSize:[23,42],iconAnchor:[11,40]});
 const approximate=/暫定|参考|推定/.test(f.coordinateStatus||'');
 const m=L.marker([f.lat,f.lng],{icon,title:f.name+(approximate?'（参考位置）':'')});
 m.on('popupopen',e=>{const root=e.popup.getElement(),frame=root?.querySelector('.leaflet-popup-content');if(frame){frame.replaceChildren(paint(f));e.popup.options.autoPan=false;m.once('popupclose',()=>{e.popup.options.autoPan=true})}});
 m.bindPopup('<div>読込中…</div>',{minWidth:290,maxWidth:540});layer.addLayer(m);markersById.set(f.id,m);return true;
}
const geoStats=document.createElement('small');geoStats.style.cssText='display:block;padding:0 13px 8px;color:#557968;font-size:10px';
careDirectoryLink.after(geoStats);
fetch('./carehouses-catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('ケアハウス台帳読込失敗');return r.json()}).then(data=>{
 careData=(data.facilities||[]).filter(f=>f.id&&f.address);
 for(const f of careData)addCarePin(f);
 update();
 geoStats.textContent='ケアハウス '+markersById.size+'/'+careData.length+'施設の位置を登録済み';
}).catch(err=>{console.warn('Carehouse map',err);toggle.title='ケアハウスのデータを取得できませんでした'});
window.TokuyoCarehouses={setVisible(value){careVisible=!!value;update()},isVisible:()=>careVisible,setMode(value){this.setVisible(value==='care'||value==='both')},getMode:()=>careVisible?'both':'tokuyo'};
})();
