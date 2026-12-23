'use strict';
/* 评分：热量明显超过参考时不给「优秀」。操作：手机上常用按钮够大，清空和删除前先确认。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

test('energy well above the reference is never rated excellent', async () => {
  const page = await app.open();
  await show(page, 'nutrition');
  const rate = ratio => page.evaluate(x => {
    const s = RushFit.state, day = s.ui.nutDate, t = RushFit.targets(day);
    s.nutritionLedger[day] = [{ id: 'x', kind: 'manual', name: '', ts: 1, p: t.p * x, f: t.fat * x, c: t.c * x, sugar: 0, fiber: t.fiber * x, sodium: 0, kcal: t.kcal * x }];
    RushFit.render();
    return [Number(document.querySelector('.score-num b').textContent), document.querySelector('.score-lv').textContent.split(' · ')[1]];
  }, ratio);
  assert.deepEqual(await rate(1), [100, '优秀']);
  assert.deepEqual(await rate(1.1), [100, '优秀']);
  assert.deepEqual(await rate(1.2), [89, '良好']);
  assert.deepEqual(await rate(1.4), [74, '一般']);
  assert.deepEqual(await rate(2.5), [59, '待改善']);
  assert.match(await page.textContent('.score-cheer'), /高于参考值/);
});

const PLAN = { type: 'train', title: 'T', tag: '', exercises: [{ name: '杠铃卧推', sets: 3, reps: '6-8', w: 55 }] };
const withPlan = { time: '2026-12-21T10:00:00+08:00', arg: PLAN, edit: day => { RushFit.state.plans['2026-12-21'] = { 0: day }; RushFit.state.fs = 1; RushFit.state.fsTouched = true; } };

test('everyday phone controls are at least 48 px tall', async () => {
  const page = await app.open({ ...withPlan, isMobile: true, hasTouch: true });
  const tooSmall = selectors => page.evaluate(list => list.filter(selector => {
    const node = [...document.querySelectorAll(selector)].find(n => n.getClientRects().length);
    if (!node) throw new Error('missing ' + selector);
    const box = node.getBoundingClientRect();
    return box.height < 48 || box.width < 44;
  }), selectors);
  assert.deepEqual(await tooSmall(['.nav-item', '.today-hero .btn', '#wInput', '[data-action="logWeight"]']), []);
  await show(page, 'week');
  assert.deepEqual(await tooSmall(['.set .tick', '.set input.w', '.addset', '.rmset', '.more', '[data-action="sessionStart"]', '[data-action="pickEx"]', '.ex-namewrap']), []);
  await show(page, 'nutrition');
  assert.deepEqual(await tooSmall(['.m-step-h button', '.m-in', '.food-chip', '[data-action="quickAdd"]', '#qfSel', '[data-action="nutMove"]']), []);
  await show(page, 'today');
  await page.click('[data-action="sessionStart"]');
  assert.deepEqual(await tooSmall(['.session-step .btn', '.session-step input', '.session-sets .btn', '.session-main']), []);
  const main = await page.locator('.session-main').boundingBox(), nav = await page.locator('.nav').boundingBox();
  assert.ok(main.y + main.height <= nav.y, 'the complete button is visible without scrolling');
});

test('clearing completed sets asks first', async () => {
  const page = await app.open(withPlan);
  await show(page, 'week');
  await page.click('.tick >> nth=0');
  const count = () => page.locator('.set.on').count();
  await page.click('[data-action="resetSets"]');
  await page.click('#confirmDialog [data-confirm="no"]');
  assert.equal(await count(), 1);
  await page.click('[data-action="resetSets"]');
  await page.click('#confirmDialog [data-confirm="yes"]');
  assert.equal(await count(), 0);
});
