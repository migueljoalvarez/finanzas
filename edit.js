"use strict";
/* Filas de movimientos (listas) y hojas para editar gastos, ingresos, transferencias y ajustes de saldo. */
function itemHtml(m){
  return `<button class="it" data-mov="${esc(m.ID)}">${DOT.gasto(m.Categoria)}<span class="tx"><b>${esc(m.Detalles||m.Categoria)}</b><small>${esc(m.Categoria)} · ${esc(accName(m.Cuenta))}</small></span>
   <span class="am">${money(num(m.Yo),m.Divisa)}${num(m.Yo)!==num(m.Valor)?`<small>${t('de {v}',{v:money(num(m.Valor),m.Divisa)})}</small>`:''}</span></button>`;
}
const incHtml=i=>`<button class="it" data-inc="${esc(i.ID)}">${DOT.ingreso()}<span class="tx"><b>${esc(i.Concepto)}</b><small>${i.Cuenta?t('Depositado en {c}',{c:esc(accName(i.Cuenta))}):t('Sin cuenta')}</small></span><span class="am pos">+${money(num(i.Valor),i.Divisa)}</span></button>`;
const trfHtml=x=>`<button class="it" data-trf="${esc(x.ID)}">${DOT.trf()}<span class="tx"><b>${esc(accName(x.Desde)||'?')} → ${esc(accName(x.Hacia))}</b><small>${esc(x.Notas||t('Transferencia'))}</small></span><span class="am">${money(num(x.Valor),x.Divisa)}${x.ValorRecibido!==''&&x.ValorRecibido!=null?`<small>${money(num(x.ValorRecibido),x.DivisaRecibida)}</small>`:''}</span></button>`;
const reebHtml=r=>`<button class="it" data-ree="${esc(r.Mes)}">${DOT.reemb()}<span class="tx"><b>${t('Nota de gastos de {m}',{m:mesNom(r.Mes).toLowerCase()})}</b><small>${t('No es ingreso')} · ${esc(accName(r.Cuenta))}</small></span><span class="am pos">+${money(num(r.Valor),'EUR')}</span></button>`;
function bindItems(root,after){
  root.onclick=e=>{const b=e.target.closest('[data-mov],[data-inc],[data-trf],[data-aj],[data-ree]');if(!b)return;
    if(b.dataset.mov)editMov(b.dataset.mov,after);else if(b.dataset.inc)editInc(b.dataset.inc,after);else if(b.dataset.trf)editTrf(b.dataset.trf,after);else if(b.dataset.ree)notaDlg(nextMonth(b.dataset.ree),after);else editAjuste(b.dataset.aj,after)};
}
const delBtn=()=>`<button class="bt rd" data-del>${t('Eliminar')}</button>`;
function wireSheet(onOk,onDel){$('#dlg').onclick=e=>{if(e.target.closest('[data-x]'))closeSheet();else if(e.target.closest('[data-ok]'))onOk();else if(onDel&&e.target.closest('[data-del]'))onDel()}}
const accSel=(id,list,sel,empty)=>`<select id="${id}">${empty?`<option value="">${empty}</option>`:''}${accOpts(list,sel)}</select>`;
const histNote=x=>x.Origen==='Histórico'?`<p class="ty">${t('Movimiento histórico del Excel: ya está incluido en el saldo de partida de la cuenta.')}</p>`:'';

