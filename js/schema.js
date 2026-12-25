"use strict";
/* Esquema de datos (= hojas de datos del Excel), constantes y migración de versiones antiguas. */
const APP_VERSION='5';
const DATA_VERSION=5;
const SCHEMA={
  // Reemb: '' = sigue el estado de la nota de su mes · 'No pagado' = la empresa no lo pagó con su mes · 'Pagado con AAAA-MM' = llegó después, con la nota de ese mes
  Movimientos:{key:'ID',cols:['ID','Fecha','Mes','Cuenta','Valor','Divisa','Categoria','Detalles','Yo','Pareja','Reembolsable','Otros','Origen','Reemb']},
  Ingresos:{key:'ID',cols:['ID','Fecha','Mes','Concepto','Valor','Divisa','Cuenta','Notas','Origen']},
  Transferencias:{key:'ID',cols:['ID','Fecha','Mes','Desde','Hacia','Valor','Divisa','ValorRecibido','DivisaRecibida','Notas','Origen']},
  Ajustes:{key:'ID',cols:['ID','Fecha','Mes','Cuenta','Valor','Divisa','Tipo','Notas']},
  Saldos:{key:'ID',cols:['ID','Mes','Cuenta','Saldo','Divisa','Notas']},
  // Codigo = identificador interno fijo; Nombre = el único nombre que se muestra (editable)
  Cuentas:{key:'Codigo',cols:['Codigo','Nombre','Banco','Tipo','Divisa','MiParte','Estado','Pagos','Patrimonio']},
  // Tipo: Gasto / Ahorro / Reembolsable. Color y Emoji: únicos entre las categorías activas.
  // Grupo: resto de la v4, ya no se muestra; solo sirve para deducir el Tipo si falta.
  Categorias:{key:'Categoria',cols:['Categoria','Tipo','Color','Emoji','Presupuesto','Estado','Grupo']},
  // Nota de gastos: Mes = mes de los gastos adelantados (se cobra el mes siguiente). Estado Pagado / No pagado.
  // Cuenta vacía = el dinero ya está dentro del saldo de partida (no mueve ninguna cuenta). IngresoID: código del «Pago empresa» que la pagó.
  Reembolsos:{key:'Mes',cols:['Mes','Estado','IngresoID','Fecha','Valor','Cuenta']},
  // Panier repas: Mes = mes de los días trabajados (se cobra el mes siguiente). Al cobrarlo se crea un ingreso (IngresoID).
  Panier:{key:'Mes',cols:['Mes','Dias','Tarifa','Estado','IngresoID','Fecha','Valor']},
  // Logo elegido por el usuario para un banco (imagen pequeña en texto, data:image/…)
  Logos:{key:'Banco',cols:['Banco','Imagen']},
  Config:{key:'Clave',cols:['Clave','Valor']}
};
const FILE_NAME='Finanzas_App.xlsx', FOLDER_NAME='Finanzas App';
const XMIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const CAT_TIPOS=['Gasto','Ahorro','Reembolsable'];  // solo «Gasto» suma en los gastos y en su presupuesto
const CAT_INI=['Vivienda','Mercado','Restaurantes','Viajes','Transporte','Salud','Otros']; // al empezar vacío
const tipoDeGrupo=g=>g==='Ahorro e inversión'?'Ahorro':g==='Reembolsable'?'Reembolsable':'Gasto';
const grupoDeTipo=x=>x==='Ahorro'?'Ahorro e inversión':x==='Reembolsable'?'Reembolsable':'Servicios y otros';
const ACC_TYPES=['Corriente','Ahorro'];          // 'Externa' solo existe en cuentas antiguas (sin saldo)
const AJ_TIPOS=['Redondeo','Intereses','Rendimiento','Saldo inicial','Pago empresa','Otro'];
const PANIER='Panier repas';                       // concepto del ingreso que crea el panier
const PANIER_DIA=18.1;                           // monto por día si no se ha cambiado en Ajustes

