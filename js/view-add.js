"use strict";
/* Pantalla Añadir: ventana a pantalla completa sobre la app (gasto, ingreso o transferencia). Se abre con openAdd() y se cierra con closeAdd(). Reparto por partes (estilo Tricount) o montos exactos. */
const F={tipo:'gasto',valor:'',cuenta:'',cat:'',det:'',fecha:today(),concepto:'',dep:'',desde:'',hacia:'',recibido:'',notas:''};
const WHO=['Yo','Pareja','Reembolsable','Otros'];
const whoName=i=>[NY(),NP(),NR(),t('Otros')][i];
let SP=null;

function usage(table,field,days=120){const lim=addDays(today(),-days),c={};DATA[table].forEach(m=>{if(m.Fecha>=lim)c[m[field]]=(c[m[field]]||0)+1});return c}
const byUse=(list,u)=>list.sort((a,b)=>(u[b.Codigo]||0)-(u[a.Codigo]||0));
const payAccs=()=>byUse(DATA.Cuentas.filter(a=>isActive(a)&&a.Tipo==='Corriente'&&a.Pagos!=='No'),usage('Movimientos','Cuenta'));
const accOpts=(list,sel)=>list.map(a=>`<option value="${esc(a.Codigo)}" ${a.Codigo===sel?'selected':''}>${esc(a.Nombre)}${isCOP(a)?' (COP)':''}</option>`).join('');

/* Partes enteras pequeñas que reproducen unas fracciones (p. ej. 1/3 y 2/3 -> 1 y 2) */
function partsOf(fr){for(let den=1;den<=6;den++){const p=fr.map(f=>Math.round(f*den));if(p.reduce((a,b)=>a+b,0)===den&&fr.every((f,i)=>Math.abs(p[i]/den-f)<.01))return p}return null}
/* Reparto por defecto según la cuenta: 100 % para ti, salvo cuentas conjuntas (campo "Mi parte" de la cuenta) */
function spDef(){
  const p=miParte(acc(F.cuenta));SP=WHO.map((w,i)=>({on:i===0,n:1,x:null}));
  if(p<1){const pr=partsOf([p,1-p]);SP[1].on=true;
    if(pr){SP[0].n=pr[0]||1;SP[1].n=pr[1]||1;SP[0].on=pr[0]>0}
    else{SP[0].pct=p}} // porcentaje raro: se reparte por porcentaje
}
function spFromMov(m){ // repite el reparto de un gasto anterior
  const v=num(m.Valor)||1,fr=[m.Yo,m.Pareja,m.Reembolsable,m.Otros].map(x=>num(x)/v),pr=partsOf(fr);
  SP=WHO.map((w,i)=>({on:fr[i]>0.0001,n:pr?pr[i]||1:1,x:null,pct:pr?undefined:fr[i]}));
  if(!SP.some(p=>p.on))spDef();
}
function share(){
  const v=num(F.valor),on=SP.filter(p=>p.on);
  if(on.some(p=>p.pct!=null&&p.x==null)){const o=SP.map(p=>p.on?r2(v*(p.pct??0)):0),k=SP.findIndex(p=>p.on);if(k>=0){const rest=r2(v-o.reduce((a,b)=>a+b,0));const j=SP.findIndex((p,i)=>p.on&&i!==k&&p.pct==null);o[j>=0?j:k]=r2(o[j>=0?j:k]+rest)}return o}
  const fx=on.filter(p=>p.x!=null).reduce((a,p)=>a+p.x,0),q=on.filter(p=>p.x==null),n=q.reduce((a,p)=>a+p.n,0),rest=Math.max(0,v-fx);
  const o=SP.map(p=>!p.on?0:p.x!=null?p.x:n?r2(rest*p.n/n):0);
  const li=SP.findIndex(p=>p.on&&p.x==null);if(li>=0){const acu=o.reduce((a,b)=>a+b,0);o[li]=r2(o[li]+Math.max(v,fx)-acu)}
  return o;
}
function spl(){const o=share();return SP.map((p,i)=>`<div class="sp ${p.on?'':'no'}"><button type="button" class="ck" role="checkbox" aria-checked="${p.on}" data-son="${i}"><i>${ic('ok')}</i>${esc(whoName(i))}</button>${p.on?`<div class="stp"><button type="button" data-sn="${i}|-1" aria-label="${t('Quitar una parte')}">−</button><span>${p.x!=null?t('exacto'):p.pct!=null?Math.round(p.pct*1000)/10+' %':p.n+' '+(p.n>1?t('partes'):t('parte'))}</span><button type="button" data-sn="${i}|1" aria-label="${t('Añadir una parte')}">+</button></div><label class="ex"><input data-sx="${i}" inputmode="decimal" value="${o[i]?String(o[i].toFixed(2)).replace('.',','):''}" placeholder="0,00" aria-label="${t('Importe exacto')}, ${esc(whoName(i))}">${isCOP(acc(F.cuenta))?'':'€'}</label>`:''}</div>`).join('')}

