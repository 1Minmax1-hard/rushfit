'use strict';
/* 每天最常走的三条路：当天训练一打开就看得到；先记食物再看数字；训练时休息倒计时够大。每屏只有一个最显眼的按钮。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const PLAN = { type: 'train', title: 'T', tag: '', exercises: [{ name: '杠铃卧推', sets: 3, reps: '6-8', w: 55 }] };
const at = hour => ({ time: `2026-12-21T${hour}:00:00+08:00`, arg: PLAN, edit: day => { RushFit.state.plans['2026-12-21'] = { 0: day }; } });

test('today’s workout is on the first phone screen', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  await show(page, 'week');
  const seen = await page.evaluate(() => {
    const days = [...document.querySelectorAll('.day-card')].map(d => d.getBoundingClientRect());
    const nav = document.querySelector('.side').getBoundingClientRect().top;
    return { oneRow: new Set(days.map(d => d.top)).size === 1, start: document.querySelector('.start-session').getBoundingClientRect().bottom < nav,
      exercise: document.querySelector('.ex-name').getBoundingClientRect().bottom < nav };
  });
  assert.deepEqual(seen, { oneRow: true, start: true, exercise: true });
});

test('what is left and intake come first on every day, and Log food on Today goes straight to the form', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  await page.evaluate(() => { RushFit.state.ui.view = 'today'; RushFit.render(); });
  await page.click('[data-action="todayOpen"][data-dest="log"]');
  const add = await page.locator('[data-action="quickAdd"]').boundingBox();
  assert.ok(add.y > 60 && add.y + add.height < 760, String(add.y));
  const top = () => page.evaluate(() => [...document.querySelectorAll('#view .card')].slice(0, 2).map(card => card.id || (card.querySelector('.score-card') ? 'score' : '')));
  assert.deepEqual(await top(), ['score', 'cardIntake']);
  await page.click('[data-action="nutMove"][data-n="-1"]');
  assert.deepEqual(await top(), ['score', 'cardIntake']);
  assert.deepEqual(page.crashes, []);
});

test('the bars stay put as the score grows', async () => {
  const page = await app.open({ ...at('12'), viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
  await show(page, 'nutrition');
  const eat = share => page.evaluate(x => {
    const s = RushFit.state, t = RushFit.targets(s.ui.nutDate);
    s.nutritionLedger[s.ui.nutDate] = [{ id: 'x', kind: 'manual', name: '', ts: 1, p: t.p * x, f: t.fat * x, c: t.c * x, sugar: 0, fiber: 0, sodium: 0, kcal: t.kcal * x }];
    RushFit.render();
    return [document.querySelector('#cardIntake').getBoundingClientRect().top, document.querySelector('#cardLeft').textContent];
  }, share);
  await eat(0.4);
  await page.evaluate(() => window.scrollTo(0, 400));
  const [top] = await eat(0.5), [later, left] = await eat(1.6);
  assert.match(left, /已够/);
  assert.ok(Math.abs(later - top) < 1, `${top} to ${later}`);
  assert.deepEqual(page.crashes, []);
});

test('every intake bar can be dragged directly', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  await show(page, 'nutrition');
  assert.equal(await page.locator('#cardIntake .bar[data-drag]:visible').count(), 7);
  assert.equal(await page.locator('#cardIntake .m-in:visible').count(), 7);
  const bar = page.locator('.bar[data-drag="p"]');
  await bar.scrollIntoViewIfNeeded();
  const box = await bar.boundingBox(), y = box.y + box.height / 2;
  await page.mouse.move(box.x + 2, y);
  await page.mouse.down();
  await page.clock.runFor(600);                         /* 按住后开始拖 */
  await page.mouse.move(box.x + box.width / 2, y, { steps: 5 });
  await page.mouse.up();
  const value = Number(await page.inputValue('[data-nut="p"]')), max = Number(await bar.getAttribute('data-max'));
  assert.ok(Math.abs(value - max / 2) <= max * 0.05, `${value} of ${max}`);
});

test('the score, the last seven days and what is left show all day', async () => {
  const lunch = () => page.evaluate(share => {
    const s = RushFit.state, t = RushFit.targets(s.ui.nutDate);
    s.nutritionLedger[s.ui.nutDate] = [{ id: 'x', kind: 'manual', name: '', ts: 1, p: t.p * share, f: t.fat * share, c: t.c * share, sugar: 0, fiber: 0, sodium: 0, kcal: t.kcal * share }];
    RushFit.render();
    return Math.round(t.kcal * (1 - share));
  }, 0.4);
  let page = await app.open(at('12'));
  await show(page, 'nutrition');
  const left = await lunch();
  assert.equal(Number(await page.locator('#cardLeft b').first().textContent()), left);
  assert.ok(Number(await page.textContent('.score-num b')) > 0);
  assert.equal(await page.locator('.score-week span').count(), 7);
  assert.doesNotMatch(await page.textContent('#view'), /待改善/);
  page = await app.open(at('20'));
  await show(page, 'nutrition');
  await lunch();
  assert.equal(await page.locator('#cardLeft').count(), 1);
  assert.match(await page.textContent('.score-lv'), /待改善/);
});

