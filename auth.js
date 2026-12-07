'use strict';
const {OAuth2Client}=require('google-auth-library');
const {createHmac,randomBytes,timingSafeEqual}=require('node:crypto');
const ALLOWED_EMAIL='danwalton00@gmail.com';
const COOKIE='bharul_session', PENDING_COOKIE='bharul_pin_pending', STATE_COOKIE='bharul_oauth_state';
const configured=()=>!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.SESSION_SECRET&&process.env.SESSION_SECRET.length>=32&&process.env.GOOGLE_REDIRECT_URI&&/^\\d{6}$/.test(process.env.ADMIN_PIN||''));
const redirectUri=()=>process.env.GOOGLE_REDIRECT_URI;
function client(){return new OAuth2Client(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,redirectUri());}
function cookie(req,name){const item=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));if(!item)return '';try{return decodeURIComponent(item.slice(name.length+1));}catch{return '';}}
function sign(value){return createHmac('sha256',process.env.SESSION_SECRET).update(value).digest('base64url');}
function safeEqual(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y);}
function readSigned(req,name){if(!process.env.SESSION_SECRET)return null;const raw=cookie(req,name),dot=raw.lastIndexOf('.');if(dot<1)return null;const payload=raw.slice(0,dot),sig=raw.slice(dot+1);if(!safeEqual(sig,sign(payload)))return null;try{const value=JSON.parse(Buffer.from(payload,'base64url').toString());return value.exp>Date.now()?value:null;}catch{return null;}}
function session(req){if(!configured())return false;const s=readSigned(req,COOKIE);return !!s&&s.email===ALLOWED_EMAIL&&s.stage==='verified';}
function setCookie(res,name,value,maxAge){res.setHeader('Set-Cookie',name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge);}
function signedCookie(res,name,data,maxAge){const payload=Buffer.from(JSON.stringify(data)).toString('base64url');setCookie(res,name,payload+'.'+sign(payload),maxAge);}
function originOk(req){const origin=req.headers.origin;if(!origin)return false;try{return new URL(origin).host===req.headers.host&&new URL(origin).protocol==='https:';}catch{return false;}}
const attempts=new Map();
async function handle(req,res){
 const url=new URL(req.url,'https://bharul.invalid');
 if(url.pathname==='/auth/status'&&req.method==='GET'){
  const pending=readSigned(req,PENDING_COOKIE);
  res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
  return res.end(JSON.stringify({configured:configured(),signedIn:session(req),pinRequired:!!pending&&pending.email===ALLOWED_EMAIL}));
 }
 if(url.pathname==='/auth/google'&&req.method==='GET'){
  if(!configured()){res.writeHead(503,{'content-type':'text/plain'});return res.end('Owner setup is incomplete. Configure Google sign-in, SESSION_SECRET, and ADMIN_PIN in Render.');}
  const state=randomBytes(24).toString('base64url');setCookie(res,STATE_COOKIE,state,600);
  const target=client().generateAuthUrl({scope:['openid','email','profile'],state,login_hint:ALLOWED_EMAIL});
  res.writeHead(302,{Location:target,'Cache-Control':'no-store'});return res.end();
 }
 if(url.pathname==='/auth/callback'&&req.method==='GET'){
  if(!configured()){res.writeHead(503);return res.end('Owner setup is incomplete.');}
  const state=url.searchParams.get('state')||'',expected=cookie(req,STATE_COOKIE);setCookie(res,STATE_COOKIE,'',0);
  if(!state||!expected||!safeEqual(state,expected)){res.writeHead(400);return res.end('Sign-in verification failed. Please try again.');}
  try{
   const {tokens}=await client().getToken(url.searchParams.get('code')||'');
   const ticket=await client().verifyIdToken({idToken:tokens.id_token,audience:process.env.GOOGLE_CLIENT_ID});
   const p=ticket.getPayload();
   if(!p||!p.email||p.email.toLowerCase()!==ALLOWED_EMAIL||p.email_verified!==true){res.writeHead(403,{'content-type':'text/html; charset=utf-8'});return res.end('<h1>Access denied</h1><p>This Google account is not authorized for Bharul.</p>');}
   signedCookie(res,PENDING_COOKIE,{email:ALLOWED_EMAIL,exp:Date.now()+10*60*1000,stage:'pin'},600);
   res.writeHead(302,{Location:'/login.html','Cache-Control':'no-store'});return res.end();
  }catch(e){res.writeHead(400,{'content-type':'text/plain'});return res.end('Sign-in could not be completed. Please try again.');}
 }
 if(url.pathname==='/auth/pin'&&req.method==='POST'){
  if(!configured()||!originOk(req)){res.writeHead(403);return res.end('Request denied.');}
  const pending=readSigned(req,PENDING_COOKIE);
  if(!pending||pending.email!==ALLOWED_EMAIL||pending.stage!=='pin'){res.writeHead(401);return res.end('Sign in with the authorized Google account first.');}
  const ip=req.socket.remoteAddress||'unknown',now=Date.now(),entry=attempts.get(ip)||{count:0,until:0};
  if(entry.until>now){res.writeHead(429,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({error:'Too many attempts. Please wait 10 minutes.'}));}
  let body='';req.on('data',chunk=>{body+=chunk;if(body.length>1024)req.destroy();});
  req.on('end',()=>{
   let data={};try{data=JSON.parse(body||'{}');}catch{}
   const pin=String(data.pin||'');
   if(!/^\\d{6}$/.test(pin)||!safeEqual(pin,process.env.ADMIN_PIN)){
    entry.count++;if(entry.count>=5){entry.until=now+10*60*1000;entry.count=0;}attempts.set(ip,entry);
    res.writeHead(401,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({error:'Incorrect 6-digit PIN.'}));
   }
   attempts.delete(ip);
   signedCookie(res,COOKIE,{email:ALLOWED_EMAIL,exp:Date.now()+12*60*60*1000,stage:'verified'},12*60*60);
   setCookie(res,PENDING_COOKIE,'',0);
   res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({ok:true}));
  });return true;
 }
 if(url.pathname==='/auth/logout'&&req.method==='POST'){setCookie(res,COOKIE,'',0);setCookie(res,PENDING_COOKIE,'',0);res.writeHead(303,{Location:'/login.html','Cache-Control':'no-store'});return res.end();}
 return false;
}
module.exports={configured,session,handle};