function emptyData(){
  const d={Movimientos:[],Ingresos:[],Transferencias:[],Ajustes:[],Saldos:[],Reembolsos:[],Panier:[],Logos:[],
    Cuentas:[{Codigo:'Principal',Nombre:'Principal',Banco:'',Tipo:'Corriente',Divisa:'EUR',MiParte:1,Estado:'Activa',Pagos:'Sí',Patrimonio:'Sí'}],
    Categorias:CAT_INI.map(c=>({Categoria:c,Tipo:'Gasto',Presupuesto:0,Estado:'Activa'})),
    Config:[{Clave:'nombre_yo',Valor:'Yo'},{Clave:'nombre_pareja',Valor:'Pareja'},{Clave:'nombre_reembolso',Valor:'Trabajo'},{Clave:'panier_dia',Valor:PANIER_DIA},{Clave:'version',Valor:DATA_VERSION}]};
  normCats(d);return d;
}

/* Banco probable de una cuenta antigua (se puede cambiar luego en Cuentas) */
function guessBank(a){
  const c=(a.Codigo+' '+(a.Nombre||'')).toLowerCase();
  const rules=[[/bourso|^joint|livret a|ldds/,'Boursorama'],[/trade/,'Trade Republic'],[/revolut|^rev/,'Revolut'],[/yomoni/,'Yomoni'],
    [/bancol/,'Bancolombia'],[/amex|american express/,'American Express'],[/^sg|soci[eé]t[eé] g[eé]n[eé]rale/,'Société Générale']];
  for(const[re,b]of rules)if(re.test(c))return b;
  return '';
}

/* Devuelve true si cambió algo (entonces hay que volver a escribir el Excel) */
function migrate(d){
  for(const n in SCHEMA)if(!Array.isArray(d[n]))d[n]=[];
  d.Movimientos.forEach(m=>{if(m.Detalles==null||m.Detalles===''){m.Detalles=m.Motivo??''}delete m.Motivo});
  const vrow=d.Config.find(c=>c.Clave==='version');
  const v=num(vrow&&vrow.Valor)||1;
  if(v>=DATA_VERSION)return normCats(d);
  if(v<2)migrateV2(d);
  if(v<3)migrateV3(d);
  if(v<4)migrateV4(d);
  normCats(d);                                           // v4 -> v5: tipo, color y emoji de cada categoría
  if(vrow)vrow.Valor=DATA_VERSION;else d.Config.push({Clave:'version',Valor:DATA_VERSION});
  return true;
}
function migrateV2(d){ // v1 -> v2 (igual que en la v2)
  const tmap={Corriente:'Corriente',Conjunta:'Corriente','Crédito':'Corriente',Ahorro:'Inversión','Inversión':'Inversión','Aporte inversión':'Inversión',Pareja:'Externa',Otro:'Externa',Externa:'Externa'};
  const aporte=new Set(d.Cuentas.filter(a=>a.Tipo==='Aporte inversión').map(a=>a.Codigo));
  d.Cuentas.forEach(a=>{
    a.Tipo=tmap[a.Tipo]||'Corriente';
    a.Estado=(a.Estado==='Cerrada'||a.Estado==='Inactiva'||aporte.has(a.Codigo))?'Inactiva':'Activa';
    if(a.Pagos!=='Sí'&&a.Pagos!=='No')a.Pagos=(a.Tipo==='Inversión'||aporte.has(a.Codigo))?'No':'Sí';
  });
  d.Categorias.forEach(c=>{c.Estado=(c.Estado==='Cerrada'||c.Estado==='Inactiva')?'Inactiva':'Activa'});
  // Los "aportes de inversión" (p. ej. Trade AC PEA/CT) eran en realidad transferencias desde la cuenta corriente
  const grp=c=>(d.Categorias.find(x=>x.Categoria===c)||{}).Grupo;
  const byCode=c=>d.Cuentas.find(a=>a.Codigo===c);
  const invs=d.Cuentas.filter(a=>a.Tipo==='Inversión'&&!aporte.has(a.Codigo));
  const corr=d.Cuentas.filter(a=>a.Tipo==='Corriente');
  const keep=[];
  d.Movimientos.forEach(m=>{
    const a=byCode(m.Cuenta);
    if(grp(m.Categoria)==='Ahorro e inversión'&&a&&a.Tipo==='Inversión'){
      let dest=m.Cuenta;
      if(aporte.has(m.Cuenta)){const p=invs.filter(x=>m.Cuenta.startsWith(x.Codigo)).sort((x,y)=>y.Codigo.length-x.Codigo.length)[0];if(p)dest=p.Codigo}
      const src=corr.filter(x=>dest.startsWith(x.Codigo)&&x.Codigo!==dest).sort((x,y)=>y.Codigo.length-x.Codigo.length)[0];
      d.Transferencias.push({ID:'T'+m.ID,Fecha:m.Fecha,Mes:m.Mes,Desde:src?src.Codigo:'',Hacia:dest,Valor:num(m.Valor),Divisa:m.Divisa||'EUR',ValorRecibido:'',DivisaRecibida:'',
        Notas:[m.Detalles,m.Cuenta!==dest?m.Cuenta:''].filter(Boolean).join(' · '),Origen:m.Origen||'Histórico'});
    }else keep.push(m);
  });
  d.Movimientos=keep;
  d.Categorias.forEach(c=>{if(c.Grupo==='Ahorro e inversión'&&!keep.some(m=>m.Categoria===c.Categoria))c.Estado='Inactiva'});
  d.Ingresos.forEach(i=>{if(!i.Origen&&/^[IH]\d+$/.test(String(i.ID)))i.Origen='Histórico'});
}
function migrateV3(d){ // v2 -> v3: un solo nombre, banco, tipos Corriente/Ahorro, pesos fuera del patrimonio
  d.Cuentas.forEach(a=>{
    if(!a.Banco)a.Banco=guessBank(a);
    a.Nombre=a.Codigo;                                   // el nombre corto pasa a ser el único nombre
    if(a.Tipo==='Inversión')a.Tipo='Ahorro';
    if(a.Tipo==='Externa')a.Estado='Inactiva';           // efectivo, "pagado por…": ya no se usan
    if(a.Divisa==='COP')a.Patrimonio='No';
    if(a.Codigo==='Trade - Joint'&&Math.abs(num(a.MiParte)-0.5)<.001)a.MiParte=0.3333; // la conjunta de Trade es 1/3 mía
  });
  d.Config=d.Config.filter(c=>c.Clave!=='tasa_cop_eur');
}
function migrateV4(d){ // v3 -> v4: la nota de gastos deja de ser un ingreso y pasa a ser un reembolso con su cuenta y su monto
  d.Reembolsos.forEach(r=>{
    const i=d.Ingresos.findIndex(x=>x.ID===r.IngresoID);if(i<0)return;
    const g=d.Ingresos[i];Object.assign(r,{Estado:'Pagado',Valor:num(g.Valor),Cuenta:g.Cuenta||'',Fecha:g.Fecha||r.Fecha,IngresoID:''});
    d.Ingresos.splice(i,1);                              // el saldo de la cuenta no cambia: ahora lo mueve el reembolso
  });
  if(!d.Config.some(c=>c.Clave==='panier_dia'))d.Config.push({Clave:'panier_dia',Valor:PANIER_DIA});
}

