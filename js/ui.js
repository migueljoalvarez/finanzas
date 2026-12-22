"use strict";
/* Piezas de interfaz comunes: iconos, avisos, hojas (diálogos), selector de mes con deslizamiento,
   campo de categoría con sugerencias y gráfica de comparación. */
const P={ // iconos, trazo 24x24
 add:'M12 5v14M5 12h14',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',acc:'M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M16 13.5h.01',dash:'M5 20v-6M12 20V5M19 20v-9',more:'M5 12h.01M12 12h.01M19 12h.01',
 find:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4 4',prev:'M14 6l-6 6 6 6',next:'M10 6l6 6-6 6',up:'M7 17L17 7M9 7h8v8',swap:'M4 9h14l-4-4M20 15H6l4 4',
 ok:'M5 12.5l4.5 4.5L19 7.5',back:'M14 6l-6 6 6 6',cat:'M4 5h7v7H4zM13 12h7v7h-7zM13 5h7v4h-7zM4 15h7v4H4z',drv:'M9 4h6l6 11-3 5H6l-3-5zM9 4l6 11h6M3 15h12',
 bud:'M4 19a9 9 0 1 1 16 0M12 14l4-5M12 14h.01',set:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',lang:'M4 6h10M9 4v2c0 5-3 8-6 9M6 9c1 3 4 5 7 6M13 20l4-10 4 10M14.5 17h5',sync:'M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5M5 3v4h4M19 21v-4h-4',
 g0:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',g1:'M4 9h16l-2 10H6zM8 9l3-5M16 9l-3-5',g2:'M6 4h12l-1 6a5 5 0 0 1-10 0zM12 15v5M8 20h8',g3:'M4 8h16v11H4zM9 8V5h6v3M9 8v11M15 8v11',g4:'M6 4h12v12H6zM6 11h12M9 16l-2 4M15 16l2 4',g5:'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',g6:'M3 19l6-10 4 6 3-4 5 8zM17 7h.01',g7:'M8 3h8v18H8zM11 18h2'};
const ic=(k,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k]||P.g7}"/></svg>`;
const gi=g=>GROUPS.includes(g)?ic('g'+GROUPS.indexOf(g)):g==='Ahorro e inversión'?ic('up'):ic('swap');
/* Color de cada grupo de categorías (punto delante de cada operación); ingresos, transferencias y reembolsos tienen el suyo */
const gcol=g=>GROUPS.includes(g)?`var(--s${GROUPS.indexOf(g)+1})`:'var(--s9)';
const dot=(c,x='')=>`<i class="dot ${x}" style="--c:${c}"></i>`;
const DOT={ingreso:()=>dot('var(--good)'),trf:()=>dot('var(--ink)','ring'),reemb:()=>dot('var(--good)','ring'),ajuste:()=>dot('var(--dim)'),gasto:cat=>dot(gcol(catGroup(cat)))};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

function toast(msg){const e=$('#toast'),d=$('#dlg');(d.open?d:document.body).append(e);e.textContent=msg;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2200)}
/* Hoja inferior (diálogo). Los botones [data-x] la cierran. */
function sheet(h){const d=$('#dlg');d.onclick=null;d.innerHTML=`<div class="in">${h}</div>`;if(!d.open)d.showModal();d.scrollTop=0}
const closeSheet=()=>{const d=$('#dlg');if(d.open)d.close()};
const btns=(x='',ok='Guardar')=>`<div class="fb">${x}<button class="bt gh" data-x>${t('Cancelar')}</button><button class="bt" data-ok>${t(ok)}</button></div>`;
const seg=(k,o,c)=>`<div class="seg" style="--n:${o.length};--i:${Math.max(0,o.findIndex(x=>x[0]===c))}">${o.map(([v,x])=>`<button type="button" data-seg="${k}" data-val="${v}" aria-pressed="${v===c}">${x}</button>`).join('')}</div>`;
const find=(id,ph,v)=>`<label class="find">${ic('find')}<input id="${id}" type="search" placeholder="${ph}" value="${esc(v)}" autocomplete="off" aria-label="${ph}"></label>`;
const row=(a,b,s='')=>`<div class="rw"><span>${a}${s?`<small>${s}</small>`:''}</span><span>${b}</span></div>`;
const hl=(x,q)=>{const i=x.toLowerCase().indexOf(q.toLowerCase());return !q||i<0?esc(x):esc(x.slice(0,i))+'<mark>'+esc(x.slice(i,i+q.length))+'</mark>'+esc(x.slice(i+q.length))};
const sw=(id,on,label)=>`<button type="button" class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" id="${id}"><i></i></button>`;
const swOn=id=>$('#'+id).getAttribute('aria-checked')==='true';
document.addEventListener('click',e=>{const s=e.target.closest('.sw[id]');if(s)s.setAttribute('aria-checked',s.getAttribute('aria-checked')!=='true')});

