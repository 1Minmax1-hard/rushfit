'use strict';
/* 问题 1：英文界面把译名写进存档，动作和食材从此对不上历史记录。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const DAY = '2026-12-23', WEEK = '2026-12-21', TIME = '2026-12-23T10:00:00+08:00';
const plan = exercises => ({ type: 'train', title: 'T', tag: '', exercises });
const squat = name => ({ name, sets: 3, reps: '8', w: 40 });

function english(edit, arg) {
  return app.open({ time: TIME, edit, arg });
}

test('swapping an exercise stores its original name', async () => {
  const page = await english(({ WEEK, day }) => {
    RushFit.state.lang = 'en';
    RushFit.state.plans[WEEK] = { 2: day };
  }, { WEEK, day: plan([squat('杠铃深蹲')]) });
  await show(page, 'week');
  await page.click('[data-action="exMenu"]');
  const item = page.locator('.swap-item', { hasText: 'Goblet squat' });
  await item.click();
  assert.equal(await page.textContent('.ex-name >> nth=0').then(t => t.includes('Goblet squat')), true, 'still shown in English');
  const saved = await state(page);
  assert.deepEqual(saved.logs[DAY].items.map(x => x.name), ['高脚杯深蹲']);
  assert.deepEqual(saved.plans[WEEK][2].exercises.map(x => x.name), ['高脚杯深蹲']);
});

test('editing foods keeps custom and built-in names', async () => {
  const page = await english(() => {
    const s = RushFit.state;
    s.lang = 'en';
    s.customFoods.push({ id: 'c1', group: 'c1', variant: '', name: '食堂红烧牛肉饭', cat: 'custom', custom: true, p: 10, f: 10, c: 20, sugar: 0, fiber: 0, na: 0, kcal: 210, max: 500 });
    s.foodOrder.unshift('c1');
    s.foodsOn.push('c1');
  });
  await show(page, 'nutrition');
  assert.equal(await page.textContent('.food-chip[data-gid="c1"]'), '食堂红烧牛肉饭');
  await page.click('#cardLog [data-action="foodParams"]');
  for (const id of ['c1', 'rice']) {
    await page.click('#foodDialog [data-fp="params"][data-fid="' + id + '"]');
    await page.fill('#fpP', '12');
    await page.click('#foodDialog [data-fp="save"]');
  }
  await page.click('#foodDialog [data-fp="back"]');
  const saved = await state(page);
  assert.equal(saved.customFoods[0].name, '食堂红烧牛肉饭');
  assert.equal(saved.customFoods[0].p, 12);
  assert.equal(saved.foodEdits.rice.name, '米饭');
  assert.equal(saved.foodEdits.rice.p, 12);
});

test('names already damaged by older versions are repaired', async () => {
  const page = await english(({ DAY, WEEK, day }) => {
    const s = RushFit.state;
    s.logs['2026-12-14'] = { items: [
      { name: 'Goblet squat', measure: 'external', sets: [{ w: 24, r: 10, done: true }] },
      { name: 'My own lift', measure: 'external', sets: [{ w: 30, r: 5, done: true }] }] };
    s.plans[WEEK] = { 2: day };
  }, { DAY, WEEK, day: plan([squat('Goblet squat')]) });
  await show(page, 'week');
  await page.evaluate(() => RushFit.save());
  const saved = await state(page);
  assert.deepEqual(saved.logs['2026-12-14'].items.map(x => x.name), ['高脚杯深蹲', 'My own lift']);
  assert.equal(saved.plans[WEEK][2].exercises[0].name, '高脚杯深蹲');
  assert.equal(saved.logs[DAY].items[0].sets[0].w, 24, 'history is connected again');
});
