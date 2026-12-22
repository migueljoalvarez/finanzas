"use strict";
/* Lo que la empresa paga hacia el 20 del mes siguiente, en dos tarjetas separadas del Resumen:
   - Panier repas: días × monto fijo. Es un INGRESO (al marcarlo Pagado se crea en Ingresos).
   - Nota de gastos: todo lo adelantado el mes anterior. Es un REEMBOLSO (sube el saldo de la cuenta, no los ingresos).
   Los cálculos están en calc.js (panierInfo, reembInfo). */
const mesMin=m=>mesNom(m).toLowerCase();
const cobroBtns=(k,st)=>`<div class="pay" role="group" aria-label="${t('Estado')}"><button data-pay="${k}|si" class="si" aria-pressed="${st==='si'}">${ic('ok')}${t('Pagado')}</button><button data-pay="${k}|no" class="no" aria-pressed="${st==='no'}">${t('No pagado')}</button></div>`;
const cobroSt=(st,on)=>st==='ver'?`<p class="ver0">${t('Por verificar: la app no sabe si se pagó. Márcalo tú.')}</p>`:st==='si'?`<p class="ok0">${on}</p>`:'';
function cobrosHtml(m){
  const p=panierInfo(m),n=reembInfo(m),mm=mesMin(prevMonth(m)),lock=p.st==='si';
  const recP=p.fecha?t('Recibido: {v} el {d}',{v:eur(p.rec,2),d:diaCorto(p.fecha)}):t('Recibido: {v}',{v:eur(p.rec,2)});
  const recN=n&&(n.row&&n.row.Fecha?t('Recibido: {v} el {d}',{v:eur(n.rec,2),d:diaCorto(n.row.Fecha)}):t('Recibido: {v}',{v:eur(n.rec,2)}));
  return `<div class="blk"><h2>${t('Pagos de {r} en {m}',{r:esc(NR()),m:mesMin(m)})}</h2>
    <div class="card cob"><div class="coh"><div><b>${t('Panier repas')}</b><small>${t('Días de {m}',{m:mm})} · ${t('es un ingreso')}</small></div><strong>${eur(lock?p.rec:p.v,2)}</strong></div>
      ${lock&&p.dias==null?'':`<div class="dys"><button type="button" data-dd="-1" ${lock?'disabled':''} aria-label="${t('Un día menos')}">−</button><input id="pDias" inputmode="numeric" value="${p.dias??''}" placeholder="0" ${lock?'disabled':''} aria-label="${t('Número de días')}"><button type="button" data-dd="1" ${lock?'disabled':''} aria-label="${t('Un día más')}">+</button><span>${t('días')} × ${eur(p.tar,2)}</span></div>`}
      ${cobroSt(p.st,recP)}${cobroBtns('pan',p.st)}</div>
    <div class="card cob"><div class="coh"><div><b>${t('Nota de gastos')}</b><small>${t('Adelantado en {m}',{m:mm})} · ${t('es un reembolso')}</small></div><strong>${eur(n?n.v:0,2)}</strong></div>
      ${n?cobroSt(n.st,recN)+cobroBtns('nota',n.st):`<p class="ty">${t('No adelantaste nada ese mes.')}</p>`}</div></div>`;
}
/* Conecta los botones de las dos tarjetas. after() vuelve a dibujar la pantalla. */
function bindCobros(root,m,after){
  const setDias=d=>{d=Math.min(62,Math.max(0,Math.round(d*2)/2));commit('Panier','upd',{Mes:prevMonth(m),Dias:d,Tarifa:panierDia()});after()};
  $$('[data-dd]',root).forEach(b=>b.onclick=()=>setDias((panierInfo(m).dias||0)+ +b.dataset.dd));
  if($('#pDias',root))$('#pDias',root).onchange=e=>setDias(num(e.target.value));
  $$('[data-pay]',root).forEach(b=>b.onclick=()=>{
    const [k,v]=b.dataset.pay.split('|'),x=k==='pan'?panierInfo(m):reembInfo(m);
    if(v==='si'){
      if(k==='pan'&&x.st!=='si'&&!x.v)return toast(t('Escribe primero el número de días'));
      if(k==='pan'&&x.st==='si'&&x.ing)return editInc(x.ing.ID,after);
      return cobroDlg(k,m,after);
    }
    if(x.st!=='no')cobroNo(k,m,after);
  });
}
/* Marcar como no pagado (deshace lo que se creó al marcarlo pagado) */
function cobroNo(k,m,after){
  const x=k==='pan'?panierInfo(m):reembInfo(m);
  if(k==='pan'){
    if(x.ing&&!x.own){toast(t('Este ingreso está en Movimientos. Bórralo ahí si no llegó.'));return editInc(x.ing.ID,after)}
    if(x.ing&&!confirm(t('¿Marcar como no pagado? Se borra el ingreso de {v}.',{v:eur(x.rec,2)})))return;
    if(x.ing)commit('Ingresos','del',{ID:x.ing.ID});
    commit('Panier','upd',{Mes:x.prev,Estado:'No pagado',IngresoID:'',Fecha:'',Valor:''});
  }else{
    if(x.row&&x.row.Cuenta&&!confirm(t('¿Marcar como no pagado? Se quitan {v} de {c}.',{v:eur(x.rec,2),c:accName(x.row.Cuenta)})))return;
    commit('Reembolsos','upd',{Mes:x.prev,Estado:'No pagado',IngresoID:'',Fecha:'',Valor:'',Cuenta:''});
  }
  after();toast(t('Marcado como no pagado'));
}
/* Marcar como pagado: confirma monto, cuenta y fecha. En los meses del Excel antiguo, por defecto no mueve ningún saldo. */
function cobroDlg(k,m,after){
  const pan=k==='pan',x=pan?panierInfo(m):reembInfo(m);if(!x)return;
  const cur=!pan&&x.row&&x.st==='si'?x.row:null,mm=mesMin(x.prev);
  const deps=DATA.Cuentas.filter(a=>(isActive(a)&&hasBalance(a)&&a.Tipo==='Corriente'&&!isCOP(a))||(cur&&a.Codigo===cur.Cuenta));
  const last=[...DATA.Ingresos.filter(i=>i.Cuenta&&esPanier(i)),...DATA.Reembolsos.filter(r=>r.Cuenta)].sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha))).find(i=>deps.some(a=>a.Codigo===i.Cuenta));
  const def=(cur&&cur.Cuenta)||(last&&last.Cuenta)||(deps.find(a=>/bourso/i.test(a.Codigo)&&miParte(a)===1)||deps[0]||{}).Codigo||'';
  const f0=(cur&&cur.Fecha)||(today().slice(0,7)===m?today():`${m}-20`);
  const inc0=cur?!cur.Cuenta:x.hist;
  sheet(`<div class="tpb"><h2>${pan?t('Panier repas de {m}',{m:mm}):t('Nota de gastos de {m}',{m:mm})}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <p>${pan?t('{n} días × {v}. Se guarda como ingreso.',{n:x.dias,v:eur(x.tar,2)}):t('Adelantaste {v}. Es un reembolso: sube el saldo de la cuenta, no tus ingresos.',{v:eur(x.v,2)})}</p>
    <div class="fl"><label for="rV">${t('Monto recibido')}</label><input id="rV" inputmode="decimal" value="${r2(x.rec).toFixed(2).replace('.',',')}"></div>
    ${x.hist?`<div class="rw"><span>${t('Ya está en el saldo de mi Excel')}<small>${t('Activado: solo cambia el estado, sin tocar cuentas ni ingresos.')}</small></span>${sw('rH',inc0,t('Ya está en el saldo de mi Excel'))}</div>`:''}
    <div id="rBox" ${inc0?'hidden':''}><div class="fl"><label for="rA">${t('Cuenta donde llegó')}</label><select id="rA">${accOpts(deps,def)}</select></div>
    <div class="fl"><label for="rF">${t('Fecha')}</label><input id="rF" type="date" value="${esc(f0)}"></div></div>
    ${btns('','Marcar como pagado')}`);
  if($('#rH'))$('#rH').onclick=()=>setTimeout(()=>{$('#rBox').hidden=swOn('rH')});
  wireSheet(()=>{
    const v=r2(num($('#rV').value)),solo=$('#rH')&&swOn('rH'),a=solo?'':$('#rA').value,f=solo?'':$('#rF').value||f0;
    if(!(v>0))return toast(t('Escribe un valor'));if(!solo&&!a)return toast(t('Elige dónde se depositó'));
    if(pan){
      let id='';
      if(!solo){id=uid('I');commit('Ingresos','add',{ID:id,Fecha:f,Mes:f.slice(0,7),Concepto:PANIER,Valor:v,Divisa:'EUR',Cuenta:a,Notas:t('{n} días de {m}',{n:x.dias,m:mesLargo(x.prev)}),Origen:'App'})}
      commit('Panier','upd',{Mes:x.prev,Dias:x.dias,Tarifa:x.tar,Estado:'Pagado',IngresoID:id,Fecha:f,Valor:v});
    }else commit('Reembolsos','upd',{Mes:x.prev,Estado:'Pagado',IngresoID:'',Fecha:f,Valor:v,Cuenta:a});
    closeSheet();after();toast(pan?t('Panier repas pagado ✓'):t('Nota de gastos pagada ✓'))});
}
