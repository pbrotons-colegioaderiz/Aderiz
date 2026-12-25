/* Adériz · bloqueo con huella / cara (WebAuthn, solo en este dispositivo) */
(function(){
const LS=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},SS=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const b2s=b=>btoa(String.fromCharCode(...new Uint8Array(b)));const s2b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const ok=!!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create);
let ov=null,lastHide=0,busy=false;
const css='#blk{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(160deg,#8d2444,#5e1730);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,system-ui,sans-serif;color:#fff;text-align:center}#blk .c{max-width:340px}#blk small{letter-spacing:5px;text-transform:uppercase;font-size:11px;color:#ecd9a6;font-weight:600}#blk h1{font:700 44px "Cormorant Garamond",Georgia,serif;margin:4px 0 18px}#blk .fp{font-size:54px;margin:10px 0}#blk button{display:block;width:100%;padding:13px;border-radius:12px;border:1.5px solid #cdaa62;background:rgba(255,255,255,.12);color:#fff;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;margin-top:10px}#blk a{display:inline-block;margin-top:18px;font-size:12.5px;color:#ecd9a6;text-decoration:underline;cursor:pointer}#blk p{font-size:13px;opacity:.9;min-height:18px;margin:8px 0 0}#gbio{position:fixed;left:12px;bottom:60px;z-index:70;width:38px;height:38px;border-radius:50%;border:1.5px solid #cdaa62;background:#7b1e3a;color:#fff;font-size:17px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3);display:grid;place-items:center;padding:0}';
const st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).append(st);
async function ask(){const id=LS('prog_bio');if(!id)return true;
  try{const r=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:s2b(id),transports:['internal']}],userVerification:'required',timeout:60000,rpId:location.hostname}});return !!r}catch(e){return false}}
function lock(){if(!LS('prog_bio')||!ok||ov)return;
  ov=document.createElement('div');ov.id='blk';ov.innerHTML='<div class="c"><small>Colegio</small><h1>Adériz</h1><div class="fp">🔒</div><button id="bgo">Desbloquear con huella o cara</button><p id="bmsg"></p><a id="bno">No puedo desbloquear</a></div>';
  (document.body||document.documentElement).append(ov);
  const go=async()=>{if(busy)return;busy=true;ov.querySelector('#bmsg').textContent='';const r=await ask();busy=false;if(r){ov.remove();ov=null}else ov.querySelector('#bmsg').textContent='No se pudo comprobar. Inténtalo de nuevo.'};
  ov.querySelector('#bgo').onclick=go;
  ov.querySelector('#bno').onclick=async()=>{if(confirm('Se cerrará tu sesión y tendrás que entrar de nuevo con tu correo. ¿Seguir?')){SS('prog_bio','');try{await window.__sb.auth.signOut()}catch(e){}location.reload()}};
  setTimeout(go,300)}
async function enable(){try{const c=await navigator.credentials.create({publicKey:{rp:{name:'Colegio Adériz',id:location.hostname},user:{id:rnd(16),name:'pbrotons@colegioaderiz.com',displayName:'Paula'},challenge:rnd(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});
    SS('prog_bio',b2s(c.rawId));btn();alert('Listo. La próxima vez que abras la app te pedirá la huella o la cara.')}
  catch(e){alert('No se pudo activar. Comprueba que el móvil o la tablet tienen huella, cara o bloqueo de pantalla configurado.')}}
function disable(){if(confirm('¿Quitar el desbloqueo con huella o cara?')){SS('prog_bio','');btn()}}
let b=null;function btn(){if(!ok)return;if(!b){b=document.createElement('button');b.id='gbio';document.body.append(b)}
  const on=!!LS('prog_bio');b.textContent=on?'🔒':'🔓';b.title=on?'Desbloqueo con huella activado (pulsa para quitarlo)':'Activar desbloqueo con huella o cara';b.onclick=on?disable:enable}
document.addEventListener('visibilitychange',()=>{if(document.hidden)lastHide=Date.now();else if(lastHide&&Date.now()-lastHide>300000)lock()});
lock();
window.addEventListener('DOMContentLoaded',()=>{if(LS('prog_bio'))lock();setTimeout(btn,2000)});
})();
