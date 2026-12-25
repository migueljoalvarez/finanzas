"use strict";
/* Google Drive: permiso, búsqueda/descarga/subida del Excel y sincronización con la cola de cambios. */
let tokenClient=null,tokenWait=null;
function loadGis(){return new Promise((res,rej)=>{if(window.google?.accounts?.oauth2)return res();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=res;s.onerror=()=>rej(new Error(t('No se pudo cargar Google')));document.head.appendChild(s)})}
function initToken(){
  if(tokenClient)return;
  tokenClient=google.accounts.oauth2.initTokenClient({client_id:SET.clientId,scope:'https://www.googleapis.com/auth/drive.file',
    callback:r=>{if(r.error){tokenWait?.rej(new Error(r.error));return}
      SET.token=r.access_token;SET.tokenExp=Date.now()+(r.expires_in-120)*1000;save();tokenWait?.res(SET.token)},
    error_callback:e=>tokenWait?.rej(new Error(e.type||'popup'))});
}
const tokenOk=()=>SET.token&&Date.now()<SET.tokenExp;
function requestToken(prompt){return new Promise((res,rej)=>{tokenWait={res,rej};initToken();tokenClient.requestAccessToken({prompt})})}
async function gapi(url,opt={}){
  const r=await fetch(url,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+SET.token},opt.headers||{})}));
  if(r.status===401){SET.token='';SET.tokenExp=0;save();throw new Error('auth')}
  if(!r.ok)throw new Error('Drive '+r.status+' '+(await r.text()).slice(0,140));
  return r;
}
async function driveFind(){
  const q=encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  const r=await gapi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc`);
  return (await r.json()).files[0]||null;
}
async function driveDownload(id){const r=await gapi(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);return new Uint8Array(await r.arrayBuffer())}
async function driveUpdate(id,bytes){await gapi(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':XMIME},body:bytes})}
async function driveCreate(bytes){
  let r=await gapi('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FOLDER_NAME,mimeType:'application/vnd.google-apps.folder'})});
  const folder=(await r.json()).id;
  const meta={name:FILE_NAME,mimeType:XMIME,parents:[folder]};
  const fd=new FormData();fd.append('metadata',new Blob([JSON.stringify(meta)],{type:'application/json'}));fd.append('file',new Blob([bytes],{type:XMIME}));
  r=await gapi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd});
  return (await r.json()).id;
}

/* Sincronización: descarga el Excel más reciente, le aplica los cambios pendientes y lo vuelve a subir */
let syncing=false,syncTimer=null;
function syncSoon(){updateSyncPill();if(SET.connected&&tokenOk()){clearTimeout(syncTimer);syncTimer=setTimeout(()=>sync(),400)}}
async function sync(force){
  if(!SET.connected||syncing)return;
  if(!tokenOk()){updateSyncPill();return}
  syncing=true;updateSyncPill(t('Sincronizando…'));
  try{
    if(!SET.fileId){const f=await driveFind();if(!f)throw new Error('nofile');SET.fileId=f.id}
    const bytes=await driveDownload(SET.fileId);
    const wb=XLSX.read(bytes,{type:'array'});
    const remote=wbToData(wb);const mig=remote._mig;delete remote._mig;
    const ops=PENDING.slice();
    ops.forEach(o=>apply(remote,o));normCats(remote);
    if(ops.length||mig||force)await driveUpdate(SET.fileId,await buildBytes(remote,wb));
    PENDING=PENDING.slice(ops.length);
    PENDING.forEach(o=>apply(remote,o));
    normCats(remote);
    DATA=remote;invalidate();SET.lastSync=Date.now();save();softRender();
    updateSyncPill();
  }catch(e){console.error(e);
    if(e.message==='auth')updateSyncPill(t('Toca para reconectar'));
    else if(e.message==='nofile'){SET.fileId='';save();updateSyncPill(t('Sin archivo'));}
    else {updateSyncPill(t('Error · reintentar'));toast(t('No se pudo sincronizar')+': '+e.message.slice(0,60))}
  }finally{syncing=false}
}
/* Redibuja la pantalla, pero espera si el usuario está escribiendo en ella (perdería lo que escribe) */
let _late=false;
const typing=()=>{const a=document.activeElement;return a&&a.closest('main')&&/^(INPUT|SELECT)$/.test(a.tagName)};
function softRender(){if(typing())_late=true;else render()}
document.addEventListener('focusout',()=>{if(_late)setTimeout(()=>{if(_late&&!typing()){_late=false;render()}},300)});
function syncLabel(){
  if(!SET.connected)return t('Solo en este dispositivo');
  if(!tokenOk())return PENDING.length?t('{n} pendiente(s) · toca',{n:PENDING.length}):t('Toca para sincronizar');
  return PENDING.length?t('{n} pendiente(s)',{n:PENDING.length}):t('Sincronizado');
}
function updateSyncPill(txt){
  const b=$('#sync');if(!b)return;
  // Solo se muestra cuando hay algo que decir (pendientes, error, permiso caducado); si todo va bien, desaparece
  const quiet=!SET.connected||(tokenOk()&&!PENDING.length);
  b.textContent=txt||syncLabel();b.hidden=!DATA||(!txt&&quiet);
}
function syncTap(){
  if(!SET.connected){goMore('drive');return}
  if(!tokenOk()){loadGis().then(()=>requestToken('')).then(()=>sync()).catch(e=>toast('Google: '+e.message));return}
  sync();
}
async function connectDrive(){
  if(!SET.clientId){toast(t('Primero pega tu Client ID'));return}
  try{
    await loadGis();
    tokenClient=null;
    await requestToken('consent');
    const f=await driveFind();
    if(f){SET.fileId=f.id;SET.connected=true;
      if(PENDING.length&&!confirm(t('Encontré {f} en tu Drive. Se añadirán tus {n} cambio(s) locales. ¿Continuar?',{f:FILE_NAME,n:PENDING.length}))){PENDING=[]}
      save();await sync(true);toast(t('Conectado a Drive ✓'));
    }else{
      if(!confirm(t('No hay {f} en tu Drive (o la app aún no tiene acceso a él).\n\n¿Crear la carpeta "{d}" con un archivo nuevo a partir de los datos que tienes ahora en la app?',{f:FILE_NAME,d:FOLDER_NAME})))return;
      SET.fileId=await driveCreate(await buildBytes(DATA));SET.connected=true;PENDING=[];save();toast(t('Archivo creado en tu Drive ✓'));updateSyncPill();
    }
    render();
  }catch(e){toast(t('No se pudo conectar')+': '+e.message);console.error(e)}
}
