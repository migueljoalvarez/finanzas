"use strict";
/* Lo que la empresa paga hacia el 20 del mes siguiente, en dos tarjetas del Resumen: panier repas (días × monto fijo, INGRESO)
   y nota de gastos (lo adelantado el mes anterior, REEMBOLSO). El estado es automático: «No pagado» hasta que se registra el
   pago en Añadir → Ingreso → Pago empresa (pago.js). Los cálculos están en calc.js (panierInfo, reembInfo). */
const mesMin=m=>mesNom(m).toLowerCase();
const cobroSt=st=>`<span class="cst ${st}">${st==='si'?ic('ok')+t('Pagado'):st==='no'?t('No pagado'):t('Mes de tu Excel')}</span>`;
function cobrosHtml(m){
  const p=panierInfo(m),n=reembInfo(m),mm=mesMin(prevMonth(m)),si=p.st==='si';
  const rec=(v,f)=>`<p class="ok0">${f?t('Recibido: {v} el {d}',{v:eur(v),d:diaCorto(f)}):t('Recibido: {v}',{v:eur(v)})}</p>`;
  const mod=k=>`<button type="button" class="qt mod" data-mod="${k}">${t('Ver o corregir este pago')}</button>`;
  const falta=p.st==='no'||(n&&n.st==='no');
  return `<div class="blk"><h2>${t('Pagos de {r} en {m}',{r:esc(NR()),m:mesMin(m)})}</h2>
    <div class="card cob"><div class="coh"><div><b>${t('Panier repas')}</b><small>${t('Días de {m}',{m:mm})} · ${t('es un ingreso')}</small></div><strong>${eur(si||p.dias==null?p.rec:p.v)}</strong></div>
      <div class="dys"><button type="button" data-dd="-1" aria-label="${t('Un día menos')}">−</button><input id="pDias" inputmode="numeric" value="${p.dias??''}" placeholder="0" aria-label="${t('Número de días')}"><button type="button" data-dd="1" aria-label="${t('Un día más')}">+</button><span>${t('días')} × ${eur(p.tar)}</span></div>
      ${cobroSt(p.st)}${si?rec(p.rec,p.fecha)+(p.ing||p.row?mod('pan'):''):''}</div>
    <div class="card cob"><div class="coh"><div><b>${t('Nota de gastos')}</b><small>${t('Adelantado en {m}',{m:mm})} · ${t('es un reembolso')}</small></div><strong>${eur(n?n.v:0)}</strong></div>
      ${!n?`<p class="ty">${t('No adelantaste nada ese mes.')}</p>`:cobroSt(n.st)+(n.st==='si'?rec(n.rec,n.row&&n.row.Fecha)+(n.row?mod('nota'):''):'')
        +(n.np.length?`<div class="npl"><b>${t('No pagado')}</b>${n.np.map(x=>`<div class="rw"><span>${esc(x.Detalles||x.Categoria)}<small>${diaCorto(x.Fecha)}</small></span><span>${eur(num(x.Reembolsable))}</span></div>`).join('')}</div>`:'')}</div>
    ${falta&&m<=today().slice(0,7)?`<button type="button" class="bt gh wide" data-pago>${ic('add')}${t('Registrar el pago de la empresa')}</button>`:''}</div>`;
}
/* Conecta las tarjetas. after() vuelve a dibujar la pantalla. */
function bindCobros(root,m,after){
  $$('[data-dd]',root).forEach(b=>b.onclick=()=>{panierDias(m,(panierInfo(m).dias||0)+ +b.dataset.dd);after()});
  if($('#pDias',root))$('#pDias',root).onchange=e=>{panierDias(m,num(e.target.value));after()};
  if($('[data-pago]',root))$('[data-pago]',root).onclick=()=>{const f=cobroFecha(m);openAdd();F.tipo='ingreso';F.concepto=PAGO;F.fecha=f;F.dep=cobroCuenta()||F.dep;renderAdd()};
  $$('[data-mod]',root).forEach(b=>b.onclick=()=>{
    if(b.dataset.mod==='nota')return notaDlg(m,after);
    const p=panierInfo(m);if(p.ing)editInc(p.ing.ID,after);else if(p.row&&confirm(t('¿Marcar como no pagado?'))){commit('Panier','upd',{Mes:p.prev,Estado:'',IngresoID:'',Fecha:'',Valor:''});after()}});
}
/* Días del panier: siempre editables. Si ya está pagado, cambia el ingreso; si llegó con un «Pago empresa», la cuenta no se
   mueve (subió lo que la empresa pagó): el cambio pasa a la diferencia. */
