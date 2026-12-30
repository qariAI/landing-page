/* Hands-free Hifz: silent illustrative word tracking with a visual pause timer. No microphone, audio or assessment. */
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
  var steps=[], caught=hh.querySelector('.hh-caught');
  var number=new Intl.NumberFormat(document.documentElement.lang||'en',{maximumFractionDigits:1});
  function add(ayah,phase,lit,ms,elapsed){steps.push({ayah:ayah,phase:phase,lit:lit,ms:ms,elapsed:elapsed});}
  lines.forEach(function(line,a){
    var n=line.children.length;
    add(a,'you',0,500);
    for(var i=1;i<=n;i++){
      add(a,'you',i,i===n?900:500);
      // The illustrative pause never reveals a word; it only updates the elapsed time.
      if(a===0&&i===2)for(var j=1;j<=4;j++)add(a,'pause',i,800,j*.8);
    }
  });
  add(lines.length-1,'done',99,3000);
  var STILL=steps.findIndex(function(s){return s.phase==='pause'&&s.elapsed>=3;});

  function render(s){
    hh.dataset.phase=s.phase;
    list.style.setProperty('--at',s.ayah);
    count.textContent=(s.ayah+1)+'/'+lines.length;
    lines.forEach(function(line,a){
      line.classList.toggle('is-now',a===s.ayah);
      [].forEach.call(line.children,function(w,i){
        w.classList.toggle('is-lit',a<s.ayah||(a===s.ayah&&i<s.lit));
      });
    });
    bars.forEach(function(b,a){
      b.className=a<s.ayah||s.phase==='done'?'is-done':a===s.ayah?'is-now':'';
    });
    if(s.phase==='done')return;
    who.textContent=s.phase==='pause'?text.pause:text.you;
    sub.textContent=s.phase==='pause'?number.format(s.elapsed)+' '+text.unit:text.recite.replace('{n}',s.ayah+1);
    caught.textContent=s.lit+'/'+lines[s.ayah].children.length+' · '+text.wordLabel;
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
  render(steps[at]);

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