/* Números que cuentan desde su valor anterior y barras que fluyen */
const old={};
const N=(k,v,dec=0)=>`<span data-n="${k}" data-v="${v}" data-d="${dec}">${eur(v,dec)}</span>`;
function flow(r=document){
  $$('[data-n]',r).forEach(e=>{const k=e.dataset.n,b=+e.dataset.v,a=old[k]??0,d=+e.dataset.d;old[k]=b;if(calm||a===b||document.hidden)return;
    const t0=performance.now();(function st(x){if(!e.isConnected)return;const p=Math.min(1,Math.max(0,(x-t0)/800)),q=1-(1-p)**4;e.textContent=eur(a+(b-a)*q,d);if(p<1)requestAnimationFrame(st)})(t0)});
  $$('[data-w]',r).forEach(e=>{const [k,v]=e.dataset.w.split('|');if(!calm){e.style.setProperty('--w',old[k]??0);e.getBoundingClientRect()}old[k]=+v;e.style.setProperty('--w',v)});
}

/* ===== Mes: título que abre el selector, flechas discretas y deslizar a izquierda/derecha ===== */
let dirM=0,dragged=false;
function mhd(cur,ms){ // ms: meses disponibles, del más reciente al más antiguo
  const i=ms.indexOf(cur.length===4?ms.find(m=>m.startsWith(cur)):cur);
  return `<div class="mhd"><button data-step="1" ${cur.length===4||i<ms.length-1?'':'disabled'} aria-label="${t('Mes anterior')}">${ic('prev')}</button><button class="mt" data-pick>${mesLargo(cur)}</button><button data-step="-1" ${cur.length!==4&&i>0?'':'disabled'} aria-label="${t('Mes siguiente')}">${ic('next')}</button></div>`;
}
/* Paso de mes: +1 = más antiguo, -1 = más reciente */
function stepMonth(cur,ms,d){if(cur.length===4)return ms.find(m=>m.startsWith(cur));const i=ms.indexOf(cur)+d;return ms[i]||null}
function pickMonth(cur,ms,yearOpt,set){
  const years=[...new Set(ms.map(m=>m.slice(0,4)))].sort().reverse();let y=cur.slice(0,4);
  const draw=()=>{sheet(`<div class="tpb"><h2>${t('Elegir mes')}</h2><button class="qt" data-x>${t('Cerrar')}</button></div>
    <div class="yrs">${years.map(x=>`<button data-py="${x}" aria-pressed="${x===y}">${x}</button>`).join('')}</div>
    <div class="ms12">${MESES().map((n,k)=>{const m=y+'-'+String(k+1).padStart(2,'0'),has=ms.includes(m);return `<button data-pm="${m}" aria-pressed="${m===cur}" ${has?'':'disabled'}>${n}</button>`}).join('')}</div>
    ${yearOpt?`<button class="bt gh wide" data-pm="${y}" aria-pressed="${cur===y}">${t('Todo el año {y}',{y})}</button>`:''}`);
    $('#dlg').onclick=e=>{const b=e.target.closest('[data-py]');if(b){y=b.dataset.py;draw();return}
      const m=e.target.closest('[data-pm]');if(m&&!m.disabled){closeSheet();set(m.dataset.pm)}}};
  draw();
}
function drag(el,onSwipe){if(!el)return;let x=null,y,d=0,ok=0;el.style.touchAction='pan-y';
 el.onpointerdown=v=>{if(v.target.closest('select,input,.cc'))return;x=v.clientX;y=v.clientY;d=0;ok=0;dragged=false};
 el.onpointermove=v=>{if(x===null)return;d=v.clientX-x;if(!ok&&Math.abs(d)>12&&Math.abs(d)>Math.abs(v.clientY-y)){ok=1;try{el.setPointerCapture(v.pointerId)}catch(_){}}if(ok){el.style.transition='none';el.style.transform=`translateX(${d*.55}px)`;el.style.opacity=1-Math.min(.5,Math.abs(d)/500)}};
 const end=()=>{if(x===null)return;x=null;if(!ok)return;dragged=true;setTimeout(()=>dragged=false,60);
   const back=()=>{el.style.transition='.3s var(--ease)';el.style.transform='';el.style.opacity=''};
   if(Math.abs(d)>55){dirM=d<0?1:-1;if(!onSwipe(d<0?-1:1)){dirM=0;back();toast(t('No hay más meses'))}}else back()};
 el.onpointerup=end;el.onpointercancel=end}
addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault()}},true);
function slideIn(el){if(el&&dirM&&!calm)el.animate([{transform:`translateX(${dirM*70}px)`,opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.9,.3,1)'});dirM=0}

/* ===== Campo de categoría: se escribe, se ilumina la que coincide, se puede crear una nueva ===== */
function catSugHtml(q,all,noCreate){
  const ex=DATA.Categorias.find(c=>c.Categoria.toLowerCase()===q.toLowerCase());if(ex&&!all&&isActive(ex))return '';
  const list=DATA.Categorias.filter(c=>q?c.Categoria.toLowerCase().includes(q.toLowerCase()):isActive(c))
    .sort((a,b)=>isActive(b)-isActive(a)||(q?a.Categoria.toLowerCase().indexOf(q.toLowerCase())-b.Categoria.toLowerCase().indexOf(q.toLowerCase()):0)||a.Categoria.localeCompare(b.Categoria,'es')).slice(0,q?5:6);
  return list.map(c=>`<button type="button" data-cs="${esc(c.Categoria)}" class="${ex===c?'on':''}"><span class="bl" style="--c:${gcol(c.Grupo)}">${gi(c.Grupo)}</span><span>${hl(c.Categoria,q)}${isActive(c)?'':` <small>${t('inactiva')}</small>`}</span></button>`).join('')
    +(q&&!ex&&!noCreate?`<button type="button" class="mk" data-cn>${t('Crear «{n}»',{n:esc(q)})}</button>`:'');
}
/* Une un <input> de categoría con su caja de sugerencias. set(valor) se llama al cambiar. */
function wireCat(inp,box,set,noCreate){
  const draw=all=>{box.innerHTML=catSugHtml(inp.value.trim(),all,noCreate)};
  inp.addEventListener('input',()=>{set(inp.value);draw()});
  inp.addEventListener('focus',()=>draw(true));
  box.addEventListener('click',e=>{const b=e.target.closest('[data-cs]');
    if(b){inp.value=b.dataset.cs;set(inp.value);box.innerHTML='';return}
    if(e.target.closest('[data-cn]'))newCat(inp.value.trim(),k=>{inp.value=k;set(k);box.innerHTML=''})});
  draw(false);
}
/* Busca la categoría escrita; si no existe pide el grupo y la crea; si está inactiva la reactiva */
function resolveCat(name,cb){
  name=name.trim();if(!name){toast(t('Elige una categoría'));return}
  const c=DATA.Categorias.find(x=>x.Categoria.toLowerCase()===name.toLowerCase());
  if(!c)return newCat(name,cb);
  if(!isActive(c)){commit('Categorias','upd',{Categoria:c.Categoria,Estado:'Activa'});toast(t('{n} vuelve a estar activa',{n:c.Categoria}))}
  cb(c.Categoria);
}
function newCat(n,cb){
  let g='';
  sheet(`<h2>${t('Nueva categoría')}</h2><div class="fl"><label for="nn">${t('Nombre')}</label><input id="nn" value="${esc(n)}"></div>
  <div class="fl"><span class="lb">${t('Grupo')}</span><div class="sgs">${[...GROUPS,...NOGASTO].map(x=>`<button type="button" data-ng="${esc(x)}" aria-pressed="false"><span class="bl" style="--c:${gcol(x)}">${gi(x)}</span>${t(x)}</button>`).join('')}</div></div>${btns()}`);
  $('#dlg').onclick=e=>{const b=e.target.closest('[data-ng]');if(b){g=b.dataset.ng;$$('[data-ng]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
    if(e.target.closest('[data-ok]')){const k=$('#nn').value.trim();if(!k)return toast(t('Escribe el nombre'));if(!g)return toast(t('Elige un grupo'));
      const ex=DATA.Categorias.find(c=>c.Categoria.toLowerCase()===k.toLowerCase());
      if(ex){if(isActive(ex))return toast(t('Ya existe'));commit('Categorias','upd',{Categoria:ex.Categoria,Estado:'Activa'});closeSheet();cb(ex.Categoria);return}
      commit('Categorias','add',{Categoria:k,Grupo:g,Presupuesto:0,Estado:'Activa'});closeSheet();toast(t('Categoría creada'));cb(k)}};
}

/* ===== Gráfica de líneas/barras para la comparación ===== */
function drawLines(el,o,readout){ // o:{l:[meses], s:[{n,c,d:[]}], line, fmt}
  if(!el)return;const {l,s}=o,W=el.clientWidth;if(!W)return;const H=190,ih=H-28,n=l.length;
  const vals=s.flatMap(x=>x.d),mn=Math.min(0,...vals),mx=Math.max(1,...vals)*1.05,bw=W/n,X=i=>bw*(i+.5),Y=v=>6+(ih-6)*(1-(v-mn)/(mx-mn||1));let g='';
  if(o.line)s.forEach((q,j)=>{const p=q.d.map((v,i)=>[X(i),Y(v)]);let d=`M${p[0]}`;for(let i=1;i<p.length;i++){const c=(p[i][0]-p[i-1][0])*.4;d+=`C${p[i-1][0]+c},${p[i-1][1]} ${p[i][0]-c},${p[i][1]} ${p[i]}`}
    g+=(n>1?`<path class="ln" pathLength="1" d="${d}" stroke="${q.c}" style="--d:${j*.08}s"/>`:'')+(n<8?p.map(z=>`<circle cx="${z[0]}" cy="${z[1]}" r="4" fill="${q.c}"/>`).join(''):'')});
  else{const w=Math.min(24,(bw*.72-(s.length-1)*2)/s.length),tw=w*s.length+2*(s.length-1);l.forEach((_,i)=>s.forEach((q,j)=>{const h=Math.max(2,Y(mn)-Y(Math.max(0,q.d[i]))),r=Math.min(5,w/2,h);g+=`<path class="br" style="--d:${i*.02}s;transform-origin:0 ${Y(mn)}px" fill="${q.c}" d="M${X(i)-tw/2+j*(w+2)},${Y(mn)}v${-(h-r)}q0,${-r} ${r},${-r}h${w-2*r}q${r},0 ${r},${r}v${h-r}z"/>`}))}
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${t('Comparación')}"><rect class="hi" y="0" width="${bw}" height="${ih}" x="-999" rx="8"/><line class="gr" x1="0" x2="${W}" y1="${Y(Math.max(mn,0))}" y2="${Y(Math.max(mn,0))}"/>${g}${l.map((m,i)=>`<text class="ax" x="${X(i)}" y="${H-6}" text-anchor="middle">${o.lab?o.lab(m,i,n):m}</text>`).join('')}</svg>`;
  const sv=$('svg',el),at=v=>{const i=Math.max(0,Math.min(n-1,Math.floor((v.clientX-sv.getBoundingClientRect().left)/bw)));$('.hi',sv).setAttribute('x',i*bw);readout(i)};
  sv.onpointerdown=at;sv.onpointermove=at;sv.onpointerleave=()=>{$('.hi',sv).setAttribute('x',-999);readout()};readout();
}
