'use strict';
/* 动作百科：按肌群分组、搜索、从讲解里加到今天。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const TODAY = '2026-12-23';
const PHONE = { time: `${TODAY}T10:00:00+08:00`, isMobile: true, hasTouch: true };
const visible = page => page.locator('#bookResults .book-row:visible');
const did = (page, name, w, r) => page.evaluate(([name, w, r]) => {
  RushFit.state.logs['2026-12-20'] = { items: [{ name, measure: 'external', auto: false, sets: [{ w, r, done: true }] }] };
  RushFit.save(); RushFit.render();
}, [name, w, r]);

test('exercises are grouped by muscle, the ones done before come first', async () => {
  const page = await app.open(PHONE);
  await did(page, '哑铃飞鸟', 12.5, 10);
  await show(page, 'book');
  assert.equal(await page.locator('.book-group').count(), 9);
  assert.equal(await page.locator('#bookResults .book-row').count(), 93);
  const chest = page.locator('.book-group').first(), rows = chest.locator('.book-row:visible');
  assert.equal(await rows.count(), 3);
  assert.match(await rows.first().textContent(), /哑铃飞鸟.*12\.5 kg × 10/);
  await page.waitForFunction(() => document.querySelector('.book-pic').naturalWidth > 0);
  /* 展开：标题不动，讲解关掉后仍展开 */
  const head = chest.locator('.book-head'), top = (await head.boundingBox()).y;
  await head.click();
  assert.equal((await head.boundingBox()).y, top);
  assert.ok(await rows.count() > 3);
  await page.evaluate(() => RushFit.render());
  assert.ok(await rows.count() > 3);
  await head.click();
  assert.equal(await rows.count(), 3);
  assert.deepEqual(page.crashes, []);
});

test('search takes several words in any order and common names', async () => {
  const page = await app.open(PHONE);
  await show(page, 'book');
  const find = async q => { await page.fill('#bookQuery', q); return (await visible(page).locator('span').evaluateAll(all => all.map(x => x.firstChild.textContent))); };
  for (const q of ['卧推 哑铃', '哑铃 卧推', '卧推哑铃']) assert.deepEqual((await find(q)).sort(), ['上斜哑铃卧推', '哑铃卧推'], q);
  assert.ok((await find('练腿')).includes('杠铃深蹲'));
  for (const other of ['杠铃卧推', '悬垂举腿']) assert.ok(!(await find('练腿')).includes(other));
  assert.deepEqual(await find('蝴蝶机'), ['夹胸']);
  assert.deepEqual(await find('rdl'), ['罗马尼亚硬拉', '哑铃罗马尼亚硬拉']);
  assert.ok((await find('bench')).length >= 4);
  assert.deepEqual(await find('xyz'), []);
  assert.equal((await find('')).length, 9 * 3 - 2);
  /* 添加动作时用同一套搜索 */
  await show(page, 'week');
  await page.click('[data-action="pickEx"]');
  await page.fill('#pickQuery', '卧推 哑铃');
  assert.equal(await page.locator('#pickResults .book-row').count(), 2);
  assert.deepEqual(page.crashes, []);
});

test('an exercise goes to today from its details, and can be undone', async () => {
  const page = await app.open(PHONE);
  await did(page, '哑铃飞鸟', 12.5, 10);
  const names = async () => {
    await show(page, 'week');
    const all = await page.locator('.ex-name').evaluateAll(list => list.map(x => x.firstChild.textContent));
    await show(page, 'book');
    return all;
  };
  const before = await names();
  await page.click('.book-row:has-text("哑铃飞鸟")');
  assert.match(await page.textContent('#bookDialog footer'), /12\.5 kg × 10.*加到今天/);
  await page.click('[data-action="bookAdd"]');
  assert.equal(await page.locator('#bookDialog[open]').count(), 0);
  assert.deepEqual(await names(), [...before, '哑铃飞鸟']);
  await page.click('.book-row:has-text("哑铃飞鸟")');
  assert.ok(await page.locator('[data-action="bookAdd"]').isDisabled());
  await page.click('[data-action="bookClose"]');
  await page.click('#toast button');
  assert.deepEqual(await names(), before);
  assert.deepEqual(page.crashes, []);
});

test('adding on a rest day turns it into a workout day', async () => {
  const page = await app.open({ ...PHONE, time: '2026-12-24T10:00:00+08:00' });
  const day = () => page.evaluate(() => { const p = RushFit.state.plans; return JSON.stringify(p['2026-12-21'] && p['2026-12-21'][3]) || null; });
  await page.evaluate(() => { (RushFit.state.plans['2026-12-21'] ||= {})[3] = { type: 'rest' }; RushFit.save(); RushFit.render(); });
  const was = await day();
  await show(page, 'book');
  await visible(page).first().click();
  await page.click('[data-action="bookAdd"]');
  assert.equal(JSON.parse(await day()).type, 'train');
  assert.equal((await state(page)).logs['2026-12-24'].items.length, 1);
  await page.click('#toast button');
  assert.equal(await day(), was);
  assert.deepEqual(page.crashes, []);
});

test('all four steps of an exercise fit on the first screen', async () => {
  const page = await app.open({ ...PHONE, viewport: { width: 390, height: 844 } });
  await show(page, 'book');
  await visible(page).first().click();
  assert.equal(await page.locator('.bs-item').count(), 4);
  const last = await page.locator('.bs-item').last().boundingBox(), foot = await page.locator('#bookDialog footer').boundingBox();
  assert.ok(last.y + last.height <= foot.y);
  assert.deepEqual(page.crashes, []);
});

test('every exercise has a photo, four steps, a muscle group and an English name', async () => {
  const page = await app.open(PHONE);
  await page.evaluate(() => { RushFit.state.lang = 'en'; RushFit.save(); RushFit.render(); });
  await show(page, 'book');
  const bad = await page.evaluate(async () => {
    const bad = [], box = document.querySelector('#bookDialog');
    for (const row of [...document.querySelectorAll('.book-row')]) {
      row.click();
      const name = box.querySelector('h3').textContent, img = box.querySelector('img');
      await img?.decode().catch(() => {});
      const text = [...box.querySelectorAll('h3,.bs-item,.book-var,.book-alts,footer')].map(x => x.textContent).join(' ');
      if (!img?.naturalWidth || box.querySelectorAll('.bs-item').length !== 4 || !box.querySelector('.book-alts button') && !['Farmer carry', 'Band external rotation', 'Seated hip adduction'].includes(name) || /[\u4e00-\u9fff]/.test(text)) bad.push(name);
      box.close();
    }
    return bad;
  });
  assert.deepEqual(bad, []);
  /* 加进计划后英文界面也显示英文名 */
  await page.fill('#bookQuery', 'reverse lunge');
  await page.click('.book-row');
  await page.click('[data-action="bookAdd"]');
  await show(page, 'week');
  assert.ok((await page.locator('.ex-name').allTextContents()).some(x => x.includes('Reverse lunge')));
  assert.deepEqual(page.crashes, []);
});

test('searching a triceps word lists only triceps exercises', async () => {
  const page = await app.open(PHONE);
  await show(page, 'book');
  for (const q of ['三头', '三头肌', '练三头']) {
    await page.fill('#bookQuery', q);
    const names = await page.locator('.book-row span').allTextContents();
    assert.equal(names.length, 12, q);
    assert.ok(!names.some(n => n.includes('弯举')), q);
  }
  await page.fill('#bookQuery', '龙门架');
  assert.ok((await page.locator('.book-row span').allTextContents()).some(n => n.startsWith('龙门架夹胸')));
  assert.deepEqual(page.crashes, []);
});