/* Abrir: tapa toda la app, sin barra inferior. El botón «atrás» del teléfono también la cierra. */
const addOpen=()=>!$('#v-add').hidden;
function openAdd(){
  if(!num(F.valor))F.fecha=today();                    // la app puede llevar días abierta
  const el=$('#v-add');el.hidden=false;document.body.classList.add('adding');$$('main,nav').forEach(x=>x.inert=true);
  renderAdd();el.scrollTop=0;saveNav();if(!history.state?.add)history.pushState({add:1},'');
}
function closeAdd(){
  if(!addOpen())return;
  pagoReset();$('#v-add').hidden=true;document.body.classList.remove('adding');$$('main,nav').forEach(x=>x.inert=false);
  if(history.state?.add)history.back();
  render();
}
addEventListener('popstate',()=>{if(addOpen()&&!history.state?.add)closeAdd()});

function renderAdd(){
  const el=$('#v-add');
  const pays=payAccs(),deps=byUse(DATA.Cuentas.filter(a=>isActive(a)&&hasBalance(a)),usage('Ingresos','Cuenta',400)),trs=DATA.Cuentas.filter(a=>isActive(a)&&hasBalance(a));
  if(!pays.some(a=>a.Codigo===F.cuenta)){F.cuenta=(pays[0]||{}).Codigo||'';SP=null}
  if(!SP)spDef();
  if(!deps.some(a=>a.Codigo===F.dep))F.dep=(deps[0]||{}).Codigo||'';
  if(!trs.some(a=>a.Codigo===F.desde))F.desde=(trs.find(a=>a.Tipo==='Corriente')||trs[0]||{}).Codigo||'';
  if(!trs.some(a=>a.Codigo===F.hacia)||F.hacia===F.desde)F.hacia=(trs.find(a=>a.Codigo!==F.desde&&a.Tipo==='Ahorro')||trs.find(a=>a.Codigo!==F.desde)||{}).Codigo||'';
  const div=F.tipo==='gasto'?acc(F.cuenta).Divisa:F.tipo==='ingreso'?acc(F.dep).Divisa:acc(F.desde).Divisa;
  let body='';
  if(F.tipo==='gasto')body=`<div class="fl"><label for="nc">${t('Categoría')}</label><input id="nc" placeholder="${t('Escribe o elige')}" value="${esc(F.cat)}" autocomplete="off"><div class="sgs" id="sc"></div></div>
    <div class="fl"><label for="nd">${t('Detalles')}</label><input id="nd" placeholder="${t('Ej. Mercado del sábado')}" value="${esc(F.det)}" autocomplete="off"><div class="sgs tx2" id="sd2"></div></div>
    <div class="fl"><label for="na">${t('Pagado con')}</label><select id="na">${accOpts(pays,F.cuenta)}</select></div>
    <div class="fl"><span class="lb">${t('Reparto')}</span><div id="spl">${spl()}</div><p class="ty" id="spMsg"></p></div>`;
  else if(F.tipo==='ingreso')body=`<div class="fl"><label for="nco">${t('Concepto')}</label><input id="nco" placeholder="${t('Salario, prima…')}" value="${esc(F.concepto)}" autocomplete="off"><div class="sgs tx2" id="sco"></div></div>
    <div id="pgBox">${esPago()?pagoHtml():''}</div>
    <div class="fl"><label for="ndp">${t('Depositado en')}</label><select id="ndp">${accOpts(deps,F.dep)}</select></div>`;
  else{const dd=acc(F.desde).Divisa||'EUR',hd=acc(F.hacia).Divisa||'EUR';
    body=`<div class="fl"><label for="nde">${t('Sale de')}</label><select id="nde">${accOpts(trs,F.desde)}</select></div>
    <div class="fl"><label for="nha">${t('Entra a')}</label><select id="nha">${accOpts(trs.filter(a=>a.Codigo!==F.desde),F.hacia)}</select></div>
    ${dd!==hd?`<div class="fl"><label for="nre">${t('Valor recibido en {c} ({d})',{c:esc(accName(F.hacia)),d:hd})}</label><input id="nre" inputmode="decimal" value="${esc(F.recibido)}" placeholder="0,00 ${hd}"></div>`:''}
    <div class="fl"><label for="nno">${t('Notas (opcional)')}</label><input id="nno" value="${esc(F.notas)}" placeholder="${t('Ej. Ahorro diciembre')}" autocomplete="off"></div>
    <p class="ty">${t('Una transferencia no es gasto ni ingreso: solo mueve dinero entre tus cuentas. De una cuenta corriente a una de ahorro cuenta como ahorro del mes.')}</p>`}
  const banner=!SET.connected?`<button class="bnr" data-gomore="drive">${t('Tus datos están solo en este dispositivo. Conecta Google Drive para guardarlos en tu Excel.')}</button>`:'';
  el.innerHTML=`<header class="adh"><h1>${t('Añadir')}</h1><button type="button" class="adx" data-close aria-label="${t('Cerrar')}">${ic('x')}</button></header><div class="adb">${banner}${seg('t',[['gasto',t('Gasto')],['ingreso',t('Ingreso')],['trf',t('Transferencia')]],F.tipo)}
    <label class="big"><input id="fv" inputmode="decimal" placeholder="0,00" value="${esc(F.valor)}" aria-label="${t('Valor')}" autocomplete="off"><span>${div==='COP'?'COP':'€'}</span></label>
    <form id="fA" class="fa" autocomplete="off">${body}
    <div class="fl"><label for="ff">${t('Fecha')}</label><div class="dtx"><input id="ff" type="date" value="${F.fecha}"><button type="button" data-hoy="0">${t('Hoy')}</button><button type="button" data-hoy="-1">${t('Ayer')}</button></div></div>
    </form></div><footer class="adf"><button class="bt go" type="submit" form="fA">${t('Guardar')}</button></footer>`;
  bindAdd(el);
}
function bindAdd(el){
  const redrawSp=()=>{if($('#spl'))$('#spl').innerHTML=spl();spCheck()};
  $('[data-close]',el).onclick=closeAdd;
  $$('[data-seg=t]',el).forEach(b=>b.onclick=()=>{F.tipo=b.dataset.val;renderAdd()});
  $('#fv').oninput=e=>{F.valor=e.target.value;redrawSp();pagoRedraw()};
  $$('[data-hoy]',el).forEach(b=>b.onclick=()=>{F.fecha=addDays(today(),+b.dataset.hoy);$('#ff').value=F.fecha;if(esPago())renderAdd()});
  $('#ff').onchange=e=>{F.fecha=e.target.value;if(esPago()&&F.fecha)renderAdd()};
  $('#fA').onsubmit=e=>{e.preventDefault();onSave()};
  if(F.tipo==='gasto'){
    wireCat($('#nc'),$('#sc'),v=>F.cat=v);
    const sd=$('#sd2'),dets=[...new Set(DATA.Movimientos.slice().sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha))).map(m=>String(m.Detalles||'').trim()).filter(Boolean))];
    const drawD=()=>{const q=F.det.trim().toLowerCase();sd.innerHTML=q?dets.filter(d=>d.toLowerCase().includes(q)&&d.toLowerCase()!==q).slice(0,4).map(d=>`<button type="button" data-ds="${esc(d)}">${hl(d,F.det.trim())}</button>`).join(''):''};
    $('#nd').oninput=e=>{F.det=e.target.value;drawD()};
    sd.onclick=e=>{const b=e.target.closest('[data-ds]');if(!b)return;F.det=b.dataset.ds;$('#nd').value=F.det;sd.innerHTML='';
      const m=DATA.Movimientos.filter(x=>String(x.Detalles).trim()===F.det).sort((a,b)=>String(b.Fecha).localeCompare(String(a.Fecha)))[0];
      if(m){if(!F.cat.trim())F.cat=m.Categoria;if(payAccs().some(a=>a.Codigo===m.Cuenta))F.cuenta=m.Cuenta;spFromMov(m);renderAdd()}};
    $('#na').onchange=e=>{F.cuenta=e.target.value;spDef();renderAdd()};
    $('#spl').onclick=e=>{let b=e.target.closest('[data-son]');if(b){const p=SP[b.dataset.son];p.on=!p.on;p.x=null;delete p.pct;redrawSp();return}
      b=e.target.closest('[data-sn]');if(b){const [i,d]=b.dataset.sn.split('|');SP.forEach(p=>delete p.pct);const p=SP[i];if(p.x==null)p.n=Math.max(1,p.n+ +d);p.x=null;redrawSp()}};
    $('#spl').onchange=e=>{const x=e.target.dataset.sx;if(x==null)return;SP.forEach(p=>delete p.pct);SP[x].x=e.target.value.trim()?r2(num(e.target.value)):null;redrawSp()};
    spCheck();
  }else if(F.tipo==='ingreso'){
    const sc=$('#sco'),cons=[PAGO,...new Set(DATA.Ingresos.slice().reverse().map(i=>String(i.Concepto||'').trim()).filter(x=>x&&x!==PAGO&&x!==PANIER))];
    const drawC=()=>{const q=F.concepto.trim().toLowerCase();sc.innerHTML=(q?cons.filter(d=>d.toLowerCase().includes(q)&&d.toLowerCase()!==q):cons).slice(0,4).map(d=>`<button type="button" data-ds="${esc(d)}">${hl(d,F.concepto.trim())}</button>`).join('')};
    $('#nco').oninput=e=>{const a=esPago();F.concepto=e.target.value;drawC();if(a!==esPago())$('#pgBox').innerHTML=esPago()?pagoHtml():''};$('#nco').onfocus=drawC;drawC();bindPago();
    sc.onclick=e=>{const b=e.target.closest('[data-ds]');if(!b)return;F.concepto=b.dataset.ds;$('#nco').value=F.concepto;sc.innerHTML='';
      if(esPago()){F.dep=cobroCuenta()||F.dep;return renderAdd()}
      const i=DATA.Ingresos.filter(x=>x.Concepto===F.concepto&&x.Cuenta).pop();if(i&&isActive(acc(i.Cuenta))){F.dep=i.Cuenta;renderAdd()}};
    $('#ndp').onchange=e=>{F.dep=e.target.value;renderAdd()};
  }else{
    $('#nde').onchange=e=>{F.desde=e.target.value;renderAdd()};
    $('#nha').onchange=e=>{F.hacia=e.target.value;renderAdd()};
    if($('#nre'))$('#nre').oninput=e=>F.recibido=e.target.value;
    $('#nno').oninput=e=>F.notas=e.target.value;
  }
}
function spCheck(){const m=$('#spMsg');if(!m)return;const v=num(F.valor),o=share(),s=o.reduce((a,b)=>a+b,0);
  m.textContent=v&&Math.abs(s-v)>.02?t('El reparto suma {a} de {b}',{a:money(s,acc(F.cuenta).Divisa),b:money(v,acc(F.cuenta).Divisa)}):'';m.classList.toggle('xs',!!m.textContent)}

