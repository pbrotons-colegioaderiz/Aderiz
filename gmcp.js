/* Adériz · puente con Gmail y Drive para la app instalada (inicio de sesión de Google) */
(function(){
const SC='https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/calendar';
const LS=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},SS=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const OWNER='pbrotons@colegioaderiz.com';
let tok=LS('prog_gtok'),exp=+LS('prog_gexp')||0;

(function(){const h=location.hash||'';if(h.indexOf('access_token=')<0||h.indexOf('state=gmcp')<0)return;
  const q=new URLSearchParams(h.slice(1));const t=q.get('access_token');if(t){tok=t;exp=Date.now()+(+q.get('expires_in')||3600)*1000;SS('prog_gtok',tok);SS('prog_gexp',String(exp))}
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}SS('prog_gsl','')})();
const valid=()=>tok&&Date.now()<exp-60000;
const NOAV=()=>{const e=new Error('NOAVAIL');return e};
async function api(url,opt){
  if(!valid())throw new Error('sin conexión');
  opt=opt||{};opt.headers=Object.assign({Authorization:'Bearer '+tok},opt.headers||{});
  const r=await fetch(url,opt);
  if(r.status===401){tok='';SS('prog_gtok','');chip();throw new Error('sin conexión')}
  if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}throw new Error('Google '+r.status+' '+m)}
  return r.status===204?{}:r.json()}
const GM='https://gmail.googleapis.com/gmail/v1/users/me/';
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const u8=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');const b=atob(s);const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const dec=s=>{try{return new TextDecoder('utf-8').decode(u8(s))}catch(e){return ''}};
const H=(m,n)=>{const h=((m.payload||{}).headers||[]).find(x=>x.name.toLowerCase()===n.toLowerCase());return h?h.value:''};
const addrs=v=>String(v||'').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.trim()).filter(Boolean);
const emailOf=s=>{const m=String(s).match(/<([^>]+)>/);return (m?m[1]:String(s)).trim()};
function walk(p,o){if(!p)return;if(p.filename&&p.body&&p.body.attachmentId)o.att.push({filename:p.filename,mimeType:p.mimeType,size:p.body.size});
  else if(p.mimeType==='text/plain'&&p.body&&p.body.data&&!p.filename)o.txt.push(dec(p.body.data));
  else if(p.mimeType==='text/html'&&p.body&&p.body.data&&!p.filename)o.html.push(dec(p.body.data));
  (p.parts||[]).forEach(x=>walk(x,o))}
