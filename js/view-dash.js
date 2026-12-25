"use strict";
/* Pantalla Resumen, con dos pestañas arriba: Mensual (un mes) y Comparativo (gráfica entre meses o años y tasa de ahorro).
   Las tarjetas de panier repas y nota de gastos están en cobros.js. */
const D={mes:'',tab:'mes',per:'6',met:'todo',cat:'',allB:false};
/* Barra grande: la barra entera son los ingresos del mes; lo coloreado, lo gastado; el resto, lo que queda */
function heroHtml(s){
  const q=s.balance;
  if(!(s.ing>0))return `<div class="hx"><p>${t('Gastado')}</p>${bigN('gas0',s.gasto)}<p>${t('Aún no hay ingresos registrados este mes.')}</p>`;
  return `<div class="hx"><p>${q>=0?t('Te quedan'):t('Te pasaste por')}</p>${bigN('que0',Math.abs(q),q<0?'xs':'')}
    <div class="ba"><i class="${q<0?'ov':''}" data-w="bt|${Math.min(1,s.gasto/s.ing).toFixed(3)}"></i></div>
    <div class="hl"><span><i class="k ${q<0?'ov':''}"></i>${t('Gastado')}<b>${eur(s.gasto)}</b></span><span><i class="k tr"></i>${t('Ingresos')}<b>${eur(s.ing)}</b></span></div>`;
}
const metaAhorro=()=>r2(DATA.Categorias.filter(c=>isActive(c)&&c.Tipo==='Ahorro').reduce((a,c)=>a+num(c.Presupuesto),0));
/* Objetivo de ahorro: suma de los montos de las categorías de tipo Ahorro, frente a todo lo ahorrado en el mes */
function metaHtml(s){
  const M=metaAhorro();if(!M)return '';const q=r2(M-s.ahorro);
  return `<div class="blk"><h2>${t('Objetivo de ahorro')}</h2><div class="card"><div class="bu"><div><p><span>${t('Ahorrado')}</span><span>${eur(s.ahorro)}<small> ${t('de {v}',{v:eur(M)})}</small></span></p>
    <div class="ba"><i class="${q<=0?'ok':''}" data-w="meta|${Math.min(1,Math.max(0,s.ahorro/M)).toFixed(3)}"></i></div><small>${q>0?t('Te faltan {v}',{v:eur(q)}):t('Objetivo cumplido ✓')}</small></div></div></div></div>`;
}
function renderDash(){
  const ms=allMonths();if(!D.mes||!ms.includes(D.mes))D.mes=ms[0];
  const m=D.mes,el=$('#v-dash'),comp=D.tab==='comp';
  el.innerHTML=`${seg('dt',[['mes',t('Mensual')],['comp',t('Comparativo')]],D.tab).replace('class="seg"','class="seg tabs2"')}<div class="drg">${mhd(m,ms)}${comp?`<p class="ty cty">${t('Comparación hasta el mes elegido.')}</p>`:mesHtml(m)}</div>${comp?compHtml()+`<div id="tasas"></div>`:''}`;
  const set=x=>{if(!x)return false;D.mes=x;renderDash();return true};
  $('.mhd .mt',el).onclick=()=>pickMonth(D.mes,ms,false,set);
  $$('.mhd [data-step]',el).forEach(b=>b.onclick=()=>{dirM=+b.dataset.step>0?-1:1;set(stepMonth(D.mes,ms,+b.dataset.step))});
  drag($('.drg',el),d=>set(stepMonth(D.mes,ms,d)));
  el.onclick=e=>{let b;
    if(b=e.target.closest('[data-seg=dt]')){if(D.tab!==b.dataset.val){D.tab=b.dataset.val;renderDash();saveNav();scrollTo(0,0)}return}
    if(e.target.closest('[data-allb]')){D.allB=!D.allB;renderDash();return}
    if(b=e.target.closest('[data-mov]'))return editMov(b.dataset.mov,renderDash);
    if(b=e.target.closest('[data-per]')){D.per=b.dataset.per;if(D.per==='y'&&D.met==='todo')D.met='gas';compRedraw();return}
    if(b=e.target.closest('[data-met]')){D.met=b.dataset.met;if(D.met==='todo'&&D.per==='y')D.per='12';compRedraw()}};
  if(comp){
    $('#mcat').onchange=e=>{D.met=e.target.value?'cat':'todo';D.cat=e.target.value;if(D.met==='todo'&&D.per==='y')D.per='12';compRedraw()};
    drawComp();tasasHtml();
    const ro=new ResizeObserver(()=>{const c=$('#cc'),sv=c&&$('svg',c);if(sv&&+sv.getAttribute('width')!==c.clientWidth)drawComp()});ro.observe($('#cc'));
  }else bindCobros(el,m,renderDash);
  flow(el);slideIn($('.drg',el));
}
function mesHtml(m){
  const s=monthStats(m),y=m.slice(0,4),sy=monthStats(y),pat=patrimonio(m),patPrev=patrimonio(prevMonth(m)),dp=pat.tot-patPrev.tot;
  const pend=cobrosPendientes().filter(x=>x.m!==m);
  return `${heroHtml(s)}
      ${s.copGasto?`<p class="ty">${t('Además, {v} en pesos (aparte)',{v:cop(s.copGasto)})}</p>`:''}</div>
    <div class="card">${row(t('Ahorro'),N('aho',s.ahorro))}
    ${row(t('Tasa de ahorro'),`<b class="tsa">${pct(s.tasa)}</b>`,t('ahorro ÷ ingresos'))}
    ${row(t('Tasa de ahorro en {y}',{y}),`<b class="tsa">${pct(sy.tasa)}</b>`,t('{a} de {b}',{a:eur(sy.ahorro),b:eur(sy.ing)}))}
    ${row(t('Saldo del mes'),`<span class="${s.balance>0?'gn':s.balance<0?'xs':''}">${N('bal',s.balance)}</span>`,t('ingresos − gastos'))}
    ${row(t('Sobra tras ahorrar'),N('sob',s.sobra))}
    ${row(t('Patrimonio a fin de mes'),N('pat',pat.tot),patPrev.tot?`${dp>=.005?'+':''}${eur(dp)} ${t('frente al mes anterior')}`:'')}
    </div>
    ${pend.length?`<p class="pnd">${t('Sin cobrar todavía: {l}.',{l:pend.map(x=>(x.k==='pan'?t('panier repas de {m}',{m:mesMin(prevMonth(x.m))}):t('nota de gastos de {m}',{m:mesMin(prevMonth(x.m))}))).join(', ')})}</p>`:''}
    ${cobrosHtml(m)}
    ${metaHtml(s)}
    <div class="blk"><h2>${t('Presupuesto')}</h2><div class="card">${budHtml(s)}</div></div>
    <div class="blk"><h2>${t('Cuentas a fin de mes')}</h2><div class="card">${accountsFor(m).filter(a=>isActive(a)||Math.abs(balAt(a.Codigo,m))>.005).map(a=>row((a.Banco?bankLogo(a.Banco,'sm'):'')+esc(a.Nombre),money(balAt(a.Codigo,m),a.Divisa),isCOP(a)?t('en pesos, fuera del patrimonio'):inPatrimonio(a)?'':t('fuera del patrimonio'))).join('')||`<p class="nil">${t('Sin cuentas.')}</p>`}</div></div>
    <div class="blk"><h2>${t('Mayores gastos')}</h2><div class="card">${DATA.Movimientos.filter(x=>x.Mes===m&&!isCOP(x)&&esGasto(x.Categoria)).sort((a,b)=>num(b.Yo)-num(a.Yo)).slice(0,5).map(itemHtml).join('')||`<p class="nil">${t('Nada por aquí.')}</p>`}</div></div>`;
}
function budHtml(s){
  const rows=DATA.Categorias.filter(c=>c.Tipo==='Gasto'&&((isActive(c)&&num(c.Presupuesto)>0)||s.cats[c.Categoria])).map(c=>({c,v:s.cats[c.Categoria]||0,b:num(c.Presupuesto)}));
  Object.keys(s.cats).forEach(k=>{if(!rows.some(r=>r.c.Categoria===k))rows.push({c:catOf(k),v:s.cats[k],b:0})});
  rows.sort((a,b)=>b.v-a.v||b.b-a.b);
  const n=D.allB?rows:rows.slice(0,5);
  return n.map(({c,v,b})=>{const o=b&&v>b+.004;return `<div class="bu">${badge(c)}<div><p><span>${esc(c.Categoria)}</span><span>${eur(v)}<small class="${o?'xs':''}">${b?` ${o?'▲ ':''}${t('de {v}',{v:eur(b)})}`:''}</small></span></p><div class="ba"><i class="${o?'ov':''}" data-w="b${esc(c.Categoria)}|${Math.min(1,b?v/b:.02).toFixed(3)}"></i></div></div></div>`}).join('')
    +(rows.length>5?`<button class="qt" data-allb>${D.allB?t('Ver menos'):t('Ver las {n}',{n:rows.length})}</button>`:'')
    +`<div class="rw"><span>${t('Total')}</span><span>${eur(s.gasto)} / ${eur(rows.reduce((a,r)=>a+r.b,0))}</span></div>`;
}
/* ===== Comparación ===== */
const compHtml=()=>`<div class="cmpb card"><div class="seg pe" style="--n:5;--i:${['2','3','6','12','y'].indexOf(D.per)}">${[['2','2 m'],['3','3 m'],['6','6 m'],['12','12 m'],['y',t('Años')]].map(([k,x])=>`<button data-per="${k}" aria-pressed="${k===D.per}">${x}</button>`).join('')}</div>
  <div class="mets">${[['todo',t('Todo')],['ing',t('Ingresos')],['gas',t('Gastos')],['aho',t('Ahorro')],['tasa',t('Tasa de ahorro')],['pat',t('Patrimonio')]].map(([k,x])=>`<button data-met="${k}" aria-pressed="${k===D.met}">${x}</button>`).join('')}
  <select id="mcat" aria-label="${t('Comparar una categoría')}" data-on="${D.met==='cat'}"><option value="">${t('Categoría')}</option>${DATA.Categorias.filter(c=>isActive(c)&&c.Tipo==='Gasto').sort((a,b)=>a.Categoria.localeCompare(b.Categoria,'es')).map(c=>`<option ${D.met==='cat'&&c.Categoria===D.cat?'selected':''}>${esc(c.Categoria)}</option>`).join('')}</select></div>
  <div class="rd" id="rd"></div><div class="cc" id="cc"></div></div>`;