function editMov(id,after=render){
  const m=DATA.Movimientos.find(x=>x.ID===id);if(!m)return;
  const accs=DATA.Cuentas.filter(a=>(isActive(a)&&a.Pagos!=='No'&&hasBalance(a))||a.Codigo===m.Cuenta);
  sheet(`<div class="tpb"><h2>${t('Editar gasto')}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="fl"><label for="eCat">${t('Categoría')}</label><input id="eCat" value="${esc(m.Categoria)}" autocomplete="off"><div class="sgs" id="eCs"></div></div>
    <div class="fl"><label for="eDet">${t('Detalles')}</label><input id="eDet" value="${esc(m.Detalles)}"></div>
    <div class="fl"><label for="eAcc">${t('Pagado con')}</label>${accSel('eAcc',accs,m.Cuenta)}</div>
    <div class="two"><div class="fl"><label for="eVal">${t('Valor')}</label><input id="eVal" inputmode="decimal" value="${inp(m.Valor)}"></div><div class="fl"><label for="eFec">${t('Fecha')}</label><input type="date" id="eFec" value="${esc(m.Fecha)}"></div></div>
    <div class="two"><div class="fl"><label for="eYo">${esc(NY())}</label><input id="eYo" inputmode="decimal" value="${inp(m.Yo)}"></div><div class="fl"><label for="ePa">${esc(NP())}</label><input id="ePa" inputmode="decimal" value="${inp(m.Pareja)}"></div><div class="fl"><label for="eRe">${esc(NR())}</label><input id="eRe" inputmode="decimal" value="${inp(m.Reembolsable)}"></div></div>
    <p class="ty">${t('Lo que no se reparta queda como «Otros».')}</p>${histNote(m)}
    ${btns(delBtn())}`);
  wireCat($('#eCat'),$('#eCs'),()=>{},true);
  wireSheet(()=>{
    const v=r2(num($('#eVal').value)),yo=r2(num($('#eYo').value)),pa=r2(num($('#ePa').value)),re=r2(num($('#eRe').value)),f=$('#eFec').value,a=$('#eAcc').value,det=$('#eDet').value.trim();
    if(!(v>0))return toast(t('Escribe un valor'));
    resolveCat($('#eCat').value,cat=>{
      commit('Movimientos','upd',{ID:id,Detalles:det,Valor:v,Divisa:acc(a).Divisa||m.Divisa,Fecha:f,Mes:f.slice(0,7),Categoria:cat,Cuenta:a,Yo:yo,Pareja:pa,Reembolsable:re,Otros:r2(v-yo-pa-re)});
      closeSheet();after();toast(t('Actualizado ✓'))})},
    ()=>{if(confirm(t('¿Eliminar este gasto?'))){commit('Movimientos','del',{ID:id});closeSheet();after();toast(t('Eliminado'))}});
}
function editInc(id,after=render){
  const i=DATA.Ingresos.find(x=>x.ID===id);if(!i)return;
  if(pagoId(id)){const p=DATA.Panier.find(r=>r.IngresoID===id);if(p)return pagoDlg(p.Mes,after)}  // forma parte de un «Pago empresa»
  const accs=DATA.Cuentas.filter(a=>(isActive(a)&&hasBalance(a))||a.Codigo===i.Cuenta);
  sheet(`<div class="tpb"><h2>${t('Editar ingreso')}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="fl"><label for="iC">${t('Concepto')}</label><input id="iC" value="${esc(i.Concepto)}"></div>
    <div class="fl"><label for="iA">${t('Depositado en')}</label>${accSel('iA',accs,i.Cuenta,t('— Sin cuenta —'))}</div>
    <div class="two"><div class="fl"><label for="iV">${t('Valor')}</label><input id="iV" inputmode="decimal" value="${inp(i.Valor)}"></div><div class="fl"><label for="iF">${t('Fecha')}</label><input type="date" id="iF" value="${esc(i.Fecha)}"></div></div>
    ${histNote(i)}${btns(delBtn())}`);
  const pn=DATA.Panier.find(r=>r.IngresoID===i.ID);
  wireSheet(()=>{const f=$('#iF').value,a=$('#iA').value;commit('Ingresos','upd',{ID:i.ID,Concepto:$('#iC').value.trim(),Cuenta:a,Divisa:a?acc(a).Divisa:i.Divisa,Valor:r2(num($('#iV').value)),Fecha:f,Mes:f.slice(0,7)});closeSheet();after();toast(t('Actualizado ✓'))},
    ()=>{if(confirm(t('¿Eliminar este ingreso?'))){commit('Ingresos','del',{ID:i.ID});if(pn)commit('Panier','upd',{Mes:pn.Mes,Estado:'',IngresoID:'',Fecha:'',Valor:''});closeSheet();after()}});
}
function editTrf(id,after=render){
  const x=DATA.Transferencias.find(y=>y.ID===id);if(!x)return;
  const accs=DATA.Cuentas.filter(a=>(isActive(a)&&hasBalance(a))||a.Codigo===x.Desde||a.Codigo===x.Hacia);
  sheet(`<div class="tpb"><h2>${t('Editar transferencia')}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="two"><div class="fl"><label for="tD">${t('Sale de')}</label>${accSel('tD',accs,x.Desde)}</div><div class="fl"><label for="tH">${t('Entra a')}</label>${accSel('tH',accs,x.Hacia)}</div></div>
    <div class="two"><div class="fl"><label for="tV">${t('Valor')}</label><input id="tV" inputmode="decimal" value="${inp(x.Valor)}"></div><div class="fl"><label for="tR">${t('Recibido (si otra divisa)')}</label><input id="tR" inputmode="decimal" value="${inp(x.ValorRecibido)}"></div></div>
    <div class="fl"><label for="tF">${t('Fecha')}</label><input type="date" id="tF" value="${esc(x.Fecha)}"></div>
    <div class="fl"><label for="tN">${t('Notas')}</label><input id="tN" value="${esc(x.Notas)}"></div>
    ${histNote(x)}${btns(delBtn())}`);
  wireSheet(()=>{const f=$('#tF').value,d=$('#tD').value,h=$('#tH').value;if(d===h)return toast(t('Elige dos cuentas distintas'));
      const dd=acc(d).Divisa||'EUR',hd=acc(h).Divisa||'EUR',rec=dd!==hd?r2(num($('#tR').value)):'';
      commit('Transferencias','upd',{ID:id,Desde:d,Hacia:h,Valor:r2(num($('#tV').value)),Divisa:dd,ValorRecibido:rec,DivisaRecibida:dd!==hd?hd:'',Fecha:f,Mes:f.slice(0,7),Notas:$('#tN').value.trim()});closeSheet();after();toast(t('Actualizado ✓'))},
    ()=>{if(confirm(t('¿Eliminar esta transferencia?'))){commit('Transferencias','del',{ID:id});closeSheet();after()}});
}
/* Ajustar saldo: cuadrar con el banco o sumar/restar (intereses, céntimos…) */
function ajusteDlg(code,aj,after=render){
  const a=acc(code),cur=balance(code)-(aj?num(aj.Valor):0);let mode=aj?'manual':'banco';
  const draw=()=>{sheet(`<div class="tpb"><h2>${aj?t('Editar ajuste'):t('Ajustar saldo')} · ${esc(a.Nombre)}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    ${aj?'':seg('aj',[['banco',t('Cuadrar con mi banco')],['manual',t('Sumar o restar')]],mode)}
    ${mode==='banco'?`<div class="fl"><label for="ajBank">${t('Saldo que ves en la app de tu banco')}</label><input id="ajBank" inputmode="decimal" placeholder="${inp(cur)}"></div><p class="ty" id="ajDiff">${t('Saldo en la app')}: ${money(cur,a.Divisa)}</p>`:
     `<div class="two"><div class="fl"><label for="ajSign">${t('Operación')}</label><select id="ajSign"><option value="1">＋ ${t('Sumar')}</option><option value="-1" ${aj&&num(aj.Valor)<0?'selected':''}>− ${t('Restar')}</option></select></div>
      <div class="fl"><label for="ajVal">${t('Valor del ajuste')}</label><input id="ajVal" inputmode="decimal" value="${aj?inp(Math.abs(num(aj.Valor))):''}" placeholder="0,02"></div></div>`}
    <div class="two"><div class="fl"><label for="ajTipo">${t('Tipo')}</label><select id="ajTipo">${AJ_TIPOS.map(x=>`<option value="${x}" ${(aj?aj.Tipo:(mode==='banco'?'Redondeo':'Intereses'))===x?'selected':''}>${t(x)}</option>`).join('')}</select></div>
    <div class="fl"><label for="ajF">${t('Fecha')}</label><input type="date" id="ajF" value="${aj?esc(aj.Fecha):today()}"></div></div>
    <div class="fl"><label for="ajN">${t('Notas (opcional)')}</label><input id="ajN" value="${aj?esc(aj.Notas):''}"></div>
    ${btns(aj?`<button class="bt rd" data-del>${t('Quitar')}</button>`:'')}`);
    $$('[data-seg=aj]').forEach(b=>b.onclick=()=>{mode=b.dataset.val;draw()});
    if($('#ajBank'))$('#ajBank').oninput=e=>{const d=r2(num(e.target.value)-cur);$('#ajDiff').textContent=e.target.value.trim()?`${t('Ajuste')}: ${signed(d,a.Divisa)}`:`${t('Saldo en la app')}: ${money(cur,a.Divisa)}`};
    wireSheet(()=>{
      let v;if(mode==='banco'){if(!$('#ajBank').value.trim())return toast(t('Escribe el saldo de tu banco'));v=r2(num($('#ajBank').value)-cur)}
      else v=r2(num($('#ajVal').value)*num($('#ajSign').value));
      if(!v){toast(mode==='banco'?t('Ya cuadra, no hace falta ajuste ✓'):t('Escribe un valor'));if(mode==='banco')closeSheet();return}
      const f=$('#ajF').value||today();
      commit('Ajustes',aj?'upd':'add',{ID:aj?aj.ID:uid('A'),Fecha:f,Mes:f.slice(0,7),Cuenta:code,Valor:v,Divisa:a.Divisa||'EUR',Tipo:$('#ajTipo').value,Notas:$('#ajN').value.trim()});
      closeSheet();after();toast(t('Ajuste guardado ✓'))},
      ()=>{if(confirm(t('¿Quitar este ajuste?'))){commit('Ajustes','del',{ID:aj.ID});closeSheet();after();toast(t('Ajuste quitado'))}});
  };
  draw();
}
function editAjuste(id,after){const x=DATA.Ajustes.find(a=>a.ID===id);if(x&&/^AP\d{4}-\d\d$/.test(id))return pagoDlg(id.slice(2),after);if(x)ajusteDlg(x.Cuenta,x,after)}