function conv(m,full){const o={att:[],txt:[],html:[]};if(full)walk(m.payload,o);
  const names={};addrs(H(m,'From')+','+H(m,'To')+','+H(m,'Cc')).forEach(a=>{const mm=a.match(/^"?([^"<]+?)"?\s*<([^>]+)>/);if(mm)names[mm[2]]=mm[1].trim()});
  const r={id:m.id,threadId:m.threadId,sender:H(m,'From'),subject:H(m,'Subject'),snippet:m.snippet||'',date:m.internalDate?new Date(+m.internalDate).toISOString():H(m,'Date'),labelIds:m.labelIds||[],
    toRecipients:addrs(H(m,'To')).map(emailOf),ccRecipients:addrs(H(m,'Cc')).map(emailOf),addressDisplayNames:names,
    viewUrl:'https://mail.google.com/mail/u/0/#all/'+m.threadId};
  if(full){r.plaintextBody=o.txt.length?o.txt.join('\n'):o.html.join('\n');r.attachments=o.att}
  return r}
async function pool(a,n,f){const out=new Array(a.length);let i=0;await Promise.all(Array.from({length:Math.min(n,a.length)},async()=>{while(i<a.length){const k=i++;try{out[k]=await f(a[k])}catch(e){out[k]=null}}}));return out}
function mime(o){const L=[];const hd=(k,v)=>{if(v)L.push(k+': '+v)};
  const enc=s=>/[^\x20-\x7e]/.test(s)?'=?UTF-8?B?'+btoa(unescape(encodeURIComponent(s)))+'?=':s;
  hd('To',(o.to||[]).join(', '));hd('Cc',(o.cc||[]).join(', '));hd('Subject',enc(o.subject||''));hd('In-Reply-To',o.inReplyTo);hd('References',o.refs);
  L.push('MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','');
  const b=btoa(unescape(encodeURIComponent(o.body||'')));L.push(b.replace(/(.{76})/g,'$1\r\n'));return b64u(L.join('\r\n'))}
async function replyOpts(id,all,body){const m=await api(GM+'messages/'+id+'?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Reply-To&metadataHeaders=Message-ID&metadataHeaders=References');
  const me=OWNER.toLowerCase();let to=addrs(H(m,'Reply-To')||H(m,'From')),cc=[];
  if(all){cc=addrs(H(m,'To')+','+H(m,'Cc')).filter(a=>emailOf(a).toLowerCase()!==me&&!to.some(t=>emailOf(t)===emailOf(a)))}
  let s=H(m,'Subject');if(!/^re:/i.test(s))s='Re: '+s;const mid=H(m,'Message-ID');
  return {raw:mime({to:to.map(emailOf),cc:cc.map(emailOf),subject:s,body,inReplyTo:mid,refs:(H(m,'References')+' '+mid).trim()}),threadId:m.threadId}}
const CA='https://www.googleapis.com/calendar/v3/';
function evBody(i){const b={};['summary','description','location'].forEach(k=>{if(i[k]!=null)b[k]=i[k]});
  if(i.startTime){if(i.allDay){b.start={date:i.startTime.slice(0,10)};b.end={date:(i.endTime||i.startTime).slice(0,10)}}else{b.start={dateTime:i.startTime,timeZone:'Europe/Madrid'};b.end={dateTime:i.endTime||i.startTime,timeZone:'Europe/Madrid'}}}
  if(i.recurrenceData)b.recurrence=i.recurrenceData;if(i.availability==='AVAILABILITY_FREE')b.transparency='transparent';
  if(i.overrideReminders)b.reminders={useDefault:false,overrides:i.overrideReminders.map(r=>({method:r.method||'popup',minutes:r.minutes}))};else if(i.useDefaultReminders)b.reminders={useDefault:true};
  return b}
const tools={
 Gmail:{
  async search_threads(i){const q=new URLSearchParams({maxResults:String(i.pageSize||20)});if(i.query)q.set('q',i.query);if(i.pageToken)q.set('pageToken',i.pageToken);if(i.includeTrash)q.set('includeSpamTrash','true');
    const l=await api(GM+'threads?'+q);const ts=l.threads||[];
    const full=await pool(ts,8,t=>api(GM+'threads/'+t.id+'?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc'));
    return {threads:full.map((t,k)=>{if(!t)return {id:ts[k].id,messages:[],messageCount:0};const ms=(t.messages||[]).map(m=>conv(m,false));return {id:t.id,messageCount:ms.length,viewUrl:'https://mail.google.com/mail/u/0/#all/'+t.id,messages:ms}}),nextPageToken:l.nextPageToken||'',resultCountEstimate:String(l.resultSizeEstimate||0)}},
  async get_thread(i){const t=await api(GM+'threads/'+i.threadId+'?format=full');return {id:t.id,messages:(t.messages||[]).map(m=>conv(m,true))}},
  async get_message(i){const m=await api(GM+'messages/'+i.messageId+'?format='+(i.messageFormat==='RAW'?'raw':'full'));return i.messageFormat==='RAW'?{id:m.id,raw:m.raw}:conv(m,true)},
  async send_message(i){const r=await api(GM+'messages/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({raw:mime({to:i.to,cc:i.cc,subject:i.subject,body:i.body})})});return r},
  async reply(i){const o=await replyOpts(i.messageId,i.replyAll,i.body);return api(GM+'messages/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)})},
  async create_draft(i){let message;if(i.replyToMessageId){message=await replyOpts(i.replyToMessageId,false,i.body)}else message={raw:mime({to:i.to,cc:i.cc,subject:i.subject,body:i.body})};
    return api(GM+'drafts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message})})},
  async label_thread(i){return api(GM+'threads/'+i.threadId+'/modify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({addLabelIds:i.labelIds||[]})})},
  async unlabel_thread(i){return api(GM+'threads/'+i.threadId+'/modify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({removeLabelIds:i.labelIds||[]})})},
  async trash_thread(i){return api(GM+'threads/'+i.threadId+'/trash',{method:'POST'})},
  async untrash_thread(i){return api(GM+'threads/'+i.threadId+'/untrash',{method:'POST'})}},
 'Google Calendar':{
  async list_calendars(){const r=await api(CA+'users/me/calendarList?maxResults=250');return {calendars:(r.items||[]).map(c=>({id:c.id,summary:c.summaryOverride||c.summary,primary:!!c.primary,accessRole:c.accessRole}))}},
  async list_events(i){const q=new URLSearchParams({singleEvents:'true',maxResults:String(Math.min(i.pageSize||50,250))});if(i.startTime)q.set('timeMin',new Date(i.startTime).toISOString());if(i.endTime)q.set('timeMax',new Date(i.endTime).toISOString());if(i.orderBy==='startTime')q.set('orderBy','startTime');if(i.fullText)q.set('q',i.fullText);if(i.pageToken)q.set('pageToken',i.pageToken);
    const r=await api(CA+'calendars/'+encodeURIComponent(i.calendarId||'primary')+'/events?'+q);return {items:r.items||[],nextPageToken:r.nextPageToken||''}},
  async create_event(i){return api(CA+'calendars/'+encodeURIComponent(i.calendarId||'primary')+'/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(evBody(i))})},
  async update_event(i){return api(CA+'calendars/'+encodeURIComponent(i.calendarId||'primary')+'/events/'+encodeURIComponent(i.eventId),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(evBody(i))})}},
 'Google Drive':{
  async list_recent_files(i){return drv({orderBy:'viewedByMeTime desc',q:'trashed = false'},i)},
  async search_files(i){let q=String(i.query||'').replace(/\btitle\b/g,'name').replace(/\bparentId\b/g,'parents');return drv({q:q||'trashed = false',orderBy:(i.orderBy||'modifiedTime desc').replace(/^modifiedTime$/,'modifiedTime desc')},i)}}};
async function drv(b,i){const q=new URLSearchParams({pageSize:String(i.pageSize||20),orderBy:b.orderBy,q:b.q,fields:'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,parents,owners(emailAddress))',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});if(i.pageToken)q.set('pageToken',i.pageToken);
  const r=await api('https://www.googleapis.com/drive/v3/files?'+q);
  return {files:(r.files||[]).map(f=>({id:f.id,title:f.name,mimeType:f.mimeType,fileSize:f.size,modifiedTime:f.modifiedTime,viewUrl:f.webViewLink,parentId:(f.parents||[])[0],owner:(f.owners||[{}])[0].emailAddress})),nextPageToken:r.nextPageToken||''}}
window.__gmcp={async callTool(server,tool,input){const s=tools[server];if(!s||!s[tool])throw NOAV();if(!valid())throw new Error('sin conexión');return {payload:await s[tool](input||{})}}};
/* conexión */
let gis=null;const loadGis=()=>gis||(gis=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=res;s.onerror=()=>rej(new Error('gsi'));document.head.append(s)}));
function ask(){return new Promise(res=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif';
  d.innerHTML='<div style="background:#fff;border-radius:14px;max-width:460px;width:100%;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.4);color:#2a2527"><b style="font-size:16px">Conectar Gmail, Drive y Calendar</b><p style="font-size:13px;line-height:1.5;margin:8px 0">Pega aquí el <b>ID de cliente</b> de Google (acaba en <code>.apps.googleusercontent.com</code>). Solo hay que hacerlo una vez en este dispositivo. No es una contraseña.</p><input id="gcid" placeholder="123456789-abc….apps.googleusercontent.com" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #ccc;border-radius:8px;font-size:13px"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button id="gno" style="padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#fff">Cancelar</button><button id="gok" style="padding:8px 14px;border-radius:8px;border:0;background:#7b1e3a;color:#fff;font-weight:700">Conectar</button></div></div>';
  document.body.append(d);d.querySelector('#gno').onclick=()=>{d.remove();res('')};d.querySelector('#gok').onclick=()=>{const v=d.querySelector('#gcid').value.trim();d.remove();res(v)}})}
const REDIR=()=>location.origin+location.pathname;
async function connect(){let cid=LS('prog_gcid');if(!cid){cid=await ask();if(!/\.apps\.googleusercontent\.com$/.test(cid)){if(cid)alert('Ese ID no parece válido.');return}SS('prog_gcid',cid)}
  const u='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:cid,redirect_uri:REDIR(),response_type:'token',scope:SC,include_granted_scopes:'true',login_hint:OWNER,state:'gmcp',prompt:LS('prog_gdone')?'':'consent'});
  SS('prog_gdone','1');location.href=u}
/* renovación silenciosa: al abrir la app (o volver a ella) con la conexión caducada o a punto de caducar, se pide un permiso nuevo a Google sin preguntarte */
function silent(){const cid=LS('prog_gcid');if(!cid||!LS('prog_gdone'))return;if(tok&&Date.now()<exp-600000)return;
  const last=+LS('prog_gsilent')||0;if(Date.now()-last<120000)return;SS('prog_gsilent',String(Date.now()));SS('prog_gsl','1');
  location.replace('https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:cid,redirect_uri:REDIR(),response_type:'token',scope:SC,include_granted_scopes:'true',login_hint:OWNER,state:'gmcp',prompt:'none'}))}
window.addEventListener('load',()=>setTimeout(silent,900));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(silent,300)});
let btn=null;
function chip(){if(!btn){btn=document.createElement('button');btn.id='gconn';btn.onclick=connect;document.body.append(btn);
    const st=document.createElement('style');st.textContent='#gconn{position:fixed;left:12px;bottom:12px;z-index:70;padding:8px 14px;border-radius:999px;border:1.5px solid #cdaa62;background:#7b1e3a;color:#fff;font:700 12.5px Inter,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer}#gconn:hover{filter:brightness(1.1)}';document.head.append(st)}
  btn.textContent=LS('prog_gdone')?'🔗 Reconectar Google':'🔗 Conectar Gmail, Drive y Calendar';btn.style.display=valid()?'none':'block'}
window.addEventListener('load',()=>setTimeout(chip,1500));(function(){const e=new URLSearchParams((location.hash||'').slice(1)).get('error');if(e){const sl=LS('prog_gsl')==='1';SS('prog_gsl','');try{history.replaceState(null,'',location.pathname+location.search)}catch(x){}if(!sl||!/login_required|consent_required|interaction_required|access_denied/.test(e))setTimeout(()=>alert('Google: '+e),1200)}})();setInterval(()=>{if(btn)btn.style.display=valid()?'none':'block'},30000);
})();
