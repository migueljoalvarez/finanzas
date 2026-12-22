"use strict";
/* Pantalla Más: categorías y presupuesto, Google Drive, ajustes y Excel, idioma, y el número de versión. */
let MORE='',CQ='',CINA=false;
function goMore(k){MORE=k;go('more')}
const mrow=(k,i,x,s)=>`<button class="mrw" data-mv="${k}">${ic(i)}<span class="tx"><b>${x}</b><small>${s}</small></span>${ic('next')}</button>`;
const bk0=x=>`<div class="sbh"><button data-mv="" aria-label="${t('Volver')}">${ic('back')}</button><h1>${x}</h1></div>`;
const budTot=()=>DATA.Categorias.filter(c=>isActive(c)&&!NOGASTO.includes(c.Grupo)).reduce((a,c)=>a+num(c.Presupuesto),0);
function renderMore(){
  const el=$('#v-more');
  const V={'':moreMenu,cats:moreCats,drive:moreDrive,aj:moreAjustes,lang:moreLang};
  (V[MORE]||moreMenu)(el);
  el.onclick=e=>{const b=e.target.closest('[data-mv]');if(b){MORE=b.dataset.mv;renderMore();scrollTo(0,0)}};
}
function moreMenu(el){
  el.innerHTML=`<h1 class="h">${t('Más')}</h1>
  ${mrow('cats','cat',t('Categorías y presupuesto'),t('{n} activas, {b} al mes',{n:DATA.Categorias.filter(isActive).length,b:eur(budTot())}))}
  ${mrow('drive','drv','Google Drive',syncLabel())}
  ${mrow('aj','set',t('Ajustes y Excel'),t('Nombres, importar y descargar'))}
  ${mrow('lang','lang',t('Idioma'),LANG==='fr'?'Français':'Español')}
  <p class="ver">${t('Versión {v}',{v:APP_VERSION})}</p>`;
}
/* ===== Categorías: activas/inactivas, presupuesto, nueva ===== */
function moreCats(el){
  el.innerHTML=`${bk0(t('Categorías'))}${find('cQ',t('Buscar categoría'),CQ)}
    <div class="lnk"><p class="sum" id="cSum"></p><button class="qt" data-ina aria-pressed="${CINA}">${CINA?t('Ocultar inactivas'):t('Ver inactivas')}</button></div>
    <div id="cItems"></div><button class="bt wide" data-newcat>${t('Nueva categoría')}</button>
    <p class="ty">${t('Una categoría inactiva no aparece al añadir, pero su historial se conserva. Si escribes su nombre al añadir un gasto, vuelve a estar activa.')}</p>`;
  fillCats();
  $('#cQ').oninput=e=>{CQ=e.target.value;fillCats()};
  $('[data-ina]',el).onclick=e=>{CINA=!CINA;e.target.setAttribute('aria-pressed',CINA);e.target.textContent=CINA?t('Ocultar inactivas'):t('Ver inactivas');fillCats()};
  $('[data-newcat]',el).onclick=()=>newCat('',()=>fillCats());
  $('#cItems').onclick=e=>{let b=e.target.closest('[data-tog]');
    if(b){const c=DATA.Categorias.find(x=>x.Categoria===b.dataset.tog),on=!isActive(c);commit('Categorias','upd',{Categoria:c.Categoria,Estado:on?'Activa':'Inactiva'});
      b.setAttribute('aria-checked',on);const r=b.closest('[data-row]');r.classList.toggle('off',!on);$('.st',r).textContent=on?t('Activa'):t('Inactiva');catSum();
      if(!on&&!CINA){r.classList.add('bye');setTimeout(fillCats,calm?0:420)}
      toast(on?t('{n} vuelve a estar activa',{n:c.Categoria}):t('{n} queda inactiva, su historial se conserva',{n:c.Categoria}));return}
    if(b=e.target.closest('[data-cat]'))editCat(b.dataset.cat)};
}
const catSum=()=>{const s=$('#cSum');if(s)s.innerHTML=t('{n} activas, presupuesto mensual {b}',{n:DATA.Categorias.filter(isActive).length,b:`<b>${eur(budTot())}</b>`})};
function fillCats(){
  const box=$('#cItems');if(!box)return;const q=CQ.toLowerCase();
  const r=DATA.Categorias.filter(c=>(CINA||isActive(c))&&(!q||(c.Categoria+' '+c.Grupo+' '+t(c.Grupo)).toLowerCase().includes(q))).sort((a,b)=>isActive(b)-isActive(a)||a.Categoria.localeCompare(b.Categoria,'es'));
  catSum();
  box.innerHTML=r.map(c=>{const on=isActive(c),b=num(c.Presupuesto);return `<div class="ct ${on?'':'off'}" data-row="${esc(c.Categoria)}"><span class="bl" style="--c:var(--act)">${gi(c.Grupo)}</span><button class="tx" data-cat="${esc(c.Categoria)}"><b>${esc(c.Categoria)}</b><small>${esc(t(c.Grupo))} · ${b?t('{v} al mes',{v:eur(b)}):t('sin presupuesto')}</small></button><span class="st">${on?t('Activa'):t('Inactiva')}</span><button class="sw" role="switch" aria-checked="${on}" aria-label="${esc(c.Categoria)}" data-tog="${esc(c.Categoria)}"><i></i></button></div>`}).join('')
    ||`<p class="nil">${t('Ninguna categoría coincide.')}</p>`;
}
function editCat(n){
  const c=DATA.Categorias.find(x=>x.Categoria===n);if(!c)return;let g=c.Grupo;const used=DATA.Movimientos.some(m=>m.Categoria===n);
  sheet(`<div class="tpb"><h2>${esc(n)}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="fl"><span class="lb">${t('Grupo')}</span><div class="sgs">${[...GROUPS,...NOGASTO].map(x=>`<button type="button" data-ng="${esc(x)}" aria-pressed="${x===g}"><span class="bl" style="--c:var(--act)">${gi(x)}</span>${t(x)}</button>`).join('')}</div></div>
    <div class="fl"><label for="cb">${t('Presupuesto mensual')}</label><input id="cb" inputmode="decimal" value="${num(c.Presupuesto)||''}" placeholder="0 €"></div>
    <p class="ty">${t('«Ahorro e inversión» y «Reembolsable» no cuentan como gasto.')}</p>
    ${btns(used?'':`<button class="bt rd" data-del>${t('Eliminar')}</button>`)}`);
  wireSheet(()=>{commit('Categorias','upd',{Categoria:n,Grupo:g,Presupuesto:r2(num($('#cb').value))});closeSheet();fillCats();toast(t('Guardado'))},
    ()=>{if(confirm(t('¿Eliminar esta categoría? (no tiene gastos)'))){commit('Categorias','del',{Categoria:n});closeSheet();fillCats()}});
  const ok=$('#dlg').onclick;$('#dlg').onclick=e=>{const b=e.target.closest('[data-ng]');if(b){g=b.dataset.ng;$$('[data-ng]').forEach(x=>x.setAttribute('aria-pressed',x===b))}ok(e)};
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
   <button class="bt wide" id="sOk">${t('Guardar ajustes')}</button>
   <div class="blk"><h2>Excel</h2><p class="ty">${t('El Excel tiene una pestaña Resumen y una por mes, con todos los gastos y el saldo de cada cuenta a fin de mes. Las hojas de datos de la app quedan ocultas. Importar uno reemplaza los datos de este dispositivo.')}</p>
   <button class="bt gh wide" id="xExp">${t('Descargar Excel')}</button><button class="bt gh wide" id="xImp">${t('Importar Excel')}</button></div>`;
  $('#sOk').onclick=()=>{[['nombre_yo','z1'],['nombre_pareja','z2'],['nombre_reembolso','z3']].forEach(([k,id])=>commit('Config','upd',{Clave:k,Valor:$('#'+id).value.trim()}));toast(t('Ajustes guardados ✓'))};
  $('#xExp').onclick=async()=>{toast(t('Preparando el Excel…'));const b=await buildBytes(DATA);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:XMIME}));a.download=FILE_NAME;a.click()};
  $('#xImp').onclick=()=>{if(SET.connected&&!confirm(t('Estás conectado a Drive: el archivo importado reemplazará los datos locales, y en la próxima sincronización mandan los de Drive. Para reemplazar el Excel de Drive, desconecta primero. ¿Continuar?')))return;importFile(()=>render())};
}
/* ===== Idioma ===== */
function moreLang(el){
  el.innerHTML=`${bk0(t('Idioma'))}${[['es','Español'],['fr','Français']].map(([k,n])=>`<button class="mrw" data-lg="${k}"><span class="tx"><b>${n}</b></span>${LANG===k?ic('ok'):''}</button>`).join('')}
  <p class="ty">${t('Cambia los textos de la app. Tus categorías, cuentas y detalles se quedan como los escribiste.')}</p>`;
  $$('[data-lg]',el).forEach(b=>b.onclick=()=>{setLang(b.dataset.lg);buildNav();renderMore()});
}
