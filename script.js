// ضع هنا رابط Google Apps Script. إذا بقي فارغًا يعمل المتجر في وضع التجربة فقط.
const API='';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const mem={};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return mem[k]??d}};
const save=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let db={products:[{id:1,name:'سماعة لاسلكية',price:3500,img:''},{id:2,name:'ساعة ذكية',price:4900,img:''},{id:3,name:'حقيبة ظهر',price:2800,img:''}],settings:{delivery:600,fb:'',tt:''}};
let cart={},pass='';

async function api(body){
  if(API){
    const r=await (await fetch(API,body?{method:'POST',body:JSON.stringify(body)}:{})).json();
    if(r.error)throw Error(r.error);return r;
  }
  // وضع التجربة: كلمة السر 1234 والبيانات في هذا المتصفح فقط
  let orders=load('orders',[]);
  if(!body)return load('db',db);
  if(body.action==='order'){orders.push({...body.o,total:total(),status:'جديد',date:new Date().toLocaleString('ar-DZ')});save('orders',orders);return{}}
  if(body.pass!=='1234')throw Error('كلمة السر خاطئة');
  if(body.action==='save')save('db',body.db);
  if(body.action==='status'){orders[body.i].status=body.status;save('orders',orders)}
  return{orders};
}

function pixels(){
  const fb=db.settings.fb.replace(/\D/g,''),tt=db.settings.tt.replace(/[^A-Za-z0-9]/g,'');
  const js=src=>{const s=document.createElement('script');s.async=true;s.src=src;document.head.append(s)};
  if(fb){const f=window.fbq=function(){f.callMethod?f.callMethod(...arguments):f.queue.push(arguments)};f.queue=[];f.loaded=true;f.version='2.0';window._fbq=f;js('https://connect.facebook.net/en_US/fbevents.js');fbq('init',fb);fbq('track','PageView')}
  if(tt){const q=window.ttq=[];window.TiktokAnalyticsObject='ttq';['page','track','identify'].forEach(m=>q[m]=(...a)=>q.push([m,...a]));const u='https://analytics.tiktok.com/i18n/pixel/events.js';q._i={[tt]:Object.assign([],{_u:u})};q._t={[tt]:Date.now()};q._o={[tt]:{}};js(u+'?sdkid='+tt+'&lib=ttq');q.page()}
}
const track=(e,value)=>{const d={value,currency:'DZD'};window.fbq&&fbq('track',e,d);window.ttq&&ttq.track(e,d)};

const items=()=>db.products.filter(p=>cart[p.id]).map(p=>({...p,q:cart[p.id]}));
const total=()=>items().reduce((s,p)=>s+p.price*p.q,+db.settings.delivery);
const count=()=>$('#n').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
function render(){
  $('#grid').innerHTML=db.products.map(p=>`<div class="p">${p.img?`<img src="${esc(p.img)}" alt="">`:'<div class="ph">🛍️</div>'}<h3>${esc(p.name)}</h3><p>${+p.price} دج</p><button class="go" onclick="add(${+p.id})">أضف إلى السلة</button></div>`).join('');
}
function add(id){cart[id]=(cart[id]||0)+1;count();track('AddToCart',db.products.find(p=>p.id===id).price)}
function open_(html){$('#box').innerHTML=html;dlg.open||dlg.showModal()}
function showCart(){
  if(!items().length)return open_('<p>سلتك فارغة. أضف منتجًا أولًا.</p>');
  track('InitiateCheckout',total());
  open_(items().map(p=>`<div class="row">${esc(p.name)} × ${p.q}<button onclick="delete cart[${+p.id}];count();showCart()">حذف</button></div>`).join('')+`<p>المجموع مع التوصيل: <b>${total()} دج</b></p><form id="f"><input name="name" placeholder="الاسم الكامل" required><input name="phone" placeholder="رقم الهاتف" pattern="0[0-9]{8,9}" required><input name="wilaya" placeholder="الولاية" required><input name="address" placeholder="البلدية والعنوان" required><button class="go">تأكيد الطلب</button></form>`);
  $('#f').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.go');b.disabled=true;
    const o=Object.fromEntries(new FormData(e.target));o.items=items().map(p=>({id:p.id,q:p.q}));o.summary=items().map(p=>p.name+' × '+p.q).join('، ');
    try{const v=total();await api({action:'order',o});track('Purchase',v);cart={};count();open_('<p>تم تسجيل طلبك. سنتصل بك لتأكيده.</p>')}
    catch(x){b.disabled=false;b.textContent='لم يُرسل الطلب، أعد المحاولة'}};
}

// لوحة التحكم المخفية: خمس نقرات على اسم المتجر
let clicks=0,timer;
$('#logo').onclick=()=>{clearTimeout(timer);timer=setTimeout(()=>clicks=0,1500);if(++clicks===5){clicks=0;login()}};
function login(msg=''){
  open_(`<form id="l"><h2>لوحة التحكم</h2><input type="password" id="pw" placeholder="كلمة السر" required><button class="go">دخول</button><p>${esc(msg)}</p></form>`);
  $('#l').onsubmit=e=>{e.preventDefault();pass=$('#pw').value;admin()};
}
async function admin(){
  let orders;try{({orders}=await api({action:'list',pass}))}catch(x){return login(x.message)}
  const S=['جديد','مؤكد','أُرسل','سُلّم','ملغى'],s=db.settings;
  open_(`<h2>الإحصائيات</h2><p>الطلبات: ${orders.length} — مبيعات المُسلَّم: ${orders.filter(o=>o.status==='سُلّم').reduce((a,o)=>a+ +o.total,0)} دج</p>
  <h2>الطلبات</h2>${orders.map((o,i)=>`<div class="row"><span><b>${esc(o.name)}</b> ${esc(o.phone)}<br>${esc(o.wilaya)}، ${esc(o.address)}<br>${esc(o.summary)} — ${+o.total} دج</span><select onchange="setStatus(${i},this.value)">${S.map(x=>`<option ${x===o.status?'selected':''}>${x}</option>`).join('')}</select></div>`).reverse().join('')||'<p>لا توجد طلبات بعد.</p>'}
  <h2>المنتجات</h2>${db.products.map((p,i)=>`<div class="row"><input value="${esc(p.name)}" onchange="db.products[${i}].name=this.value"><input type="number" value="${+p.price}" onchange="db.products[${i}].price=+this.value"><input placeholder="رابط الصورة" value="${esc(p.img)}" onchange="db.products[${i}].img=this.value"><button onclick="db.products.splice(${i},1);publish()">حذف</button></div>`).join('')}
  <button onclick="db.products.push({id:Date.now(),name:'منتج جديد',price:1000,img:''});publish()">إضافة منتج</button>
  <h2>الإعدادات</h2>${[['delivery','سعر التوصيل (دج)'],['fb','معرّف بيكسل فيسبوك'],['tt','معرّف بيكسل تيك توك']].map(([k,l])=>`<div class="row">${l}<input value="${esc(s[k])}" onchange="db.settings.${k}=this.value"></div>`).join('')}
  <p><button class="go" onclick="publish()">حفظ التغييرات</button> <span id="msg"></span></p>`);
}
async function publish(){try{await api({action:'save',pass,db});render();await admin();$('#msg').textContent='تم الحفظ'}catch(x){$('#msg').textContent=x.message}}
async function setStatus(i,status){try{await api({action:'status',pass,i,status});admin()}catch(x){login(x.message)}}

$('#cartBtn').onclick=showCart;
api().then(d=>{if(d.products)db=d;render();pixels()}).catch(()=>$('#grid').textContent='تعذر تحميل المنتجات. حدّث الصفحة.');
