const notice=document.getElementById('notice');
fetch('/auth/status',{cache:'no-store'}).then(r=>r.json()).then(s=>{
 if(s.signedIn){location.replace('/');return;}
 if(!s.configured){notice.textContent='Owner setup is incomplete. Configure the authorized Google sign-in settings and SESSION_SECRET in Render.';return;}
 // Only the owner's authorized Google account can access Bharul. No app PIN is required.
 location.replace('/auth/google');
}).catch(()=>{notice.textContent='Could not check private access. Please reload.';});
