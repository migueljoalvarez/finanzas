"use strict";
/* Arranque y navegación: barra inferior (el + central abre Añadir a pantalla completa), cambio de pantalla,
   deslizar hacia abajo para actualizar, bienvenida e importación. */
const VIEWS=[['list','Movimientos'],['dash','Resumen'],['add','Añadir'],['acc','Cuentas'],['more','Más']];
let VIEW='dash';   // pantalla que hay debajo; Añadir es una ventana encima (view-add.js)
function buildNav(){
  $('nav').innerHTML=VIEWS.map(([k,n])=>`<button data-go="${k}" aria-current="${k===VIEW?'page':'false'}">${ic(k)}<span>${t(n)}</span></button>`).join('');
  $('nav').hidden=!DATA;document.documentElement.lang=LANG;
}
function go(v){
  if(v==='add')return openAdd();
  if(v==='acc'&&VIEW==='acc')ACC_OPEN='';
  if(v==='more'&&VIEW==='more'&&MORE)MORE='';
  VIEW=v;$$('nav [data-go]').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v?'page':'false'));
  $$('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
  const f=()=>{render();scrollTo(0,0);saveNav()};
  if(document.startViewTransition&&!calm)document.startViewTransition(f).finished.catch(()=>{});else f();
}
function render(){
  if(!DATA){renderWelcome();return}
  $('nav').hidden=false;
  ({list:renderList,acc:renderAcc,dash:renderDash,more:renderMore})[VIEW]();
  updateSyncPill();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('nav [data-go]');if(b){if(b.dataset.go==='more'&&VIEW!=='more')MORE='';go(b.dataset.go);return}
  const g=e.target.closest('[data-gomore]');if(g){closeAdd();goMore(g.dataset.gomore);return}
  if(e.target.id==='dlg'||e.target.closest('#dlg [data-x]'))closeSheet();
});
$('#sync').onclick=()=>syncTap();

/* ===== Bienvenida (primer uso en un dispositivo) ===== */
function renderWelcome(){
  $('nav').hidden=true;$$('main>section').forEach(s=>s.hidden=s.id!=='v-dash');
  $('#v-dash').innerHTML=`<div class="hx"><p>Finanzas</p><strong style="font-size:clamp(40px,12vw,56px)">${t('Bienvenido')}</strong></div>
  <p class="ty">${t('Tus movimientos se guardan en un archivo {f} en tu propio Google Drive. Para empezar:',{f:`<b>${FILE_NAME}</b>`})}</p>
  <button class="bt wide" id="wImp">${t('Importar mi Finanzas_App.xlsx')}</button>
  <button class="bt gh wide" id="wEmpty">${t('Empezar vacío')}</button>
  <p class="ty">${t('Después, en Más → Google Drive, conectas tu cuenta y la app sube el archivo a tu Drive.')}</p>
  <div class="blk">${[['es','Español'],['fr','Français']].map(([k,n])=>`<button class="qt" data-lg0="${k}" style="margin-right:16px;${LANG===k?'color:var(--act)':''}">${n}</button>`).join('')}</div>`;
  $('#wImp').onclick=()=>importFile(()=>{VIEW='acc';buildNav();go('acc')});
  $('#wEmpty').onclick=()=>{DATA=emptyData();save();buildNav();go('dash');openAdd()};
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
// Cambios de la v4 aún sin subir: traen el grupo antiguo en vez del tipo
PENDING.forEach(o=>{if(o.table==='Categorias'&&o.row.Grupo&&!o.row.Tipo)o.row.Tipo=tipoDeGrupo(o.row.Grupo)});
if(DATA&&migrate(DATA)){invalidate();save()}
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{})}
/* Recordar dónde está el usuario: si la página se recarga, vuelve a la misma pantalla. Al abrir la app de nuevo, empieza en Añadir. */
function saveNav(){try{sessionStorage.setItem('fin.nav',JSON.stringify({v:VIEW,add:addOpen(),more:MORE,acc:ACC_OPEN,tab:D.tab,dm:D.mes,lm:L.mes,lt:L.tipo}))}catch(e){}}
let ABRIR=true;
{const nav=performance.getEntriesByType?.('navigation')[0];let s=null;try{s=JSON.parse(sessionStorage.getItem('fin.nav'))}catch(e){}
  if(nav&&nav.type==='reload'&&s&&['list','dash','acc','more'].includes(s.v)){VIEW=s.v;ABRIR=!!s.add;MORE=s.more||'';ACC_OPEN=s.acc||'';D.tab=s.tab||'mes';D.mes=s.dm||'';L.mes=s.lm||'';L.tipo=s.lt||'gastos'}}
{const qs=new URLSearchParams(location.search);const k=qs.has('resumen')?'dash':qs.has('cuentas')?'acc':qs.has('movimientos')?'list':'';if(k){if(ABRIR)VIEW=k;ABRIR=false}}
buildNav();
$$('main>section').forEach(s=>s.hidden=s.id!=='v-'+VIEW);
render();if(DATA&&ABRIR)openAdd();
if(SET.connected&&SET.clientId){loadGis().then(()=>{if(tokenOk())sync();else updateSyncPill()}).catch(()=>{})}
window.addEventListener('online',()=>syncSoon());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tokenOk())sync()});

/* ===== Deslizar hacia abajo para actualizar: sincroniza y redibuja la pantalla actual, sin recargar la app ===== */
async function refresh(){
  if(SET.connected&&tokenOk())await sync();
  else{render();if(SET.connected)toast(syncLabel());else toast(t('Actualizado ✓'))}
}
{let y0=null,x0=0,d=0;const P0=$('#ptr'),MAX=74;
  const put=v=>{P0.style.transform=`translate(-50%,${v-56}px) rotate(${v*4}deg)`;P0.style.opacity=Math.min(1,v/50)};
  addEventListener('touchstart',e=>{y0=null;if(!DATA||e.touches.length>1||scrollY>0||$('#dlg').open||addOpen()||P0.classList.contains('run')||e.target.closest('input,select,.cc'))return;y0=e.touches[0].clientY;x0=e.touches[0].clientX;d=0;P0.style.transition='none'},{passive:true});
  addEventListener('touchmove',e=>{if(y0===null)return;const v=e.touches[0].clientY-y0;if(d===0&&Math.abs(e.touches[0].clientX-x0)>Math.abs(v)||scrollY>0){y0=null;put(0);return}d=Math.max(0,v);put(Math.min(MAX+20,d*.5))},{passive:true});
  const end=()=>{if(y0===null)return;y0=null;P0.style.transition='';
    if(d*.5<MAX)return put(0);
    put(MAX);P0.classList.add('run');Promise.all([refresh(),new Promise(r=>setTimeout(r,500))]).catch(()=>{}).then(()=>{P0.classList.remove('run');put(0)})};
  addEventListener('touchend',end);addEventListener('touchcancel',()=>{if(y0!==null){y0=null;P0.style.transition='';put(0)}});
}
