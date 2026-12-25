"use strict";
/* Excel: lectura de las hojas de datos (SheetJS) y escritura del archivo ordenado (ExcelJS):
   Resumen + una pestaña por mes con colores y bordes; las hojas de datos quedan ocultas al final. */

/* --- Lectura: hojas de datos -> objeto DATA --- */
function wbToData(wb){
  const d=emptyData();d.Config=[];
  for(const name in SCHEMA){
    const ws=wb.Sheets[name]; if(!ws){if(name!=='Config')d[name]=[];continue}
    let rows=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true});
    rows=rows.filter(r=>String(r[SCHEMA[name].key]??'')!=='');
    rows.forEach(r=>{if('Fecha' in r&&r.Fecha!=='')r.Fecha=normDate(r.Fecha);if('Mes' in r&&typeof r.Mes!=='string')r.Mes=normDate(r.Mes).slice(0,7);
      if('Fecha' in r&&!r.Mes)r.Mes=String(r.Fecha).slice(0,7)});
    d[name]=rows;
  }
  d._mig=migrate(d);
  return d;
}
/* Hojas que la app genera (para no confundirlas con hojas que el usuario haya añadido) */
const ALL_MONTH_NAMES=[...MESES_ES,...MESES_FR];
const isGenerated=n=>n==='Resumen'||n==='Résumé'||new RegExp(`^(${ALL_MONTH_NAMES.join('|')}) \\d{4}$`).test(n);
const extraSheets=wb=>wb?wb.SheetNames.filter(n=>!(n in SCHEMA)&&!isGenerated(n)):[];

/* --- Escritura simple (sin formato) con SheetJS: respaldo si ExcelJS no carga --- */
function dataToRawWb(data,base){
  const wb=XLSX.utils.book_new();
  for(const name in SCHEMA){
    const cols=SCHEMA[name].cols;
    const ws=XLSX.utils.json_to_sheet((data[name]||[]).map(r=>{const o={};cols.forEach(c=>o[c]=r[c]??'');return o}),{header:cols});
    ws['!cols']=cols.map(c=>({wch:['Detalles','Nombre','Concepto','Notas'].includes(c)?32:Math.max(10,c.length+3)}));
    XLSX.utils.book_append_sheet(wb,ws,name);
  }
  extraSheets(base).forEach(n=>XLSX.utils.book_append_sheet(wb,base.Sheets[n],n));
  return wb;
}

/* --- Escritura ordenada con ExcelJS --- */
let _exceljs=null;
function loadExcelJS(){
  if(window.ExcelJS)return Promise.resolve();
  if(_exceljs)return _exceljs;
  return _exceljs=new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/exceljs.min.js';s.onload=res;s.onerror=()=>{_exceljs=null;rej(new Error('ExcelJS'))};document.head.appendChild(s)});
}
async function buildBytes(data,base){
  try{await loadExcelJS();return await prettyBytes(data,base)}
  catch(e){console.warn('Excel sin formato',e);return XLSX.write(dataToRawWb(data,base),{bookType:'xlsx',type:'array'})}
}

