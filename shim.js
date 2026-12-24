/* Adériz · capa de datos propia (Supabase) en lugar de claude.use() */
(function(){
const SB_URL='https://sfvvudpdvbunkbetrxoi.supabase.co',SB_KEY='sb_publishable_DdqzY_jD0EN0cHJE4JKZ6A_DlpRXM1V',OWNER='pbrotons@colegioaderiz.com';
const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
window.__sb=sb;
const css='#lg{position:fixed;inset:0;z-index:99999;background:#7b1e3a;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}#lg .c{background:#fff;border-radius:18px;max-width:380px;width:100%;padding:28px 24px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35)}#lg h1{margin:0 0 4px;font-size:26px;color:#7b1e3a}#lg p{color:#555;font-size:14.5px;line-height:1.45;margin:8px 0 14px}#lg input{width:100%;box-sizing:border-box;padding:13px 12px;font-size:16px;border:1px solid #ccc;border-radius:10px;margin-bottom:10px}#lg button{width:100%;padding:13px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#7b1e3a;color:#fff;cursor:pointer}#lg .e{color:#b3261e;font-size:13.5px;margin-top:10px;min-height:18px}#lg .s{font-size:12.5px;color:#888;margin-top:12px}';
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
    o.innerHTML='<div class="c"><h1>Adériz</h1><p>Entra con tu correo del colegio. Te enviaremos un enlace para acceder, sin contraseña.</p><input id="lgm" type="email" autocomplete="email" placeholder="pbrotons@colegioaderiz.com" value="'+OWNER+'"><input id="lgp" type="password" autocomplete="current-password" placeholder="Contraseña"><button id="lgq">Entrar con contraseña</button><button id="lgb" style="background:#fff;color:#7b1e3a;border:1px solid #7b1e3a;margin-top:8px">Enviarme el enlace por correo</button><div class="e" id="lge"></div><div class="s">Después de enviarlo, abre el correo en este mismo dispositivo y pulsa el enlace.</div></div>';
    document.body.appendChild(o);
    const btn=o.querySelector('#lgb'),err=o.querySelector('#lge'),inp=o.querySelector('#lgm');
    btn.onclick=async()=>{const em=inp.value.trim().toLowerCase();err.style.color='#b3261e';err.textContent='';
      if(em!==OWNER){err.textContent='Esta app es privada: solo funciona con '+OWNER;return}
      btn.disabled=true;btn.textContent='Enviando…';
      const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
      btn.disabled=false;btn.textContent='Enviarme el enlace';
      if(error){err.textContent='No se pudo enviar: '+error.message;return}
      err.style.color='#2d7a3e';err.textContent='✓ Enlace enviado. Revisa tu correo y púlsalo.'};
    const bq=o.querySelector('#lgq'),pw=o.querySelector('#lgp');
    bq.onclick=async()=>{err.style.color='#b3261e';err.textContent='';bq.disabled=true;bq.textContent='Entrando…';
      const {error}=await sb.auth.signInWithPassword({email:inp.value.trim().toLowerCase(),password:pw.value});
      bq.disabled=false;bq.textContent='Entrar con contraseña';if(error)err.textContent='No se pudo entrar: '+error.message};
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
  const cnt=async c=>{try{const {count,error}=await sb.from('docs').select('id',{count:'exact',head:true}).eq('col',c);return error?('error: '+error.message):count}catch(e){return '?'}};
  const b=document.createElement('button');b.id='impb';b.textContent='☁ Datos…';
  b.style.cssText='position:fixed;left:12px;bottom:12px;z-index:99998;background:#7b1e3a;color:#fff;border:0;border-radius:22px;padding:10px 16px;font:600 14px system-ui;box-shadow:0 2px 10px #0004;max-width:70vw';
  const f=document.createElement('input');f.type='file';f.accept='.json,application/json,*/*';f.style.display='none';
  const refresh=async()=>{const [a,c,fi,n,t,no]=await Promise.all(['ajustes','cuaderno','fichas','nee','tutoria','notas'].map(cnt));b.textContent='☁ ajustes '+a+' · cuaderno '+c+' · fichas '+fi+' · NEE '+n+' · tutoría '+t+' · notas '+no+'  ⬆ Importar';b._c=[a,c,fi,n]};
  refresh();
  b.onclick=()=>{if(b._c&&Number(b._c[1])>0&&!confirm('Ya hay datos del cuaderno, fichas y NEE en la nube. Si importas, se sobrescribirán con el archivo. ¿Continuar?'))return;f.click()};
  f.onchange=async()=>{try{const file=f.files[0];if(!file)return;b.textContent='Importando…';b.disabled=true;
    const seed=JSON.parse(await file.text());let n=0;
    for(const c of Object.keys(seed)){const rows=Object.entries(seed[c]).map(([id,data])=>({col:c,id,data,updated_at:new Date().toISOString()}));
      for(let i=0;i<rows.length;i+=20){const {error}=await sb.from('docs').upsert(rows.slice(i,i+20));if(error)throw error;n+=Math.min(20,rows.length-i)}}
    alert('✓ Importados '+n+' datos. La app se va a recargar.');location.reload()}
    catch(e){b.disabled=false;refresh();alert('No se pudo importar: '+(e.message||e))}};
  document.body.appendChild(b);document.body.appendChild(f);
}
const DB={collection:coll};
const DLS={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},4000);return{ok:true}}};
window.claude={use:async function(n){
  if(n==='db'){await ensureSession();importBtn();return DB}
  if(n==='downloads')return DLS;
  if(window.__gmcp&&n==='mcp')return window.__gmcp;
  throw new Error('no disponible: '+n)}};
})();
