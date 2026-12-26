/* Hands-free Hifz example in the hero phone of the Hifz pages: Al-Ikhlas, with the app's turn-taking (qari, learner, a hint
   after a pause, summary). Scripted: it never opens the microphone and plays no sound. */
(function(){
  'use strict';
  var hl=document.getElementById('hifz-live');
  if(!hl)return;
  function $(s){return hl.querySelector(s);}
  function $$(s){return [].slice.call(hl.querySelectorAll(s));}
  var text=hl.dataset,bars=$$('.hl-prog i'),ayat=$$('.hl-ayah');
  var who=$('.hl-who'),wave=$('.hl-wave'),hint=$('.hl-hint'),say=$('.hl-say'),ref=$('.hl-ref'),count=$('.hl-count');

  /* One entry per change on screen. The qari takes ayat 1 and 3, the learner 2 and 4; ayah 4 needs a hint. */
  var HINT_AYAH=4,HINT_WORD=3,steps=[],start={};
  function add(ayah,phase,lit,ms){
    if(!(ayah in start))start[ayah]=steps.length;
    steps.push({ayah:ayah,phase:phase,lit:lit,ms:ms});
  }
  [1,2,3,4].forEach(function(n){
    if(n%2){add(n,'qari',0,3200);return;}
    var words=ayat[n/2-1].children.length;
    add(n,'you',0,1100);
    for(var i=1;i<=words;i++){
      var stuck=n===HINT_AYAH&&i===HINT_WORD;
      add(n,'you',i,stuck?3000:i===words?1100:700);
      if(stuck){add(n,'hint',i,2200);add(n,'you',i,800);}
    }
  });
  steps.push({ayah:4,phase:'done',lit:0,ms:6000});

  var at=0,timer=0,seen=false,paused=false;
  function render(){
    var s=steps[at],you=s.phase==='you';
    hl.dataset.phase=s.phase;
    if(s.phase==='done')return;
    count.textContent=s.ayah+'/'+bars.length;
    bars.forEach(function(b,i){b.className=i+1<s.ayah?'is-done':i+1===s.ayah?'is-now':'';});
    who.textContent=paused?text.pause:text[s.phase];
    wave.hidden=s.phase!=='qari';
    hint.hidden=s.phase!=='hint';
    ayat.forEach(function(a,i){
      a.hidden=!you||s.ayah!==(i+1)*2;
      [].forEach.call(a.children,function(w,j){w.classList.toggle('is-lit',j<s.lit);});
    });
    say.hidden=s.phase==='qari';
    say.textContent=you?text.recite.replace('{n}',s.ayah):text.hintsay;
    ref.hidden=you;
    ref.textContent=text.ayah+' '+s.ayah;
  }
  function sync(){
    clearTimeout(timer);
    if(seen&&!paused&&!document.hidden)timer=setTimeout(function(){go((at+1)%steps.length);},steps[at].ms);
  }
  function go(i){at=i;render();sync();}
  function setPaused(v){paused=v;hl.classList.toggle('is-paused',v);render();sync();}
  function toggle(){setPaused(!paused);}

  $('.hl-mid').addEventListener('click',toggle);
  $('.hl-pause').addEventListener('click',toggle);
  $('.hl-back').addEventListener('click',function(){go(start[Math.max(1,steps[at].ayah-1)]);});
  $('.hl-skip').addEventListener('click',function(){var n=steps[at].ayah+1;go(n in start?start[n]:steps.length-1);});
  $('.hl-again').addEventListener('click',function(){at=0;setPaused(false);$('.hl-pause').focus({preventScroll:true});});
  document.addEventListener('visibilitychange',sync);

  /* Reduced motion: hold the learner's turn, half recited, until Resume is pressed. */
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function motion(){if(reduced.matches){at=start[2]+1;setPaused(true);}}
  reduced.addEventListener('change',motion);
  motion();

  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;sync();},{threshold:.25}).observe(hl);
  else{seen=true;sync();}
})();