const XC={dark:'FF1F2A44',acc:'FF2E6BFF',light:'FFDCE6F2',zebra:'FFF4F7FB',line:'FFB7C3D3',mute:'FF7A869A',red:'FFC0392B',green:'FF1E8E4E'};
const NUMF='#,##0.00;[Red]-#,##0.00',COPF=NUMF,PCTF='0.00%;[Red]-0.00%';
async function prettyBytes(data,base){
  // Los cálculos usan el DATA global: se trabaja temporalmente con los datos que se van a escribir
  const keep=DATA;DATA=data;invalidate();
  try{
    const wb=new ExcelJS.Workbook();wb.creator='Finanzas';wb.created=new Date();
    const months=[...allMonths()].filter(m=>monthHasData(m)).sort();
    writeResumen(wb,months);
    months.forEach(m=>writeMonth(wb,m));
    for(const name in SCHEMA){ // hojas de datos, ocultas
      const ws=wb.addWorksheet(name,{state:'hidden'}),cols=SCHEMA[name].cols;
      ws.addRow(cols);(data[name]||[]).forEach(r=>ws.addRow(cols.map(c=>r[c]??'')));
      ws.getRow(1).font={bold:true};ws.columns.forEach((c,i)=>c.width=['Detalles','Nombre','Concepto','Notas'].includes(cols[i])?32:Math.max(10,cols[i].length+3));
    }
    extraSheets(base).forEach(n=>{const ws=wb.addWorksheet(n);XLSX.utils.sheet_to_json(base.Sheets[n],{header:1,raw:true,defval:null}).forEach(r=>ws.addRow(r))});
    return new Uint8Array(await wb.xlsx.writeBuffer());
  }finally{DATA=keep;invalidate()}
}
const monthHasData=m=>['Movimientos','Ingresos','Transferencias'].some(x=>DATA[x].some(r=>r.Mes===m));
const xDate=f=>{const[y,m,d]=String(f).split('-').map(Number);return y&&m&&d?new Date(Date.UTC(y,m-1,d)):f};
const thin={style:'thin',color:{argb:XC.line}},BOX={top:thin,left:thin,bottom:thin,right:thin};
function xCell(ws,r,c,v,o={}){const x=ws.getCell(r,c);x.value=v;x.border=BOX;
  if(o.num)x.numFmt=o.pct?PCTF:o.cop?COPF:NUMF;if(o.date)x.numFmt='dd/mm/yyyy';
  if(o.fill)x.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}};
  x.font={bold:!!o.bold,color:o.color?{argb:o.color}:undefined};if(o.center)x.alignment={horizontal:'center'};return x}
function xHeader(ws,r,c,titles){titles.forEach((v,i)=>{const x=xCell(ws,r,c+i,v,{fill:XC.acc,center:true});x.font={bold:true,color:{argb:'FFFFFFFF'}};x.alignment={horizontal:'center',vertical:'middle',wrapText:true}})}
function xSection(ws,r,c,text,w){ws.mergeCells(r,c,r,c+w-1);const x=ws.getCell(r,c);x.value=text;x.font={bold:true,size:12,color:{argb:'FFFFFFFF'}};x.fill={type:'pattern',pattern:'solid',fgColor:{argb:XC.dark}};x.alignment={indent:1}}

