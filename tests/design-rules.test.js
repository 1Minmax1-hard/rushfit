'use strict';
/* 设计语言里的固定数值：三种字重、三种时长、三种控件高度，还有深色下的热图和摄入条的颜色。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { start, show } = require('./app');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = html.slice(html.indexOf('id="appcss"'), html.indexOf('</style>'));
const time = '2026-12-25T10:00:00+08:00';

let app;
before(async () => { app = await start(); });
after(() => app.stop());

test('styles use three font weights and three durations', () => {
  assert.deepEqual([...new Set(css.match(/font-weight:\d+/g))].sort(), ['font-weight:400', 'font-weight:600', 'font-weight:700']);
  /* barArm 画的是长按要按多久，和 350 毫秒的长按时间一致 */
  const moves = css.match(/(?:transition|animation):[^;}]+/g).filter(rule => !rule.includes('barArm'));
  const odd = moves.flatMap(rule => rule.match(/(?<![\w.])\d*\.?\d+m?s\b/g) || []).filter(value => !['.15s', '.25s', '.55s'].includes(value));
  assert.deepEqual(odd, []);
});

test('buttons and fields are 48, 56 or 64 px tall on phones and computers', async () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 860 }]) {
    const page = await app.open({ time, viewport, edit: () => {
      RushFit.state.fs = 1;
      RushFit.state.fsTouched = true;
      RushFit.state.plans['2026-12-21'] = { 4: { type: 'train', title: 'T', tag: '', exercises: [{ name: '杠铃卧推', sets: 2, reps: '6-8', w: 55 }] } };
    } });
    const odd = () => page.evaluate(() => [...document.querySelectorAll('button, select, input:not([type=checkbox]):not([type=file])')]
      .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
      /* 上下叠放的加减箭头、左滑露出的按钮、开关不是单独的一行 */
      .filter(e => !e.closest('.step-v, .ex-actions, .switch, .day-card, .cal-cell, .quick-foods'))
      .map(e => [Math.round(e.getBoundingClientRect().height), `${e.className || e.tagName} ${e.textContent.trim().slice(0, 10)}`])
      .filter(([height]) => ![48, 56, 64].some(size => Math.abs(size - height) <= 1)));
    for (const view of ['today', 'week', 'nutrition', 'trends', 'plugins']) {
      await show(page, view);
      const tabs = await page.locator('.section-tabs button').count();
      for (let i = 0; i < Math.max(1, tabs); i++) {
        if (tabs) await page.locator('.section-tabs button').nth(i).click();
        assert.deepEqual(await odd(), [], `${view} ${i} at ${viewport.width}`);
      }
    }
    await show(page, 'today');
    await page.locator('.today-hero .btn').first().click();
    assert.deepEqual(await odd(), [], `workout at ${viewport.width}`);
    await page.context().close();
  }
});

test('an intake bar turns green only once the reference is reached', async () => {
  const page = await app.open({ time });
  await show(page, 'nutrition');
  const look = key => page.evaluate(k => {
    const row = document.querySelector(`.m-in[data-nut=${k}]`).closest('tr');
    return [row.querySelector('.bar > i').className.trim(), row.querySelector('.m-gap').textContent];
  }, key);
  const target = key => page.locator(`.bar[data-drag=${key}]`).getAttribute('data-tg').then(Number);
  const set = async (key, value) => { const field = page.locator(`.m-in[data-nut=${key}]`); await field.fill(String(value)); await field.press('Tab'); };
  const protein = await target('p'), sodium = await target('sodium');
  await set('p', protein - 10);
  assert.deepEqual(await look('p'), ['', '−10']);
  await set('p', protein);
  assert.deepEqual(await look('p'), ['ok', '已达标']);
  await set('p', protein * 2);
  assert.deepEqual(await look('p'), ['over', '+' + protein]);
  /* 钠是上限，不算「达标」 */
  await set('sodium', sodium);
  assert.deepEqual(await look('sodium'), ['', '0']);
  await set('sodium', sodium + 100);
  assert.deepEqual(await look('sodium'), ['over', '+100']);
});

test('dark mode: more sets are brighter, and the score ring keeps its blue on a dark track', async () => {
  const page = await app.open({ time, colorScheme: 'dark' });
  await show(page, 'trends');
  await page.locator('.section-tabs button').nth(1).click();
  const light = await page.locator('.hm-key i').evaluateAll(items => items.map(e => getComputedStyle(e).backgroundColor.match(/\d+/g).reduce((sum, v) => sum + Number(v), 0)));
  assert.equal(light.length, 5);
  assert.deepEqual(light, [...light].sort((a, b) => a - b));
  const ring = await page.evaluate(() => ['--ring-1', '--ring-track'].map(name => getComputedStyle(document.documentElement).getPropertyValue(name).trim().match(/\w\w/g).map(v => parseInt(v, 16))));
  assert.ok(ring[0][2] > ring[0][1] && ring[0][2] > ring[0][0]);
  assert.ok(Math.max(...ring[1]) < 90);
});

test('dates read the same on Today as on the date row, and workout arrows match it', async () => {
  const page = await app.open({ time, edit: () => {
    RushFit.state.plans['2026-12-21'] = { 4: { type: 'train', title: 'T', tag: '', exercises: [{ name: '杠铃卧推', sets: 2, reps: '6-8', w: 55 }] } };
  } });
  await show(page, 'today');
  assert.equal(await page.locator('.today-hero small').first().textContent(), '12 月 25 日 · 周五');
  await page.locator('.today-hero .btn').first().click();
  assert.equal(await page.locator('.session-picker .btn svg').count(), 2);
});

test('the keyboard focus frame looks the same everywhere', async () => {
  assert.equal(css.match(/:focus(?!-visible)/g), null);
  const page = await app.open({ time });
  await page.addStyleTag({ content: '*{transition:none!important}' });
  for (const view of ['today', 'week', 'nutrition', 'trends', 'plugins']) {
    await show(page, view);
    await page.keyboard.press('Tab');
    const frames = await page.evaluate(() => {
      const found = new Set();
      for (const e of document.querySelectorAll('button, a[href], select, input, textarea, summary, [tabindex="0"]')) {
        if (!e.getClientRects().length || e.disabled || getComputedStyle(e).visibility === 'hidden') continue;
        e.focus({ preventScroll: true });
        const own = getComputedStyle(e);
        if (e.matches(':focus-visible')) found.add(`${own.outlineStyle} ${own.outlineWidth} ${own.outlineColor} ${own.boxShadow}`.replace(own.boxShadow, own.boxShadow.includes('0px 0px 0px 3px') ? 'glow' : ''));
      }
      return [...found].map(frame => frame.trim());
    });
    assert.deepEqual(frames, ['solid 2px rgb(11, 117, 101)'], view);
  }
});
