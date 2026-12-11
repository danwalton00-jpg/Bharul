(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const frame=$('browserFrame'), address=$('browserAddress'), panel=$('browserExtensionPanel');
  let currentUrl='', historyStack=[], historyIndex=-1, selectedMediaUrl=null, selectedMediaType='';
  let audioUrl=null;
  const toast=m=>{const t=$('toast');if(t){t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600);}};
  function normalize(value){
    let v=value.trim(); if(!v)return '';
    if(!/^https?:\/\//i.test(v)){v=/^[\w.-]+\.[a-z]{2,}([/:?#]|$)/i.test(v)?'https://'+v:'https://www.google.com/search?q='+encodeURIComponent(v);}
    try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}
  }
  function load(value,add=true){
    const url=normalize(value);if(!url){toast('Enter a valid website address or search term.');return;}
    currentUrl=url;address.value=url;frame.hidden=false;$('browserEmpty').hidden=true;$('browserFallback').hidden=false;
    frame.src=url;
    $('browserOpenExternal').onclick=()=>window.open(currentUrl,'_blank','noopener');
    $('browserOpenSiteDirect').disabled=false;
    $('browserSiteNotice').textContent='If this page stays blank or shows an error, the website may block iframe embedding. Open it in Safari instead.';
    if(add){historyStack=historyStack.slice(0,historyIndex+1);historyStack.push(url);historyIndex=historyStack.length-1;}
    $('browserBack').disabled=historyIndex<=0;$('browserForward').disabled=historyIndex>=historyStack.length-1;
  }
  $('browserGo').addEventListener('click',()=>load(address.value));
  address.addEventListener('keydown',e=>{if(e.key==='Enter')load(address.value);});
  $('browserReload').addEventListener('click',()=>{if(currentUrl)frame.src=currentUrl;});
  $('browserBack').addEventListener('click',()=>{if(historyIndex>0){historyIndex--;load(historyStack[historyIndex],false);}});
  $('browserForward').addEventListener('click',()=>{if(historyIndex<historyStack.length-1){historyIndex++;load(historyStack[historyIndex],false);}});
  $('browserHome').addEventListener('click',()=>{frame.removeAttribute('src');frame.hidden=true;$('browserEmpty').hidden=false;$('browserFallback').hidden=true;address.value='';currentUrl='';});
  $('browserOpenExternal').addEventListener('click',()=>{if(currentUrl)window.open(currentUrl,'_blank','noopener');});
  $('browserOpenSiteDirect').addEventListener('click',()=>{if(currentUrl)window.open(currentUrl,'_blank','noopener');});
  $('browserNewTab').addEventListener('click',()=>{ $('browserHome').click(); toast('New tab ready'); });
  function showPanel(which){
    panel.hidden=false;
    $('browserCameraTools').hidden=which==='mic';
    $('browserMicTools').hidden=which==='camera';
    $('browserPanelTitle').textContent=which==='camera'?'Camera media':which==='mic'?'Microphone audio':'Bharul extensions';
  }
  $('browserPanelCamera').addEventListener('click',()=>showPanel('camera'));
  $('browserPanelMic').addEventListener('click',()=>showPanel('mic'));
  $('browserPanelExtensions').addEventListener('click',()=>showPanel('all'));
  $('browserPanelTabs').addEventListener('click',()=>toast('Current tab: '+(currentUrl||'New tab')));
  $('browserPanelClose').addEventListener('click',()=>panel.hidden=true);
  $('browserChoosePhoto').addEventListener('click',()=>$('browserPhotoFile').click());
  $('browserChooseVideo').addEventListener('click',()=>$('browserVideoFile').click());
  function selectVisual(file,type){
    if(!file)return;
    if(selectedMediaUrl)URL.revokeObjectURL(selectedMediaUrl);
    selectedMediaUrl=URL.createObjectURL(file);selectedMediaType=type;
    const media=type==='image'?document.createElement('img'):document.createElement('video');
    media.src=selectedMediaUrl;media.controls=type==='video';media.playsInline=true;
    const box=$('browserMediaPreview');box.replaceChildren(media);
    $('browserOpenMedia').disabled=false;
    toast(type==='image'?'Photo ready':'Video ready');
  }
  $('browserPhotoFile').addEventListener('change',e=>selectVisual(e.target.files?.[0],'image'));
  $('browserVideoFile').addEventListener('change',e=>selectVisual(e.target.files?.[0],'video'));
  $('browserOpenMedia').addEventListener('click',()=>{if(selectedMediaUrl)window.open(selectedMediaUrl,'_blank','noopener');});
  $('browserChooseAudio').addEventListener('click',()=>$('browserAudioFile').click());
  $('browserAudioFile').addEventListener('change',e=>{
    const file=e.target.files?.[0];if(!file)return;
    if(audioUrl)URL.revokeObjectURL(audioUrl);
    audioUrl=URL.createObjectURL(file);const player=$('browserAudioPreview');player.src=audioUrl;player.loop=$('browserAudioLoop').checked;
    $('browserAudioStatus').textContent='Selected: '+file.name;
    $('browserUseAudio').checked=false;
    window.BharulCallAudio={enabled:false,url:audioUrl,loop:player.loop};
  });
  $('browserAudioLoop').addEventListener('change',e=>{ $('browserAudioPreview').loop=e.target.checked;if(window.BharulCallAudio)window.BharulCallAudio.loop=e.target.checked;});
  $('browserUseAudio').addEventListener('change',e=>{
    if(!audioUrl){e.target.checked=false;toast('Upload an audio file first.');return;}
    window.BharulCallAudio={enabled:e.target.checked,url:audioUrl,loop:$('browserAudioLoop').checked};if($('miaVoiceEnabled'))$('miaVoiceEnabled').checked=false;
    $('browserAudioStatus').textContent=e.target.checked?'Uploaded audio selected for the next Bharul call.':'The iPhone microphone will be used for the next call.';
    toast(e.target.checked?'Uploaded audio selected for next call':'Using iPhone microphone');
  });
  window.addEventListener('beforeunload',()=>{if(selectedMediaUrl)URL.revokeObjectURL(selectedMediaUrl);if(audioUrl)URL.revokeObjectURL(audioUrl);});
})();
  // Website is a standalone full-page workspace; it does not require an active call.
  const websiteFeature=document.getElementById('callerWebsiteFeature');
  const websiteNav=[...document.querySelectorAll('.caller-feature-bar a')].find(a=>a.getAttribute('href')==='#callerWebsiteFeature');
  function openWebsiteWorkspace(){
    if(!websiteFeature)return;
    websiteFeature.classList.add('website-fullscreen');
    websiteFeature.open=true;
    document.body.classList.add('bharul-browser-open');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function closeWebsiteWorkspace(){
    if(!websiteFeature)return;
    websiteFeature.classList.remove('website-fullscreen');
    websiteFeature.open=false;
    document.body.classList.remove('bharul-browser-open');
  }
  websiteNav?.addEventListener('click',event=>{event.preventDefault();openWebsiteWorkspace();});
  document.getElementById('browserFullClose')?.addEventListener('click',closeWebsiteWorkspace);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&websiteFeature?.classList.contains('website-fullscreen'))closeWebsiteWorkspace();});