function panierDias(m,d){
  d=Math.min(62,Math.max(0,Math.round(d*2)/2));const p=panierInfo(m),tar=p.st==='si'?p.tar:panierDia(),v=r2(d*tar),r={Mes:p.prev,Dias:d,Tarifa:tar};
  if(p.st==='si'){r.Valor=v;
    if(p.ing){const own=p.own&&p.ing.Origen==='App';
      if(pagoId(p.ing.ID))pagoAjuste(p.prev,r2(pagoDif(p.prev)+num(p.ing.Valor)-v),p.ing.Cuenta,p.ing.Fecha);
      commit('Ingresos','upd',{ID:p.ing.ID,Valor:v,...(own?{Notas:t('{n} días de {m}',{n:d,m:mesLargo(p.prev)})}:{})})}}
  commit('Panier','upd',r);
}
/* Cuenta donde llegó el último pago de la empresa (o la corriente principal) y fecha habitual */
function cobroCuentas(extra){return DATA.Cuentas.filter(a=>(isActive(a)&&hasBalance(a)&&a.Tipo==='Corriente'&&!isCOP(a))||(extra&&a.Codigo===extra))}
function cobroCuenta(){
  const deps=cobroCuentas(),last=[...DATA.Ingresos.filter(i=>i.Cuenta&&esPanier(i)),...DATA.Reembolsos.filter(r=>r.Cuenta&&r.Estado!=='No pagado')].sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha))).find(i=>deps.some(a=>a.Codigo===i.Cuenta));
  return (last&&last.Cuenta)||(deps.find(a=>/bourso/i.test(a.Codigo)&&miParte(a)===1)||deps[0]||{}).Codigo||'';
}
const cobroFecha=m=>today().slice(0,7)===m?today():`${m}-20`;
/* Nota de gastos ya pagada. Si vino con un «Pago empresa» se abre ese pago; si se marcó en la versión 4, se corrige aquí. */
function notaDlg(m,after){
  const x=reembInfo(m);if(!x||!x.row)return;const r=x.row;
  if(pagoId(r.IngresoID))return pagoDlg(x.prev,after);
  const deps=cobroCuentas(r.Cuenta);
  sheet(`<div class="tpb"><h2>${t('Nota de gastos de {m}',{m:mesMin(x.prev)})}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="fl"><label for="rV">${t('Monto recibido')}</label><input id="rV" inputmode="decimal" value="${inp(x.rec)}"></div>
    ${r.Cuenta?`<div class="fl"><label for="rA">${t('Cuenta donde llegó')}</label><select id="rA">${accOpts(deps,r.Cuenta)}</select></div>
    <div class="fl"><label for="rF">${t('Fecha')}</label><input id="rF" type="date" value="${esc(r.Fecha)}"></div>`:`<p class="ty">${t('Ya está incluida en el saldo de tu Excel: no mueve ninguna cuenta.')}</p>`}
    ${btns(`<button class="bt rd" data-del>${t('No pagado')}</button>`)}`);
  wireSheet(()=>{const v=r2(num($('#rV').value));if(!(v>0))return toast(t('Escribe un valor'));
      commit('Reembolsos','upd',{Mes:x.prev,Valor:v,...(r.Cuenta?{Cuenta:$('#rA').value,Fecha:$('#rF').value||r.Fecha}:{})});closeSheet();after();toast(t('Guardado'))},
    ()=>{commit('Reembolsos','upd',{Mes:x.prev,Estado:'No pagado',Fecha:'',Valor:'',Cuenta:''});closeSheet();after();toast(t('Marcado como no pagado'))});
}