function writeMonth(wb,m){
  const ws=wb.addWorksheet(mesLargo(m),{views:[{showGridLines:false,state:'frozen',ySplit:5,xSplit:1}]});
  ws.getCell('B1').value=mesLargo(m);ws.getCell('B1').font={bold:true,size:18,color:{argb:XC.dark}};
  ws.getCell('B2').value=t('Generado por la app. Solo lectura.');ws.getCell('B2').font={italic:true,color:{argb:XC.mute}};
  // Gastos (izquierda)
  const g=DATA.Movimientos.filter(x=>x.Mes===m).sort((a,b)=>String(a.Fecha).localeCompare(String(b.Fecha)));
  const cols=[t('Pagado con'),t('Fecha'),t('Valor'),t('Divisa'),t('Categoría'),t('Detalles'),NY(),NP(),NR(),t('Otros')];
  xSection(ws,4,2,t('Gastos ({n})',{n:g.length}),cols.length);xHeader(ws,5,2,cols);
  let r=6;
  g.forEach((x,i)=>{const z=i%2?XC.zebra:undefined,c=isCOP(x);
    [accName(x.Cuenta),xDate(x.Fecha),num(x.Valor),x.Divisa||'EUR',x.Categoria,x.Detalles,num(x.Yo),num(x.Pareja),num(x.Reembolsable),num(x.Otros)]
      .forEach((v,j)=>xCell(ws,r,2+j,v,{num:[2,6,7,8,9].includes(j),cop:c,date:j===1,fill:z}));r++});
  for(let j=2;j<=11;j++)xCell(ws,r,j,j===2?t('TOTAL (euros)'):null,{bold:true,fill:XC.light});
  Object.entries({4:'Valor',8:'Yo',9:'Pareja',10:'Reembolsable',11:'Otros'}).forEach(([j,k])=>{const x=ws.getCell(r,+j);x.value=r2(g.filter(y=>!isCOP(y)).reduce((a,y)=>a+num(y[k]),0));x.numFmt=NUMF});
  if(g.length)ws.autoFilter={from:{row:5,column:2},to:{row:r-1,column:11}};
  // Resumen del mes (derecha)
  const R=13,s=monthStats(m);let rr=4;
  xSection(ws,rr++,R,t('Resultado del mes'),3);
  [[t('Ingresos'),s.ing],[t('Gastos (mi parte)'),s.gasto],[t('Ahorro'),s.ahorro],[t('Saldo del mes'),s.balance]].forEach(([l,v],i)=>{
    xCell(ws,rr,R,l,{bold:true});ws.mergeCells(rr,R+1,rr,R+2);xCell(ws,rr,R+1,r2(v),{num:true,bold:i===3,color:i===3?(v>=0?XC.green:XC.red):undefined});rr++});
  xCell(ws,rr,R,t('Tasa de ahorro'),{bold:true});ws.mergeCells(rr,R+1,rr,R+2);xCell(ws,rr,R+1,s.tasa,{num:true,pct:true});rr++;
  // Panier repas (ingreso) y nota de gastos (reembolso) que se cobran este mes, con su estado
  const pn=panierInfo(m),re=reembInfo(m),est={si:[t('Pagado'),XC.green],no:[t('No pagado'),XC.red],ver:[t('Mes de tu Excel'),XC.mute]};
  const cob=(lab,v,st)=>{xCell(ws,rr,R,lab,{bold:true});ws.mergeCells(rr,R+1,rr,R+2);xCell(ws,rr,R+1,`${eur(v)} · ${est[st][0]}`,{color:est[st][1]});rr++};
  if(pn.dias||pn.st==='si')cob(t('Panier repas de {m}',{m:mesNom(pn.prev).toLowerCase()}),pn.st==='si'?pn.rec:pn.v,pn.st);
  if(re)cob(t('Nota de gastos de {m}',{m:mesNom(re.prev).toLowerCase()}),re.st==='si'?re.rec:re.v,re.st);
  if(re&&re.np.length)cob(t('Gastos que la empresa no pagó'),sumaR(re.np),'no');
  const list=(title,heads,rows,fmt)=>{if(!rows.length)return;rr++;xSection(ws,rr++,R,title,3);xHeader(ws,rr++,R,heads);
    rows.forEach((x,i)=>{fmt(x).forEach((v,j)=>xCell(ws,rr,R+j,v,{num:j===1,cop:x.Divisa==='COP',fill:i%2?XC.zebra:undefined}));rr++})};
  list(t('Ingresos'),[t('Concepto'),t('Valor'),t('Cuenta')],DATA.Ingresos.filter(x=>x.Mes===m),x=>[x.Concepto,num(x.Valor),accName(x.Cuenta)]);
  list(t('Transferencias'),[t('De → a'),t('Valor'),t('Notas')],DATA.Transferencias.filter(x=>x.Mes===m),x=>[`${accName(x.Desde)} → ${accName(x.Hacia)}`,num(x.Valor),x.Notas]);
  rr++;xSection(ws,rr++,R,t('Gasto por categoría (mi parte, €)'),3);xHeader(ws,rr++,R,[t('Categoría'),t('Real'),t('Presupuesto')]);
  Object.entries(s.cats).sort((a,b)=>b[1]-a[1]).forEach(([k,v],i)=>{const b=num((DATA.Categorias.find(c=>c.Categoria===k)||{}).Presupuesto),z=i%2?XC.zebra:undefined;
    xCell(ws,rr,R,k,{fill:z});xCell(ws,rr,R+1,r2(v),{num:true,fill:z,bold:b&&v>b,color:b&&v>b?XC.red:undefined});xCell(ws,rr,R+2,b||null,{num:true,fill:z});rr++});
  xCell(ws,rr,R,t('TOTAL'),{bold:true,fill:XC.light});xCell(ws,rr,R+1,r2(s.gasto),{num:true,bold:true,fill:XC.light});xCell(ws,rr,R+2,null,{fill:XC.light});rr+=2;
  xSection(ws,rr++,R,t('Saldo de cuentas al {d}',{d:`${lastDay(m)}/${m.slice(5)}/${m.slice(0,4)}`}),3);xHeader(ws,rr++,R,[t('Cuenta'),t('Saldo'),t('Banco')]);
  accountsFor(m).forEach((a,i)=>{const z=i%2?XC.zebra:undefined;xCell(ws,rr,R,a.Nombre,{fill:z});xCell(ws,rr,R+1,balAt(a.Codigo,m),{num:true,cop:isCOP(a),fill:z});xCell(ws,rr,R+2,a.Banco||'',{fill:z});rr++});
  const p=patrimonio(m);xCell(ws,rr,R,t('Patrimonio (tu parte)'),{bold:true,fill:XC.light});xCell(ws,rr,R+1,r2(p.tot),{num:true,bold:true,fill:XC.light});xCell(ws,rr,R+2,null,{fill:XC.light});
  [2,14,11,11,7,18,34,11,11,11,11,3,32,15,16].forEach((w,i)=>ws.getColumn(i+1).width=w);
}
/* Cuentas que se muestran a fin de mes: activas, o con saldo distinto de cero ese mes */
const accountsFor=m=>DATA.Cuentas.filter(a=>hasBalance(a)&&(isActive(a)||Math.abs(balAt(a.Codigo,m))>.005)).sort((a,b)=>isCOP(a)-isCOP(b)||String(a.Banco).localeCompare(String(b.Banco))||(a.Tipo==='Corriente'?0:1)-(b.Tipo==='Corriente'?0:1));

