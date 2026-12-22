"use strict";
/* Arranque y navegación: barra inferior (Añadir al centro), cambio de pantalla, bienvenida e importación. */
const VIEWS=[['list','Movimientos'],['dash','Resumen'],['add','Añadir'],['acc','Cuentas'],['more','Más']];
let VIEW='add';
function buildNav(){
  $('nav').innerHTML=VIEWS.map(([k,n])=>`<button data-go="${k}" aria-current="${k===VIEW?'page':'false'}">${ic(k)}<span>${t(n)}</span></button>`).join('');
  $('nav').hidden=!DATA;document.documentElement.lang=LANG;
}
function go(v){
  if(v==='acc'&&VIEW==='acc')ACC_OPEN='';
  if(v==='more'&&VIEW==='more'&&MORE)MORE='';
  VIEW=v;$$('nav [data-go]').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v?'page':'false'));
  $$('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
  const f=()=>{render();scrollTo(0,0)};
  if(document.startViewTransition&&!calm)document.startViewTransition(f).finished.catch(()=>{});else f();
}
function render(){
  if(!DATA){renderWelcome();return}
  $('nav').hidden=false;
  ({add:renderAdd,list:renderList,acc:renderAcc,dash:renderDash,more:renderMore})[VIEW]();
  updateSyncPill();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('nav [data-go]');if(b){if(b.dataset.go==='more'&&VIEW!=='more')MORE='';go(b.dataset.go);return}
  const g=e.target.closest('[data-gomore]');if(g){goMore(g.dataset.gomore);return}
  if(e.target.id==='dlg'||e.target.closest('#dlg [data-x]'))closeSheet();
});
$('#sync').onclick=()=>syncTap();

/* ===== Bienvenida (primer uso en un dispositivo) ===== */
function renderWelcome(){
  $('nav').hidden=true;$$('main>section').forEach(s=>s.hidden=s.id!=='v-add');
  $('#v-add').innerHTML=`<div class="hx"><p>Finanzas</p><strong style="font-size:clamp(40px,12vw,56px)">${t('Bienvenido')}</strong></div>
  <p class="ty">${t('Tus movimientos se guardan en un archivo {f} en tu propio Google Drive. Para empezar:',{f:`<b>${FILE_NAME}</b>`})}</p>
  <button class="bt wide" id="wImp">${t('Importar mi Finanzas_App.xlsx')}</button>
  <button class="bt gh wide" id="wEmpty">${t('Empezar vacío')}</button>
  <p class="ty">${t('Después, en Más → Google Drive, conectas tu cuenta y la app sube el archivo a tu Drive.')}</p>
  <div class="blk">${[['es','Español'],['fr','Français']].map(([k,n])=>`<button class="qt" data-lg0="${k}" style="margin-right:16px;${LANG===k?'color:var(--act)':''}">${n}</button>`).join('')}</div>`;
  $('#wImp').onclick=()=>importFile(()=>{VIEW='acc';buildNav();go('acc')});
  $('#wEmpty').onclick=()=>{DATA=emptyData();save();buildNav();go('add')};
  $$('[data-lg0]').forEach(b=>b.onclick=()=>{setLang(b.dataset.lg0);renderWelcome()});
}
function importFile(after){
  const fp=$('#filePick');fp.value='';
  fp.onchange=async()=>{const f=fp.files[0];if(!f)return;
    const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array'});
    if(!wb.Sheets.Movimientos){alert(t('Este archivo no tiene la hoja «Movimientos».'));return}
    DATA=wbToData(wb);delete DATA._mig;PENDING=[];invalidate();save();toast(t('Importados {n} gastos',{n:DATA.Movimientos.length}));after&&after()};
  fp.click();
}

/* ===== Arranque ===== */
if(DATA&&migrate(DATA)){invalidate();save()}
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
{const qs=new URLSearchParams(location.search);if(qs.has('resumen'))VIEW='dash';else if(qs.has('cuentas'))VIEW='acc';else if(qs.has('movimientos'))VIEW='list'}
buildNav();
$$('main>section').forEach(s=>s.hidden=s.id!=='v-'+VIEW);
render();
if(SET.connected&&SET.clientId){loadGis().then(()=>{if(tokenOk())sync();else updateSyncPill()}).catch(()=>{})}
window.addEventListener('online',()=>syncSoon());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tokenOk())sync()});