/* Completa lo que falte en las categorías: tipo (según el grupo antiguo), color y emoji. Los activos no se repiten:
   si dos coinciden (p. ej. cambios desde dos dispositivos), la segunda recibe otro. Devuelve true si cambió algo. */
function normCats(d){
  let ch=false;const set=(c,k,v)=>{if(c[k]!==v){c[k]=v;ch=true}};
  const usC=new Set(),usE=new Set(),act=d.Categorias.filter(c=>c.Estado!=='Inactiva'&&c.Estado!=='Cerrada');
  d.Categorias.forEach(c=>{if(!CAT_TIPOS.includes(c.Tipo))set(c,'Tipo',tipoDeGrupo(c.Grupo))});
  const need=act.filter(c=>{const k=emoKey(c.Emoji),okC=/^#[0-9a-f]{6}$/i.test(c.Color)&&!usC.has(c.Color),okE=k&&!usE.has(k);
    if(okC)usC.add(c.Color);if(okE)usE.add(k);return !okC||!okE?Object.assign(c,{_c:!okC,_e:!okE}):false});
  need.forEach(c=>{
    if(c._c){set(c,'Color',freeColor(usC));usC.add(c.Color)}
    if(c._e){set(c,'Emoji',guessEmoji(c.Categoria,c.Tipo,usE));usE.add(emoKey(c.Emoji))}
    delete c._c;delete c._e});
  // Las inactivas no reservan nada, pero conservan un color y un emoji para su historial
  d.Categorias.forEach(c=>{if(act.includes(c))return;if(!c.Color)set(c,'Color','#6b7079');if(!c.Emoji)set(c,'Emoji',guessEmoji(c.Categoria,c.Tipo,new Set()))});
  return ch;
}
