"use strict";
/* Pantalla Resumen: arriba el mes elegido (por defecto el actual), abajo la comparación entre meses o años. */
const D={mes:'',per:'6',met:'todo',cat:'',allB:false};
function renderDash(){
  const ms=allMonths();if(!D.mes||!ms.includes(D.mes))D.mes=ms[0];
  const m=D.mes,s=monthStats(m),el=$('#v-dash');
  const cats=DATA.Categorias.filter(c=>!NOGASTO.includes(c.Grupo)&&isActive(c));
  const B=cats.reduce((a,c)=>a+num(c.Presupuesto),0),q=B-s.gasto;
  const pat=patrimonio(m),patPrev=patrimonio(prevMonth(m));
  const re=reembInfo(m),pend=reembPendientes().filter(x=>x!==m);
  el.innerHTML=`<div class="drg">${mhd(m,ms)}
    <div class="hx"><p>${t('Gastos')}</p><strong>${N('gas0',s.gasto)}</strong>
      ${B?`<div class="ba"><i class="${q<0?'ov':''}" data-w="bt|${Math.min(1,s.gasto/B).toFixed(3)}"></i></div><p>${q>=0?t('quedan {a} de {b}',{a:eur(q),b:eur(B)}):t('{a} de más sobre {b}',{a:eur(-q),b:eur(B)})}</p>`:''}
      ${s.copGasto?`<p class="ty">${t('Además, {v} en pesos (aparte)',{v:cop(s.copGasto)})}</p>`:''}</div>
    ${row(t('Ingresos'),N('ing',s.ing))}${row(t('Ahorro'),N('aho',s.ahorro))}
    ${row(t('Saldo del mes'),`<span class="${s.balance>0?'gn':s.balance<0?'xs':''}">${N('bal',s.balance)}</span>`,t('ingresos − gastos'))}
    ${row(t('Sobra tras ahorrar'),N('sob',s.sobra))}
    ${row(t('Patrimonio a fin de mes'),N('pat',pat.tot),patPrev.tot?`${pat.tot-patPrev.tot>=0?'+':''}${eur(pat.tot-patPrev.tot)} ${t('frente al mes anterior')}`:'')}
    ${re?`<div class="ree"><div><b>${t('Nota de gastos de {m}',{m:mesNom(re.prev).toLowerCase()})}</b><small>${re.ing?t('{v} cobrados el {d}',{v:money(num(re.ing.Valor),re.ing.Divisa),d:diaCorto(re.ing.Fecha)}):t('{v} adelantados a {r}',{v:eur(re.v,2),r:esc(NR())})}</small></div>
      <button data-paid aria-pressed="${re.paid}" ${re.hist?'disabled':''}>${re.paid?t('Pagado'):t('No pagado')}</button></div>`:''}
    ${pend.length?`<p class="ty xs">${t('Sin cobrar todavía: nota de gastos de {l}.',{l:pend.map(x=>mesNom(prevMonth(x)).toLowerCase()).join(', ')})}</p>`:''}
    <div class="blk"><h2>${t('Presupuesto')}</h2>${budHtml(s)}</div>
    <div class="blk"><h2>${t('Cuentas a fin de mes')}</h2>${accountsFor(m).filter(a=>isActive(a)||Math.abs(balAt(a.Codigo,m))>.005).map(a=>row(esc(a.Nombre),money(balAt(a.Codigo,m),a.Divisa),isCOP(a)?t('en pesos, fuera del patrimonio'):'')).join('')||`<p class="nil">${t('Sin cuentas.')}</p>`}</div>
    <div class="blk"><h2>${t('Mayores gastos')}</h2>${DATA.Movimientos.filter(x=>x.Mes===m&&!isCOP(x)&&!NOGASTO.includes(catGroup(x.Categoria))).sort((a,b)=>num(b.Yo)-num(a.Yo)).slice(0,5).map(x=>row(esc(x.Detalles||x.Categoria),eur(num(x.Yo),2),esc(x.Categoria))).join('')||`<p class="nil">${t('Nada por aquí.')}</p>`}</div>
  </div>
  <div class="blk"><h2 class="sec">${t('Comparación')}</h2>${compHtml()}</div>`;
  const set=x=>{if(!x)return false;D.mes=x;renderDash();return true};
  $('.mhd .mt',el).onclick=()=>pickMonth(D.mes,ms,false,set);
  $$('.mhd [data-step]',el).forEach(b=>b.onclick=()=>{dirM=+b.dataset.step>0?-1:1;set(stepMonth(D.mes,ms,+b.dataset.step))});
  drag($('.drg',el),d=>set(stepMonth(D.mes,ms,d)));
  el.onclick=e=>{let b;
    if(e.target.closest('[data-allb]')){D.allB=!D.allB;renderDash();return}
    if((b=e.target.closest('[data-paid]'))&&!b.disabled)return reembToggle(m);
    if(b=e.target.closest('[data-per]')){D.per=b.dataset.per;if(D.per==='y'&&D.met==='todo')D.met='gas';compRedraw();return}
    if(b=e.target.closest('[data-met]')){D.met=b.dataset.met;if(D.met==='todo'&&D.per==='y')D.per='12';compRedraw()}};
  $('#mcat').onchange=e=>{D.met=e.target.value?'cat':'todo';D.cat=e.target.value;if(D.met==='todo'&&D.per==='y')D.per='12';compRedraw()};
  flow(el);slideIn($('.drg',el));drawComp();
  const ro=new ResizeObserver(()=>{const c=$('#cc'),sv=c&&$('svg',c);if(sv&&+sv.getAttribute('width')!==c.clientWidth)drawComp()});ro.observe($('#cc'));
}
function budHtml(s){
  const rows=DATA.Categorias.filter(c=>!NOGASTO.includes(c.Grupo)&&((isActive(c)&&num(c.Presupuesto)>0)||s.cats[c.Categoria])).map(c=>({c,v:s.cats[c.Categoria]||0,b:num(c.Presupuesto)}));
  Object.keys(s.cats).forEach(k=>{if(!rows.some(r=>r.c.Categoria===k))rows.push({c:{Categoria:k,Grupo:catGroup(k)},v:s.cats[k],b:0})});
  rows.sort((a,b)=>b.v-a.v||b.b-a.b);
  const n=D.allB?rows:rows.slice(0,5);
  return n.map(({c,v,b})=>{const o=b&&v>b+.5;return `<div class="bu"><span class="bl" style="--c:var(--act)">${gi(c.Grupo)}</span><div><p><span>${esc(c.Categoria)}</span><span>${eur(v)}<small class="${o?'xs':''}">${b?` ${o?'▲ ':''}${t('de {v}',{v:eur(b)})}`:''}</small></span></p><div class="ba"><i class="${o?'ov':''}" data-w="b${esc(c.Categoria)}|${Math.min(1,b?v/b:.02).toFixed(3)}"></i></div></div></div>`}).join('')
    +(rows.length>5?`<button class="qt" data-allb>${D.allB?t('Ver menos'):t('Ver las {n}',{n:rows.length})}</button>`:'')
    +`<div class="rw"><span>${t('Total')}</span><span>${eur(s.gasto)} / ${eur(rows.reduce((a,r)=>a+r.b,0))}</span></div>`;
}
/* ===== Comparación ===== */
const compHtml=()=>`<div class="cmpb"><div class="seg pe" style="--n:5;--i:${['2','3','6','12','y'].indexOf(D.per)}">${[['2','2 m'],['3','3 m'],['6','6 m'],['12','12 m'],['y',t('Años')]].map(([k,x])=>`<button data-per="${k}" aria-pressed="${k===D.per}">${x}</button>`).join('')}</div>
  <div class="mets">${[['todo',t('Todo')],['ing',t('Ingresos')],['gas',t('Gastos')],['aho',t('Ahorro')],['pat',t('Patrimonio')]].map(([k,x])=>`<button data-met="${k}" aria-pressed="${k===D.met}">${x}</button>`).join('')}
  <select id="mcat" aria-label="${t('Comparar una categoría')}" data-on="${D.met==='cat'}"><option value="">${t('Categoría')}</option>${DATA.Categorias.filter(c=>isActive(c)&&!NOGASTO.includes(c.Grupo)).sort((a,b)=>a.Categoria.localeCompare(b.Categoria,'es')).map(c=>`<option ${D.met==='cat'&&c.Categoria===D.cat?'selected':''}>${esc(c.Categoria)}</option>`).join('')}</select></div>
  <div class="rd" id="rd"></div><div class="cc" id="cc"></div></div>`;
