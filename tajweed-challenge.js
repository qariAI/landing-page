(() => {
  const read = (key) => {
    try { return sessionStorage.getItem(key); } catch { return null; }
  };
  const write = (key, value) => {
    try { sessionStorage.setItem(key, value); } catch { /* Optional storage. */ }
  };
  const $ = (id) => document.getElementById(id);
  const landing = '/tajweed-challenge';
  const thanksPath = landing + '/thank-you';
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'utm_source_platform'];
  const current = new URLSearchParams(location.search);
  const stored = new URLSearchParams(read('tajweed-utm'));
  const attribution = new URLSearchParams();
  for (const key of utmKeys) {
    const value = current.get(key) || stored.get(key) || '';
    if (/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value)) attribution.set(key, value);
  }
  write('tajweed-utm', attribution.toString());
  const cleanUrl = (path) => path + (attribution.size ? '?' + attribution : '');
  const confirmed = current.get('confirmed') === '1';
  const thankYou = location.pathname === thanksPath && Boolean(read('tajweed-signup'));
  history.replaceState(null, '', cleanUrl(thankYou ? thanksPath : landing));
  let analyticsConsent = read('tajweed-analytics') === 'yes';
  let tag;
  let viewSent = false;

  function event(name, extra = {}) {
    if (!analyticsConsent) return;
    const pageLocation = location.origin + cleanUrl(location.pathname);
    if (!tag) {
      const id = 'G-D55KK2YBKH';
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied',
        ad_user_data: 'denied', ad_personalization: 'denied' });
      window.gtag('js', new Date());
      window.gtag('config', id, { send_page_view: false, page_location: pageLocation, page_referrer: '',
        allow_google_signals: false, allow_ad_personalization_signals: false });
      tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      tag.referrerPolicy = 'no-referrer';
      if (location.hostname === 'qariai.app') document.head.append(tag);
    }
    window.gtag('event', name, { ...Object.fromEntries(attribution), ...extra, page_location: pageLocation, page_referrer: '' });
  }

  function recordView() {
    if (analyticsConsent && !viewSent && location.pathname === landing) {
      event('lead_landing_view');
      viewSent = true;
    }
  }

  function toggleSettings(show) {
    $('analytics').hidden = !show;
    $('settings').setAttribute('aria-expanded', String(show));
  }
  function setAnalytics(allowed) {
    const revoke = analyticsConsent && !allowed;
    analyticsConsent = allowed;
    write('tajweed-analytics', allowed ? 'yes' : 'no');
    toggleSettings(false);
    if (revoke && tag) {
      window['ga-disable-G-D55KK2YBKH'] = true;
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
      location.reload();
      return;
    }
    recordView();
    $('settings').focus();
  }
  $('settings').addEventListener('click', () => toggleSettings($('analytics').hidden));
  $('allow').addEventListener('click', () => setAnalytics(true));
  $('decline').addEventListener('click', () => setAnalytics(false));
  if (read('tajweed-analytics') === null) toggleSettings(true);

  const play = new URL($('play').href);
  if (attribution.size) play.searchParams.set('referrer', attribution.toString());
  $('play').href = play.href;
  $('play').addEventListener('click', () => event('lead_play_click'));
  document.querySelector('.restart').href = cleanUrl(landing);

  function showThanks(marketing, focus) {
    $('signup').hidden = true;
    $('thanks').hidden = false;
    $('course-note').hidden = !marketing;
    if (focus) $('thanks-title').focus();
  }
  if (thankYou) showThanks(read('tajweed-signup') === 'course', false);
  if (confirmed) {
    $('signup-title').textContent = 'Tajweed Challenge downloads';
    $('signup').querySelector('p').textContent = 'Enter your email to unlock both PDFs again.';
  }
  recordView();

  const form = $('challenge-form');
  form.addEventListener('submit', async (submit) => {
    submit.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Starting…';
    $('signup-error').textContent = '';
    const { email, marketing, website } = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch('/api/tajweed-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, marketing: marketing === 'yes', website }),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) {
        $('signup-error').textContent = ({
          400: 'Enter a valid email address and try again.',
          403: 'Use the nominated test inbox to try the email course in this preview.',
          409: 'A request is already in progress. Please try again in a moment.',
          429: 'Too many attempts. Please try again in a few minutes.',
        })[response.status] || 'We couldn’t start the challenge. Please try again shortly.';
        return;
      }
      form.reset();
      if (!read('tajweed-signup')) event('lead_signup_success');
      write('tajweed-signup', marketing ? 'course' : 'downloads');
      history.replaceState(null, '', cleanUrl(thanksPath));
      showThanks(marketing === 'yes', true);
    } catch {
      $('signup-error').textContent = 'We couldn’t start the challenge. Please try again shortly.';
    } finally {
      button.disabled = false;
      button.textContent = 'Start the challenge';
    }
  });

  document.querySelectorAll('[data-pdf]').forEach((link) => {
    link.addEventListener('click', async (click) => {
      click.preventDefault();
      $('download-error').textContent = '';
      try {
        const response = await fetch(link.href, { signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error('Download unavailable');
        const url = URL.createObjectURL(await response.blob());
        const download = document.createElement('a');
        download.href = url;
        download.download = 'tajweed-' + link.dataset.pdf + '.pdf';
        download.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        event('lead_pdf_download', { pdf_id: link.dataset.pdf });
      } catch {
        $('download-error').textContent = 'The PDF couldn’t be downloaded. Try again or return to sign-up if your access expired.';
      }
    });
  });
})();
