"use strict";
/* Pantalla Cuentas: patrimonio, cuentas agrupadas por banco y por tipo, detalle de cada cuenta y su configuración. */
let ACC_OPEN='',SHOW_INACT=false;
const typeName=x=>x==='Ahorro'?t('Ahorro'):x==='Externa'?t('Sin saldo'):t('Cuenta corriente');
const bankName=a=>a.Banco||t('Sin banco');
function renderAcc(){
  if(ACC_OPEN&&DATA.Cuentas.some(a=>a.Codigo===ACC_OPEN))return renderAccDetail(ACC_OPEN);
  ACC_OPEN='';
  const el=$('#v-acc'),P=patrimonio(null);
  const act=DATA.Cuentas.filter(a=>isActive(a)&&hasBalance(a)),ina=DATA.Cuentas.filter(a=>!isActive(a));
  const banks=[...new Set(act.map(bankName))].sort((a,b)=>{const ca=act.filter(x=>bankName(x)===a).every(isCOP),cb=act.filter(x=>bankName(x)===b).every(isCOP);return ca-cb||(a===t('Sin banco'))-(b===t('Sin banco'))||a.localeCompare(b)});
  const accR=a=>{const b=balance(a.Codigo),mp=miParte(a);return `<button class="ac" data-acc="${esc(a.Codigo)}"><span class="tx"><b>${esc(a.Nombre)}</b>${mp<1&&hasBalance(a)?`<small>${t('tu parte')} ${money(r2(b*mp),a.Divisa)}</small>`:''}${hasBalance(a)&&!isCOP(a)&&!inPatrimonio(a)?`<small class="fp">${t('fuera del patrimonio')}</small>`:''}</span><span class="am ${b<0?'xs':''}">${hasBalance(a)?money(b,a.Divisa):''}</span></button>`};
  const bankS=bk=>{const list=act.filter(a=>bankName(a)===bk),solo=list.every(isCOP),su=list.filter(a=>solo||!isCOP(a)),div=solo?'COP':'EUR', // total = suma de las cuentas de la lista (los pesos, aparte)
      tot=r2(su.reduce((s,a)=>s+balance(a.Codigo),0)),mio=r2(su.reduce((s,a)=>s+balance(a.Codigo)*miParte(a),0)),g=x=>{const r=list.filter(a=>a.Tipo===x);return r.length?`<p class="ty">${typeName(x)}</p>${r.map(accR).join('')}`:''};
    return `<section class="bk"><button class="bh" data-bank="${esc(bk)}">${bankLogo(bk)}<span class="bn"><h2>${esc(bk)}</h2><small>${solo&&mio===tot?t('en pesos, aparte'):`${t('mi parte')} <b>${money(mio,div)}</b>`}</small></span><strong>${money(tot,div)}</strong></button>${g('Corriente')}${g('Ahorro')}</section>`};
  el.innerHTML=`<div class="hx"><p>${t('Patrimonio, tu parte')}</p>${bigN('pt',P.tot)}
    <p class="ty">${t('Corriente')} ${eur(P.by.Corriente||0)} · ${t('Ahorro')} ${eur(P.by.Ahorro||0)}</p></div>
    ${banks.map(bankS).join('')}
    <button class="bt wide" data-newacc>${ic('add')}${t('Nueva cuenta')}</button>
    ${ina.length?`<button class="qt ct0" data-sha>${SHOW_INACT?t('Ocultar inactivas'):t('Ver inactivas ({n})',{n:ina.length})}</button>${SHOW_INACT?`<section class="bk">${ina.map(accR).join('')}</section>`:''}`:''}
    <p class="ty">${t('Toca una cuenta para ver sus movimientos, cuadrar el saldo con tu banco o cambiar su nombre. Toca el nombre de un banco para renombrarlo o cambiar su logo.')}</p>`;
  el.onclick=e=>{let b=e.target.closest('[data-acc]');if(b){ACC_OPEN=b.dataset.acc;renderAcc();scrollTo(0,0);return}
    if(b=e.target.closest('[data-bank]'))return bankEdit(b.dataset.bank);
    if(e.target.closest('[data-sha]')){SHOW_INACT=!SHOW_INACT;renderAcc();return}
    if(e.target.closest('[data-newacc]'))accForm(null)};
  flow(el);
}
function renderAccDetail(code){
  const el=$('#v-acc'),a=acc(code),b=baseOf(code),bal=balance(code),fl=(flowMap()[code]||[]).slice();
  let run=b?num(b.Saldo):0;fl.forEach(x=>{run=r2(run+x.v);x.after=run});fl.reverse();
  let html='',mes='';
  fl.slice(0,300).forEach(x=>{if(x.mes!==mes){if(mes)html+='</section>';mes=x.mes;html+=`<section class="day"><h3>${mesLargo(mes)}</h3>`}
    const attr=x.k==='gasto'?'data-mov':x.k==='ingreso'?'data-inc':x.k==='trf'?'data-trf':x.k==='reemb'?'data-ree':'data-aj';
    html+=`<button class="it" ${attr}="${esc(x.id)}">${x.k==='gasto'?DOT.gasto(x.s):DOT[x.k]()}<span class="tx"><b>${esc(x.t)}</b><small>${diaCorto(x.f)}${x.s&&x.k!=='ingreso'?' · '+esc(x.s):''}</small></span><span class="am ${x.v>0?'pos':''}">${signed(x.v,a.Divisa)}<small>${t('saldo')} ${money(x.after,a.Divisa)}</small></span></button>`});
  if(mes)html+='</section>';
  el.innerHTML=`<div class="sbh"><button data-back aria-label="${t('Volver')}">${ic('back')}</button><h1>${esc(a.Nombre)}</h1></div>
    <div class="hx"><p class="hb">${a.Banco?bankLogo(a.Banco):''}${esc(bankName(a))} · ${typeName(a.Tipo)}${isActive(a)?'':' · '+t('Inactiva')}</p><strong style="font-size:clamp(40px,12vw,58px)" class="${bal<0?'xs':''}">${money(bal,a.Divisa)}</strong>
    ${miParte(a)<1?`<p>${t('Tu parte ({p} %)',{p:Math.round(miParte(a)*100)})}: ${money(r2(bal*miParte(a)),a.Divisa)}</p>`:''}</div>
    <div class="fb" style="justify-content:flex-start"><button class="bt" data-adj>${t('Ajustar saldo')}</button><button class="bt gh" data-edit>${t('Editar cuenta')}</button></div>
    <p class="ty">${b?t('Saldo de partida: {v} (tu Excel, {m}). Todo lo que registras en la app a partir de ahí mueve este saldo.',{v:money(num(b.Saldo),a.Divisa),m:mesLargo(b.Mes)}):t('Esta cuenta no tenía saldo en tu Excel. Usa «Ajustar saldo» para fijar su saldo actual.')}</p>
    <div class="list blk">${html||`<p class="nil">${t('Todavía no hay movimientos nuevos en esta cuenta.')}</p>`}</div>`;
  $('[data-back]',el).onclick=()=>{ACC_OPEN='';renderAcc();scrollTo(0,0)};
  $('[data-adj]',el).onclick=()=>ajusteDlg(code,null,renderAcc);
  $('[data-edit]',el).onclick=()=>accForm(a);
  el.onclick=null;bindItems($('.list',el),renderAcc);
}
const accUsed=c=>DATA.Movimientos.some(m=>m.Cuenta===c)||DATA.Ingresos.some(m=>m.Cuenta===c)||DATA.Transferencias.some(x=>x.Desde===c||x.Hacia===c)||DATA.Reembolsos.some(x=>x.Cuenta===c)||DATA.Ajustes.some(x=>x.Cuenta===c)||DATA.Saldos.some(x=>x.Cuenta===c);
/* Configuración de una cuenta (o cuenta nueva si a es null) */
function accForm(a){
  const isNew=!a;a=a||{Codigo:'',Nombre:'',Banco:'',Tipo:'Corriente',Divisa:'EUR',MiParte:1,Estado:'Activa',Pagos:'Sí',Patrimonio:'Sí'};
  let ty=a.Tipo==='Ahorro'?'Ahorro':'Corriente';const banks=[...new Set(DATA.Cuentas.map(x=>x.Banco).filter(Boolean))].sort();
  sheet(`<div class="tpb"><h2>${isNew?t('Nueva cuenta'):esc(a.Nombre)}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="fl"><label for="kN">${t('Nombre')}</label><input id="kN" value="${esc(a.Nombre)}" placeholder="${t('Ej. Bourso')}"></div>
    <div class="fl"><label for="kB">${t('Banco')}</label><input id="kB" value="${esc(a.Banco)}" placeholder="${t('Ej. Boursorama')}"><div class="sgs tx2" id="kBs">${banks.map(b=>`<button type="button" data-kb="${esc(b)}">${esc(b)}</button>`).join('')}</div></div>
    ${a.Tipo==='Externa'?`<p class="ty">${t('Cuenta antigua sin saldo propio.')}</p>`:`<div class="fl"><span class="lb">${t('Tipo')}</span>${seg('ty',[['Corriente',t('Cuenta corriente')],['Ahorro',t('Ahorro')]],ty)}</div>`}
    <div class="two"><div class="fl"><label for="kP">${t('Mi parte (%)')}</label><input id="kP" inputmode="decimal" value="${Math.round(miParte(a)*1000)/10}"></div>
    ${isNew?`<div class="fl"><label for="kD">${t('Divisa')}</label><select id="kD"><option>EUR</option><option>COP</option></select></div>`:''}</div>
    <p class="ty">${t('Menos de 100 % para cuentas conjuntas: al pagar con ella, el reparto se propone según este porcentaje.')}</p>
    <div class="rw"><span>${t('Cuenta activa')}</span>${sw('kE',isActive(a),t('Cuenta activa'))}</div>
    <div class="rw"><span>${t('Se paga con ella')}<small>${t('Aparece en «Pagado con»')}</small></span>${sw('kPg',a.Pagos!=='No',t('Se paga con ella'))}</div>
    ${isCOP(a)?'':`<div class="rw"><span>${t('Cuenta en el patrimonio')}</span>${sw('kX',a.Patrimonio!=='No',t('Cuenta en el patrimonio'))}</div>`}
    ${btns(!isNew&&!accUsed(a.Codigo)?`<button class="bt rd" data-del>${t('Eliminar')}</button>`:'')}`);
  $$('[data-seg=ty]').forEach(b=>b.onclick=()=>{ty=b.dataset.val;const p=b.parentNode;p.style.setProperty('--i',ty==='Corriente'?0:1);$$('button',p).forEach(x=>x.setAttribute('aria-pressed',x===b));if(isNew)$('#kPg').setAttribute('aria-checked',ty==='Corriente')});
  $('#kBs').onclick=e=>{const b=e.target.closest('[data-kb]');if(b)$('#kB').value=b.dataset.kb};
  wireSheet(()=>{
    const n=$('#kN').value.trim();if(!n)return toast(t('Escribe un nombre'));
    if(DATA.Cuentas.some(x=>x.Codigo!==a.Codigo&&(x.Nombre||x.Codigo).toLowerCase()===n.toLowerCase()))return toast(t('Ese nombre ya existe'));
    const div=isNew?$('#kD').value:a.Divisa;
    const row={Nombre:n,Banco:$('#kB').value.trim(),Tipo:a.Tipo==='Externa'?'Externa':ty,MiParte:Math.round(Math.min(100,Math.max(0,num($('#kP').value)))/100*10000)/10000,
      Estado:swOn('kE')?'Activa':'Inactiva',Pagos:swOn('kPg')?'Sí':'No',Patrimonio:div==='COP'?'No':($('#kX')?(swOn('kX')?'Sí':'No'):'Sí')};
    if(isNew){let c=n,k=2;while(DATA.Cuentas.some(x=>x.Codigo===c))c=n+' '+k++;commit('Cuentas','add',{Codigo:c,Divisa:div,...row})}
    else commit('Cuentas','upd',{Codigo:a.Codigo,...row});
    closeSheet();renderAcc();toast(isNew?t('Cuenta creada'):t('Cuenta actualizada'))},
    ()=>{if(confirm(t('¿Eliminar esta cuenta? (no tiene movimientos)'))){commit('Cuentas','del',{Codigo:a.Codigo});ACC_OPEN='';closeSheet();renderAcc()}});
}
/* Banco: nombre y logo (el logo elegido se guarda pequeño en la hoja Logos y se sincroniza) */
function bankEdit(b){
  if(b===t('Sin banco'))return;
  let img=customLogo(b);
  sheet(`<div class="tpb"><h2>${esc(b)}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="lgr"><span id="bLg">${bankLogo(b,'xl')}</span><div><button type="button" class="bt gh" id="bPick">${t('Cambiar el logo')}</button><button type="button" class="qt" id="bOrig" ${img?'':'hidden'}>${t('Quitar mi imagen')}</button></div></div>
    <div class="fl"><label for="bn">${t('Nombre del banco')}</label><input id="bn" value="${esc(b)}"></div>${btns()}`);
  const show=()=>{$('#bLg').innerHTML=img?logoImg(img,'xl'):bankLogo(b,'xl',true);$('#bOrig').hidden=!img};
  $('#bPick').onclick=()=>pickLogo(x=>{img=x;show()});
  $('#bOrig').onclick=()=>{img='';show()};
  wireSheet(()=>{const n=$('#bn').value.trim();if(!n)return toast(t('Escribe un nombre'));
    const before=customLogo(b);
    if(n!==b){DATA.Cuentas.filter(a=>a.Banco===b).forEach(a=>commit('Cuentas','upd',{Codigo:a.Codigo,Banco:n}));if(before)commit('Logos','del',{Banco:b})}
    if(img&&(n!==b||img!==before))commit('Logos','upd',{Banco:n,Imagen:img});
    else if(!img&&before&&n===b)commit('Logos','del',{Banco:b});
    closeSheet();renderAcc();toast(t('Banco actualizado'))});
}
