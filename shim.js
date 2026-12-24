/* Adériz · capa de datos propia (Supabase) en lugar de claude.use() */
(function(){
const SB_URL='https://sfvvudpdvbunkbetrxoi.supabase.co',SB_KEY='sb_publishable_DdqzY_jD0EN0cHJE4JKZ6A_DlpRXM1V',OWNER='pbrotons@colegioaderiz.com';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
window.__sb=sb;
const css='#lg{position:fixed;inset:0;z-index:99999;background:linear-gradient(160deg,#8d2444,#5e1730);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}#lg .c{background:#fff;border-radius:20px;max-width:380px;width:100%;padding:30px 26px 24px;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,.35)}#lg .lo{width:64px;height:64px;border-radius:16px;margin:0 auto 12px;display:block}#lg h1{margin:0;font-size:26px;letter-spacing:-.3px;color:#7b1e3a}#lg .sub{color:#6a5f63;font-size:14px;margin:4px 0 20px}#lg label{display:block;text-align:left;font-size:12px;font-weight:600;color:#6a5f63;margin:0 0 5px 2px}#lg input{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #d9d0d3;border-radius:10px;margin-bottom:12px;outline:0;font-family:inherit}#lg input:focus{border-color:#7b1e3a;box-shadow:0 0 0 3px #7b1e3a22}#lg button{width:100%;padding:13px;font-size:15.5px;font-weight:600;border:0;border-radius:10px;background:#7b1e3a;color:#fff;cursor:pointer;font-family:inherit}#lg button:disabled{opacity:.6}#lg .e{color:#b3261e;font-size:13.5px;margin-top:10px;min-height:18px}#lg .s{font-size:12.5px;color:#8a8084;margin-top:10px;line-height:1.4}';
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
let sessionP=null;
function ensureSession(){
  if(sessionP)return sessionP;
  sessionP=new Promise(async res=>{
    const chk=async()=>{const {data}=await sb.auth.getSession();return data&&data.session};
    let s=await chk();
    if(s&&(s.user.email||'').toLowerCase()===OWNER){res(s);return}
    if(s)await sb.auth.signOut();
    const o=document.createElement('div');o.id='lg';
    o.innerHTML='<div class="c"><img class="lo" src="icon-192.png" alt=""><h1>Adériz</h1><div class="sub">Tu espacio de trabajo docente</div><label for="lgm">Correo</label><input id="lgm" type="email" autocomplete="email" placeholder="correo@colegio.com" value="'+OWNER+'"><label for="lgp">Contraseña</label><input id="lgp" type="password" autocomplete="current-password" placeholder="Tu contraseña"><button id="lgq">Entrar</button><button id="lgb" style="background:#fff;color:#7b1e3a;border:1px solid #d9c5cc;margin-top:8px">Recibir enlace de acceso por correo</button><div class="e" id="lge"></div><div class="s">Acceso privado. Tus datos se guardan cifrados en tu cuenta.</div></div>';
    document.body.appendChild(o);
    const btn=o.querySelector('#lgb'),err=o.querySelector('#lge'),inp=o.querySelector('#lgm');
    btn.onclick=async()=>{const em=inp.value.trim().toLowerCase();err.style.color='#b3261e';err.textContent='';
      if(em!==OWNER){err.textContent='Esta app es privada: solo funciona con '+OWNER;return}
      btn.disabled=true;btn.textContent='Enviando…';
      const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
      btn.disabled=false;btn.textContent='Recibir enlace de acceso por correo';
      if(error){err.textContent='No se pudo enviar: '+error.message;return}
      err.style.color='#2d7a3e';err.textContent='✓ Enlace enviado. Ábrelo desde este mismo dispositivo.'};
    const bq=o.querySelector('#lgq'),pw=o.querySelector('#lgp');
    bq.onclick=async()=>{err.style.color='#b3261e';err.textContent='';bq.disabled=true;bq.textContent='Entrando…';
      const {error}=await sb.auth.signInWithPassword({email:inp.value.trim().toLowerCase(),password:pw.value});
      bq.disabled=false;bq.textContent='Entrar';if(error)err.textContent='No se pudo entrar: '+error.message};
    pw.addEventListener('keydown',e=>{if(e.key==='Enter')bq.click()});
    sb.auth.onAuthStateChange((ev,ss)=>{if(ss&&(ss.user.email||'').toLowerCase()===OWNER){o.remove();res(ss)}});
  });
  return sessionP;
}
/* ---- base de datos tipo Firestore sobre la tabla docs(col,id,data) ---- */
const lastW={};
function mkDoc(r){return{id:r.id,data:()=>r.data,exists:true}}
function coll(c){
  const api={
    async _all(){const out=[];let from=0;for(;;){const {data,error}=await sb.from('docs').select('id,data').eq('col',c).range(from,from+999);if(error)throw error;out.push(...data);if(data.length<1000)break;from+=1000}return out},
    onSnapshot(cb,errcb){
      let stop=false,t=null;
      const fire=async()=>{if(stop)return;try{const rows=await api._all();const docs=rows.map(mkDoc);docs.forEach_=null;cb({docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f)})}catch(e){errcb&&errcb(e);console.warn('snapshot',c,e)}};
      fire();
      const ch=sb.channel('docs_'+c+'_'+Math.random().toString(36).slice(2)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'col=eq.'+c},p=>{
        const id=(p.new&&p.new.id)||(p.old&&p.old.id);if(id&&lastW[c+'/'+id]&&Date.now()-lastW[c+'/'+id]<2500)return;clearTimeout(t);t=setTimeout(fire,300)}).subscribe();
      return()=>{stop=true;sb.removeChannel(ch)}},
    async get(){const rows=await api._all();const docs=rows.map(mkDoc);return{docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f)}},
    doc(id){return{
      async set(obj){lastW[c+'/'+id]=Date.now();const {error}=await sb.from('docs').upsert({col:c,id:String(id),data:obj,updated_at:new Date().toISOString()});if(error){console.warn('set',c,id,error);throw error}},
      async get(){const {data}=await sb.from('docs').select('id,data').eq('col',c).eq('id',String(id)).maybeSingle();return data?{id:data.id,exists:true,data:()=>data.data}:{id:String(id),exists:false,data:()=>undefined}},
      async delete(){lastW[c+'/'+id]=Date.now();const {error}=await sb.from('docs').delete().eq('col',c).eq('id',String(id));if(error)throw error}}}
  };return api}

