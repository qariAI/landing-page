/* Preserve campaign labels when a visitor explicitly opens Google Play.
   No cookies, storage, analytics events, or background requests. */
(function () {
  'use strict';
  const keys = ['utm_source', 'utm_medium', 'utm_campaign'];
  // The site uses campaign slugs, not visitor-specific identifiers.
  const label = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
  const sources = new Set(['youtube', 'instagram', 'tiktok', 'reddit', 'facebook', 'whatsapp', 'threads', 'x']);
  const mediums = new Set(['organic_video', 'organic_social', 'social', 'organic', 'referral', 'video']);

  function taggedPlayUrl(href, search) {
    let target;
    try { target = new URL(href); } catch { return href; }
    if (target.origin !== 'https://play.google.com' ||
        target.pathname !== '/store/apps/details' ||
        target.searchParams.get('id') !== 'app.qari.ai' ||
        target.username || target.password ||
        target.searchParams.has('referrer')) return href;

    const incoming = new URLSearchParams(search);
    const tags = new URLSearchParams();
    for (const key of keys) {
      const values = incoming.getAll(key);
      // Incomplete, malformed, or ambiguous campaigns are untagged.
      if (values.length !== 1 || !label.test(values[0])) return href;
      tags.set(key, values[0]);
    }
    if (!sources.has(tags.get('utm_source').toLowerCase()) ||
        !mediums.has(tags.get('utm_medium').toLowerCase()) ||
        !/(?:^|[-_])hifz(?:$|[-_])/i.test(tags.get('utm_campaign'))) return href;

    target.searchParams.set('referrer', tags.toString());
    return target.href;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = taggedPlayUrl;
  } else {
    document.querySelectorAll('a[href]').forEach(link => {
      const next = taggedPlayUrl(link.href, window.location.search);
      if (next !== link.href) link.href = next;
    });
  }
})();
