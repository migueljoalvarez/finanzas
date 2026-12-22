"use strict";
/* Cálculos: saldos de cuentas, patrimonio, estadísticas del mes, ahorro y notas de gastos (reembolsos). */
let _sx=null,_fl=null;const invalidate=()=>{_fl=null;_sx=null};
const hasBalance=a=>a.Tipo!=='Externa';
const isCOP=x=>x.Divisa==='COP';

function flowMap(){
  if(_fl)return _fl;const M={};const add=(c,o)=>{if(!c)return;(M[c]=M[c]||[]).push(o)};
  DATA.Movimientos.forEach(m=>{if(counts(m))add(m.Cuenta,{f:m.Fecha,mes:m.Mes,v:-num(m.Valor),k:'gasto',t:m.Detalles||m.Categoria,s:m.Categoria,id:m.ID})});
  DATA.Ingresos.forEach(i=>{if(counts(i))add(i.Cuenta,{f:i.Fecha,mes:i.Mes,v:num(i.Valor),k:'ingreso',t:i.Concepto,s:t('Ingreso'),id:i.ID})});
  DATA.Transferencias.forEach(x=>{if(!counts(x))return;
    add(x.Desde,{f:x.Fecha,mes:x.Mes,v:-num(x.Valor),k:'trf',t:t('Hacia {c}',{c:accName(x.Hacia)}),s:x.Notas||t('Transferencia'),id:x.ID});
    add(x.Hacia,{f:x.Fecha,mes:x.Mes,v:x.ValorRecibido!==''&&x.ValorRecibido!=null?num(x.ValorRecibido):num(x.Valor),k:'trf',t:t('Desde {c}',{c:accName(x.Desde)}),s:x.Notas||t('Transferencia'),id:x.ID})});
  DATA.Ajustes.forEach(x=>add(x.Cuenta,{f:x.Fecha,mes:x.Mes,v:num(x.Valor),k:'ajuste',t:t('Ajuste')+' · '+t(x.Tipo||'Otro'),s:x.Notas||'',id:x.ID}));
  DATA.Reembolsos.forEach(r=>{if(r.Estado!=='No pagado'&&r.Cuenta&&r.Fecha)add(r.Cuenta,{f:r.Fecha,mes:String(r.Fecha).slice(0,7),v:num(r.Valor),k:'reemb',t:t('Nota de gastos de {m}',{m:mesNom(r.Mes).toLowerCase()}),s:t('Reembolso'),id:r.Mes})});
  for(const c in M)M[c].sort((a,b)=>a.f.localeCompare(b.f));
  return _fl=M;
}
function baseOf(code){let b=null;DATA.Saldos.forEach(s=>{if(s.Cuenta===code&&(!b||s.Mes>b.Mes))b=s});return b}
function balance(code,upto){const b=baseOf(code);let s=b?num(b.Saldo):0;(flowMap()[code]||[]).forEach(x=>{if(!upto||x.mes<=upto)s+=x.v});return r2(s)}
function balAt(code,m){ // saldo a fin del mes m
  const b=baseOf(code);
  if(b&&m<b.Mes){let r=null;DATA.Saldos.forEach(s=>{if(s.Cuenta===code&&s.Mes<=m&&(!r||s.Mes>r.Mes))r=s});return r?num(r.Saldo):0}
  return balance(code,m);
}
const inPatrimonio=a=>hasBalance(a)&&a.Patrimonio!=='No'&&!isCOP(a);
function patrimonio(m){ // tu parte, en euros (las cuentas en pesos quedan aparte)
  const by={Corriente:0,Ahorro:0};let tot=0;
  DATA.Cuentas.forEach(a=>{if(!inPatrimonio(a))return;
    const v=(m?balAt(a.Codigo,m):balance(a.Codigo))*miParte(a);if(!v)return;
    by[a.Tipo]=(by[a.Tipo]||0)+v;tot+=v});
  return {tot,by};
}

