"use strict";
/* Utilidades generales: selección de nodos, números, fechas y formato de dinero. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return v;const n=parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));return isNaN(n)?0:n};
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

const eur=(v,d=0)=>new Intl.NumberFormat(LOCALE(),{style:'currency',currency:'EUR',minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'}).format(v||0);
const cop=v=>new Intl.NumberFormat(LOCALE(),{maximumFractionDigits:0,useGrouping:'always'}).format(v||0)+' COP';
const money=(v,div)=>div==='COP'?cop(v):eur(v,2);
const signed=(v,div)=>(v>0?'+':v<0?'−':'')+money(Math.abs(v),div);

function normDate(v){
  if(typeof v==='number'&&window.XLSX){const p=XLSX.SSF.parse_date_code(v);return `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`}
  if(v instanceof Date)return v.toISOString().slice(0,10);
  const s=String(v||'');const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);return m?`${m[3]}-${m[2]}-${m[1]}`:s.slice(0,10);
}
