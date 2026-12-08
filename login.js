const notice=document.getElementById('notice');
fetch('/auth/status',{cache:'no-store'}).then(r=>r.json()).then(s=>{
 if(s.signedIn){location.replace('/');return;}
 if(!s.configured){notice.textContent='Google sign-in setup is incomplete. Please try again later.';return;}
 notice.textContent='Choose a Google account to sign in or create your Bharul account.';
}).catch(()=>{notice.textContent='Could not check sign-in status. You can still try Google sign-in.';});
