const notice=document.getElementById('notice');
const googleStep=document.getElementById('googleStep');
const pinStep=document.getElementById('pinStep');
fetch('/auth/status',{cache:'no-store'}).then(r=>r.json()).then(s=>{
 if(s.signedIn){location.replace('/');return;}
 if(!s.configured){notice.textContent='Owner setup is incomplete. The owner must configure ADMIN_PIN and the existing Google sign-in settings in Render.';return;}
 if(s.pinRequired){googleStep.hidden=true;pinStep.hidden=false;document.getElementById('pin').focus();return;}
 // Start Google OAuth automatically; the server supplies login_hint for the owner account.
 location.replace('/auth/google');
}).catch(()=>{notice.textContent='Could not check private access. Please reload.';});
document.getElementById('pinForm').addEventListener('submit',async e=>{
 e.preventDefault();const pin=document.getElementById('pin').value;
 const button=e.currentTarget.querySelector('button');button.disabled=true;notice.textContent='Checking PIN…';
 try{const r=await fetch('/auth/pin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin})});const data=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(data.error||'Access denied.');location.replace('/');
 }catch(err){notice.textContent=err.message;document.getElementById('pin').value='';document.getElementById('pin').focus();}
 finally{button.disabled=false;}
});