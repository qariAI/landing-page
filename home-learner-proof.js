(function () {
  'use strict';
  var root = document.getElementById('learner-proof');
  if (!root) return;
  var choices = Array.from(root.querySelectorAll('.lp-picker button'));
  var poster = root.querySelector('.lp-media img');
  var video = root.querySelector('.lp-media video');
  var play = root.querySelector('.lp-play');
  var description = root.querySelector('#lp-feature-text');
  var status = root.querySelector('#lp-status');
  var motion = matchMedia('(prefers-reduced-motion: reduce)');
  var selected = choices[0];
  var picker = root.querySelector('.lp-picker');
  var preview = root.querySelector('.lp-media');
  var base = '/images/feature-showcase/';
  var attempt = 0;

  function still() {
    attempt++;
    video.pause();
    video.hidden = true;
    poster.hidden = false;
    video.removeAttribute('src');
    video.load();
    play.textContent = 'Play silent preview';
  }

  function select(button) {
    still();
    selected = button;
    choices.forEach(function (item) {
      item.setAttribute('aria-pressed', String(item === selected));
    });
    poster.src = base + selected.dataset.feature + '.webp';
    poster.alt = selected.dataset.alt;
    video.setAttribute('aria-label', selected.dataset.alt);
    description.textContent = selected.dataset.description;
    status.textContent = '';
  }

  choices.forEach(function (item) {
    item.addEventListener('click', function () { select(item); });
  });
  play.addEventListener('click', function () {
    if (motion.matches) return;
    if (!video.hidden) { still(); return; }
    var token = ++attempt;
    video.src = base + selected.dataset.feature + '.mp4';
    video.muted = true;
    video.hidden = false;
    poster.hidden = true;
    play.textContent = 'Stop preview';
    status.textContent = '';
    var result = video.play();
    if (result && result.catch) result.catch(function () {
      if (attempt !== token) return;
      still();
      status.textContent = 'Video unavailable. The still image remains available.';
    });
  });
  video.addEventListener('ended', still);
  video.addEventListener('error', function () {
    if (video.hidden) return;
    still();
    status.textContent = 'Video unavailable. The still image remains available.';
  });
  function adaptMotion() {
    if (motion.matches) { still(); play.hidden = true; }
    else play.hidden = false;
  }
  if (typeof motion.addEventListener === 'function') motion.addEventListener('change', adaptMotion);
  else if (typeof motion.addListener === 'function') motion.addListener(adaptMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting && !video.hidden) still();
    }).observe(preview);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && !video.hidden) still();
  });
  picker.hidden = false;
  adaptMotion();
})();
