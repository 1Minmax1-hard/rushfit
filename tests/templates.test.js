'use strict';
/* 套用模板是覆盖：打开过的日子也按模板的组数来，重复套用不会越加越多。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const PHONE = { time: '2026-12-23T10:00:00+08:00', isMobile: true, hasTouch: true };
const SAT = '2026-12-26';
const template = sets => ({ name: '我的模板', desc: '', months: 3, weeks: [[
  { idx: 5, title: '上肢 A', tag: '', exercises: ['上斜杠铃卧推', '胸托划船', '器械卷腹', '腿屈伸'].map(name => ({ name, sets, reps: '8-12', w: 20 })) },
]] });
const card = page => page.locator('.day-card').nth(5);
const total = async page => Number((await card(page).textContent()).match(/\d+\/(\d+)/)[1]);
const apply = async (page, i) => {
  await show(page, 'templates');
  await page.evaluate(i => { const b = document.createElement('button'); b.dataset.action = 'applySavedWeeks'; b.dataset.i = i; b.dataset.n = 4; document.body.append(b); b.click(); b.remove(); }, i);
  await show(page, 'week');
};
const setUp = async page => {
  await page.evaluate(list => { RushFit.state.templates = list; RushFit.save(); RushFit.render(); }, [template(5), template(3)]);
};

test('applying a template again replaces the sets instead of keeping the old ones', async () => {
  const page = await app.open(PHONE);
  await setUp(page);
  await apply(page, 0);
  await card(page).click();
  assert.equal(await total(page), 20);
  await page.click('[data-action="pickEx"]');
  await page.click('#pickResults .book-row:not(:disabled) >> nth=0');
  assert.equal(await total(page), 23, 'an exercise added by hand');
  await apply(page, 1);
  assert.equal(await total(page), 12);
  await card(page).click();
  assert.equal(await total(page), 12, 'the same after opening the day');
  assert.equal(await page.locator('.ex-shell').count(), 4);
  await apply(page, 1);
  assert.equal(await total(page), 12);
  await page.reload();
  await show(page, 'week');
  assert.equal(await total(page), 12);
  assert.deepEqual(page.crashes, []);
});

test('days that already went wrong are corrected, sets added by hand stay', async () => {
  const page = await app.open(PHONE);
  await setUp(page);
  await apply(page, 1);
  await card(page).click();
  await page.click('.ex:not(.shut) [data-action="addSet"]');
  assert.equal(await total(page), 13);
  await page.reload();
  await show(page, 'week');
  assert.equal(await total(page), 13);
  /* 旧版本留下的：课表 3 组，清单里还是以前的 6 组 */
  await page.evaluate(day => {
    const log = RushFit.state.logs[day];
    log.items.forEach(it => { it.sets = Array.from({ length: 6 }, () => ({ w: 22.5, r: 10, done: false })); it.auto = false; });
    RushFit.save();
  }, SAT);
  await page.reload();
  await show(page, 'week');
  assert.equal(await total(page), 13);
  assert.equal((await state(page)).logs[SAT].items[1].sets[0].w, 22.5, 'typed weights stay');
  assert.deepEqual(page.crashes, []);
});

test('completed sets survive a new template', async () => {
  const page = await app.open(PHONE);
  await setUp(page);
  await show(page, 'week');
  await page.click('.ex:not(.shut) .tick >> nth=0');
  const name = await page.locator('.ex-name').first().evaluate(x => x.firstChild.textContent);
  await apply(page, 1);
  const items = (await state(page)).logs['2026-12-23'].items;
  assert.deepEqual(items.map(x => x.name), [name]);
  assert.equal(items[0].sets.filter(s => s.done).length, 1);
  assert.deepEqual(page.crashes, []);
});

test('body weight keeps two decimals', async () => {
  const page = await app.open(PHONE);
  await page.fill('#wInput', '72.46');
  await page.click('[data-action="logWeight"]');
  assert.equal((await state(page)).weights['2026-12-23'], 72.46);
  assert.equal(await page.inputValue('#wInput'), '72.46');
  await show(page, 'trends');
  assert.match(await page.textContent('.weight-history'), /72\.46 kg/);
  await show(page, 'body');
  assert.match(await page.textContent('#view'), /最近记录 12\/23 72\.46 kg/);
  assert.deepEqual(page.crashes, []);
});

test('the photo credit is only at the bottom of the exercise library', async () => {
  const page = await app.open(PHONE);
  await show(page, 'book');
  assert.equal(await page.locator('.book-card > :last-child').textContent().then(x => x.includes('Free Exercise DB')), true);
  await page.click('.book-row >> nth=0');
  assert.ok(!(await page.textContent('#bookDialog')).includes('Free Exercise DB'));
  assert.deepEqual(page.crashes, []);
});
