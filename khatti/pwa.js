(()=>{try{const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||document.referrer.startsWith('android-app://')||sessionStorage.getItem('khatti.twa')==='1';if(app){document.documentElement.classList.add('is-app');try{sessionStorage.setItem('khatti.twa','1');}catch{}}}catch{}})();
/* HTTPS package only. Saved standalone HTML never registers a service worker. */
(()=>{
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 let registration=null,installEvent=null,reloading=false,controlled=!!navigator.serviceWorker.controller;
 const banner=document.createElement('div');banner.className='pwa-update';banner.hidden=true;banner.setAttribute('role','status');banner.innerHTML='<span>Update available. Your saved work stays on this device.</span><button>Update now</button><button aria-label="Dismiss update notice">Later</button>';document.body.append(banner);
 const showUpdate=()=>{if(registration?.waiting)banner.hidden=false;};
 banner.querySelector('button').onclick=()=>{window.dispatchEvent(new Event('harf:flush-progress'));registration?.waiting?.postMessage({type:'ACTIVATE_UPDATE'});};banner.querySelectorAll('button')[1].onclick=()=>banner.hidden=true;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{const wasControlled=controlled;controlled=true;if(wasControlled&&!reloading){reloading=true;location.reload();}});
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
 async function options(){const trigger=document.activeElement,d=document.createElement('dialog');d.className='progress-transfer';d.setAttribute('aria-labelledby','pwa-options-title');d.innerHTML='<header><h2 id="pwa-options-title">Install & offline</h2><button aria-label="Close install options">×</button></header><p data-pwa-status role="status"></p><p>On Android, use Install below or your browser’s install menu. On iPhone or iPad, use Safari’s Share menu → Add to Home Screen.</p><p>Safari may remove site storage after seven days of Safari use without interaction here. Home Screen web apps are exempt from that specific limit, but storage can still be cleared or evicted. Keep a JSON backup. Saved HTML and this hosted address have separate progress. Use Export / import progress below to move your work or keep a backup.</p><button data-pwa-install>Install studio</button><button data-pwa-check>Check for updates</button><button data-progress-transfer>Export / import progress</button>';
 const status=d.querySelector('[data-pwa-status]');status.textContent=registration?.active?'Offline package installed in this browser. Reopen this same address to use it offline.':'Preparing offline files. Stay online until this reports ready.';const install=d.querySelector('[data-pwa-install]');install.disabled=!installEvent;install.onclick=async()=>{if(!installEvent)return;await installEvent.prompt();installEvent=null;install.disabled=true;};d.querySelector('[data-pwa-check]').onclick=async()=>{try{await registration?.update();status.textContent=registration?.waiting?'Update available. Use Update now in the notice.':'Update check complete. A newly found update may take a moment to download.';showUpdate();}catch{status.textContent='Cannot check while offline. Your cached studio remains available.';}};d.querySelector('header button').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();trigger?.isConnected&&trigger.focus({preventScroll:true});});document.body.append(d);d.showModal();d.querySelector('header button').focus();}
 document.addEventListener('click',e=>{const button=e.target.closest('[data-pwa-options]');if(button){button.closest('dialog')?.close();options();}});
 const style=document.createElement('style');style.textContent='.pwa-update{position:fixed;z-index:10000;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));max-width:620px;margin:auto;padding:14px;border-radius:14px;background:#125454;color:#fff;box-shadow:0 4px 20px #0003;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font:14px system-ui}.pwa-update[hidden]{display:none}.pwa-update button{min-height:44px;padding:8px 14px;border:0;border-radius:8px;background:#f6f3ea;color:#125454}.pwa-update span{flex:1 1 200px}';document.head.append(style);
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{registration=r;window.HarfPWA={status:()=>({active:!!r.active,waiting:!!r.waiting}),options};showUpdate();r.addEventListener('updatefound',()=>{const worker=r.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate();});});}).catch(()=>{window.HarfPWA={status:()=>({active:false,error:true}),options};});
})();

/* Way back to QariAI. Shown only when Khatti was opened from the QariAI app:
 * ?from=qariai (QariAI 1.42+), or the Custom Tab referrer android-app://app.qari.ai (older QariAI builds).
 * The flag lives in sessionStorage, so it lasts for this visit only and never touches saved progress.
 * Tapping it on Android reopens QariAI's existing task (singleTask) right where the user left it. */
(()=>{
 const PKG='app.qari.ai',KEY='khatti.from',PLAY='https://play.google.com/store/apps/details?id='+PKG,WEB='https://qariai.app/';
 let fromQari=false;
 try{
  const url=new URL(location.href);
  if(url.searchParams.get('from')==='qariai'){
   sessionStorage.setItem(KEY,'qariai');
   url.searchParams.delete('from');
   history.replaceState(history.state,'',url.pathname+(url.search.length>1?url.search:'')+url.hash);
  }else if(/^android-app:\/\/app\.qari\.ai\/?$/.test(document.referrer))sessionStorage.setItem(KEY,'qariai');
  fromQari=sessionStorage.getItem(KEY)==='qariai';
 }catch{}
 if(!fromQari)return;
 const android=/Android/i.test(navigator.userAgent);
 const intentUrl='intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package='+PKG+';S.browser_fallback_url='+encodeURIComponent(PLAY)+';end';
 const label=()=>document.documentElement.lang==='ar'?'العودة إلى QariAI':'Back to QariAI';
 const back=()=>{
  try{window.dispatchEvent(new Event('harf:flush-progress'));}catch{}
  if(android){location.href=chip.dataset.returnQariai;return;}
  if(window.opener){window.close();setTimeout(()=>{location.href=WEB;},250);return;}
  location.href=WEB;
 };
 const chip=document.createElement('button');
 chip.type='button';chip.className='kq-back';chip.dataset.returnQariai=android?intentUrl:WEB;
 chip.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>QariAI</span>';
 const sync=()=>chip.setAttribute('aria-label',label());sync();
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
 chip.addEventListener('click',back);
 const style=document.createElement('style');
 style.textContent='.kq-bar{display:flex;align-items:center;padding:max(6px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));background:transparent}.kq-back{display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 14px 0 8px;border:1px solid #d8c9a3;border-radius:999px;background:#fffaf0;color:#125454;font:600 14px/1 system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;-webkit-tap-highlight-color:transparent}.kq-back:active{background:#f3ead4}.kq-back:focus-visible{outline:3px solid #125454;outline-offset:2px}[dir=rtl] .kq-back svg{transform:scaleX(-1)}.kq-back span{unicode-bidi:isolate}';
 const bar=document.createElement('div');bar.className='kq-bar';bar.append(chip);
 document.head.append(style);document.body.prepend(bar);
})();
