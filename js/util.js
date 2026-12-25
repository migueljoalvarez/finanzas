"use strict";
/* Utilidades generales: selección de nodos, números, fechas y formato de dinero. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Lee un número escrito a mano: «45,40», «45.40», «1.255,00» o «1,255.00» (el último separador es el de los decimales) */
const num=v=>{if(typeof v==='number')return v;let s=String(v??'').replace(/[\s\u202f\u00a0]/g,'');const c=s.lastIndexOf(','),p=s.lastIndexOf('.');
  if(c>=0&&p>=0)s=c>p?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');else s=s.replace(',','.');
  const n=parseFloat(s);return isNaN(n)?0:n};
/* Monto para una casilla de texto: siempre 2 decimales («45,40»); vacío si no hay monto */
const inp=v=>v===''||v==null?'':r2(num(v)).toFixed(2).replace('.',',');
const r2=v=>Math.round(v*100)/100;
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const prevMonth=m=>{const[y,mm]=m.split('-').map(Number);return mm===1?`${y-1}-12`:`${y}-${String(mm-1).padStart(2,'0')}`};
const nextMonth=m=>{const[y,mm]=m.split('-').map(Number);return mm===12?`${y+1}-01`:`${y}-${String(mm+1).padStart(2,'0')}`};
const lastDay=m=>{const[y,mm]=m.split('-').map(Number);return new Date(y,mm,0).getDate()};

/* Nombres de meses y fechas según el idioma elegido (ver i18n.js) */
const mesNom=m=>MESES()[+m.slice(5,7)-1];                       // "Diciembre"
const mesLargo=m=>m.length===4?t('Todo {y}',{y:m}):mesNom(m)+' '+m.slice(0,4); // "Diciembre 2026"
const mesCorto=m=>mesNom(m).slice(0,3).toLowerCase();             // "dic"
const dia=f=>{const s=new Date(f+'T12:00').toLocaleDateString(LOCALE(),{weekday:'long',day:'numeric',month:'long'});return s[0].toUpperCase()+s.slice(1)};
const diaCorto=f=>new Date(f+'T12:00').toLocaleDateString(LOCALE(),{day:'numeric',month:'short'});

/* Todos los montos se muestran siempre con 2 decimales */
const z0=v=>Math.abs(v||0)<.005?0:v; // evita «-0,00»
const eur=v=>new Intl.NumberFormat(LOCALE(),{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'}).format(z0(v));
const dec2=v=>new Intl.NumberFormat(LOCALE(),{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'}).format(z0(v));
const cop=v=>dec2(v)+' COP';
const pct=v=>v==null?'—':dec2(v*100)+' %';                          // 0.1493 -> «14,93 %»
const money=(v,div)=>div==='COP'?cop(v):eur(v);
const signed=(v,div)=>(v>0?'+':v<0?'−':'')+money(Math.abs(v),div);

function normDate(v){
  if(typeof v==='number'&&window.XLSX){const p=XLSX.SSF.parse_date_code(v);return `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`}
  if(v instanceof Date)return v.toISOString().slice(0,10);
  const s=String(v||'');const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);return m?`${m[3]}-${m[2]}-${m[1]}`:s.slice(0,10);
}
