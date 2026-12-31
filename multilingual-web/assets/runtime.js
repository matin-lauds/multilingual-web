/* Dependency-free locale, message and email helpers. Browser or CommonJS. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MultilingualWeb = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LOCALES = Object.freeze(['en', 'zh-Hans', 'zh-Hant']);
  const own = (object, key) => object != null && Object.hasOwn(object, key);
  const keyPattern = /\{\{([A-Za-z][A-Za-z0-9_]*)\}\}/g;
  function normalizeLocale(raw) {
    if (typeof raw !== 'string') return null;
    const tag = raw.trim().toLowerCase().replace(/_/g, '-');
    if (tag === 'tc' || tag === 'hant') return 'zh-Hant';
    if (tag === 'sc' || tag === 'hans') return 'zh-Hans';
    // Reject malformed overrides before they can pin a language preference.
    try { Intl.getCanonicalLocales(tag); } catch { return null; }
    if (tag === 'en' || /^en-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag)) return 'en';
    if (/^zh-hant(?:-|$)/.test(tag)) return 'zh-Hant';
    if (/^zh-hans(?:-|$)/.test(tag)) return 'zh-Hans';
    if (/^zh-(?:tw|hk|mo)(?:-|$)/.test(tag)) return 'zh-Hant';
    if (tag === 'zh' || /^zh-(?:cn|sg)(?:-|$)/.test(tag)) return 'zh-Hans';
    return null;
  }
  function detectLocale(languages = [], fallback = 'en') {
    for (const candidate of languages) {
      const locale = normalizeLocale(candidate);
      if (locale) return locale;
    }
    return normalizeLocale(fallback) || 'en';
  }
  function parseAcceptLanguage(header = '') {
    return String(header).split(',').map((item, index) => {
      const [tag, ...params] = item.trim().split(';');
      const q = params.length === 0 ? '1' : params.length === 1 &&
        /^\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)\s*$/i.exec(params[0])?.[1];
      const weight = Number(q) || 0;
      return { tag: tag.trim(), weight, index };
    }).filter(v => v.tag && v.tag !== '*' && v.weight > 0)
      .sort((a,b) => b.weight - a.weight || a.index - b.index).map(v => v.tag);
  }
  function readCookie(cookie, name) {
    for (const part of String(cookie || '').split(';')) {
      const i = part.indexOf('=');
      if (i < 0 || part.slice(0, i).trim() !== name) continue;
      try { return decodeURIComponent(part.slice(i + 1)); } catch { return null; }
    }
    return null;
  }
  function resolveLocale({ explicit, cookie, stored, languages = [], fallback = 'en' } = {}) {
    return normalizeLocale(explicit) || normalizeLocale(cookie) ||
      normalizeLocale(stored) || detectLocale(languages, fallback);
  }
  function requestLocale(headers = {}, name = 'ui_locale', fallback = 'en') {
    const read = key => typeof headers.get === 'function' ? headers.get(key) :
      headers[key] || headers[Object.keys(headers).find(k => k.toLowerCase() === key)];
    return resolveLocale({ cookie: readCookie(read('cookie'), name),
      languages: parseAcceptLanguage(read('accept-language')), fallback });
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    })[c]);
  }
  function placeholders(text) {
    return [...new Set([...String(text).matchAll(keyPattern)].map(m => m[1]))].sort();
  }
  function interpolate(template, vars = {}) {
    return String(template).replace(keyPattern, (_, key) => {
      if (!own(vars, key)) throw new Error('Missing interpolation variable: ' + key);
      return String(vars[key]);
    });
  }
  function validateCatalogs(catalogs, fallback = 'en') {
    const errors = [];
    const base = catalogs?.[normalizeLocale(fallback) || 'en'];
    if (!base || typeof base !== 'object' || Array.isArray(base) || !Object.keys(base).length)
      return ['Missing or empty fallback catalog'];
    for (const locale of LOCALES) {
      const catalog = catalogs[locale];
      for (const [key, template] of Object.entries(base)) {
        if (typeof template !== 'string' || !template.trim()) errors.push('Invalid base message ' + key);
        if (!own(catalog, key) || typeof catalog[key] !== 'string' || !catalog[key].trim()) {
          errors.push(locale + ': missing or invalid ' + key); continue;
        }
        if (placeholders(template).join(',') !== placeholders(catalog[key]).join(','))
          errors.push(locale + ': placeholder mismatch ' + key);
      }
      for (const key of Object.keys(catalog || {})) if (!own(base, key)) errors.push(locale + ': extra ' + key);
    }
    return errors;
  }
  function translator(catalogs, fallback = 'en', onMissing = () => {}) {
    const baseLocale = normalizeLocale(fallback) || 'en';
    const hasMessage = (locale, key) => own(catalogs[locale], key) &&
      typeof catalogs[locale][key] === 'string' && Boolean(catalogs[locale][key].trim());
    // Resolve every part of an email together so its declared language matches the copy.
    function resolveMessageLocale(keys, rawLocale) {
      const locale = normalizeLocale(rawLocale) || baseLocale;
      const missing = keys.filter(key => !hasMessage(locale, key));
      if (!missing.length) return locale;
      for (const key of missing) onMissing(key, locale);
      for (const key of keys) {
        if (!hasMessage(baseLocale, key)) throw new Error('Unknown message key: ' + key);
      }
      return baseLocale;
    }
    const t = (key, rawLocale, vars = {}) => {
      const locale = resolveMessageLocale([key], rawLocale);
      return interpolate(catalogs[locale][key], vars);
    };
    t.resolveMessageLocale = resolveMessageLocale;
    return t;
  }
  function emailMessage(t, event, locale, vars = {}) {
    const keys = ['subject', 'preheader', 'body'].map(part => event + '.' + part);
    const selected = t.resolveMessageLocale?.(keys, locale) ?? locale;
    const lang = normalizeLocale(selected) || 'en';
    const subject = t(event + '.subject', lang, vars).replace(/[\r\n]+/g, ' ');
    const preheader = t(event + '.preheader', lang, vars);
    const body = t(event + '.body', lang, vars);
    return {
      locale: lang, subject, text: body,
      html: '<!doctype html><html lang="' + lang + '"><body><p hidden>' +
        escapeHtml(preheader) + '</p><p>' + escapeHtml(body).replace(/\r?\n/g, '<br>') +
        '</p></body></html>'
    };
  }
  function browserController({ catalogs, win = typeof window !== 'undefined' ? window : null,
    fallback = 'en', storageKey = 'ui_locale', cookieName = 'ui_locale', variables = () => ({}),
    onMissing = () => {}, observe = true } = {}) {
    if (!win || !win.document) throw new Error('A browser window is required');
    if (!/^[A-Za-z0-9_-]+$/.test(cookieName)) throw new Error('Invalid cookie name');
    const doc = win.document, t = translator(catalogs, fallback, onMissing);
    const attrs = ['title','placeholder','aria-label','aria-description','aria-valuetext','alt'];
    const selectors = ['data-i18n', ...attrs.map(a => 'data-i18n-' + a)];
    const query = selectors.map(a => '[' + a + ']').join(',');
    let locale, observer, pinned = false;
    const stored = () => { try { return win.localStorage.getItem(storageKey); } catch { return null; } };
    const cookie = () => { try { return readCookie(doc.cookie, cookieName); } catch { return null; } };
    const languages = () => [...(win.navigator.languages || []), win.navigator.language].filter(Boolean);
    const persist = value => {
      try { win.localStorage.setItem(storageKey, value); } catch {}
      try { doc.cookie = cookieName + '=' + encodeURIComponent(value) +
        '; Path=/; Max-Age=31536000; SameSite=Lax' + (win.location.protocol === 'https:' ? '; Secure' : ''); } catch {}
    };
    function render(el) {
      if (!el || el.nodeType !== 1 || el.closest('[data-i18n-skip], [contenteditable]:not([contenteditable="false"]), script, style, code, pre')) return;
      for (const attr of selectors) {
        const key = el.getAttribute(attr);
        if (!key) continue;
        // Never replace control values, icons or nested controls with text.
        if (attr === 'data-i18n' && (el.children.length || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName))) continue;
        const value = t(key, locale, variables(el, key));
        if (attr === 'data-i18n') {
          if (el.textContent !== value) el.textContent = value;
        } else {
          const target = attr.slice('data-i18n-'.length);
          if (el.getAttribute(target) !== value) el.setAttribute(target, value);
        }
      }
    }
    function refresh(scope = doc) {
      if (scope.nodeType === 1 && scope.matches(query)) render(scope);
      for (const element of scope.querySelectorAll?.(query) || []) render(element);
    }
    function setLocale(next, save = true) {
      const normalized = normalizeLocale(next);
      if (!normalized) throw new Error('Unsupported locale');
      locale = normalized;
      if (save) { pinned = true; persist(locale); }
      doc.documentElement.lang = locale;
      doc.documentElement.dataset.locale = locale;
      refresh();
      win.dispatchEvent(new win.CustomEvent('localechange', { detail: { locale } }));
      return locale;
    }
    const url = new URL(win.location.href);
    const explicit = normalizeLocale(url.searchParams.get('lang'));
    pinned = Boolean(explicit || normalizeLocale(cookie()) || normalizeLocale(stored()));
    setLocale(resolveLocale({explicit, cookie:cookie(), stored:stored(), languages:languages(), fallback}), Boolean(explicit));
    // Leave OAuth callback parameters and historic URLs untouched.
    const changed = () => { if (!pinned && !normalizeLocale(cookie()) && !normalizeLocale(stored())) setLocale(detectLocale(languages(),fallback),false); };
    win.addEventListener('languagechange', changed);
    if (observe && win.MutationObserver) {
      observer = new win.MutationObserver(items => {
        for (const item of items) {
          if (item.type === 'attributes') render(item.target);
          else for (const node of item.addedNodes) if (node.nodeType === 1) refresh(node);
        }
      });
      observer.observe(doc.documentElement, {childList:true,subtree:true,attributes:true,attributeFilter:selectors});
    }
    return { get locale() { return locale; }, t:(key,vars)=>t(key,locale,vars), setLocale, refresh,
      disconnect(){ observer?.disconnect(); win.removeEventListener('languagechange',changed); } };
  }
  return { LOCALES, normalizeLocale, detectLocale, parseAcceptLanguage, readCookie, resolveLocale,
    requestLocale, escapeHtml, interpolate, validateCatalogs, translator, emailMessage, browserController };
});
