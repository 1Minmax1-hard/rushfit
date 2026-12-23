'use strict';
/* 电脑宽屏和侧栏宽度下按钮也够大；点击有涟漪；新手指引能一步步做完、能跳过。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const atFullSize = () => { RushFit.state.fs = 1; RushFit.state.fsTouched = true; };
const VIEWS = ['today', 'week', 'templates', 'book', 'nutrition', 'body', 'trends', 'heat', 'wellness', 'plugins'];

/* 例外：「今日摄入」的上下箭头按用户要求保持叠放，把宽度留给进度条 */
for (const width of [1280, 560]) test(`every button is at least 48 px tall at ${width} px`, async () => {
  const page = await app.open({ viewport: { width, height: 800 }, edit: atFullSize });
  for (const view of VIEWS) {
    await show(page, view);
    const small = await page.evaluate(() => [...document.querySelectorAll('button:not(.switch):not(.step-v button),select,summary')]
      .filter(node => node.getClientRects().length && node.getBoundingClientRect().height < 47.9)
      .map(node => `${node.className}|${node.dataset.action || node.id}`));
    assert.deepEqual(small, [], view);
  }
});

test('segmented toggles fill the row and long labels stay whole', async () => {
  const page = await app.open({ viewport: { width: 1280, height: 800 }, edit: atFullSize });
  const filled = selector => page.evaluate(css => {
    const bar = document.querySelector(css), style = getComputedStyle(bar.parentElement);
    const inner = bar.parentElement.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return Math.abs(bar.offsetWidth - inner) <= 1;
  }, selector);
  await show(page, 'plugins');
  assert.ok(await filled('.plug-tabs'), 'import / prompt / plugin tabs');
  assert.ok(await filled('.cal-toggle:has([data-action="setLang"])'), 'language');
  await show(page, 'week');
  assert.ok(await filled('.section-tabs'), 'section tabs');

  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => { RushFit.state.lang = 'en'; RushFit.state.fs = 1.3; RushFit.save(); });
  await page.reload();
  for (const view of ['week', 'templates', 'trends', 'plugins']) {
    await show(page, view);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.section-tabs button,.cal-toggle button,.plug-tabs button,.goal-seg button')]
      .filter(node => node.scrollWidth > node.clientWidth + 1 || node.getBoundingClientRect().right > innerWidth).map(node => node.textContent));
    assert.deepEqual(bad, [], view);
  }
});

test('the date bar steps by day and offers a way back to today', async () => {
  const page = await app.open();
  await show(page, 'nutrition');
  const today = (await state(page)).ui.nutDate;
  assert.equal(await page.locator('[data-action="nutToday"]').count(), 0);
  /* 按钮只有箭头，名称留给读屏软件 */
  assert.deepEqual(await page.locator('[data-action="nutMove"]').evaluateAll(list => list.map(b => [b.textContent, b.getAttribute('aria-label'), b.offsetHeight >= 48])), [['', '前一天', true], ['', '后一天', true]]);
  assert.ok(await page.isDisabled('[data-action="nutMove"][data-n="1"]'));
  await page.click('[data-action="nutMove"][data-n="-1"]');
  assert.ok((await state(page)).ui.nutDate < today);
  await page.click('[data-action="nutToday"]');
  assert.equal((await state(page)).ui.nutDate, today);
});

test('tapping shows a ripple inside the control and cleans up after itself', async () => {
  const page = await app.open();
  await show(page, 'plugins');
  const tab = page.locator('[data-action="plugTab"][data-k="code"]');
  await tab.scrollIntoViewIfNeeded();
  const box = await tab.boundingBox();
  await tab.click();                                   /* 点击会整页重绘，涟漪仍要在 */
  const ripple = await page.locator('.ripple').boundingBox();
  assert.deepEqual([ripple.x, ripple.y, ripple.width, ripple.height].map(Math.round), [box.x, box.y, box.width, box.height].map(Math.round));
  await page.waitForFunction(() => !document.querySelector('.ripple'));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.click('[data-action="plugTab"][data-k="pack"]');
  assert.equal(await page.locator('.ripple').count(), 0);
});

