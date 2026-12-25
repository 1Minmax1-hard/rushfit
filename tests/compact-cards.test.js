'use strict';
/* 容易占满手机屏幕的卡片：周均训练量、还差什么、有氧运动、肌群训练计划、每天该吃多少，以及设置里的已安装插件。平时只露出要看的，其余点开才显示。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const PHONE = { time: '2026-12-23T10:00:00+08:00', isMobile: true, hasTouch: true };
const height = (page, selector) => page.locator(selector).evaluate(card => card.offsetHeight);

test('weekly volume fits all five columns and skips empty rows', async () => {
  for (const width of [360, 390]) {
    const page = await app.open({ ...PHONE, viewport: { width, height: 844 }, edit: () => {
      const S = RushFit.state;
      S.plugs.volTrend = true;
      const sets = [1, 2, 3].map(() => ({ w: 180.5, r: 20, done: true }));
      for (const day of ['2026-12-16', '2026-12-21', '2026-12-22', '2026-12-23']) S.logs[day] = { items: [{ name: '杠铃卧推', sets }] };
    } });
    await show(page, 'week');
    const table = await page.locator('.vol-table').evaluate(t => ({
      fits: t.scrollWidth <= t.parentElement.clientWidth, columns: t.tHead.rows[0].cells.length,
      rows: [...t.tBodies[0].rows].map(r => [r.cells[0].firstChild.textContent, r.cells[1].textContent, r.cells[4].textContent]) }));
    assert.deepEqual(table, { fits: true, columns: 5, rows: [['负重容量', '32,490', '10,830'], ['完成组数', '9', '3']] });
    assert.ok(await height(page, '.slot-volTrend .card') < 300);
  }
});

test('the food pool shows chosen foods until it is opened', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  const chips = page.locator('.food-chip'), chosen = (await state(page)).foodsOn.length;
  assert.equal(await chips.count(), chosen);
  assert.equal(await page.locator('.spec-row,[data-action="toggleChipEdit"]').count(), 0);
  await page.click('[data-action="foodsToggle"]');
  assert.ok(await chips.count() > chosen);
  await page.locator('.food-chip:not(.on)').first().click();
  assert.equal((await state(page)).foodsOn.length, chosen + 1);
  await page.click('[data-action="foodsToggle"]');
  assert.equal(await chips.count(), chosen + 1);
  /* 一样都没选时直接摊开，不然没得选 */
  for (let i = chosen + 1; i > 0; i--) await chips.first().click();
  assert.ok(await chips.count() > chosen);
  assert.equal(await page.locator('[data-action="foodsToggle"]').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('dragging a chosen food while the pool is folded leaves the other foods in place', async () => {
  const page = await app.open({ ...PHONE, viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
  await show(page, 'nutrition');
  const order = () => page.evaluate(() => RushFit.state.foodOrder.slice());
  const before = await order(), chosen = await page.locator('.food-chip').evaluateAll(chips => chips.map(c => c.dataset.gid));
  await page.locator('.food-chip').first().scrollIntoViewIfNeeded();
  const [from, to] = [await page.locator('.food-chip').nth(0).boundingBox(), await page.locator('.food-chip').nth(1).boundingBox()];
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.down();
  await page.clock.runFor(500);
  await page.mouse.move(to.x + to.width - 4, to.y + 20, { steps: 6 });
  await page.mouse.up();
  const after = await order(), others = list => list.map((id, i) => chosen.includes(id) ? null : [i, id]).filter(Boolean);
  assert.notDeepEqual(after, before);
  assert.deepEqual(others(after), others(before));
  assert.deepEqual(page.crashes, []);
});

test('cardio is one line until logging, then folds again and keeps the entry', async () => {
  const page = await app.open(PHONE);
  await show(page, 'today');
  assert.ok(await page.locator('.cardio-box').evaluate(box => box.offsetHeight) < 90);
  assert.equal(await page.locator('#cdMin').count(), 0);
  await page.click('[data-action="cardioToggle"]');
  await page.fill('#cdMin', '25');
  await page.click('[data-action="addCardio"]');
  assert.equal(await page.locator('#cdMin').count(), 0);
  assert.equal(await page.locator('.cardio-row').count(), 1);
  assert.equal((await state(page)).cardio['2026-12-23'][0].min, 25);
  assert.deepEqual(page.crashes, []);
});

test('the muscle plan is one bar per group and one button, whatever was stored before', async () => {
  const page = await app.open({ ...PHONE, edit: () => { RushFit.state.plugs.muscleVolume = true; RushFit.state.ui.capMode = 'off'; } });
  await show(page, 'week');
  const card = page.locator('.card.cap');
  assert.equal(await card.locator('.cap-row').count(), 8);
  assert.equal(await card.locator('button').count(), 1);
  assert.ok(await height(page, '.card.cap') < 400);
  await page.click('[data-action="fillVolume"]');
  assert.equal(await card.locator('.cap-bar i.low').count(), 0);
  assert.equal(await card.locator('button').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('installed plugins are folded and stay open while switching', async () => {
  const page = await app.open(PHONE);
  await show(page, 'plugins');
  assert.equal(await page.locator('.plug').count(), 0);
  await page.click('[data-action="plugsToggle"]');
  const rows = await page.locator('.plug').count();
  assert.ok(rows >= 7);
  await page.click('[data-action="togglePlug"][data-id="volTrend"]');
  assert.equal((await state(page)).plugs.volTrend, true);
  assert.equal(await page.locator('.plug').count(), rows);
  await page.click('[data-action="plugsToggle"]');
  assert.equal(await page.locator('.plug').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('daily portions keep the four amounts and fold the settings', async () => {
  const page = await app.open({ ...PHONE, edit: () => { RushFit.state.plugs.dailyPortion = true; } });
  await show(page, 'nutrition');
  const card = page.locator('.slot-dailyPortion .card');
  assert.equal(await card.locator('.port').count(), 4);
  assert.equal(await card.locator('select').count(), 0);
  assert.ok(await height(page, '.slot-dailyPortion .card') < 400);
  await page.click('[data-action="portToggle"]');
  assert.equal(await card.locator('select').count(), 5);
  /* 改一项后仍然展开，份量跟着变 */
  const amounts = () => card.locator('.port .v').allTextContents(), before = await amounts();
  await card.locator('[data-field="meals"]').selectOption('5');
  assert.equal(await card.locator('select').count(), 5);
  assert.notDeepEqual(await amounts(), before);
  await page.click('[data-action="portToggle"]');
  assert.equal(await card.locator('select').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('exercise cards show last time and the next weight, not the volume', async () => {
  const page = await app.open({ ...PHONE, edit: () => {
    const S = RushFit.state, sets = done => [1, 2, 3].map(() => ({ w: 62.5, r: 8, done }));
    S.plans['2026-12-21'] = { 2: { type: 'train', title: 'A', tag: '', exercises: [{ name: '杠铃深蹲', sets: 3, reps: '6-8', w: 62.5 }] } };
    S.logs['2026-12-20'] = { items: [{ name: '杠铃深蹲', sets: sets(true) }] };
    S.logs['2026-12-23'] = { items: [{ name: '杠铃深蹲', sets: sets(true) }] };
  } });
  await show(page, 'week');
  const card = page.locator('.ex-shell').first();
  assert.match(await card.locator('.ex-last').textContent(), /^上次 62\.5 kg × 8 \(12\/20\) ↑ 可试 \d/);
  assert.doesNotMatch(await card.textContent(), /容量|kg×次/);
  /* 全做完的动作是收起的，点开后改重量照常保存 */
  await card.locator('.ex-name').click();
  await card.locator('input[data-set]').first().fill('65');
  await card.locator('input[data-set]').first().blur();
  assert.equal((await state(page)).logs['2026-12-23'].items[0].sets[0].w, 65);
  assert.deepEqual(page.crashes, []);
});

test('on phones an icon in the date row opens the month and one next to it saves the week', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  const row = () => page.locator('.date-bar').evaluate(bar => [...bar.children].map(x => [x.dataset.action || 'date', Math.round(x.getBoundingClientRect().top)]));
  const items = await row();
  assert.deepEqual(items.map(x => x[0]), ['weekMove', 'calMode', 'date', 'toggleSetup', 'weekMove']);
  assert.equal(new Set(items.map(x => x[1])).size, 1);
  assert.equal(await page.locator('#view .cal-toggle,#btnSetup').count(), 0);
  assert.equal((await page.locator('.date-now .phone-only').textContent()), '12 月 21–27 日');
  /* 翻到一月再开月历：显示一月，点某天回到那一周 */
  await page.click('[data-action="weekMove"][data-n="1"]');
  assert.equal((await page.locator('.date-now .phone-only').textContent()), '12/28 – 1/3');
  await page.click('[data-action="weekMove"][data-n="1"]');
  await page.click('[data-action="calMode"]');
  assert.match(await page.locator('.date-now').textContent(), /2027 年 1 月/);
  await page.click('[data-action="calMode"]');
  assert.equal((await page.locator('.date-now .phone-only').textContent()), '1 月 4–10 日');
  await page.click('.date-now');
  assert.equal((await page.locator('.date-now .phone-only').textContent()), '12 月 21–27 日');
  await page.click('.save-week');
  await page.locator('[data-action="saveTplWeek"]').click();
  assert.equal((await state(page)).templates.length, 1);
  assert.equal(await page.locator('.sheet').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('computers use the same calendar and save icons', async () => {
  const page = await app.open({ time: PHONE.time, viewport: { width: 1280, height: 900 } });
  await show(page, 'week');
  assert.equal(await page.locator('#view .cal-toggle,#btnSetup').count(), 0);
  assert.match(await page.locator('.date-now').innerText(), /12 月 21 日 – 12 月 27 日/);
  await page.click('[data-action="calMode"]');
  assert.equal(await page.locator('.cal-month').count(), 1);
  assert.equal(await page.locator('[data-action="calMode"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.save-week').isDisabled(), true);
  await page.click('[data-action="calMode"]');
  assert.equal(await page.locator('.cal-month').count(), 0);
  await page.click('.save-week');
  await page.click('[data-action="saveTplWeek"]');
  assert.equal((await state(page)).templates.length, 1);
  assert.equal(await page.locator('.sheet').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('quick edit is closed after reopening the app or closing it', async () => {
  const page = await app.open({ ...PHONE, edit: () => { RushFit.state.ui.setup = true; } });   /* 旧版把展开状态存了下来 */
  await show(page, 'week');
  const saveButton = page.locator('[data-action="saveTplWeek"]');
  assert.equal(await saveButton.count(), 0);
  await page.click('.save-week');
  assert.equal(await saveButton.count(), 1);
  await page.click('.sheet .btn.icon');
  assert.equal(await saveButton.count(), 0);
  await page.click('.save-week');
  await page.evaluate(() => RushFit.save());
  await page.reload();
  await page.click('.nav-item[data-view="week"]');
  assert.equal(await page.locator('.save-week').count(), 1);
  assert.equal(await saveButton.count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('logging cardio on a phone moves the card to the top, clear of the keyboard', async () => {
  for (const view of ['today', 'week']) {
    const page = await app.open({ time: '2026-12-25T10:00:00+08:00', viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true });
    await show(page, view);
    await page.click('[data-action="cardioToggle"]');
    const place = () => page.evaluate(() => {
      const box = document.querySelector('.cardio-box'), card = () => box.closest('section.card') || box;
      return [card().getBoundingClientRect().top - document.querySelector('.topbar').getBoundingClientRect().bottom, document.querySelector('#cdMin')?.getBoundingClientRect().bottom];
    });
    const [gap, minutes] = await place();
    assert.ok(Math.abs(gap - 12) < 1.5, `${view}: ${gap}`);
    assert.ok(minutes < 380, 'the minutes field is in the upper half');
    await page.fill('#cdMin', '25');
    await page.click('[data-action="addCardio"]');
    assert.ok(Math.abs((await place())[0] - 12) < 1.5, 'nothing jumps after saving');
    await page.click('[data-action="cardioToggle"]');
    await page.click('[data-action="cardioToggle"]');
    assert.ok(Math.abs((await place())[0] - 12) < 1.5, 'nothing jumps after closing');
    await show(page, 'nutrition');
    assert.equal(await page.evaluate(() => document.getElementById('view').style.minHeight), '');
    assert.deepEqual(page.crashes, []);
  }
});
