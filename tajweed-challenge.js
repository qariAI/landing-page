(() => {
  const read = (key) => {
    try { return sessionStorage.getItem(key); } catch { return null; }
  };
  const write = (key, value) => {
    try { sessionStorage.setItem(key, value); } catch { /* Optional storage. */ }
  };
  const $ = (id) => document.getElementById(id);
  const text = { analytics: 'Analytics', on: 'On', off: 'Off', change: 'Change', changeLabel: 'Change analytics settings',
    needAnalytics: 'Allow optional analytics to record your request.',
    thanksLang: 'Thanks. Your language preference was recorded.',
    dlError: 'The PDF couldn’t be downloaded. Please try again shortly.' };
  try { Object.assign(text, JSON.parse($('tc-i18n')?.textContent || '{}')); } catch { /* English fallback. */ }
  const landing = location.pathname.replace(/\/thank-you\/?$/, '').replace(/\/$/, '') || '/tajweed-challenge';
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
  history.replaceState(null, '', cleanUrl(landing));
  let analyticsChoice = read('tajweed-analytics');
  let analyticsConsent = analyticsChoice === 'yes';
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

  const settingsLabel = $('settings').textContent;
  function toggleSettings(show) {
    $('analytics').hidden = !show;
    $('settings').setAttribute('aria-expanded', String(show));
  }
  function showAnalyticsChoice() {
    const saved = analyticsChoice === 'yes' || analyticsChoice === 'no';
    const status = $('analytics-status');
    status.hidden = !saved;
    status.textContent = saved ? text.analytics + ': ' + (analyticsConsent ? text.on : text.off) : '';
    $('settings').textContent = saved ? text.change : settingsLabel;
    $('settings').setAttribute('aria-label', saved ? text.changeLabel : settingsLabel);
  }
  function setAnalytics(allowed) {
    const revoke = analyticsConsent && !allowed;
    analyticsConsent = allowed;
    analyticsChoice = allowed ? 'yes' : 'no';
    write('tajweed-analytics', analyticsChoice);
    showAnalyticsChoice();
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
  showAnalyticsChoice();
  if (analyticsChoice === null) toggleSettings(true);

  const language = $('pdf-language');
  const requestedLanguages = new Set();
  const plannedLanguages = new Set([...language.querySelectorAll('optgroup[label="Planned translations"] option')].map(option => option.value));
  language.addEventListener('change', () => {
    $('language-request-area').hidden = !plannedLanguages.has(language.value);
    $('language-status').textContent = '';
  });
  $('request-language').addEventListener('click', () => {
    const code = language.value;
    if (!plannedLanguages.has(code)) return;
    if (!analyticsConsent) {
      $('language-status').textContent = text.needAnalytics;
      toggleSettings(true);
      return;
    }
    if (!requestedLanguages.has(code)) {
      event('lead_pdf_language_request', { language_code: code });
      requestedLanguages.add(code);
    }
    $('language-status').textContent = text.thanksLang;
  });

  document.querySelectorAll('a.play').forEach((link) => {
    const url = new URL(link.href);
    if (attribution.size) url.searchParams.set('referrer', attribution.toString());
    link.href = url.href;
    link.addEventListener('click', () => event('lead_play_click', { link_position: link.dataset.position }));
  });
  recordView();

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
        $('download-error').textContent = text.dlError;
      }
    });
  });
})();