function onSave(){
  if(SET.connected&&!tokenOk()&&window.google?.accounts){requestToken('').then(()=>sync()).catch(()=>{})}
  const v=r2(num(F.valor));
  if(!(v>0)){toast(t('Escribe un valor'));$('#fv').focus();return}
  if(!F.fecha){toast(t('Elige una fecha'));return}
  const base={Fecha:F.fecha,Mes:F.fecha.slice(0,7),Origen:'App'};
  if(F.tipo==='ingreso'){
    if(!F.concepto.trim()){toast(t('Escribe el concepto'));return}
    if(!F.dep){toast(t('Elige dónde se depositó'));return}
    if(esPago()){if(!pagoGuardar())return;F.valor='';F.concepto='';closeAdd();toast(t('Pago de la empresa guardado ✓'));return}
    commit('Ingresos','add',{ID:uid('I'),...base,Concepto:F.concepto.trim(),Valor:v,Divisa:acc(F.dep).Divisa||'EUR',Cuenta:F.dep,Notas:''});
    F.valor='';F.concepto='';closeAdd();toast(t('Ingreso guardado ✓'));return;
  }
  if(F.tipo==='trf'){
    if(!F.desde||!F.hacia||F.desde===F.hacia){toast(t('Elige dos cuentas distintas'));return}
    const dd=acc(F.desde).Divisa||'EUR',hd=acc(F.hacia).Divisa||'EUR';
    let rec='';if(dd!==hd){rec=r2(num(F.recibido));if(!rec){toast(t('Escribe cuánto llegó en {d}',{d:hd}));return}}
    commit('Transferencias','add',{ID:uid('T'),...base,Desde:F.desde,Hacia:F.hacia,Valor:v,Divisa:dd,ValorRecibido:rec,DivisaRecibida:dd!==hd?hd:'',Notas:F.notas.trim()});
    F.valor='';F.recibido='';F.notas='';closeAdd();toast(t('Transferencia guardada ✓'));return;
  }
  if(!F.cuenta){toast(t('Elige con qué pagaste'));return}
  if(!SP.some(p=>p.on)){toast(t('Elige a quién corresponde'));return}
  const o=share();if(Math.abs(o.reduce((a,x)=>a+x,0)-v)>.02){toast(t('El reparto no suma el total'));return}
  resolveCat(F.cat,cat=>{
    commit('Movimientos','add',{ID:uid('M'),...base,Cuenta:F.cuenta,Valor:v,Divisa:acc(F.cuenta).Divisa||'EUR',Categoria:cat,Detalles:F.det.trim(),Yo:o[0],Pareja:o[1],Reembolsable:o[2],Otros:o[3]});
    F.valor='';F.det='';F.cat='';spDef();
    closeAdd();toast(SET.connected?t('Guardado ✓ sincronizando…'):t('Guardado ✓'))});
}
