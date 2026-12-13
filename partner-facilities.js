/* 提携施設表示。Excelで確認した事業所番号・サービスコードのみを対象にします。 */
window.TokuyoPartners={
 records:new Map(),status:'loading',
 async load(){try{
  const response=await fetch('./partner-facilities.json',{cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();
  this.records=new Map((data.records||[]).filter(r=>/^\d{10}$/.test(String(r.id))&&/^\d{3}$/.test(String(r.serviceCode))).map(r=>[String(r.id)+'_'+String(r.serviceCode),r]));
  this.status='ready';
 }catch(err){this.status='error';console.warn('提携施設データの読み込みに失敗',err)}
 if(typeof window.TokuyoPartnersChanged==='function')window.TokuyoPartnersChanged();
 },
 get(id,code){return this.records.get(String(id)+'_'+String(code||510))||null},
 has(f){return !!this.get(f?.id,f?.serviceCode)}
};
window.TokuyoPartners.load();
