"use strict";
/* Pago empresa (NDF + PR): un solo ingreso en Añadir con el total recibido. La cuenta sube SIEMPRE lo que la empresa pagó.
   La app lo reparte en panier repas (días × monto, INGRESO) + nota de gastos (lo adelantado el mes anterior, REEMBOLSO).
   Si no coincide al céntimo, la diferencia queda en Ajustes (tipo «Pago empresa»): no es ingreso ni reembolso.
   Los gastos que la empresa no pagó se desmarcan: quedan «No pagado» y se vuelven a proponer en el pago siguiente.
   Las partes de un pago comparten código: ingreso y Reembolsos.IngresoID = «IP…»; ajuste = «AP» + mes trabajado. */
const PAGO='Pago empresa (NDF + PR)';
const PG={m:'',no:new Set(),si:new Set(),ver:false};       // no = gastos del mes desmarcados; si = atrasados que llegaron ahora
const pagoId=id=>/^IP/.test(String(id||''));
const esPago=()=>F.tipo==='ingreso'&&F.concepto.trim()===PAGO;
const pagoReset=()=>{PG.m='';PG.no.clear();PG.si.clear();PG.ver=false};
const pagoDif=mes=>num((DATA.Ajustes.find(a=>a.ID==='AP'+mes)||{}).Valor);
function pagoAjuste(mes,v,cuenta,f){
  const ID='AP'+mes,hay=DATA.Ajustes.some(a=>a.ID===ID);
  if(v)commit('Ajustes','upd',{ID,Fecha:f,Mes:f.slice(0,7),Cuenta:cuenta,Valor:v,Divisa:'EUR',Tipo:'Pago empresa',Notas:t('Diferencia del pago de {m}',{m:mesLargo(mes)})});
  else if(hay)commit('Ajustes','del',{ID});
}
/* Cálculo del pago cobrado en el mes de la fecha elegida. Lo que ya está pagado no se vuelve a sumar. */
function pagoCalc(){
  const m=F.fecha.slice(0,7);if(PG.m!==m){PG.m=m;PG.no.clear();PG.si.clear()}
  const p=panierInfo(m),n=reembInfo(m),pSi=p.st==='si',nSi=!!n&&n.st==='si';
  const gs=nSi||!n?[]:n.gs.filter(x=>!reembPagoTarde(x)),at=reembAtrasados(p.prev);
  const pag=gs.filter(x=>!PG.no.has(x.ID)),tar=at.filter(x=>PG.si.has(x.ID));
  const pan=pSi?0:p.v,nota=sumaR([...pag,...tar]),esp=r2(pan+nota),rec=r2(num(F.valor));
  return {m,p,n,pSi,nSi,gs,at,pag,tar,pan,nota,esp,rec,dif:r2(rec-esp),todo:pSi&&(nSi||!n)&&!tar.length};
}
function pagoHtml(){
  const c=pagoCalc(),mm=mesMin(c.p.prev),ya=`<small class="ok0">${t('ya marcado como pagado, no se suma')}</small>`;
  const lin=(a,s,v)=>`<div class="rw"><span>${a}${s}</span><span>${v}</span></div>`;
  const chk=(x,on)=>`<button type="button" class="ck pgc" role="checkbox" aria-checked="${on}" data-pgc="${esc(x.ID)}"><i>${ic('ok')}</i><span>${esc(x.Detalles||x.Categoria)}<small>${diaCorto(x.Fecha)}${on?'':' · '+t('No pagado')}</small></span><b>${eur(num(x.Reembolsable))}</b></button>`;
  const ver=PG.ver||PG.no.size||PG.si.size;
  return `<div class="card pg"><h2>${t('Verificación del pago')}</h2>
    <div id="pgR">${pagoRes(c)}</div>
    ${lin(t('Panier repas'),c.pSi?ya:`<small>${t('Días de {m}',{m:mm})} · ${t('es un ingreso')}</small>`,eur(c.pSi?c.p.rec:c.pan))}
    ${c.pSi?'':`<div class="dys"><button type="button" data-pgd="-1" aria-label="${t('Un día menos')}">−</button><input id="pgD" inputmode="numeric" value="${c.p.dias??''}" placeholder="0" aria-label="${t('Número de días')}"><button type="button" data-pgd="1" aria-label="${t('Un día más')}">+</button><span>${t('días')} × ${eur(c.p.tar)}</span></div>`}
    ${lin(t('Nota de gastos'),c.nSi?ya:`<small>${t('Adelantado en {m}',{m:mm})} · ${t('es un reembolso')}</small>`,eur(c.nSi&&!c.tar.length?c.n.rec:c.nota))}
    ${c.gs.length||c.at.length?`<button type="button" class="qt mod" data-pgv aria-expanded="${!!ver}">${ver?t('Ocultar los gastos'):t('Ver esos gastos ({n})',{n:c.gs.length+c.at.length})}</button>`:''}
    ${ver?`<div class="pgl">${c.gs.length?`<p class="ty">${t('Desmarca los que la empresa no pagó: quedan como «No pagado».')}</p>`+c.gs.map(x=>chk(x,!PG.no.has(x.ID))).join(''):''}
      ${c.at.length?`<p class="ty">${t('Pendientes de meses anteriores. Márcalos si llegaron en este pago.')}</p>`+c.at.map(x=>chk(x,PG.si.has(x.ID))).join(''):''}</div>`:''}</div>`;
}
function pagoRes(c=pagoCalc()){
  if(c.todo)return `<p class="pnd">${t('El panier y la nota de gastos de {m} ya están marcados como pagados. Si es otro pago, revisa la fecha.',{m:mesMin(c.p.prev)})}</p>`;
  const tot=`<div class="rw pgt"><span>${t('Esperado')}</span><span>${eur(c.esp)}</span></div><div class="rw pgt"><span>${t('Recibido')}</span><span>${eur(c.rec)}</span></div>`;
  if(!c.rec)return tot+`<p class="ty">${t('Escribe arriba el total recibido para comprobarlo.')}</p>`;
  if(!c.dif)return tot+`<p class="pgk si">${ic('ok')}${t('Coincide')}</p>`;
  return tot+`<p class="pgk no">${c.dif>0?t('No coincide: sobran {v}',{v:eur(c.dif)}):t('No coincide: faltan {v}',{v:eur(-c.dif)})}</p>
    <p class="ty">${t('{c} subirá {a}, lo que te pagaron. La diferencia queda anotada como ajuste, sin contar como ingreso.',{c:esc(accName(F.dep)),a:eur(c.rec)})}</p>`;
}
/* Botones del panel (dentro de Añadir) */
function bindPago(){
  const box=$('#pgBox');if(!box)return;
  const draw=()=>{box.innerHTML=pagoHtml()},dias=d=>{panierDias(pagoCalc().m,d);draw()};
  box.onclick=e=>{let b;if(b=e.target.closest('[data-pgd]'))dias((pagoCalc().p.dias||0)+ +b.dataset.pgd);
    else if(b=e.target.closest('[data-pgc]')){const id=b.dataset.pgc,s=pagoCalc().gs.some(x=>x.ID===id)?PG.no:PG.si;s.has(id)?s.delete(id):s.add(id);PG.ver=true;draw()}
    else if(e.target.closest('[data-pgv]')){PG.ver=!PG.ver;draw()}};
  box.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='pgD'){e.preventDefault();e.target.blur()}}; // que no guarde el formulario
  box.onchange=e=>{if(e.target.id==='pgD')dias(num(e.target.value))};
}
const pagoRedraw=()=>{if($('#pgR'))$('#pgR').innerHTML=pagoRes()};
/* Guarda el pago y pasa panier y nota de gastos a «Pagado». Devuelve false si falta algo. */
function pagoGuardar(){
  const c=pagoCalc(),f=F.fecha,a=F.dep,mes=c.p.prev,id=uid('IP');
  if(isCOP(acc(a))){toast(t('Elige una cuenta en euros'));return false}
  if(c.todo){toast(t('Ese pago ya está registrado'));return false}
  if(!c.pSi&&c.p.dias==null){toast(t('Escribe primero el número de días'));return false}
  if(!c.pan&&!c.nota){toast(t('Marca al menos un gasto o escribe los días del panier'));return false}
  if(c.pan>0){
    commit('Ingresos','add',{ID:id,Fecha:f,Mes:f.slice(0,7),Concepto:PANIER,Valor:c.pan,Divisa:'EUR',Cuenta:a,Notas:t('{n} días de {m}',{n:c.p.dias,m:mesLargo(mes)}),Origen:'App'});
    commit('Panier','upd',{Mes:mes,Dias:c.p.dias,Tarifa:c.p.tar,Estado:'Pagado',IngresoID:id,Fecha:f,Valor:c.pan});
  }
  if(c.nota>0){
    const prev=c.nSi&&c.n.row;                          // la nota ya estaba pagada y ahora llega un gasto atrasado: se suma a ella
    commit('Reembolsos','upd',{Mes:mes,Estado:'Pagado',IngresoID:prev?prev.IngresoID||'':id,Fecha:prev&&prev.Fecha||f,Valor:r2(c.nota+(prev?num(prev.Valor):0)),Cuenta:prev&&prev.Cuenta||a});
    if(c.pag.length||!c.gs.length||c.tar.length)c.gs.forEach(x=>{if(PG.no.has(x.ID))commit('Movimientos','upd',{ID:x.ID,Reemb:'No pagado'})});
    c.tar.forEach(x=>commit('Movimientos','upd',{ID:x.ID,Reemb:'Pagado con '+mes}));
  }
  if(c.dif)pagoAjuste(mes,r2(c.dif+pagoDif(mes)),a,f);
  pagoReset();return true;
}
/* Un pago ya registrado: sus partes, y la opción de deshacerlo entero para volver a escribirlo */
function pagoDlg(mes,after=render){
  const m=nextMonth(mes),p=panierInfo(m),n=reembInfo(m),ing=p.ing&&pagoId(p.ing.ID)?p.ing:null,row=n&&n.row&&pagoId(n.row.IngresoID)?n.row:null,x=ing||row;if(!x)return;
  const d=pagoDif(mes),tot=r2((ing?num(ing.Valor):0)+(row?num(row.Valor):0)+d);
  sheet(`<div class="tpb"><h2>${t('Pago empresa')}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div>${row_(t('Recibido'),eur(tot),`${accName(x.Cuenta)} · ${diaCorto(x.Fecha)}`)}${ing?row_(t('Panier repas'),eur(num(ing.Valor)),ing.Notas):''}${row?row_(t('Nota de gastos'),eur(num(row.Valor)),t('Adelantado en {m}',{m:mesMin(mes)})):''}${d?row_(t('Diferencia'),signed(d),t('ajuste, no es ingreso')):''}</div>
    <p class="ty">${t('Para corregirlo, deshazlo y regístralo de nuevo en Añadir. Los días del panier se cambian en Resumen.')}</p>
    <div class="fb"><button class="bt rd" data-del>${t('Deshacer este pago')}</button><button class="bt" data-x>${t('Cerrar')}</button></div>`);
  wireSheet(()=>{},()=>{if(!confirm(t('¿Deshacer este pago? {c} bajará {v} y todo volverá a «No pagado».',{c:accName(x.Cuenta),v:eur(tot)})))return;
    if(ing){commit('Ingresos','del',{ID:ing.ID});commit('Panier','upd',{Mes:mes,Estado:'',IngresoID:'',Fecha:'',Valor:''})}
    if(row){commit('Reembolsos','upd',{Mes:mes,Estado:'No pagado',IngresoID:'',Fecha:'',Valor:'',Cuenta:''});
      DATA.Movimientos.filter(g=>g.Reemb==='Pagado con '+mes||(g.Mes===mes&&g.Reemb==='No pagado')).forEach(g=>commit('Movimientos','upd',{ID:g.ID,Reemb:g.Mes===mes?'':'No pagado'}))}
    pagoAjuste(mes,0);closeSheet();after();toast(t('Pago deshecho'))});
}
const row_=(a,b,s)=>row(esc(a),b,s?esc(s):'');