function compRedraw(){const p=$('.pe');p.style.setProperty('--i',['2','3','6','12','y'].indexOf(D.per));$$('[data-per]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.per===D.per));
  $$('[data-met]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.met===D.met));const s=$('#mcat');if(D.met!=='cat')s.value='';s.dataset.on=D.met==='cat';drawComp();tasasHtml()}
const MET={ing:[()=>t('Ingresos'),'var(--kI)',m=>monthStats(m).ing],gas:[()=>t('Gastos'),'var(--kG)',m=>monthStats(m).gasto],aho:[()=>t('Ahorro'),'var(--kA)',m=>monthStats(m).ahorro],tasa:[()=>t('Tasa de ahorro'),'var(--kT)',m=>(monthStats(m).tasa||0)*100],pat:[()=>t('Patrimonio'),'var(--kC)',m=>patrimonio(m).tot]};
function compData(){
  const one=D.met==='cat'?[()=>D.cat,'var(--kC)',m=>monthStats(m).cats[D.cat]||0]:MET[D.met];
  if(D.per==='y'){const f=D.met==='todo'?MET.gas:one,cur=D.mes.slice(0,4),ys=[...new Set(allMonths().map(m=>m.slice(0,4)))].sort().filter(y=>y<=cur).slice(-3);
    const l=MESES().map((_,i)=>String(i+1).padStart(2,'0'));const cols=['var(--dim)','var(--mute)',f[1]];
    return {l,s:ys.map((y,j)=>({n:y,c:cols[cols.length-ys.length+j],d:l.map(k=>{const m=y+'-'+k;return m<=today().slice(0,7)?f[2](m):0})})),lab:k=>MESES()[+k-1].slice(0,1),name:f[0](),ym:true}}
  const l=compMeses();
  const series=D.met==='todo'?[MET.ing,MET.gas,MET.aho]:[one];
  return {l,s:series.map(([n,c,f])=>({n:n(),c,d:l.map(f)})),lab:(x,i,n)=>n>8?mesCorto(x)[0].toUpperCase():mesCorto(x),name:D.met==='todo'?'':one[0]()};
}
const compMeses=()=>{const l=[];let m=D.mes;for(let i=0;i<+D.per;i++){l.unshift(m);m=prevMonth(m)}return l};
/* Tasa de varios meses juntos: suma del ahorro ÷ suma de los ingresos (no es el promedio de las tasas) */
const tasaDe=l=>{let a=0,i=0;l.forEach(m=>{const s=monthStats(m);a+=s.ahorro;i+=s.ing});return i>0?a/i:null};
function drawComp(){
  const o=compData(),av=a=>a.reduce((x,y)=>x+y,0)/(a.filter(Boolean).length||1),ts=D.met==='tasa';
  drawLines($('#cc'),{...o,line:true},k=>{
    const val=x=>ts?pct(k!=null?x.d[k]/100:tasaDe(o.ym?[x.n]:o.l)):eur(k==null?(D.met==='pat'?x.d[x.d.length-1]:av(x.d)):x.d[k]);
    $('#rd').innerHTML=o.s.map(x=>`<div><small><i style="background:${x.c}"></i>${esc(o.ym&&o.name?`${o.name} ${x.n}`:x.n)}</small><b>${val(x)}</b></div>`).join('')
    +`<p>${k==null?(ts?t('total del periodo'):D.met==='pat'?t('a fin de {m}',{m:mesNom(D.mes).toLowerCase()}):t('media al mes')):o.ym?MESES()[k].toLowerCase():mesLargo(o.l[k]).toLowerCase()}</p>`});
}
/* Debajo de la gráfica: la tasa de ahorro mes a mes (del periodo elegido) y por año */
function tasasHtml(){
  const box=$('#tasas');if(!box)return;const ms=D.per==='y'?[]:compMeses().reverse(),ys=[...new Set(allMonths().map(m=>m.slice(0,4)))].sort().reverse();
  const li=(n,s,k)=>`<div class="bu"><div><p><span>${n}</span><span>${pct(s.tasa)}</span></p><div class="ba"><i class="ks" data-w="${k}|${Math.min(1,Math.max(0,s.tasa||0)).toFixed(3)}"></i></div><small>${t('{a} de {b}',{a:eur(s.ahorro),b:eur(s.ing)})}</small></div></div>`;
  box.innerHTML=(ms.length?`<div class="blk"><h2>${t('Tasa de ahorro por mes')}</h2><div class="card">${ms.map(m=>li(mesLargo(m),monthStats(m),'tm'+m)).join('')}</div></div>`:'')
    +`<div class="blk"><h2>${t('Tasa de ahorro por año')}</h2><div class="card">${ys.map(y=>li(y,monthStats(y),'ty'+y)).join('')}</div><p class="ty">${t('Ahorro ÷ ingresos. Las notas de gastos no cuentan como ingreso.')}</p></div>`;
  flow(box);
}
