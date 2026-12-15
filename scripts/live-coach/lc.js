/* ══ Live coach homepage (2026-12-15): hero 10-second check + daily loop tabs ══
   Source: scripts/live-coach/lc.js, inlined by scripts/live-coach/build.mjs.
   Honesty rules: the check never uploads or scores audio. The mic only drives the
   on-screen waveform; the breakdown is a fixed example and is labelled as one. */
(function(){
  "use strict";
  var T=window.LC_T||{},$=function(id){return document.getElementById(id);};
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function track(n,p){try{if(window.gtag)window.gtag('event',n,p||{});}catch(e){}}
  function tabs(list,onSel){
    var ts=[].slice.call(list.querySelectorAll('[role=tab]'));
    function sel(t,focus){ts.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;$(x.getAttribute('aria-controls')).hidden=!on;});if(focus)t.focus();if(onSel)onSel(t);}
    ts.forEach(function(t,i){t.addEventListener('click',function(){sel(t);});
      t.addEventListener('keydown',function(e){var rtl=document.dir==='rtl',d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(rtl)d=-d;if(!d)return;e.preventDefault();sel(ts[(i+d+ts.length)%ts.length],true);});});
    return sel;
  }

  /* ---- Daily loop + "Also in QariAI" ---- */
  var steps=document.querySelector('.lc-steps');
  if(steps){var go=tabs(steps,function(t){track('loop_step',{step:t.id});});
    [].forEach.call(document.querySelectorAll('.lc-next'),function(b){b.addEventListener('click',function(){var t=$(b.getAttribute('data-go'));go(t);var top=steps.getBoundingClientRect().top;if(top<0||top>innerHeight*.6)steps.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});t.focus({preventScroll:true});});});}
  var more=document.querySelector('.lc-more__tabs');if(more)tabs(more,function(t){track('more_tab',{tab:t.id});});

  /* ---- Hero: 10-second Tajweed check ---- */
  var box=$('demo');if(!box||!box.classList.contains('lc'))return;
  var mic=$('lc-mic'),smp=$('lc-sample'),hint=$('lc-hint'),wave=$('lc-wave'),res=$('lc-res'),det=$('lc-detail'),after=$('lc-after'),ring=box.querySelector('.lc-ring circle');
  var words=[].slice.call(box.querySelectorAll('.lc-w')),bars=[].slice.call(wave.children);
  var KIND=['ok','sifa','madd'],timers=[],raf=0,stream=null,actx=null,an=null,buf=null,t0=0,LEN=10000,C=276.5;
  function later(f,ms){timers.push(setTimeout(f,reduce?0:ms));}
  function clear(){timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);raf=0;}
  function state(s){box.setAttribute('data-state',s);}
  function say(k){hint.textContent=T[k]||'';}
  function flat(){bars.forEach(function(b){b.style.height='';});}
  function draw(level){var n=bars.length,now=performance.now();bars.forEach(function(b,i){var c=Math.abs(i-(n-1)/2)/(n/2),j=.55+.45*Math.sin(now/90+i*1.7);b.style.height=Math.max(4,Math.round(4+36*level*(1-c*.65)*j))+'px';});}
  function idle(){clear();stopMic();state('idle');say('hint0');flat();res.hidden=true;after.hidden=true;smp.disabled=false;mic.disabled=false;
    words.forEach(function(w){w.className='lc-w';w.disabled=true;w.removeAttribute('aria-pressed');});}

  // A learner's take, word by word: the madd on the last word is cut short.
  function sample(){if(box.getAttribute('data-state')!=='idle'&&box.getAttribute('data-state')!=='result')return;
    idle();state('listening');say('hintSample');smp.disabled=true;mic.disabled=true;track('check_sample');
    var plan=[[0,950],[1050,1050],[2200,700]],end=3000;t0=performance.now();
    if(reduce){analyse('sample');return;}
    (function loop(){var t=performance.now()-t0,lv=0;
      plan.forEach(function(p,i){var on=t>=p[0]&&t<p[0]+p[1];if(on){var x=(t-p[0])/p[1];lv=Math.sin(Math.PI*x)*.85+.15;}words[i].classList.toggle('is-now',on);if(t>=p[0]+p[1])words[i].classList.add('is-done');});
      draw(lv);if(t<end)raf=requestAnimationFrame(loop);else analyse('sample');})();
  }

  function stopMic(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}if(actx){try{actx.close();}catch(e){}actx=null;}
    mic.setAttribute('aria-pressed','false');mic.setAttribute('aria-label',T.micLabel||'');if(ring)ring.style.strokeDashoffset='0';}
  function record(){
    if(mic.getAttribute('aria-pressed')==='true'){clear();stopMic();analyse('mic');return;}
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){denied();return;}
    idle();mic.disabled=true;track('check_mic');
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
      stream=s;mic.disabled=false;smp.disabled=true;state('listening');say('hintRec');
      mic.setAttribute('aria-pressed','true');mic.setAttribute('aria-label',T.stopLabel||'');
      try{var AC=window.AudioContext||window.webkitAudioContext;actx=new AC();an=actx.createAnalyser();an.fftSize=512;actx.createMediaStreamSource(s).connect(an);buf=new Uint8Array(an.fftSize);}catch(e){an=null;}
      t0=performance.now();
      (function loop(){var t=performance.now()-t0,lv=0;
        if(an){an.getByteTimeDomainData(buf);var sum=0;for(var i=0;i<buf.length;i++){var v=(buf[i]-128)/128;sum+=v*v;}lv=Math.min(1,Math.sqrt(sum/buf.length)*5);}
        draw(lv);if(ring)ring.style.strokeDashoffset=(C*Math.min(1,t/LEN)).toFixed(1);
        if(t>=LEN){stopMic();analyse('mic');return;}raf=requestAnimationFrame(loop);})();
    }).catch(denied);
  }
  function denied(){stopMic();idle();say('denied');smp.classList.remove('is-nudge');void smp.offsetWidth;smp.classList.add('is-nudge');track('check_mic_denied');}

  function analyse(src){clear();state('analysing');say('analysing');words.forEach(function(w){w.classList.remove('is-now');});
    var t=performance.now();(function loop(){draw(.12);if(performance.now()-t<900)raf=requestAnimationFrame(loop);})();
    later(function(){result(src);},reduce?0:900);}

  var MOUTH='<svg width="92" height="58" viewBox="0 0 120 76" aria-hidden="true"><path d="M8 30c4-10 14-16 26-17 28-2 52 1 74 15" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/><path d="M12 31h7v7h-7z" fill="#fff" stroke="#94A3B8" stroke-width="2"/><path d="M14 56c8-9 20-11 32-10 14 1 24-7 34-15 9-7 20-8 28-2v29H14z" fill="#A7F3D0" stroke="#047857" stroke-width="2.5" stroke-linejoin="round"/><circle cx="20" cy="49" r="3.5" fill="#047857"/><circle class="lc-glow" cx="90" cy="27" r="11" fill="#F59E0B" opacity=".55"/><path d="M90 40V22m-5 5l5-5 5 5" fill="none" stroke="#92400E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CLOCK='<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12M6 22h12M7 2c0 5 10 7 10 10S7 17 7 22M17 2c0 5-10 7-10 10s10 5 10 10"/></svg>';
  function seg(n){var s='';for(var i=0;i<6;i++)s+='<i'+(i<n?' class="on"':'')+'></i>';return s;}
  function detail(k){
    var h;
    if(k==='sifa')h='<span class="lc-cat lx-k-sifa">♪ '+T.catSifa+'</span><b class="lc-d__head">'+T.sifaHead+'</b>'+
      '<div class="lc-eh"><div class="lc-eh__c"><small>'+T.expected+'</small><span class="lx-ar" lang="ar">صِ</span><code dir="ltr">sˤi</code></div><span class="lc-eh__vs" aria-hidden="true">≠</span>'+
      '<div class="lc-eh__c is-heard"><small>'+T.heard+'</small><span class="lx-ar" lang="ar">سِ</span><code dir="ltr">si</code></div></div>'+
      '<div class="lc-fix">'+MOUTH+'<div><small>'+T.fix+'</small><p>'+T.sifaTip+'</p></div></div>';
    else if(k==='madd')h='<span class="lc-cat lx-k-madd">↔ '+T.catMadd+'</span><b class="lc-d__head">'+T.maddHead+'</b>'+
      '<div class="lc-bars"><div class="lc-bar"><small>'+T.expected+'</small><div class="lc-seg">'+seg(4)+'</div><em>'+T.count4+'</em></div>'+
      '<div class="lc-bar is-heard"><small>'+T.heard+'</small><div class="lc-seg">'+seg(1)+'</div><em>'+T.count1+'</em></div></div>'+
      '<div class="lc-fix">'+CLOCK+'<div><small>'+T.fix+'</small><p>'+T.maddTip+'</p></div></div>';
    else h='<span class="lc-cat lx-k-ok">✓ '+T.catOk+'</span><b class="lc-d__head">'+(T.okHead||'').replace('{w}',T.okWord||'')+'</b><p class="lc-d__body">'+T.okTip+'</p>';
    det.innerHTML='<div class="lc-d'+(reduce?'':' is-in')+'">'+h+'</div>';
  }
  function pick(i){words.forEach(function(w,j){w.setAttribute('aria-pressed',i===j?'true':'false');});detail(KIND[i]);}
  function result(src){clear();state('result');say(src==='mic'?'doneMic':'doneSample');flat();
    words.forEach(function(w,i){w.className='lc-w lx-k-'+KIND[i];w.disabled=false;});
    res.hidden=false;after.hidden=false;pick(1);track('check_result',{source:src});}

  words.forEach(function(w,i){w.addEventListener('click',function(){if(box.getAttribute('data-state')==='result'){pick(i);track('check_word',{w:i});}});});
  smp.addEventListener('click',sample);mic.addEventListener('click',record);
  $('lc-again').addEventListener('click',function(){idle();track('check_again');});
  document.addEventListener('visibilitychange',function(){if(document.hidden&&stream){clear();stopMic();idle();}});
  idle();
})();
