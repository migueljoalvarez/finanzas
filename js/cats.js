"use strict";
/* Categorías: paleta de colores, emojis, y la hoja para crear o editar una (tipo, presupuesto, color y emoji).
   Un color o un emoji solo puede estar en una categoría ACTIVA; las inactivas liberan los suyos. */
const PALETA=[
 ['#fe4f6d','#fd5c01','#d58204','#b79406','#91a400','#24b72f','#0cb28a','#10aeae','#11a9cd','#0c9efc','#768efd','#a877fe','#d461e0','#f053ac'],
 ['#feb9bd','#febca4','#fec080','#eacb6c','#c7d97b','#9de29b','#73e7c1','#59e6e6','#79defd','#a5d3fd','#bdccfe','#d4c3fe','#f4b3fb','#feb4d7'],
 ['#ab2e45','#a83900','#8d5400','#786107','#5e6b01','#0a7916','#00755a','#067272','#006f88','#0567a7','#4657bd','#7048b1','#8d3b96','#a13171']];
const EMOJIS=[...'🏠🛒🍽🍕🍺🎁🎬🎮🎸🎵📚🧳🏖🏝🚇🚗🚲🚌🚄⛽💊🩺🧠🏋🧘💇👕👟📱💻📺💡🔧🧺🧹🐶🐱👶🎓💸💳🏦📈🐷💰🧾💼🏢📦🌎🌱❤⭐🔥'].filter(e=>e!=='\uFE0F');
const show=e=>/^[\u2600-\u27BF]$|^[🍽🏖🏝🏋]$/u.test(e)?e+'\uFE0F':e;   // pide la versión en color del emoji
const emoKey=e=>String(e||'').replace(/\uFE0F/g,'');                 // para comparar sin variantes invisibles
/* Emoji de partida según el nombre (siempre se puede cambiar) */
const EMO_RULES=[[/arriendo|alquiler|vivienda|loyer|logement|casa|maison/,'🏠'],[/lavander|laverie/,'🧺'],[/(viaj|voyage)\w*\s+\S/,'🧳'],[/viaj|voyage|vacacion|vacances/,'✈️'],[/mercado|super|courses|alimenta/,'🛒'],
  [/restaur|comida|gustos|salidas|sorties/,'🍽'],[/restaur|comida/,'🍕'],[/tgv|tren|train/,'🚄'],[/bus|rtm/,'🚌'],[/trans\.|transporte|transport\b|metro|navigo/,'🚇'],[/gasolina|essence/,'⛽'],[/carro|coche|voiture/,'🚗'],
  [/farmacia|pharmac/,'💊'],[/gym|gimnasio|deporte|sport/,'🏋'],[/psy|psic/,'🧠'],[/salud|sant[eé]|m[eé]dic/,'🩺'],[/celular|m[oó]vil|t[eé]l[eé]ph|phone/,'📱'],[/guitar/,'🎸'],[/m[uú]sic|musique/,'🎵'],
  [/transfer/,'💸'],[/cuota|banco|manejo|frais banc/,'🏦'],[/amex|tarjeta|carte/,'💳'],[/accion|bolsa|bourse|invers|invest/,'📈'],[/ahorro|[eé]pargne/,'🐷'],[/regalo|cadeau/,'🎁'],[/ropa|v[eê]tement/,'👕'],[/colombia|\bcol\b/,'🌎'],[/otros|autres|varios|divers/,'📦']];
