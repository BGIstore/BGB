// الصق هذا في: Google Sheet جديد > Extensions > Apps Script
// ثم من Project Settings > Script properties أضف: PASS = كلمة سر قوية
function sheet(n){const s=SpreadsheetApp.getActive();return s.getSheetByName(n)||s.insertSheet(n)}
function out(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function data(){return JSON.parse(sheet('data').getRange('A1').getValue()||'{}')}
function doGet(){return out(data())}
function doPost(e){
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    const b=JSON.parse(e.postData.contents),sh=sheet('orders');
    if(b.action==='order'){
      const d=data(),o=b.o,safe=v=>"'"+String(v||'').slice(0,200);
      // الأسعار تُحسب هنا حتى لا يتلاعب بها الزبون
      const prods=d.products||[{id:1,name:'سماعة لاسلكية',price:3500},{id:2,name:'ساعة ذكية',price:4900},{id:3,name:'حقيبة ظهر',price:2800}];
      let total=+(d.settings?d.settings.delivery:600),names=[];
      o.items.forEach(i=>{const p=prods.find(x=>x.id===i.id),q=Math.max(1,Math.min(50,parseInt(i.q)||1));if(p){total+=p.price*q;names.push(p.name+' × '+q)}});
      if(!names.length)return out({error:'طلب فارغ'});
      sh.appendRow([new Date(),safe(o.name),safe(o.phone),safe(o.wilaya),safe(o.address),safe(names.join('، ')),total,'جديد']);
      return out({});
    }
    const pass=PropertiesService.getScriptProperties().getProperty('PASS');
    if(!pass||b.pass!==pass)return out({error:'كلمة السر خاطئة'});
    if(b.action==='save')sheet('data').getRange('A1').setValue(JSON.stringify(b.db));
    if(b.action==='status')sh.getRange(b.i+1,8).setValue(b.status);
    const rows=sh.getLastRow()?sh.getDataRange().getValues():[];
    return out({orders:rows.map(r=>({date:r[0],name:r[1],phone:r[2],wilaya:r[3],address:r[4],summary:r[5],total:r[6],status:r[7]}))});
  }finally{lock.releaseLock()}
}
