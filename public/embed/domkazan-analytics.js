(() => {
  'use strict';
  const counter = document.currentScript?.dataset.counter;
  if (!/^\d{1,12}$/.test(counter || '')) return;
  function cookie(name) {
    try { return decodeURIComponent(document.cookie.split('; ').find(part => part.startsWith(name + '='))?.slice(name.length + 1) || ''); }
    catch { return ''; }
  }
  function categories() {
    try { const values = JSON.parse(cookie('t_cookiesCategories')); return Array.isArray(values) ? values.filter(value => ['analytics', 'advertising'].includes(value)) : []; }
    catch { return []; }
  }
  let analytics = !cookie('t_cookiesRejectAll') && cookie('t_cookiesConsentGiven') === 'true' && categories().includes('analytics');
  let started = false;
  function start() {
    if (!analytics || started) return;
    started = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    script.async = true;
    document.head.append(script);
    window.ym(Number(counter), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  }
  const panel = document.createElement('section');
  panel.className = 'analytics-consent';
  panel.setAttribute('aria-label', 'Настройки cookies');
  const note = document.createElement('p');
  note.textContent = 'Аналитические cookies помогают понимать, как посетители пользуются сайтом.';
  function button(label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', action);
    return element;
  }
  function save(enabled) {
    const allowed = categories().filter(value => value !== 'analytics');
    if (enabled) allowed.push('analytics');
    const flags = '; Path=/; Max-Age=31536000; SameSite=Lax; Secure';
    document.cookie = 't_cookiesCategories=' + encodeURIComponent(JSON.stringify(allowed)) + flags;
    document.cookie = 't_cookiesConsentGiven=true' + flags;
    if (enabled) document.cookie = 't_cookiesRejectAll=; Path=/; Max-Age=0; Secure; SameSite=Lax';
    analytics = enabled;
    panel.hidden = true;
    settings.focus({ preventScroll: true });
    if (!enabled && started && window.ym) window.ym(Number(counter), 'destruct');
    if (enabled && !started) start();
    else if (enabled) location.reload();
  }
  panel.append(note, button('Разрешить аналитику', () => save(true)), button('Только необходимые', () => save(false)));
  panel.hidden = Boolean(cookie('t_cookiesConsentGiven') || cookie('t_cookiesRejectAll'));
  const settings = button('Настройки cookies', () => { panel.hidden = false; panel.querySelector('button').focus(); });
  settings.className = 'analytics-settings';
  document.querySelector('footer')?.append(settings);
  document.body.append(panel);
  function goal(name) {
    if (analytics && started && window.ym) window.ym(Number(counter), 'reachGoal', name);
  }
  document.addEventListener('click', event => {
    const anchor = event.composedPath().find(node => node?.tagName === 'A' && node.hasAttribute('href'));
    if (!anchor) return;
    let url;
    try { url = new URL(anchor.href); } catch { return; }
    if (url.protocol === 'tel:') goal('domkazan_contact_phone');
    if (url.hostname === 't.me') goal('domkazan_contact_telegram');
    if (url.hostname === 'wa.me') goal('domkazan_contact_whatsapp');
  });
  document.addEventListener('domkazan:request-saved', () => goal('domkazan_request_sent'));
  start();
})();