/* Ahorro: transferencias corriente -> ahorro suman, ahorro -> corriente restan */
function ahorroDe(x){
  if(isCOP(x))return 0;
  const d=acc(x.Desde).Tipo,h=acc(x.Hacia).Tipo,v=num(x.Valor);
  if(d==='Corriente'&&h==='Ahorro')return v;
  if(d==='Ahorro'&&h==='Corriente')return -v;
  return 0;
}
function ahorroHist(m){ // meses del Excel antiguo: lo ahorrado en Livret A, LDDS… sale de la variación de sus saldos
  if(!_sx){_sx={sal:{},skip:new Set()};
    DATA.Transferencias.forEach(x=>{if(!counts(x)){_sx.skip.add(x.Desde);_sx.skip.add(x.Hacia)}});
    DATA.Saldos.forEach(x=>{_sx.sal[x.Cuenta+'|'+x.Mes]=num(x.Saldo)})}
  const prev=prevMonth(m);let v=0;
  DATA.Cuentas.forEach(a=>{if(a.Tipo!=='Ahorro'||isCOP(a)||_sx.skip.has(a.Codigo))return;
    const b=baseOf(a.Codigo);if(!b||m>b.Mes)return;
    const c=_sx.sal[a.Codigo+'|'+m],p=_sx.sal[a.Codigo+'|'+prev];
    if(c!=null&&p!=null)v+=(c-p)*miParte(a)});
  return v;
}
/* Estadísticas de un mes ("2026-12") o de un año ("2026"). Solo euros; lo que va en pesos queda en copGasto/copIng. */
const inMes=(r,sel)=>sel.length===4?String(r.Mes).startsWith(sel):r.Mes===sel;
function monthStats(m){
  const s={ing:0,gasto:0,ahorro:0,reemb:0,cats:{},groups:{},copGasto:0,copIng:0};
  DATA.Ingresos.forEach(i=>{if(!inMes(i,m))return;if(isCOP(i))s.copIng+=num(i.Valor);else s.ing+=num(i.Valor)});
  DATA.Movimientos.forEach(x=>{if(!inMes(x,m))return;const g=catGroup(x.Categoria),v=num(x.Yo);
    if(isCOP(x)){if(!NOGASTO.includes(g))s.copGasto+=v;return}
    s.reemb+=num(x.Reembolsable);
    if(g==='Ahorro e inversión'){s.ahorro+=v;return} if(g==='Reembolsable')return;
    s.gasto+=v;s.cats[x.Categoria]=(s.cats[x.Categoria]||0)+v;s.groups[g]=(s.groups[g]||0)+v});
  DATA.Transferencias.forEach(x=>{if(inMes(x,m))s.ahorro+=ahorroDe(x)});
  if(m.length===4){for(let k=1;k<=12;k++)s.ahorro+=ahorroHist(m+'-'+String(k).padStart(2,'0'))}else s.ahorro+=ahorroHist(m);
  s.balance=s.ing-s.gasto;s.sobra=s.balance-s.ahorro;return s;
}
/* Meses con datos (más el actual), del más reciente al más antiguo */
function allMonths(){const s=new Set([today().slice(0,7)]);['Movimientos','Ingresos','Transferencias','Ajustes'].forEach(x=>DATA[x].forEach(r=>r.Mes&&s.add(String(r.Mes).slice(0,7))));DATA.Reembolsos.forEach(r=>{if(r.Cuenta&&r.Fecha)s.add(String(r.Fecha).slice(0,7))});return [...s].sort().reverse()}

/* ===== Lo que la empresa paga hacia el 20 del mes siguiente: panier repas (ingreso) y nota de gastos (reembolso) =====
   En las dos funciones, m = mes en que se cobra; prev = mes al que corresponde (días trabajados / gastos adelantados).
   st: 'si' pagado · 'no' no pagado · 'ver' por verificar (meses del Excel antiguo sin dato: la app no lo sabe). */
/* Último mes con ingresos del Excel antiguo: hasta ahí, lo cobrado ya está dentro del saldo de partida */
function lastHistMonth(){let h='';DATA.Ingresos.forEach(i=>{if(i.Origen==='Histórico'&&i.Mes>h)h=i.Mes});return h}
const isHistMonth=m=>m<=lastHistMonth();
function reembEsperado(mesGasto){return r2(DATA.Movimientos.filter(m=>m.Mes===mesGasto&&!isCOP(m)).reduce((a,m)=>a+num(m.Reembolsable),0))}
function reembInfo(m){
  const prev=prevMonth(m),v=reembEsperado(prev),row=DATA.Reembolsos.find(r=>r.Mes===prev),hist=isHistMonth(m);
  if(!(v>0)&&!row)return null;
  const st=row?(row.Estado==='No pagado'?'no':'si'):hist?'ver':'no';
  return {m,prev,v,row,hist,st,rec:row&&row.Valor!==''&&row.Valor!=null?num(row.Valor):v};
}
const panierDia=()=>num(cfg('panier_dia'))||PANIER_DIA;
/* Un ingreso llamado «PR (M-1)» o «Panier…» en el mes m cuenta como el panier cobrado, aunque se haya escrito a mano */
const esPanier=i=>/^pr\b|panier/i.test(String(i.Concepto))&&!isCOP(i);
function panierInfo(m){
  const prev=prevMonth(m),row=DATA.Panier.find(r=>r.Mes===prev),hist=isHistMonth(m);
  const own=row&&row.IngresoID?DATA.Ingresos.find(i=>i.ID===row.IngresoID):null;
  const linked=new Set(DATA.Panier.map(r=>r.IngresoID).filter(Boolean));
  const ing=own||DATA.Ingresos.find(i=>i.Mes===m&&esPanier(i)&&!linked.has(i.ID))||null;
  const pagado=row&&row.Estado==='Pagado'&&(!row.IngresoID||own);
  const st=pagado||ing?'si':row&&row.Estado==='No pagado'?'no':hist?'ver':'no';
  let tar=st==='si'&&row&&num(row.Tarifa)?num(row.Tarifa):panierDia();
  let dias=row&&row.Dias!==''&&row.Dias!=null?num(row.Dias):null;
  // Ingreso escrito a mano: los días se deducen si el monto es un múltiplo exacto de la tarifa
  if(dias==null&&ing)for(const k of [tar,PANIER_DIA]){const d=num(ing.Valor)/k;if(d<=31.001&&Math.abs(d-Math.round(d))<.001){dias=Math.round(d);tar=k;break}}
  const v=r2((dias||0)*tar);
  return {m,prev,row,hist,ing,own:!!own,st,tar,dias,v,rec:ing?num(ing.Valor):row&&num(row.Valor)?num(row.Valor):v,fecha:ing?(ing.Origen==='Histórico'?'':ing.Fecha):row?row.Fecha:''};
}
/* Meses anteriores al actual con algo sin cobrar (para el aviso) */
function cobrosPendientes(){
  const cur=today().slice(0,7),out=[];
  allMonths().forEach(m=>{if(m>=cur)return;const r=reembInfo(m),p=panierInfo(m);
    if(p.st==='no'&&p.v>0)out.push({m,k:'pan'});if(r&&r.st==='no')out.push({m,k:'nota'})});
  return out;
}