function compRedraw(){const p=$('.pe');p.style.setProperty('--i',['2','3','6','12','y'].indexOf(D.per));$$('[data-per]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.per===D.per));
  $$('[data-met]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.met===D.met));const s=$('#mcat');if(D.met!=='cat')s.value='';s.dataset.on=D.met==='cat';drawComp()}
const MET={ing:[()=>t('Ingresos'),'var(--kI)',m=>monthStats(m).ing],gas:[()=>t('Gastos'),'var(--kG)',m=>monthStats(m).gasto],aho:[()=>t('Ahorro'),'var(--kA)',m=>monthStats(m).ahorro],pat:[()=>t('Patrimonio'),'var(--kC)',m=>patrimonio(m).tot]};
function compData(){
  const one=D.met==='cat'?[()=>D.cat,'var(--kC)',m=>monthStats(m).cats[D.cat]||0]:MET[D.met];
  if(D.per==='y'){const f=D.met==='todo'?MET.gas:one,cur=D.mes.slice(0,4),ys=[...new Set(allMonths().map(m=>m.slice(0,4)))].sort().filter(y=>y<=cur).slice(-3);
    const l=MESES().map((_,i)=>String(i+1).padStart(2,'0'));const cols=['var(--dim)','var(--mute)',f[1]];
    return {l,s:ys.map((y,j)=>({n:y,c:cols[cols.length-ys.length+j],d:l.map(k=>{const m=y+'-'+k;return m<=today().slice(0,7)?f[2](m):0})})),lab:k=>MESES()[+k-1].slice(0,1),name:f[0](),ym:true}}
  const l=[];let m=D.mes;for(let i=0;i<+D.per;i++){l.unshift(m);m=prevMonth(m)}
  const series=D.met==='todo'?[MET.ing,MET.gas,MET.aho]:[one];
  return {l,s:series.map(([n,c,f])=>({n:n(),c,d:l.map(f)})),lab:(x,i,n)=>n>8?mesCorto(x)[0].toUpperCase():mesCorto(x),name:D.met==='todo'?'':one[0]()};
}
function drawComp(){
  const o=compData(),av=a=>a.reduce((x,y)=>x+y,0)/(a.filter(Boolean).length||1);
  drawLines($('#cc'),{...o,line:true},k=>{$('#rd').innerHTML=o.s.map(x=>`<div><small><i style="background:${x.c}"></i>${esc(o.ym&&o.name?`${o.name} ${x.n}`:x.n)}</small><b>${eur(k==null?(D.met==='pat'?x.d[x.d.length-1]:av(x.d)):x.d[k])}</b></div>`).join('')
    +`<p>${k==null?(D.met==='pat'?t('a fin de {m}',{m:mesNom(D.mes).toLowerCase()}):t('media al mes')):o.ym?MESES()[k].toLowerCase():mesLargo(o.l[k]).toLowerCase()}</p>`});
}
/* ===== Nota de gastos: marcar como cobrada crea un ingreso ===== */
function reembToggle(m){
  const re=reembInfo(m);if(!re||re.hist)return;
  if(re.row){if(!confirm(t('¿Marcar la nota de gastos de {m} como no pagada? Se borra el ingreso que se creó.',{m:mesNom(re.prev).toLowerCase()})))return;
    if(re.ing)commit('Ingresos','del',{ID:re.ing.ID});commit('Reembolsos','del',{Mes:re.prev});renderDash();toast(t('Marcada como no pagada'));return}
  const deps=DATA.Cuentas.filter(a=>isActive(a)&&hasBalance(a)&&a.Tipo==='Corriente'&&!isCOP(a));
  const last=DATA.Ingresos.filter(i=>i.Cuenta&&/nota de gastos|reembolso|^pr\b/i.test(String(i.Concepto))).sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha)))[0];
  const def=(last&&deps.some(a=>a.Codigo===last.Cuenta)?last.Cuenta:(deps.find(a=>/bourso/i.test(a.Codigo))||deps[0]||{}).Codigo)||'';
  const f0=today().slice(0,7)===m?today():`${m}-${String(Math.min(20,lastDay(m))).padStart(2,'0')}`;
  sheet(`<div class="tpb"><h2>${t('Nota de gastos de {m}',{m:mesNom(re.prev).toLowerCase()})}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <p>${t('Adelantaste {v} a {r} en {m}. Se guardará como ingreso del mes.',{v:eur(re.v,2),r:esc(NR()),m:mesNom(re.prev).toLowerCase()})}</p>
    <div class="fl"><label for="rV">${t('Monto recibido')}</label><input id="rV" inputmode="decimal" value="${String(re.v).replace('.',',')}"></div>
    <div class="fl"><label for="rA">${t('Cuenta donde llegó')}</label><select id="rA">${accOpts(deps,def)}</select></div>
    <div class="fl"><label for="rF">${t('Fecha')}</label><input id="rF" type="date" value="${f0}"></div>
    ${btns('','Marcar como pagado')}`);
  wireSheet(()=>{const v=r2(num($('#rV').value)),a=$('#rA').value,f=$('#rF').value||f0;if(!(v>0))return toast(t('Escribe un valor'));if(!a)return toast(t('Elige dónde se depositó'));
    const id=uid('I');
    commit('Ingresos','add',{ID:id,Fecha:f,Mes:f.slice(0,7),Concepto:t(NOTA_GASTOS),Valor:v,Divisa:'EUR',Cuenta:a,Notas:t('Gastos de {m}',{m:mesLargo(re.prev)}),Origen:'App'});
    commit('Reembolsos','add',{Mes:re.prev,Estado:'Pagado',IngresoID:id,Fecha:f});
    closeSheet();renderDash();toast(t('Nota de gastos cobrada ✓'))});
}