function guessEmoji(name,tipo,used){
  const n=String(name).toLowerCase()+' ',pref=EMO_RULES.filter(r=>r[0].test(n)).map(r=>r[1]);
  if(tipo==='Ahorro')pref.push('🐷','💰','📈');if(tipo==='Reembolsable')pref.push('💼','🧾','🏢');
  return show([...pref,'🏷','📌',...EMOJIS,...'🟥🟧🟨🟩🟦🟪🟫⬜🔴🟠🟡🟢🔵🟣🟤⚪'].find(e=>!used.has(emoKey(e)))||'🏷');
}
/* Primer color libre, saltando por la paleta para que dos seguidos no se parezcan */
function freeColor(used){
  for(const fila of PALETA)for(let i=0;i<fila.length;i++){const c=fila[i*5%14];if(!used.has(c))return c}
  for(let h=0;;h=(h+47)%3600){const f=n=>{const k=(n+h/30)%12;return Math.round(255*(.6-.35*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')},c='#'+f(0)+f(8)+f(4);if(!used.has(c))return c}
}
/* Quién usa ya un color o un emoji (solo categorías activas, sin contar «except») */
const ownerOf=(k,v,except)=>DATA.Categorias.find(c=>isActive(c)&&c.Categoria!==except&&(k==='Emoji'?emoKey(c.Emoji)===emoKey(v):c.Color===v));
/* Emoji de la categoría sobre un círculo de su color */
const badge=(c,x='')=>`<span class="em ${x}" style="--c:${esc(c.Color||'#6b7079')}" aria-hidden="true">${esc(c.Emoji||'🏷️')}</span>`;
const catBadge=(n,x)=>badge(catOf(n),x);
const lastEmoji=s=>{const g=window.Intl&&Intl.Segmenter?[...new Intl.Segmenter('es',{granularity:'grapheme'}).segment(s)].map(x=>x.segment):[...s];
  return g.filter(x=>/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(x)).pop()||''};
const tipoTxt=x=>x==='Ahorro'?t('Ahorro'):x==='Reembolsable'?t('Reembolsable'):t('Gasto');
const tipoAyuda=x=>x==='Ahorro'?t('No suma en tus gastos. Su monto es tu objetivo de ahorro al mes.'):x==='Reembolsable'?t('No suma en tus gastos: es dinero que te devuelven.'):t('Suma en tus gastos y en tu presupuesto.');

/* Hoja de categoría. n = nombre de una existente, o null para crear una (name0 = nombre propuesto).
   act = true si además hay que reactivarla. cb(nombre) se llama al guardar. */
function catSheet(n,name0,cb,act){
  const c=n?catOf(n):null,used=n&&DATA.Movimientos.some(m=>m.Categoria===n);
  const on=!c||act||isActive(c);                                       // una inactiva no reserva color ni emoji
  const S={tipo:c?c.Tipo:'Gasto',nom:n||name0||'',bud:c?inp(num(c.Presupuesto)||''):'',color:c?c.Color:'',emoji:c?c.Emoji:'',man:!!c};
  const taken=k=>new Set(DATA.Categorias.filter(x=>isActive(x)&&x.Categoria!==n).map(x=>k==='Emoji'?emoKey(x.Emoji):x.Color));
  let warn='';
  if(on){const a=S.color&&ownerOf('Color',S.color,n),b=S.emoji&&ownerOf('Emoji',S.emoji,n);
    if(a||b){warn=a&&b?t('Su color y su emoji ya los usan otras categorías. Elige otros.'):a?t('Su color ya lo usa «{n}». Elige otro.',{n:a.Categoria}):t('Su emoji ya lo usa «{n}». Elige otro.',{n:b.Categoria});if(a)S.color='';if(b)S.emoji=''}}
  if(!c){S.color=freeColor(taken('Color'));S.emoji=guessEmoji(S.nom,S.tipo,taken('Emoji'))}
  const draw=()=>{
    sheet(`<div class="tpb"><h2 class="ctt"><span id="cPrev"></span><span id="cNom">${esc(c?n:t('Nueva categoría'))}</span></h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    ${warn?`<p class="pnd">${esc(warn)}</p>`:''}
    ${c?'':`<div class="fl"><label for="nn">${t('Nombre')}</label><input id="nn" value="${esc(S.nom)}" autocomplete="off"></div>`}
    <div class="fl"><span class="lb">${t('Tipo')}</span>${seg('ct',CAT_TIPOS.map(x=>[x,tipoTxt(x)]),S.tipo)}<p class="ty" id="cAy"></p></div>
    <div class="fl"><label for="nb" id="cBl"></label><input id="nb" inputmode="decimal" value="${esc(S.bud)}" placeholder="0,00" autocomplete="off"></div>
    <div class="fl"><span class="lb">${t('Color')}</span><div class="pal" id="cPal"></div></div>
    <div class="fl"><label for="ne">${t('Emoji')}</label><input id="ne" value="${esc(S.emoji)}" placeholder="${t('Escríbelo con tu teclado o elige uno')}" autocomplete="off"><div class="emos" id="cEmo"></div></div>
    ${btns(c&&!used&&!act?`<button class="bt rd" data-del>${t('Eliminar')}</button>`:'',act?'Activar':'Guardar')}`);
  };
  const paint=()=>{
    $('#cPrev').innerHTML=badge({Color:S.color||'#34373d',Emoji:S.emoji||'·'},'xl');
    $('#cAy').textContent=tipoAyuda(S.tipo);
    $('#cBl').textContent=S.tipo==='Ahorro'?t('Objetivo al mes (€, opcional)'):t('Presupuesto al mes (€, opcional)');
    $('#cPal').innerHTML=PALETA.flat().map(x=>{const o=ownerOf('Color',x,n);return `<button type="button" data-col="${x}" style="--c:${x}" class="${o?'tk':''}" aria-pressed="${x===S.color}" aria-label="${o?esc(t('Ya lo usa «{n}»',{n:o.Categoria})):t('Color')+' '+x}">${o?esc(o.Emoji):x===S.color?ic('ok'):''}</button>`}).join('');
    $('#cEmo').innerHTML=EMOJIS.map(x=>{const o=ownerOf('Emoji',x,n);return `<button type="button" data-emo="${x}" class="${o?'tk':''}" aria-pressed="${emoKey(S.emoji)===x}" ${o?`aria-label="${esc(t('Ya lo usa «{n}»',{n:o.Categoria}))}"`:''}>${show(x)}</button>`}).join('');
  };
  draw();paint();
  if($('#nn'))$('#nn').oninput=e=>{S.nom=e.target.value;if(!S.man){S.emoji=guessEmoji(S.nom,S.tipo,taken('Emoji'));$('#ne').value=S.emoji;paint()}};
  const setEmo=e=>{const o=ownerOf('Emoji',e,n);if(o){toast(t('Ya lo usa «{n}»',{n:o.Categoria}));$('#ne').value=S.emoji;return}
    S.emoji=/\uFE0F/.test(e)?e:show(e);S.man=true;$('#ne').value=S.emoji;paint()};
  $('#ne').onfocus=e=>e.target.select();
  $('#ne').oninput=e=>{const x=lastEmoji(e.target.value);if(x)setEmo(x)};
  $('#ne').onchange=e=>{const x=lastEmoji(e.target.value);if(!x){if(e.target.value.trim())toast(t('Escribe un emoji, no texto'));e.target.value=S.emoji}};
  $('#dlg').onclick=e=>{let b;
    if(b=e.target.closest('[data-seg=ct]')){S.tipo=b.dataset.val;$$('[data-seg=ct]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(!S.man){S.emoji=guessEmoji(S.nom,S.tipo,taken('Emoji'));$('#ne').value=S.emoji}paint();return}
    if(b=e.target.closest('[data-col]')){const o=ownerOf('Color',b.dataset.col,n);if(o)return toast(t('Ya lo usa «{n}»',{n:o.Categoria}));S.color=b.dataset.col;paint();return}
    if(b=e.target.closest('[data-emo]'))return setEmo(b.dataset.emo);
    if(c&&e.target.closest('[data-del]')){if(confirm(t('¿Eliminar esta categoría? (no tiene gastos)'))){commit('Categorias','del',{Categoria:n});closeSheet();cb&&cb('')}return}
    if(!e.target.closest('[data-ok]'))return;
    const k=c?n:$('#nn').value.trim();if(!k)return toast(t('Escribe el nombre'));
    if(!S.color)return toast(t('Elige un color'));if(!S.emoji)return toast(t('Elige un emoji'));
    if(!c){const ex=DATA.Categorias.find(x=>x.Categoria.toLowerCase()===k.toLowerCase());
      if(ex){if(isActive(ex))return toast(t('Ya existe'));return activateCat(ex.Categoria,cb)}}
    const r={Categoria:k,Tipo:S.tipo,Color:S.color,Emoji:S.emoji,Presupuesto:r2(Math.max(0,num($('#nb').value))),Grupo:grupoDeTipo(S.tipo)};
    if(!c||act)r.Estado='Activa';
    commit('Categorias',c?'upd':'add',r);closeSheet();
    toast(!c?t('Categoría creada'):act?t('{n} vuelve a estar activa',{n:k}):t('Guardado'));cb&&cb(k)};
}
const newCat=(name,cb)=>catSheet(null,name,cb);
/* Reactiva una categoría. Si mientras tanto otra tomó su color o su emoji, pide elegir otros antes. */
function activateCat(n,cb){
  const c=catOf(n);
  if(!c.Color||!c.Emoji||ownerOf('Color',c.Color,n)||ownerOf('Emoji',c.Emoji,n))return catSheet(n,'',cb,true);
  commit('Categorias','upd',{Categoria:n,Estado:'Activa'});toast(t('{n} vuelve a estar activa',{n}));cb&&cb(n);
}