async function importBtn(){
  if(document.getElementById('impb'))return;
  const COLS=[['ajustes','Ajustes'],['cuaderno','Cuaderno'],['fichas','Fichas'],['nee','Necesidades'],['tutoria','Tutorías'],['notas','Notas'],['primaria','Primaria']];
  const cnt=async c=>{try{const {count,error}=await sb.from('docs').select('id',{count:'exact',head:true}).eq('col',c);return error?'—':count}catch(e){return '—'}};
  const st=document.createElement('style');
  st.textContent='#impb{position:fixed;left:12px;bottom:12px;z-index:99998;width:40px;height:40px;border-radius:50%;border:1px solid #d9c5cc;background:#fff;color:#7b1e3a;box-shadow:0 2px 8px #0002;cursor:pointer;display:grid;place-items:center;padding:0}#impb:hover{background:#f7eef1}'+
  '#impm{position:fixed;inset:0;z-index:99999;background:#0006;display:none;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif}#impm.on{display:flex}'+
  '#impm .bx{background:#fff;border-radius:16px;padding:22px;width:min(380px,92vw);box-shadow:0 12px 40px #0004;color:#2b2326}#impm h3{margin:0 0 4px;font-size:18px;color:#7b1e3a}#impm p{margin:0 0 14px;font-size:13px;color:#6a5f63}'+
  '#impm table{width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px}#impm td{padding:6px 0;border-bottom:1px solid #eee}#impm td:last-child{text-align:right;font-weight:600}'+
  '#impm .row{display:flex;gap:8px;flex-wrap:wrap}#impm button{font:600 14px Inter,system-ui,sans-serif;border-radius:10px;padding:10px 14px;cursor:pointer;border:1px solid #7b1e3a;background:#fff;color:#7b1e3a}#impm button.pr{background:#7b1e3a;color:#fff}#impm button:disabled{opacity:.5}#impm #impms{font-size:13px;margin-top:12px;color:#6a5f63;min-height:18px}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='impb';b.title='Datos en la nube';b.setAttribute('aria-label','Datos en la nube');
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5a4.25 4.25 0 0 1-.5 8.5H7z"/></svg>';
  const m=document.createElement('div');m.id='impm';
  m.innerHTML='<div class="bx"><h3>Datos en la nube</h3><p>Tu información se guarda en tu cuenta y se sincroniza entre dispositivos.</p><table><tbody></tbody></table><div class="row"><button class="pr" id="impx">Descargar copia</button><button id="impi">Importar copia…</button><button id="impc">Cerrar</button></div><div id="impms"></div></div>';
  const f=document.createElement('input');f.type='file';f.accept='.json,application/json,*/*';f.style.display='none';
  const ms=t=>{m.querySelector('#impms').textContent=t};
  let counts={};
  const refresh=async()=>{const r=await Promise.all(COLS.map(c=>cnt(c[0])));COLS.forEach((c,i)=>counts[c[0]]=r[i]);m.querySelector('tbody').innerHTML=COLS.map((c,i)=>'<tr><td>'+c[1]+'</td><td>'+r[i]+'</td></tr>').join('')};
  b.onclick=()=>{m.classList.add('on');ms('');refresh()};
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('on')});
  m.querySelector('#impc').onclick=()=>m.classList.remove('on');
  m.querySelector('#impi').onclick=()=>{if(Number(counts.cuaderno)>0&&!confirm('Ya hay datos en la nube. Si importas, se sobrescribirán con los del archivo. ¿Continuar?'))return;f.click()};
  m.querySelector('#impx').onclick=async()=>{try{ms('Preparando copia…');const out={};
    for(const c of COLS.map(x=>x[0])){const {data,error}=await sb.from('docs').select('id,data').eq('col',c);if(error)throw error;if(data&&data.length){out[c]={};data.forEach(r=>out[c][r.id]=r.data)}}
    const blob=new Blob([JSON.stringify(out)],{type:'application/json'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='aderiz-copia-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000);ms('Copia descargada.')}catch(e){ms('No se pudo descargar: '+(e.message||e))}};
  f.onchange=async()=>{try{const file=f.files[0];if(!file)return;ms('Importando…');
    const seed=JSON.parse(await file.text());let n=0;
    for(const c of Object.keys(seed)){const rows=Object.entries(seed[c]).map(([id,data])=>({col:c,id,data,updated_at:new Date().toISOString()}));
      for(let i=0;i<rows.length;i+=20){const {error}=await sb.from('docs').upsert(rows.slice(i,i+20));if(error)throw error;n+=Math.min(20,rows.length-i)}}
    ms('Importados '+n+' datos. Recargando…');setTimeout(()=>location.reload(),900)}
    catch(e){ms('No se pudo importar: '+(e.message||e));refresh()}f.value=''};
  document.body.appendChild(b);document.body.appendChild(m);document.body.appendChild(f);
}
const DB={collection:coll};
const DLS={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000);return{ok:true}}};
window.claude={use:async function(n){
  if(n==='db'){await ensureSession();importBtn();return DB}
  if(n==='downloads')return DLS;
  if(window.__gmcp&&n==='mcp')return window.__gmcp;
  throw new Error('no disponible: '+n)}};
})();
