"use strict";
/* Logos de los bancos: imagen elegida por el usuario > logo incluido en la carpeta logos/ > inicial con color propio. */
const BANK_LOGOS=[ // [cómo reconocer el banco por su nombre, archivo en logos/, ocupa todo el cuadro]
  [/bourso/i,'boursorama.png'],[/trade\s*rep|^trade/i,'traderepublic.svg'],[/revolut/i,'revolut.svg'],[/yomoni/i,'yomoni.png'],
  [/bancol/i,'bancolombia.svg'],[/amex|american\s*express/i,'americanexpress.svg',1],[/soci[eé]t[eé]\s*g|^sg$/i,'societegenerale.svg',1]];
const customLogo=b=>(DATA.Logos.find(x=>x.Banco===b)||{}).Imagen||'';
const logoImg=(src,cls='',full)=>`<span class="lgo ${cls} ${full?'full':''}"><img src="${esc(src)}" alt=""></span>`;
function bankLogo(b,cls='',noCustom){
  const own=!noCustom&&customLogo(b);if(own)return logoImg(own,cls,1);
  const k=BANK_LOGOS.find(x=>x[0].test(b));if(k)return logoImg('logos/'+k[1],cls,k[2]);
  let h=0;for(const c of String(b))h=(h*31+c.charCodeAt(0))%360;
  return `<span class="lgo ini ${cls}" style="background:hsl(${h} 60% 42%)" aria-hidden="true">${esc(String(b).trim()[0]||'?').toUpperCase()}</span>`;
}
/* Elige una imagen del teléfono y la reduce a 128 px. Una celda de Excel admite 32.767 caracteres: se baja la calidad hasta que quepa. */
function pickLogo(cb){
  const f=document.createElement('input');f.type='file';f.accept='image/*';
  f.onchange=async()=>{const file=f.files[0];if(!file)return;const url=URL.createObjectURL(file);
    try{
      const im=new Image();im.src=url;await im.decode();
      const w=im.naturalWidth||128,h=im.naturalHeight||128,draw=(S,type,q)=>{const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
        x.fillStyle='#fff';x.fillRect(0,0,S,S);const k=Math.min(S/w,S/h);x.drawImage(im,(S-w*k)/2,(S-h*k)/2,w*k,h*k);return c.toDataURL(type,q)};
      const out=[[128,'image/png'],[128,'image/jpeg',.9],[96,'image/jpeg',.8],[64,'image/jpeg',.7]].map(a=>()=>draw(...a));
      for(const o of out){const d=o();if(d.length<30000)return cb(d)}
      throw 0;
    }catch(e){toast(t('No se pudo usar esa imagen'))}finally{URL.revokeObjectURL(url)}};
  f.click();
}
