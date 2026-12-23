/* Hands-free Hifz preview in the homepage hero phone (6 homepages): a scripted example on Al-Ikhlas that mirrors the app's
   turn-taking (qari, learner, hint after a pause, summary). It never opens the microphone and plays no sound. */
(function(){
  'use strict';
  var stage=document.querySelector('.lx-stage'),hh=document.getElementById('hh-panel');
  if(!stage||!hh)return;
  var root=document.documentElement;
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  var list=hh.querySelector('.hh-list'),lines=[].slice.call(hh.querySelectorAll('.hh-line'));
  var bars=[].slice.call(hh.querySelectorAll('.hh-prog i'));
  var who=hh.querySelector('.hh-say b'),sub=hh.querySelector('.hh-say span'),count=hh.querySelector('.hh-count');
  var btn=hh.querySelector('.hh-pause'),text=hh.dataset;

  /* ---- Script: one entry per change on screen ---- */
  var HINTED=3,HINT_WORD=3,steps=[];
  function add(ayah,phase,lit,ms){steps.push({ayah:ayah,phase:phase,lit:lit,ms:ms});}
  lines.forEach(function(line,a){
    var n=line.children.length,i;
    if(a%2===0){                                   // the qari's ayah
      add(a,'qari',0,500);
      for(i=1;i<=n;i++)add(a,'qari',i,i===n?1000:560);
      return;
    }
    add(a,'you',0,900);                            // the learner's ayah
    for(i=1;i<=n;i++){
      if(a===HINTED&&i===HINT_WORD+1)add(a,'hint',HINT_WORD,2000);
      add(a,'you',i,i===n?1100:a===HINTED&&i===HINT_WORD?1900:680);
    }
  });
  add(lines.length-1,'done',99,4600);
  var STILL=steps.findIndex(function(s){return s.ayah===1&&s.lit===1;});

  function render(s){
    hh.dataset.phase=s.phase;
    list.style.setProperty('--at',s.ayah);
    count.textContent=(s.ayah+1)+'/'+lines.length;
    lines.forEach(function(line,a){
      line.classList.toggle('is-now',a===s.ayah);
      [].forEach.call(line.children,function(w,i){
        w.classList.toggle('is-lit',a<s.ayah||(a===s.ayah&&i<s.lit));
        w.classList.toggle('is-hint',s.phase==='hint'&&a===s.ayah&&i===HINT_WORD);
      });
    });
    bars.forEach(function(b,a){
      var over=a<s.ayah||s.phase==='done';
      b.className=over?(a===HINTED?'is-hinted':'is-done'):a===s.ayah?'is-now':'';
    });
    if(s.phase==='done')return;
    who.textContent=text[s.phase];
    sub.textContent=s.phase==='you'?text.recite.replace('{n}',s.ayah+1):s.phase==='hint'?text.hintsay:text.ayah+' '+(s.ayah+1);
  }

  /* ---- Clock: runs only while the preview is on screen, selected and not paused ---- */
  var at=0,timer=0,seen=false,paused=false;
  function running(){return seen&&!paused&&!hh.hidden&&!document.hidden;}
  function tick(){at=(at+1)%steps.length;show();}
  function show(){
    var s=steps[at],prev=hh.dataset.phase;
    render(s);
    if(prev!==s.phase)stage.dispatchEvent(new CustomEvent('hifzphase',{detail:s.phase}));
    sync();
  }
  function sync(){clearTimeout(timer);if(running())timer=setTimeout(tick,steps[at].ms);}
  function setPaused(v){paused=v;hh.classList.toggle('is-paused',v);sync();}
  btn.addEventListener('click',function(){setPaused(!paused);});
  document.addEventListener('visibilitychange',sync);
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;sync();},{threshold:.25}).observe(hh.parentNode);
  else seen=true;

  /* Reduced motion (system setting, or the site's own toggle beside Idris): hold a still frame until Resume is pressed. */
  var quiet=false;
  function motion(){
    var q=reduced.matches||root.classList.contains('quiet');
    if(q===quiet)return;
    quiet=q;
    if(q&&at===0){at=STILL;render(steps[at]);}
    setPaused(q);
  }
  new MutationObserver(motion).observe(root,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',motion);
  motion();

  /* ---- Hands-free Hifz / Recite switch ---- */
  var tabs=[].slice.call(stage.querySelectorAll('.hh-switch button'));
  var modeTimer=0,modeSeen=false,hovered=false,focused=false,manual=false;
  var MODE_MS=10000;
  function canFlip(){
    return modeSeen&&!document.hidden&&!manual&&!hovered&&!focused
      &&!reduced.matches&&!root.classList.contains('quiet');
  }
  function syncMode(){
    clearTimeout(modeTimer);
    if(canFlip())modeTimer=setTimeout(function(){
      var next=tabs.find(function(t){return t.getAttribute('aria-selected')!=='true';});
      if(next)select(next,true);
    },MODE_MS);
  }
  function holdManual(){manual=true;clearTimeout(modeTimer);}
  function select(tab,automatic){
    if(!automatic)holdManual();
    if(tab.getAttribute('aria-selected')==='true')return;
    tabs.forEach(function(t){
      var on=t===tab;
      t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
      document.getElementById(t.getAttribute('aria-controls')).hidden=!on;
    });
    var view=tab.dataset.view;
    stage.dataset.view=view;
    var ref=document.getElementById('lx-ref');
    if(view==='hifz'&&ref&&ref.getAttribute('aria-pressed')==='true')ref.click();
    stage.dispatchEvent(new CustomEvent('heroview'));
    sync();
    syncMode();
    if(!automatic)try{if(window.gtag)window.gtag('event','hero_preview_mode',{mode:view});}catch(e){}
  }
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){select(t,false);});
    t.addEventListener('keydown',function(e){
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
      e.preventDefault();var next=tabs[1-i];select(next,false);next.focus();
    });
  });
  stage.addEventListener('pointerenter',function(){hovered=true;syncMode();});
  stage.addEventListener('pointerleave',function(){hovered=false;syncMode();});
  stage.addEventListener('focusin',function(){focused=true;syncMode();});
  stage.addEventListener('focusout',function(e){
    if(!stage.contains(e.relatedTarget)){focused=false;syncMode();}
  });
  stage.addEventListener('pointerdown',holdManual);
  stage.addEventListener('keydown',holdManual);
  document.addEventListener('visibilitychange',syncMode);
  reduced.addEventListener('change',syncMode);
  new MutationObserver(syncMode).observe(root,{attributes:true,attributeFilter:['class']});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){
    modeSeen=e[e.length-1].isIntersecting;syncMode();
  },{threshold:.25}).observe(stage);
  else{modeSeen=true;syncMode();}
  sync();
})();
