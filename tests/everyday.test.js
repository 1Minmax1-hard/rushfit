'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, state, show } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const TODAY = '2026-12-23';
const PHONE = { time: `${TODAY}T10:00:00+08:00`, isMobile: true, hasTouch: true };
const entries = async (page, day = TODAY) => ((await state(page)).nutritionLedger[day] || []).map(e => [e.fid, e.g]);
const eat = async (page, name, grams) => {
  await page.fill('#qfGram', String(grams));
  await page.click('#qfSel');
  await page.fill('#pickQuery', name);
  await page.click('[data-action="foodPicked"] >> nth=0');
  await page.click('[data-action="quickAdd"]');
};

test('usual foods are added with one tap, most often eaten first, with the last grams', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  assert.equal(await page.locator('.quick-foods').count(), 0, 'nothing to offer yet');
  await eat(page, '米饭', 200);
  await eat(page, '米饭', 250);
  await eat(page, '鸡蛋', 100);
  await page.reload();
  await show(page, 'nutrition');
  const buttons = page.locator('.quick-foods .btn');
  assert.deepEqual(await buttons.locator('.num').allTextContents(), ['+ 250 g', '+ 100 g']);
  await buttons.nth(1).scrollIntoViewIfNeeded();
  const names = await buttons.allTextContents(), top = (await buttons.nth(1).boundingBox()).y;
  await buttons.nth(1).click();
  await buttons.nth(1).click();
  assert.deepEqual((await entries(page)).slice(2).map(e => e[1]), [100, 100, 100]);
  assert.deepEqual(await buttons.allTextContents(), names, 'buttons keep their order');
  assert.ok(Math.abs((await buttons.nth(1).boundingBox()).y - top) < 2, 'and their place');
  await page.click('#toast button');
  assert.equal((await entries(page)).length, 4);
  assert.deepEqual(page.crashes, []);
});

test('foods can be pinned to the quick log', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  await eat(page, '米饭', 200);
  await page.click('[data-action="pinFoods"]');
  await page.fill('#pickQuery', '香蕉');
  await page.click('[data-action="pinFood"] >> nth=0');
  assert.equal(await page.locator('[data-action="pinFood"]').first().getAttribute('aria-pressed'), 'true');
  await page.click('.sheet .btn.icon');
  const buttons = page.locator('.quick-foods .btn');
  assert.equal(await buttons.count(), 2);
  assert.match(await buttons.nth(0).textContent(), /香蕉.*\+ 100 g/);
  assert.equal(await buttons.nth(0).locator('.pin').count(), 1);
  assert.equal(await buttons.nth(1).locator('.pin').count(), 0);
  /* 最多固定 6 样；重开后还在；可以取消 */
  await page.click('[data-action="pinFoods"]');
  for (let i = 0; i < 9; i++) await page.locator('[data-action="pinFood"][aria-pressed="false"]').first().click();
  assert.equal((await state(page)).quickPins.length, 6);
  assert.match(await page.textContent('#pinCount'), /6\/6/);
  await page.reload();
  await show(page, 'nutrition');
  assert.equal(await buttons.count(), 6);
  await page.click('[data-action="pinFoods"]');
  assert.equal(await page.locator('[data-action="pinFood"]').first().getAttribute('aria-pressed'), 'true', 'pinned ones first');
  for (let i = 0; i < 6; i++) await page.locator('[data-action="pinFood"][aria-pressed="true"]').first().click();
  await page.click('.sheet .btn.icon');
  assert.equal(await buttons.count(), 1);
  assert.deepEqual(page.crashes, []);
});

const press = async (page, button, ms) => {
  await button.scrollIntoViewIfNeeded();
  const b = await button.boundingBox();
  await page.mouse.move(b.x + 30, b.y + 30);
  await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up();
  await page.waitForTimeout(100);
};

