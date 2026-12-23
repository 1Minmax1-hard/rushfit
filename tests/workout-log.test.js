'use strict';
/* 问题 2：预填重量停在旧数据；训练跨过零点会丢失点击并中断。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const NAME = '杠铃卧推';
const bench = { type: 'train', title: 'T', tag: '', exercises: [{ name: NAME, sets: 3, reps: '6-8', w: 55 }] };
const done = (w, r = 8) => ({ items: [{ name: NAME, measure: 'external', sets: [{ w, r, done: true }] }] });
const weights = log => log.items[0].sets.map(s => s.w);

test('a day opened in advance follows the latest workout, but keeps edited sets', async () => {
  const page = await app.open({
    time: '2026-12-21T10:00:00+08:00',
    arg: { bench, old: done(50) },
    edit: ({ bench, old }) => {
      RushFit.state.plans['2026-12-21'] = { 0: bench, 2: bench, 4: bench };
      RushFit.state.logs['2026-12-14'] = old;
    }
  });
  const openDay = day => page.evaluate(i => { Object.assign(RushFit.state.ui, { view: 'week', weekOffset: 0, day: i }); RushFit.render(); RushFit.save(); }, day);
  await openDay(2);
  await openDay(4);
  await page.fill('.set input.w >> nth=0', '45');
  await page.press('.set input.w >> nth=0', 'Tab');
  assert.deepEqual(weights((await state(page)).logs['2026-12-23']), [50, 50, 50]);

  await openDay(0);
  await page.fill('.set input.w >> nth=0', '70');
  await page.click('.tick >> nth=0');
  await openDay(2);
  assert.deepEqual(weights((await state(page)).logs['2026-12-23']), [70, 70, 70]);
  await openDay(4);
  assert.deepEqual(weights((await state(page)).logs['2026-12-25']), [45, 50, 50]);
});

test('an added exercise gets as many sets as its plan', async () => {
  const page = await app.open({ time: '2026-12-21T10:00:00+08:00', arg: bench, edit: day => { RushFit.state.plans['2026-12-21'] = { 0: day }; } });
  await show(page, 'week');
  await page.click('[data-action="pickEx"]');
  await page.click('[data-action="addEx"]:has-text("哑铃卧推") >> nth=0');
  const saved = await state(page);
  assert.equal(saved.plans['2026-12-21'][0].exercises[1].sets, 3);
  assert.equal(saved.logs['2026-12-21'].items[1].sets.length, 3);
});

test('a workout continues past midnight on the day it started', async () => {
  const page = await app.open({ time: '2026-12-21T23:50:00+08:00', arg: bench, edit: day => { RushFit.state.plans['2026-12-21'] = { 0: day, 1: { type: 'rest' } }; } });
  const complete = '[data-op="done"]';
  await page.click('[data-action="sessionStart"]');
  await page.click(complete);
  await page.clock.setSystemTime(new Date('2026-12-22T00:10:00+08:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.click(complete);
  const ticked = async () => (await state(page)).logs['2026-12-21'].items[0].sets.filter(s => s.done).length;
  assert.equal(await ticked(), 2);

  /* 页面被系统关掉后还能接着练 */
  await page.reload();
  await page.click('.overnight [data-action="sessionStart"]');
  await page.click(complete);
  assert.equal(await ticked(), 3);
  assert.match(await page.textContent('#sessionClock'), /^00:(19|20):/);
  assert.equal((await state(page)).logs['2026-12-22'], undefined);

  /* 凌晨 4 点后不再挂在前一天 */
  await page.clock.setSystemTime(new Date('2026-12-22T04:30:00+08:00'));
  await page.click(complete);
  assert.equal(await page.locator('.session-box').count(), 0);
  assert.equal(await ticked(), 3);
});
