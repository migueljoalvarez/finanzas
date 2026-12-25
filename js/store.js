"use strict";
/* Datos en el dispositivo: lectura/escritura en localStorage y cola de cambios pendientes de subir. */
const mem={};
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return k in mem?mem[k]:d}},
          set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){mem[k]=v}}};
let DATA=LS.get('fin.data',null);
let PENDING=LS.get('fin.pending',[]);
let SET=LS.get('fin.settings',{clientId:'',fileId:'',token:'',tokenExp:0,connected:false,lastSync:0});
const save=()=>{LS.set('fin.data',DATA);LS.set('fin.pending',PENDING);LS.set('fin.settings',SET)};

/* Aplica una operación {table, op:add|upd|del, row} sobre un juego de datos */
function apply(data,op){
  if(!Array.isArray(data[op.table]))data[op.table]=[];
  const t=data[op.table],k=SCHEMA[op.table].key,i=t.findIndex(r=>String(r[k])===String(op.row[k]));
  if(op.op==='del'){if(i>=0)t.splice(i,1)}
  else if(i>=0)t[i]=Object.assign({},t[i],op.row); else t.push(op.row);
}
/* Guarda un cambio: se aplica ya en el dispositivo y queda en cola para Drive */
function commit(table,op,row){const o={table,op,row};apply(DATA,o);PENDING.push(o);invalidate();save();syncSoon()}

/* Accesos rápidos a los datos */
const cfg=k=>(DATA.Config.find(c=>c.Clave===k)||{}).Valor;
const NY=()=>cfg('nombre_yo')||t('Yo'), NP=()=>cfg('nombre_pareja')||t('Pareja'), NR=()=>cfg('nombre_reembolso')||t('Trabajo');
const isActive=x=>x.Estado!=='Inactiva'&&x.Estado!=='Cerrada';
const catOf=n=>DATA.Categorias.find(x=>x.Categoria===n)||{Categoria:n,Tipo:'Gasto',Color:'#6b7079',Emoji:'🏷️',Estado:'Inactiva'};
const catTipo=n=>catOf(n).Tipo||'Gasto';
const esGasto=n=>catTipo(n)==='Gasto';          // «Ahorro» y «Reembolsable» no suman en los gastos
const acc=code=>DATA.Cuentas.find(a=>a.Codigo===code)||{Codigo:code,Nombre:code,Banco:'',Divisa:'EUR',Tipo:'Externa',MiParte:1};
const accName=code=>code?(acc(code).Nombre||code):'';
const miParte=a=>a.MiParte===''||a.MiParte==null?1:num(a.MiParte);
const counts=r=>r.Origen!=='Histórico'; // lo histórico ya está dentro del saldo de partida