test('holding a quick food sets its grams, and later entries keep them', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  await eat(page, '米饭', 200);
  const button = page.locator('.quick-foods .btn').first(), grams = () => button.locator('.num').textContent();
  await page.fill('#qfGram', '333');
  await press(page, button, 600);
  assert.equal((await entries(page)).length, 1, 'holding logs nothing');
  assert.equal(await page.inputValue('#quickGram'), '200');
  await page.click('[data-action="quickGramStep"][data-dir="1"]');
  assert.equal(await page.inputValue('#quickGram'), '210');
  for (const bad of ['', '0', '501']){ await page.fill('#quickGram', bad); await page.click('[data-action="quickGramSave"]'); assert.equal(await page.locator('#quickGram').count(), 1); }
  await page.fill('#quickGram', '180');
  await page.press('#quickGram', 'Enter');
  assert.equal(await grams(), '+ 180 g');
  assert.equal(await page.inputValue('#qfGram'), '333', 'what was typed below stays');
  await button.click();
  assert.equal(await page.inputValue('#qfGram'), '333');
  assert.deepEqual((await entries(page)).map(e => e[1]), [200, 180]);
  await eat(page, '米饭', 260);
  await page.reload();
  await show(page, 'nutrition');
  assert.equal(await grams(), '+ 180 g', 'an entry with other grams changes nothing');
  await button.click({ button: 'right' });
  await page.click('[data-action="quickGramAuto"]');
  assert.equal(await grams(), '+ 260 g');
  assert.deepEqual(page.crashes, []);
});

test('one entry holds 500 g at most, wherever it is typed', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  await page.fill('#qfGram', '501');
  await page.click('[data-action="quickAdd"]');
  assert.equal((await entries(page)).length, 0);
  await page.fill('#qfGram', '500');
  await page.click('[data-action="quickAdd"]');
  assert.equal((await entries(page)).length, 1);
  await page.click('[data-action="ledgerEdit"]');
  await page.fill('#ledgerEditGram', '600');
  await page.click('[data-action="ledgerSave"]');
  assert.equal((await entries(page))[0][1], 500);
  /* 旧版本记过更多的，快速记录最多只加 500 */
  await page.evaluate(() => { Object.values(RushFit.state.nutritionLedger).flat().forEach(e => { e.g = 700; }); RushFit.save(); RushFit.render(); });
  assert.equal(await page.locator('.quick-foods .num').first().textContent(), '+ 500 g');
  assert.deepEqual(page.crashes, []);
});

test('food is found by typing, and grams already entered are kept', async () => {
  const page = await app.open(PHONE);
  await show(page, 'nutrition');
  await page.fill('#qfGram', '180');
  await page.click('#qfSel');
  await page.waitForTimeout(400);   /* 面板滑入 */
  const all = await page.locator('#pickResults .book-row').count(), box = await page.locator('#pickQuery').boundingBox();
  assert.ok(all > 20);
  await page.fill('#pickQuery', '牛肉');
  const found = await page.locator('#pickResults .book-row').allTextContents();
  assert.ok(found.length && found.length < all && found.every(x => x.includes('牛肉')));
  assert.equal((await page.locator('#pickQuery').boundingBox()).y, box.y, 'the search box stays put');
  await page.fill('#pickQuery', '没有这种');
  assert.match(await page.locator('#pickResults').textContent(), /没有匹配的食物/);
  await page.fill('#pickQuery', '牛肉');
  await page.click('[data-action="foodPicked"] >> nth=0');
  assert.equal(await page.inputValue('#qfGram'), '180');
  assert.equal(await page.locator('.sheet').count(), 0);
  await page.click('[data-action="quickAdd"]');
  assert.deepEqual((await entries(page)).map(e => e[1]), [180]);
  assert.deepEqual(page.crashes, []);
});

const opened = page => page.locator('.ex').evaluateAll(all => all.flatMap((x, i) => x.classList.contains('shut') ? [] : [i]));

