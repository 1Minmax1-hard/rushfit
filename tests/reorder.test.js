'use strict';
/* 周计划里拖动动作：按住手柄直接拖那一条，别的让开，页面不动，松手保存，可以撤销。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const TODAY = '2026-12-23';
const PHONE = { time: TODAY + 'T10:00:00+08:00', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const names = page => page.evaluate(day => RushFit.state.logs[day].items.map(it => it.name), TODAY);
const rowTop = (page, i) => page.locator('.ex-shell').nth(i).evaluate(x => x.getBoundingClientRect().top);

async function finger(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
  let x, y;
  return {
    down: async box => { x = box.x + box.width / 2; y = box.y + box.height / 2; await send('touchStart', x, y); },
    by: async dy => { for (let i = 0; i < 10; i++) { y += dy / 10; await send('touchMove', x, y); } },
    up: () => send('touchEnd'), cancel: () => send('touchCancel'), at: () => y,
  };
}
const grip = async (page, i) => {
  const g = page.locator('.ex-shell .grip').nth(i);
  await g.evaluate(x => window.scrollBy(0, x.getBoundingClientRect().top - 400));
  return g.boundingBox();
};

/* 页面本身：滚动位置和总高度 */
const layout = page => page.evaluate(() => [scrollY, document.documentElement.scrollHeight]);
const settle = page => page.waitForTimeout(300);
const held = page => page.locator('.ex-shell.held').count();

test('a row is dragged in place while the others make room', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  const before = await names(page), touch = await finger(page), box = await grip(page, 2);
  assert.ok(before.length >= 5);
  const still = await layout(page), tops = await Promise.all(before.map((_, i) => rowTop(page, i))), step = tops[3] - tops[2];
  await touch.down(box);
  await touch.by(20);
  assert.equal(await held(page), 1);
  await settle(page);
  assert.ok(Math.abs(await rowTop(page, 3) - tops[3]) < 1, 'a small move changes nothing');
  await touch.by(step - 20);
  await settle(page);
  /* 手里那条跟着手指；下一条让到它原来的位置；其他都没动 */
  assert.ok(Math.abs(await rowTop(page, 2) - tops[2] - step) < 2);
  assert.ok(Math.abs(await rowTop(page, 3) - tops[2]) < 2);
  for (const i of [0, 1, 4]) assert.ok(Math.abs(await rowTop(page, i) - tops[i]) < 1);
  assert.deepEqual(await layout(page), still);
  await touch.up();
  await settle(page);
  assert.deepEqual(await names(page), [before[0], before[1], before[3], before[2], ...before.slice(4)]);
  assert.deepEqual((await state(page)).logs[TODAY].items.map(it => it.name), await names(page), 'saved');
  assert.deepEqual(await layout(page), still);
  for (const i of before.keys()) assert.ok(Math.abs(await rowTop(page, i) - tops[i]) < 1, 'it lands where it was dropped');
  assert.equal(await page.locator('.held,.ex-dragging').count(), 0);
  await page.click('#toast button');
  assert.deepEqual(await names(page), before);
  assert.deepEqual(await layout(page), still);
  assert.deepEqual(page.crashes, []);
});

test('one drag reaches the other end of the day, scrolling when needed', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  const before = await names(page), touch = await finger(page);
  await touch.down(await grip(page, 0));      /* 展开着的也能拖 */
  await touch.by(320);
  await page.waitForTimeout(1500);
  await touch.up();
  assert.deepEqual(await names(page), [...before.slice(1), before[0]]);
  await settle(page);
  await touch.down(await grip(page, before.length - 1));
  await touch.by(-340);
  await page.waitForTimeout(1500);
  await touch.up();
  assert.deepEqual(await names(page), before);
  assert.deepEqual(page.crashes, []);
});

test('a tap, an interrupted drag and a scroll change nothing', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  const before = await names(page), touch = await finger(page), box = await grip(page, 1), top = await rowTop(page, 1);
  await touch.down(box); await touch.up();
  assert.equal(await held(page), 0);
  await touch.down(box); await touch.by(90); await touch.cancel(); await settle(page);
  assert.equal(await held(page), 0);
  assert.ok(Math.abs(await rowTop(page, 1) - top) < 2, 'the page returns to where it was');
  assert.deepEqual(await page.locator('.ex-shell').evaluateAll(all => all.map(x => +x.dataset.ex)), before.map((_, i) => i));
  /* 不按手柄、直接上下滑：照常滚动 */
  await touch.down(await page.locator('.ex-shell .ex-name').nth(1).boundingBox());
  await touch.by(-60);
  assert.equal(await held(page), 0);
  await touch.up();
  assert.deepEqual(await names(page), before);
  assert.deepEqual(page.crashes, []);
});

test('a mouse drags the same way', async () => {
  const page = await app.open({ time: PHONE.time, viewport: { width: 1280, height: 900 } });
  await show(page, 'week');
  const before = await names(page), box = await grip(page, 2);
  await page.mouse.move(box.x + 8, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 8, box.y + 10 - 70, { steps: 6 });
  await page.mouse.up();
  assert.deepEqual(await names(page), [before[0], before[2], before[1], ...before.slice(3)]);
  assert.deepEqual(page.crashes, []);
});
