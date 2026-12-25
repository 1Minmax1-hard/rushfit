'use strict';
/* 全站只用 6 种字号和 3 种圆角。新样式请用 --t1 … --t6 和 --r1 … --r3，不要再写具体像素。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { start, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

test('styles use the shared sizes instead of pixels', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.deepEqual(html.match(/font-size:\s*[\d.]+px/g), null);
  const css = html.slice(html.indexOf('id="appcss"'), html.indexOf('</style>'));
  const radii = css.match(/border-radius:[^;}]+/g).filter(rule => /\dpx/.test(rule.replace(/\b99px/g, '')));
  assert.deepEqual(radii, []);
});

/* 间距只用 --s1 … --s5，行距只用 --lh1、--lh2；1px、2px 的微调和 1 倍行高的图标除外。 */
test('styles use the shared spacing and line heights', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = html.slice(html.indexOf('id="appcss"'), html.indexOf('</style>'));
  const inline = (html.match(/style="[^"\n]{1,400}"/g) || []).join(';');
  const rules = (css + inline).match(/(?<![\w-])(?:margin(?:-top|-bottom)?|gap|line-height):[^;}"']+/g);
  const odd = rules.filter(rule => rule.startsWith('line-height')
    ? /:(?:1\.\d|[2-9])/.test(rule) && !/px/.test(rule)
    : !/clamp|:-|100px/.test(rule) && /(?<![\d.])(?:[3-9]|\d\d+)(?:\.\d+)?px/.test(rule));
  assert.deepEqual(odd, []);
});

for (const scale of [1, 1.1, 1.3]) test(`every screen shows only the six sizes and three corners at ${Math.round(scale * 100)}%`, async () => {
  const page = await app.open({ time: '2026-12-21T10:00:00+08:00', isMobile: true, hasTouch: true, arg: scale, edit: fs => {
    RushFit.state.fs = fs;
    RushFit.state.fsTouched = true;
    RushFit.state.plans['2026-12-21'] = { 0: { type: 'train', title: 'T', tag: '', exercises: [{ name: '杠铃卧推', sets: 2, reps: '6-8', w: 55 }] } };
  } });
  await page.addStyleTag({ content: '*{transition:none!important}' });
  const extra = () => page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i')), css = getComputedStyle(probe);
    const sizes = [1, 2, 3, 4, 5, 6].map(n => { probe.style.fontSize = `var(--t${n})`; return css.fontSize; });
    const corners = ['0px', '50%'].concat([1, 2, 3].map(n => { probe.style.borderRadius = `var(--r${n})`; return css.borderTopLeftRadius; }));
    probe.remove();
    const found = new Set();
    for (const e of document.querySelectorAll('body *')) {
      if (!e.getClientRects().length || e.closest('svg')) continue;
      const own = getComputedStyle(e), text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
      if ((text || e.matches('input,select')) && !sizes.includes(own.fontSize)) found.add(`${e.className || e.tagName} ${own.fontSize}`);
      const corner = own.borderTopLeftRadius;
      if (!corners.includes(corner) && parseFloat(corner) < 90) found.add(`${e.className || e.tagName} corner ${corner}`);
    }
    return [...found];
  });
  for (const view of ['today', 'week', 'nutrition', 'trends', 'plugins']) {
    await show(page, view);
    const tabs = await page.locator('.section-tabs button').count();
    for (let i = 0; i < Math.max(1, tabs); i++) {
      if (tabs) await page.locator('.section-tabs button').nth(i).click();
      assert.deepEqual(await extra(), [], `${view} ${i}`);
    }
  }
  await show(page, 'today');
  await page.click('[data-action="sessionStart"]');
  await page.click('[data-op="done"]');
  assert.deepEqual(await extra(), [], 'training mode');
});

test('calendar columns stay equal with long workout names', async () => {
  const page = await app.open({ time: '2026-12-21T10:00:00+08:00', isMobile: true, hasTouch: true, edit: () => {
    RushFit.state.plans['2026-12-21'] = { 0: { type: 'train', title: 'Upper body strength', tag: '', exercises: [{ name: '杠铃卧推', sets: 2, reps: '6-8', w: 55 }] } };
  } });
  await show(page, 'week');
  await page.click('[data-action="calMode"]');
  const widths = await page.evaluate(() => [...document.querySelectorAll('.cal-month .cal-cell')].map(c => c.getBoundingClientRect().width));
  assert.ok(widths.length >= 28 && Math.max(...widths) - Math.min(...widths) < 1);
});