test('the food log is folded to the two newest items', async () => {
  const page = await app.open(at('12'));
  await show(page, 'nutrition');
  const names = () => page.locator('.meal-name').allTextContents();
  for (const grams of ['101', '102', '103']) {
    await page.fill('#qfGram', grams);
    await page.click('[data-action="quickAdd"]');
  }
  const grams = () => page.locator('.meal-g').allTextContents();
  assert.deepEqual(await grams(), ['103 g', '102 g']);
  await page.click('[data-action="nutStep"][data-k="p"][data-dir="1"]:visible');                 /* 修正记录不占这两个位置 */
  assert.deepEqual(await grams(), ['103 g', '102 g']);
  assert.match(await page.textContent('.meals-more'), /展开全部 4 条/);
  await page.click('.meals-more');
  assert.equal((await names()).length, 4);
  assert.deepEqual(await grams(), ['103 g', '102 g', '101 g']);
  await page.click('.meals-more');
  assert.equal((await names()).length, 2);
  await page.click('.meals-more');
  await page.click('[data-action="nutMove"][data-n="-1"]');
  await page.click('[data-action="nutToday"]');
  assert.equal((await names()).length, 2, 'folded again after changing the date');
});

test('every screen has at most one solid green button', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  /* 开关打开时也是绿色，但它表示状态，不算按钮 */
  const solid = () => page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.background = 'var(--accent)';
    const green = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return [...document.querySelectorAll('.main button:not(.switch):not(.tick)')]
      .filter(b => b.offsetWidth && getComputedStyle(b).backgroundColor === green).map(b => b.dataset.op || b.dataset.action);
  });
  const expected = { today: [], week: ['sessionStart'], nutrition: ['quickAdd'], trends: [], plugins: ['exportData'] };
  for (const [view, buttons] of Object.entries(expected)) {
    await show(page, view);
    await page.waitForTimeout(250);
    assert.deepEqual(await solid(), buttons, view);
  }
  for (const [view, tab, buttons] of [['week', 'templates', []], ['trends', 'heat', []], ['trends', 'wellness', ['daily']]]) {
    await show(page, view);
    await page.click(`.section-tabs [data-tab="${tab}"]`);
    await page.waitForTimeout(250);
    assert.deepEqual(await solid(), buttons, tab);
  }
  await show(page, 'week');
  await page.click('[data-action="sessionStart"]');
  await page.waitForTimeout(250);
  assert.deepEqual(await solid(), ['done']);
});

test('the rest countdown stops after the last set', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  await page.click('[data-action="sessionStart"]');
  for (let set = 0; set < 3; set++) {
    await page.click('[data-op="done"]');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#restPanel:visible').count(), set < 2 ? 1 : 0);
  }
  assert.match(await page.getAttribute('[data-op="finish"]', 'class'), /primary/);
  await page.waitForFunction(() => document.querySelector('[data-op="finish"]').getBoundingClientRect().top > 0);
});

test('training mode shows 20 px numbers and a full rest countdown', async () => {
  const page = await app.open({ ...at('10'), isMobile: true, hasTouch: true });
  await page.click('[data-action="sessionStart"]');
  const size = selector => page.evaluate(css => parseFloat(getComputedStyle(document.querySelector(css)).fontSize), selector);
  assert.deepEqual([await size('#session-w'), await size('#session-r')], [20, 20]);
  await page.fill('#session-w', '102.5');
  assert.ok(await page.evaluate(() => { const i = document.querySelector('#session-w'); return i.scrollWidth <= i.clientWidth; }), '102.5 fits');
  await page.click('[data-op="done"]');
  const before = await page.textContent('#rpClock');
  assert.ok(await size('#rpClock') >= 90);
  assert.equal(await page.locator('.rest-bar.on').count(), 0, 'no second timer');
  await page.clock.runFor(10000);
  assert.notEqual(await page.textContent('#rpClock'), before);
  await page.click('.nav-item[data-view="nutrition"]');
  await page.clock.runFor(500);
  assert.equal(await page.locator('.rest-bar.on').count(), 1, 'the small bar takes over on other pages');
  await page.click('.nav-item[data-view="week"]');
  await page.click('#restPanel [data-action="rtStop"]');
  assert.equal(await page.locator('#restPanel:visible').count(), 0);

  await page.uncheck('#sessionAuto');
  await page.click('[data-op="done"]');
  assert.equal(await page.locator('#restPanel:visible').count(), 0);
  assert.equal((await state(page)).ui.autoRest, false, 'the choice is remembered');
});

test('the four trend tabs share one row on a phone', async () => {
  const page = await app.open({ isMobile: true, hasTouch: true });
  await show(page, 'trends');
  assert.equal(await page.evaluate(() => new Set([...document.querySelectorAll('.section-tabs button')].map(b => b.getBoundingClientRect().top)).size), 1);
});

test('the score card shows the last seven scores instead of an explanation', async () => {
  const page = await app.open({ time: '2026-12-23T21:00:00+08:00', isMobile: true, hasTouch: true });
  await show(page, 'nutrition');
  const eat = async grams => { await page.fill('#qfGram', String(grams)); await page.click('[data-action="quickAdd"]'); };
  assert.deepEqual(await page.locator('.score-week b').allTextContents(), Array(7).fill(''), 'days without records stay empty');
  await eat(300);
  await page.evaluate(() => { const all = RushFit.state.dailySnapshots; all['2026-12-22'] = JSON.parse(JSON.stringify(all['2026-12-23'])); });
  await page.click('[data-action="nutMove"][data-n="-1"]');
  await eat(200);
  const past = await page.textContent('.score-num b');
  await page.click('[data-action="nutMove"][data-n="1"]');
  const today = await page.textContent('.score-num b');
  assert.deepEqual(await page.locator('.score-week b').allTextContents(), ['', '', '', '', '', past, today]);
  assert.equal(await page.locator('.score-note').count(), 0);
  assert.deepEqual(page.crashes, []);
});
