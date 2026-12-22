"use strict";
/* Pantalla Movimientos: un mes a la vez (deslizar o tocar el título), gastos / ingresos / transferencias, buscar y filtrar. */
const L={mes:'',q:'',cat:'',tipo:'gastos',fi:false};
function renderList(){
  const ms=allMonths();if(!L.mes||(L.mes.length===7&&!ms.includes(L.mes)))L.mes=ms[0];
  const el=$('#v-list');
  const used=new Set(DATA.Movimientos.map(m=>m.Categoria));
  const act=DATA.Categorias.filter(isActive).map(c=>c.Categoria).sort((a,b)=>a.localeCompare(b,'es'));
  const ina=DATA.Categorias.filter(c=>!isActive(c)&&used.has(c.Categoria)).map(c=>c.Categoria).sort((a,b)=>a.localeCompare(b,'es'));
  const opt=c=>`<option ${c===L.cat?'selected':''}>${esc(c)}</option>`;
  el.innerHTML=`<div class="lh">${mhd(L.mes,ms)}<button class="ib" data-fi aria-pressed="${L.fi}" aria-label="${t('Buscar y filtrar')}">${ic('find')}</button></div>
    ${seg('tipo',[['gastos',t('Gastos')],['ingresos',t('Ingresos')],['trf',t('Transferencias')]],L.tipo)}
    <div class="tools" ${L.fi?'':'hidden'}>${find('lQ',t('Buscar movimiento'),L.q)}${L.tipo==='gastos'?`<select id="lCat" aria-label="${t('Categoría')}"><option value="">${t('Todas las categorías')}</option>${act.map(opt).join('')}${ina.length?`<optgroup label="${t('Inactivas')}">${ina.map(opt).join('')}</optgroup>`:''}</select>`:''}</div>
    <div class="drg"><p class="sum" id="lSum"></p><div id="lItems"></div></div>`;
  const set=m=>{if(!m)return false;L.mes=m;renderList();return true};
  $('.mhd .mt',el).onclick=()=>pickMonth(L.mes,ms,true,set);
  $$('.mhd [data-step]',el).forEach(b=>b.onclick=()=>{dirM=+b.dataset.step>0?-1:1;set(stepMonth(L.mes,ms,+b.dataset.step))});
  drag($('.drg',el),d=>set(stepMonth(L.mes,ms,d)));
  $('[data-fi]',el).onclick=()=>{L.fi=!L.fi;if(!L.fi){L.q='';L.cat=''}renderList();if(L.fi)$('#lQ').focus()};
  $$('[data-seg=tipo]',el).forEach(b=>b.onclick=()=>{L.tipo=b.dataset.val;renderList()});
  if($('#lCat'))$('#lCat').onchange=e=>{L.cat=e.target.value;fillList()};
  $('#lQ').oninput=e=>{L.q=e.target.value;fillList()};
  fillList();slideIn($('.drg',el));
}
function fillList(){
  const q=L.q.toLowerCase();let rows,fn;
  const eurSum=(list,f)=>list.filter(x=>!isCOP(x)).reduce((s,x)=>s+f(x),0),copSum=(list,f)=>list.filter(isCOP).reduce((s,x)=>s+f(x),0);
  const copTxt=v=>v?` · <b>${cop(v)}</b>`:'';
  if(L.tipo==='ingresos'){
    rows=DATA.Ingresos.filter(i=>inMes(i,L.mes)&&(!q||(i.Concepto+' '+accName(i.Cuenta)).toLowerCase().includes(q)));fn=x=>x._ree?reebHtml(x):incHtml(x);
    $('#lSum').innerHTML=t('{n} ingresos',{n:rows.length})+`, <b>${eur(eurSum(rows,i=>num(i.Valor)),2)}</b>`+copTxt(copSum(rows,i=>num(i.Valor)));
    // La nota de gastos cobrada también se ve aquí, pero no suma en los ingresos
    rows=rows.concat(DATA.Reembolsos.filter(r=>r.Estado!=='No pagado'&&r.Cuenta&&r.Fecha&&String(r.Fecha).startsWith(L.mes)&&(!q||(t('Nota de gastos de {m}',{m:mesNom(r.Mes)})+' '+accName(r.Cuenta)).toLowerCase().includes(q))).map(r=>({...r,_ree:1})));
  }else if(L.tipo==='trf'){
    rows=DATA.Transferencias.filter(x=>inMes(x,L.mes)&&(!q||(accName(x.Desde)+' '+accName(x.Hacia)+' '+x.Notas).toLowerCase().includes(q)));fn=trfHtml;
    $('#lSum').innerHTML=t('{n} transferencias',{n:rows.length})+`, ${t('ahorro neto')} <b>${eur(rows.reduce((s,x)=>s+ahorroDe(x),0),2)}</b>`;
  }else{
    rows=DATA.Movimientos.filter(m=>inMes(m,L.mes)&&(!L.cat||m.Categoria===L.cat)&&(!q||(m.Detalles+' '+m.Categoria+' '+accName(m.Cuenta)).toLowerCase().includes(q)));fn=itemHtml;
    const g=rows.filter(m=>!NOGASTO.includes(catGroup(m.Categoria)));
    $('#lSum').innerHTML=t('{n} gastos',{n:rows.length})+`, ${t('mi parte')} <b>${eur(eurSum(g,m=>num(m.Yo)),2)}</b>`+copTxt(copSum(g,m=>num(m.Yo)));
  }
  rows.sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha)));
  const by=new Map();rows.slice(0,600).forEach(x=>by.has(x.Fecha)?by.get(x.Fecha).push(x):by.set(x.Fecha,[x]));
  $('#lItems').innerHTML=[...by].map(([d,x])=>`<section class="day"><h3>${dia(d)}</h3>${x.map(fn).join('')}</section>`).join('')
    +(rows.length>600?`<p class="nil">${t('Mostrando 600. Usa los filtros para ver más.')}</p>`:'')
    ||`<p class="nil">${t('Nada por aquí. Prueba con otra palabra u otro mes.')}</p>`;
  bindItems($('#lItems'),renderList);
}
