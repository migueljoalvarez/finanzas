"use strict";
/* Pantalla Más: categorías (monto e interruptor en cada fila), Google Drive, ajustes y Excel, idioma, y el número de versión. */
let MORE='',CQ='';
function goMore(k){MORE=k;go('more')}
const mrow=(k,i,x,s)=>`<button class="mrw" data-mv="${k}">${ic(i)}<span class="tx"><b>${x}</b><small>${s}</small></span>${ic('next')}</button>`;
const bk0=x=>`<div class="sbh"><button data-mv="" aria-label="${t('Volver')}">${ic('back')}</button><h1>${x}</h1></div>`;
const budTot=()=>DATA.Categorias.filter(c=>isActive(c)&&c.Tipo==='Gasto').reduce((a,c)=>a+num(c.Presupuesto),0);
function renderMore(){
  const el=$('#v-more');
  const V={'':moreMenu,cats:moreCats,drive:moreDrive,aj:moreAjustes,lang:moreLang};
  (V[MORE]||moreMenu)(el);
  el.onclick=e=>{const b=e.target.closest('[data-mv]');if(b){MORE=b.dataset.mv;renderMore();saveNav();scrollTo(0,0)}};
}
function moreMenu(el){
  el.innerHTML=`<h1 class="h">${t('Más')}</h1>
  <div class="card">${mrow('cats','cat',t('Categorías'),t('{n} activas · {v} al mes',{n:DATA.Categorias.filter(isActive).length,v:eur(budTot())}))}</div>
  <div class="card">${mrow('drive','drv','Google Drive',syncLabel())}
  ${mrow('aj','set',t('Ajustes y Excel'),t('Nombres, importar y descargar'))}
  ${mrow('lang','lang',t('Idioma'),LANG==='fr'?'Français':'Español')}</div>
  <p class="ver">${t('Versión {v}',{v:APP_VERSION})}</p>`;
}
/* ===== Categorías: emoji y nombre · presupuesto · interruptor, todo en la misma fila. Tocar el nombre abre su hoja (cats.js) ===== */
const byName=(a,b)=>a.Categoria.localeCompare(b.Categoria,'es');
function moreCats(el){
  el.innerHTML=`${bk0(t('Categorías'))}<div class="tot2"><div><p>${t('Presupuesto de gastos')}</p><strong id="bTot"></strong><small>${t('al mes')}</small></div><div><p>${t('Objetivo de ahorro')}</p><strong id="bAho"></strong><small>${t('al mes')}</small></div></div>
    <button class="bt wide" data-newcat>${ic('add')}${t('Nueva categoría')}</button>${find('cQ',t('Buscar categoría'),CQ)}
    <div id="cItems"></div>
    <p class="ty">${t('Toca un monto para cambiarlo; se guarda solo. Toca un nombre para cambiar su color, su emoji o su tipo.')}</p>`;
  fillCats();
  $('#cQ').oninput=e=>{CQ=e.target.value;fillCats()};
  $('[data-newcat]',el).onclick=()=>newCat('',()=>fillCats());
  const box=$('#cItems');
  box.onclick=e=>{let b=e.target.closest('[data-tog]');
    if(b){const n=b.dataset.tog;
      const move=()=>{const s=$(`[data-row="${CSS.escape(n)}"]`);if(s){$('.sw',s).setAttribute('aria-checked',isActive(catOf(n)));s.classList.add('bye')}setTimeout(fillCats,calm||!s?0:420)};
      if(isActive(catOf(n))){commit('Categorias','upd',{Categoria:n,Estado:'Inactiva'});toast(t('{n} queda inactiva, su historial se conserva',{n}));move()}
      else activateCat(n,move);
      return}
    if(b=e.target.closest('[data-cat]'))catSheet(b.dataset.cat,'',()=>fillCats())};
  box.onfocusin=e=>{if(e.target.dataset.bud)e.target.select()};
  box.onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.bud)e.target.blur()};
  box.onchange=e=>{const i=e.target,n=i.dataset.bud;if(!n)return;const v=r2(Math.max(0,num(i.value)));commit('Categorias','upd',{Categoria:n,Presupuesto:v});i.value=v?inp(v):'';catTots();toast(t('Guardado'))};
}
function catTots(){if($('#bTot')){$('#bTot').textContent=eur(budTot());$('#bAho').textContent=eur(metaAhorro())}}
function fillCats(){
  const box=$('#cItems');if(!box)return;const q=CQ.toLowerCase();catTots();
  const r=DATA.Categorias.filter(c=>!q||(c.Categoria+' '+tipoTxt(c.Tipo)).toLowerCase().includes(q)).sort(byName),act=r.filter(isActive);
  const li=c=>{const on=isActive(c),n=esc(c.Categoria);return `<div class="ct ${on?'':'off'}" data-row="${n}"><button class="cn" data-cat="${n}">${badge(c)}<b>${n}</b></button><label class="bin"><input data-bud="${n}" inputmode="decimal" value="${num(c.Presupuesto)?inp(c.Presupuesto):''}" placeholder="0,00" aria-label="${t('Presupuesto')}, ${n}">€</label><button class="sw" role="switch" aria-checked="${on}" aria-label="${n}" data-tog="${n}"><i></i></button></div>`};
  const sec=(h,l,x='')=>l.length?`<div class="blk"><h2>${h} <small>${l.length}</small></h2>${x?`<p class="ty">${x}</p>`:''}<div class="card">${l.map(li).join('')}</div></div>`:'';
  box.innerHTML=sec(t('Gastos'),act.filter(c=>c.Tipo==='Gasto'))+sec(t('Ahorro'),act.filter(c=>c.Tipo==='Ahorro'),t('Tu objetivo de ahorro al mes. No suma en los gastos.'))
    +sec(t('Reembolsables'),act.filter(c=>c.Tipo==='Reembolsable'),t('Dinero que te devuelven. No suma en los gastos.'))
    +sec(t('Inactivas'),r.filter(c=>!isActive(c)),t('No aparecen al añadir un gasto, pero su historial se conserva.'))||`<p class="nil">${t('Ninguna categoría coincide.')}</p>`;
}
/* ===== Google Drive ===== */
function moreDrive(el){
  el.innerHTML=`${bk0('Google Drive')}
   <p class="ty">${t('La app guarda todo en {f} dentro de la carpeta {d} de tu Drive. Solo puede ver los archivos que ella misma crea (permiso drive.file), nada más de tu Drive.',{f:`<b>${FILE_NAME}</b>`,d:`<b>${FOLDER_NAME}</b>`})}</p>
   ${row(t('Estado'),SET.connected?t('Conectado'):t('No conectado'))}
   ${SET.lastSync?row(t('Última sincronización'),new Date(SET.lastSync).toLocaleString(LOCALE(),{dateStyle:'short',timeStyle:'short'})):''}
   ${row(t('Cambios pendientes de subir'),String(PENDING.length))}
   <div class="fl blk"><label for="gCid">${t('Client ID de Google (OAuth, tipo «Aplicación web»)')}</label><input id="gCid" placeholder="xxxxxxxx.apps.googleusercontent.com" value="${esc(SET.clientId)}"></div>
   <p class="ty">${t('Origen autorizado a declarar en Google Cloud')}: <code>${esc(location.origin)}</code></p>
   <button class="bt wide" id="gCon">${SET.connected?t('Reconectar'):t('Conectar Google Drive')}</button>
   ${SET.connected?`<button class="bt gh wide" id="gSync">${t('Sincronizar ahora')}</button>${SET.fileId?`<a class="bt gh wide" href="https://drive.google.com/file/d/${esc(SET.fileId)}/view" target="_blank" rel="noopener">${t('Abrir el Excel en Drive ↗')}</a>`:''}<button class="bt gh wide rdx" id="gOff">${t('Desconectar')}</button>`:''}`;
  $('#gCid').onchange=e=>{SET.clientId=e.target.value.trim();tokenClient=null;save()};
  $('#gCon').onclick=()=>{SET.clientId=$('#gCid').value.trim();save();connectDrive()};
  if(SET.connected){
    $('#gSync').onclick=()=>{if(!tokenOk())syncTap();else sync(true)};
    $('#gOff').onclick=()=>{if(confirm(t('¿Desconectar? Los datos se quedan en tu Drive y en este dispositivo.'))){SET.connected=false;SET.token='';SET.fileId='';save();render()}};
  }
}
/* ===== Ajustes y Excel ===== */
function moreAjustes(el){
  el.innerHTML=`${bk0(t('Ajustes y Excel'))}
   <div class="fl"><label for="z1">${t('Tu nombre')}</label><input id="z1" value="${esc(cfg('nombre_yo')||'')}"></div>
   <div class="fl"><label for="z2">${t('Pareja')}</label><input id="z2" value="${esc(cfg('nombre_pareja')||'')}"></div>
   <div class="fl"><label for="z3">${t('Reembolsos de')}</label><input id="z3" value="${esc(cfg('nombre_reembolso')||'')}"></div>
   <div class="fl"><label for="z4">${t('Panier repas: monto por día (€)')}</label><input id="z4" inputmode="decimal" value="${inp(panierDia())}"></div>
   <button class="bt wide" id="sOk">${t('Guardar ajustes')}</button>
   <div class="blk"><h2>Excel</h2><p class="ty">${t('El Excel tiene una pestaña Resumen y una por mes, con todos los gastos y el saldo de cada cuenta a fin de mes. Las hojas de datos de la app quedan ocultas. Importar uno reemplaza los datos de este dispositivo.')}</p>
   <button class="bt gh wide" id="xExp">${t('Descargar Excel')}</button><button class="bt gh wide" id="xImp">${t('Importar Excel')}</button></div>`;
  $('#sOk').onclick=()=>{[['nombre_yo','z1'],['nombre_pareja','z2'],['nombre_reembolso','z3']].forEach(([k,id])=>commit('Config','upd',{Clave:k,Valor:$('#'+id).value.trim()}));const pd=r2(num($('#z4').value));if(pd>0)commit('Config','upd',{Clave:'panier_dia',Valor:pd});toast(t('Ajustes guardados ✓'))};
  $('#xExp').onclick=async()=>{toast(t('Preparando el Excel…'));const b=await buildBytes(DATA);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:XMIME}));a.download=FILE_NAME;a.click()};
  $('#xImp').onclick=()=>{if(SET.connected&&!confirm(t('Estás conectado a Drive: el archivo importado reemplazará los datos locales, y en la próxima sincronización mandan los de Drive. Para reemplazar el Excel de Drive, desconecta primero. ¿Continuar?')))return;importFile(()=>render())};
}
/* ===== Idioma ===== */
function moreLang(el){
  el.innerHTML=`${bk0(t('Idioma'))}${[['es','Español'],['fr','Français']].map(([k,n])=>`<button class="mrw" data-lg="${k}"><span class="tx"><b>${n}</b></span>${LANG===k?ic('ok'):''}</button>`).join('')}
  <p class="ty">${t('Cambia los textos de la app. Tus categorías, cuentas y detalles se quedan como los escribiste.')}</p>`;
  $$('[data-lg]',el).forEach(b=>b.onclick=()=>{setLang(b.dataset.lg);buildNav();renderMore()});
}
