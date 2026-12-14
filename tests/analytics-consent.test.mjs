import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const code = readFileSync(new URL('../public/embed/domkazan-analytics.js', import.meta.url), 'utf8');

function setup(cookies = []) {
  const dom = new JSDOM('<footer></footer><a href="tel:+70000000000">Позвонить</a><script data-counter="103496744"></script>', { url: 'https://example.invalid/dom/house', runScripts: 'outside-only' });
  const {window} = dom;
  for (const cookie of cookies) window.document.cookie = cookie + '; Path=/; Secure';
  Object.defineProperty(window.document, 'currentScript', {value: window.document.querySelector('script')});
  const calls = [];
  window.ym = (...args) => calls.push(args);
  window.eval(code);
  return {dom, window, calls};
}

test('analytics waits for explicit consent and sends only named goals after opt-in', () => {
  const {dom, window, calls} = setup();
  try {
    assert.equal(window.document.querySelectorAll('script[src]').length, 0);
    window.document.querySelector('a').click();
    window.document.dispatchEvent(new window.CustomEvent('domkazan:request-saved'));
    assert.equal(calls.length, 0);
    const buttons = [...window.document.querySelector('.analytics-consent').querySelectorAll('button')];
    buttons.find(button => button.textContent === 'Разрешить аналитику').click();
    assert.equal(window.document.querySelectorAll('script[src="https://mc.yandex.ru/metrika/tag.js"]').length, 1);
    assert.equal(calls[0][1], 'init');
    assert.equal(calls[0][2].webvisor, false);
    window.document.querySelector('a').click();
    window.document.dispatchEvent(new window.CustomEvent('domkazan:request-saved'));
    assert.deepEqual(calls.slice(1).map(call => call.slice(1)), [['reachGoal', 'domkazan_contact_phone'], ['reachGoal', 'domkazan_request_sent']]);
    assert.ok(window.document.cookie.includes('t_cookiesConsentGiven=true'));
  } finally { dom.window.close(); }
});

test('a previous refusal is respected and can be changed through settings', () => {
  const {dom, window, calls} = setup(['t_cookiesConsentGiven=true', 't_cookiesCategories=%5B%5D']);
  try {
    assert.equal(calls.length, 0);
    assert.equal(window.document.querySelector('.analytics-consent').hidden, true);
    window.document.querySelector('.analytics-settings').click();
    assert.equal(window.document.querySelector('.analytics-consent').hidden, false);
    [...window.document.querySelector('.analytics-consent').querySelectorAll('button')].find(button => button.textContent === 'Только необходимые').click();
    assert.equal(calls.length, 0);
  } finally { dom.window.close(); }
});

test('Tilda consent starts analytics on direct entry and rejection overrides stale categories', () => {
  for (const rejected of [false, true]) {
    const state = setup(['t_cookiesConsentGiven=true', 't_cookiesCategories=%5B%22analytics%22%5D', ...(rejected ? ['t_cookiesRejectAll=true'] : [])]);
    try { assert.equal(state.calls.length, rejected ? 0 : 1); }
    finally { state.dom.window.close(); }
  }
});
