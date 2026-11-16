/* Favorites are private to this browser profile and origin; no Firebase writes. */
(function(global){
 'use strict';
 const STORAGE_KEY='tokuyo-favorites-v1';
 function idFor(f){return String(f.id||'').trim()+':'+String(f.serviceCode||510).trim()}
 function read(){
  try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}
  catch(e){console.warn('お気に入り情報を読めませんでした',e);return {}}
 }
 function isFavorite(f){return Object.prototype.hasOwnProperty.call(read(),idFor(f))}
 function snapshot(f){return {id:String(f.id||''),serviceCode:String(f.serviceCode||510),name:String(f.name||''),address:String(f.address||''),phone:String(f.phone||''),wait:f.wait===undefined?null:f.wait,type:String(f.type||''),capacity:f.capacity??null,publishedAt:String(f.publishedAt||''),website:String(f.website||''),roomTypes:Array.isArray(f.roomTypes)?f.roomTypes.slice():[],savedAt:new Date().toISOString()}}
 function set(f,enabled){
  const data=read(),id=idFor(f);
  if(!/^\d{10}:\d+$/.test(id))throw Error('施設の識別番号が確認できません');
  if(enabled)data[id]=snapshot(f);else delete data[id];
  localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
  global.dispatchEvent(new CustomEvent('tokuyo-favorites-changed',{detail:{id,enabled}}));
  return enabled;
 }
 function clear(){localStorage.removeItem(STORAGE_KEY);global.dispatchEvent(new Event('tokuyo-favorites-changed'))}
 global.TokuyoFavorites={STORAGE_KEY,idFor,read,isFavorite,set,clear};
})(window);