test('a plugin can be switched by tapping anywhere on its row', async () => {
  const page = await app.open();
  await show(page, 'plugins');
  await page.click('[data-action="plugsToggle"]');
  const before = (await state(page)).plugs.water;
  await page.locator('.plug:has([data-id="water"]) h4').click();
  assert.equal((await state(page)).plugs.water, !before);
  await page.locator('[data-action="togglePlug"][data-id="water"]').click();
  assert.equal((await state(page)).plugs.water, before);
});

const firstVisit = () => { RushFit.state.goalConfigured = false; RushFit.state.ui.guide = { v: 0, done: false }; };

test('the first-run guide moves on when each choice is made and ends on Today', async () => {
  const page = await app.open({ edit: firstVisit });
  const step = async title => {
    await page.waitForFunction(text => document.querySelector('#gdTitle')?.textContent === text, title);
    /* 说明卡片不能压住要点的地方 */
    assert.ok(await page.evaluate(() => {
      const ring = document.querySelector('.gd-ring').getBoundingClientRect(), card = document.querySelector('.gd-card').getBoundingClientRect();
      return !ring.height || card.top >= ring.bottom || card.bottom <= ring.top;
    }), title);
  };
  await step('欢迎使用 RushFit');
  await page.click('.gd-card [data-lang="en"]');
  await step('Welcome to RushFit');
  await page.click('.gd-card [data-lang="zh"]');
  await page.click('[data-action="guideNext"]');
  await step('你的目标是什么？');
  await page.click('#goalSeg [data-goal="bulk"]');
  await step('挑一套训练法');
  await page.click('#cardMethodLib [data-action="applyMethod"] >> nth=0');
  await step('填上你的身体数据');
  await page.click('[data-action="guideNext"]');
  await step('记下今天吃了什么');
  await page.click('[data-action="guidePrev"]');
  await step('填上你的身体数据');
  await page.click('[data-action="guideNext"]');
  await page.click('[data-action="guideNext"]');
  await step('每天从这里开始');
  await page.click('[data-action="guideNext"]');
  const saved = await state(page);
  assert.equal(saved.ui.view, 'today');
  assert.equal(saved.goal, 'bulk');
  assert.ok(saved.methodId);
  await page.reload();
  assert.equal(await page.locator('#gdTitle').count(), 0, 'not shown again');
  assert.deepEqual(page.crashes, []);
});

test('an updated guide opens only for people without records', async () => {
  const opens = async edit => {
    const page = await app.open({ time: '2026-12-23T10:00:00+08:00', edit });
    await page.clock.runFor(1000);
    const shown = await page.locator('#gdTitle').count();
    assert.deepEqual(page.crashes, []);
    return shown;
  };
  /* 只排了课、没勾过任何一组：仍算新用户 */
  assert.equal(await opens(() => { RushFit.state.ui.guide = { v: 1, done: true }; RushFit.state.logs['2026-12-20'] = { items: [{ name: '杠铃卧推', sets: [{ w: 40, r: 8, done: false }] }] }; }), 1);
  assert.equal(await opens(() => { RushFit.state.ui.guide = { v: 1, done: true }; RushFit.state.logs['2026-12-20'] = { items: [{ name: '杠铃卧推', sets: [{ w: 40, r: 8, done: true }] }] }; }), 0);
  assert.equal(await opens(() => { delete RushFit.state.ui.guide; RushFit.state.weights['2026-12-20'] = 71; }), 0);
});

test('the guide can be skipped with Escape and returns to where it was opened', async () => {
  const page = await app.open();
  await show(page, 'plugins');
  await page.click('[data-action="guideReplay"]');
  await page.click('[data-action="guideNext"]');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.gd-card:visible').count(), 0);
  assert.equal((await state(page)).ui.view, 'plugins');
});