function writeResumen(wb,months){
  const ws=wb.addWorksheet(t('Resumen'),{views:[{showGridLines:false,state:'frozen',xSplit:2,ySplit:3}]});
  ws.getCell('B1').value=t('Resumen');ws.getCell('B1').font={bold:true,size:18,color:{argb:XC.dark}};
  xHeader(ws,3,2,[t('Concepto'),...months.map(mesLargo)]);
  const st=months.map(monthStats);let r=4;
  const line=(lab,f,o={})=>{xCell(ws,r,2,lab,{bold:o.bold,fill:o.fill});months.forEach((m,j)=>{const v=f(m,j);xCell(ws,r,3+j,v==null?null:o.pct?v:r2(v),{num:true,cop:o.cop,pct:o.pct,bold:o.bold,fill:o.fill||(r%2?undefined:XC.zebra)})});r++};
  line(t('Ingresos'),(m,j)=>st[j].ing,{bold:true});line(t('Gastos (mi parte)'),(m,j)=>st[j].gasto,{bold:true});
  line(t('Ahorro'),(m,j)=>st[j].ahorro,{bold:true});line(t('Saldo del mes'),(m,j)=>st[j].balance,{bold:true,fill:XC.light});
  line(t('Tasa de ahorro'),(m,j)=>st[j].tasa,{pct:true});
  line(t('Patrimonio (tu parte)'),m=>patrimonio(m).tot,{bold:true});
  r++;xSection(ws,r++,2,t('Gasto por categoría'),1+months.length);
  [...new Set(st.flatMap(s=>Object.keys(s.cats)))].sort((a,b)=>a.localeCompare(b,'es')).forEach(k=>line(k,(m,j)=>st[j].cats[k]||null));
  r++;xSection(ws,r++,2,t('Saldo de cuentas a fin de mes'),1+months.length);
  DATA.Cuentas.filter(hasBalance).forEach(a=>{const vals=months.map(m=>balAt(a.Codigo,m));if(vals.every(v=>Math.abs(v)<.005))return;
    line(`${a.Nombre}${isCOP(a)?' (COP)':''}`,(m,j)=>vals[j],{cop:isCOP(a)})});
  ws.getColumn(1).width=2;ws.getColumn(2).width=32;months.forEach((_,j)=>ws.getColumn(3+j).width=14);
}