test('opening an exercise moves nothing above it', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  assert.deepEqual(await opened(page), [0]);
  assert.ok(await page.locator('.ex-shell').count() >= 5);
  const third = page.locator('.ex-shell').nth(2);
  await third.evaluate(x => window.scrollBy(0, x.getBoundingClientRect().top - 520));
  const tops = () => page.evaluate(() => [scrollY, ...[...document.querySelectorAll('.day-card,.start-session,.ex-shell')].map(x => Math.round(x.getBoundingClientRect().top)), document.querySelectorAll('.ex-name')[2].getBoundingClientRect().top]);
  const upTo = list => [...list.slice(0, 12), list.at(-1)], still = upTo(await tops());
  assert.equal(still.length, 13);
  await third.locator('.ex-name').click();
  /* 展开过程中和结束后，上面的一切和这一条的名称都在原处 */
  for (let i = 0; i < 6; i++) { assert.deepEqual(upTo(await tops()), still); await page.waitForTimeout(60); }
  assert.deepEqual(await opened(page), [0, 2], 'the one above stays open');
  assert.ok((await third.boundingBox()).height > 300);
  for (const tick of await third.locator('.tick').all()) await tick.click();
  assert.deepEqual(await opened(page), [0, 2]);
  assert.match(await third.locator('.ex-count').textContent(), /^(\d)\/\1$/);
  await third.locator('.ex-name').click();
  assert.deepEqual(await opened(page), [0]);
  assert.equal(await third.locator('.ex-body').evaluate(x => x.inert), true);
  await page.locator('.ex-namewrap').first().press('Enter');
  assert.deepEqual(await opened(page), []);
  assert.deepEqual(page.crashes, []);
});

test('reopening the app opens the first unfinished exercise', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  for (const tick of await page.locator('.ex:not(.shut) .tick').all()) await tick.click();
  await page.reload();
  await show(page, 'week');
  assert.deepEqual(await opened(page), [1]);
});

test('an exercise is found by typing and opens once added', async () => {
  const page = await app.open(PHONE);
  await show(page, 'week');
  const count = await page.locator('.ex-shell').count();
  await page.click('[data-action="pickEx"]');
  await page.fill('#pickQuery', '弯举');
  const found = page.locator('#pickResults .book-row:not(:disabled)');
  assert.ok((await found.allTextContents()).every(x => x.includes('弯举')));
  const name = await found.first().locator('span').textContent();
  await found.first().click();
  assert.equal(await page.locator('.sheet').count(), 0);
  assert.equal(await page.locator('.ex-shell').count(), count + 1);
  assert.equal(await page.locator('.ex:not(.shut) .ex-name').last().evaluate(x => x.firstChild.textContent), name);
  await page.click('[data-action="pickEx"]');
  await page.fill('#pickQuery', name);
  assert.ok(await page.locator(`#pickResults .book-row:has-text("${name}")`).last().isDisabled(), 'already in the list');
  /* 仍可按肌群筛选；Esc 关闭 */
  await page.fill('#pickQuery', '');
  const all = await page.locator('#pickResults .book-row').count();
  await page.selectOption('#addMuscle0', { index: 1 });
  assert.ok(await page.locator('#pickResults .book-row').count() < all);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.sheet').count(), 0);
  assert.deepEqual(page.crashes, []);
});

test('weight is logged on Today', async () => {
  const page = await app.open({ ...PHONE, edit: () => { RushFit.state.weights = { '2026-12-20': 74.4 }; } });
  assert.match(await page.locator('.weigh small').textContent(), /上次 74\.4 · 12\/20/);
  await page.fill('#wInput', '74.1');
  await page.click('[data-action="logWeight"]');
  assert.equal((await state(page)).weights[TODAY], 74.1);
  assert.equal(await page.inputValue('#wInput'), '74.1');
  assert.equal(await page.locator('[data-action="logWeight"]').textContent(), '更新');
  assert.deepEqual(page.crashes, []);
});
