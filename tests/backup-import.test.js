'use strict';
/* 问题 3：备份里的任何文字都不能在导入后变成可执行的页面内容。 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const ATTACK = `"'><img src=x onerror="window.attacked=true">`;
const VIEWS = ['today', 'week', 'nutrition', 'body', 'templates', 'plugins', 'trends', 'heat', 'book', 'wellness'];

async function importBackup(page, backup) {
  await page.evaluate(() => { window.attacked = false; RushFit.state.ui.view = 'plugins'; RushFit.render(); });
  await page.setInputFiles('#importFile', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await page.click('#confirmDialog [data-confirm="yes"]');
  await page.waitForSelector('#confirmDialog', { state: 'detached' });
}

/* 画出每个页面、两种语言，以及编辑面板，返回注入成功的位置。 */
function injectedViews(page) {
  return page.evaluate(async views => {
    const found = [], s = RushFit.state, day = Object.keys(s.logs).sort().pop();
    for (const lang of ['zh', 'en']) for (const view of views) for (const editing of [false, true]) {
      Object.assign(s, { lang });
      Object.assign(s.ui, { view, weekOffset: 0, chipEdit: editing, setup: editing, addFood: editing, editFoodId: editing && s.customFoods[0].id, replaceFor: editing && view === 'week' ? { date: day, ex: 0 } : null });
      RushFit.render();
      if (document.querySelector('img[src="x"]')) found.push(`${lang}/${view}`);
    }
    await new Promise(resolve => setTimeout(resolve, 100));
    return { found, attacked: window.attacked };
  }, VIEWS);
}

test('text and ids in a backup never run as code', async () => {
  const page = await app.open();
  const backup = await page.evaluate(attack => {
    const s = JSON.parse(JSON.stringify(RushFit.state)), now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const food = (id, variant) => ({ id, group: attack + 'g', variant, name: attack, desc: attack, src: attack, note: attack, cat: 'protein', custom: true, p: 20, f: 5, c: 5, kcal: 150, max: 500 });
    s.customFoods = [food(attack + '1', attack), food(attack + '2', attack + 'b')];
    s.foodOrder.unshift(attack + 'g');
    s.foodsOn = [attack + 'g'];
    s.foodEdits = { chicken_raw: { name: attack, p: 20, f: 1, c: 0, kcal: 110 } };
    s.bal[day] = { g: { [attack + '1']: 100 }, locked: { [attack + '1']: true }, solved: true };
    s.profile.muscleProtein = attack;
    s.ui.meat = s.ui.carb = s.ui.qfFood = attack + 'g';
    s.logs[day] = { items: [{ name: attack, measure: 'external', manual: true, sets: [{ w: 50, r: 8, done: true }] }] };
    s.templates = [{ name: attack, desc: attack, splitLabel: attack, months: 3, created: day, weeks: [[{ idx: 0, title: attack, tag: attack, exercises: [{ name: attack, sets: 3, reps: attack, w: 1 }] }]] }];
    s.nutritionLedger = { [day]: [{ id: attack, kind: 'food', fid: attack, name: attack, g: 100, ts: 1, p: 1, f: 1, c: 1, sugar: 0, fiber: 0, sodium: 0, kcal: 20, energySource: attack }] };
    s.trainingFeedback = { [day]: [{ minutes: 60, rpe: 7, feel: 4, note: attack, tags: [] }] };
    s.cardio = { [day]: [{ t: attack, min: 30, kcal: 100, source: 'manual' }] };
    s.methodId = attack;
    s.weekly.split = attack;
    Object.keys(s.plugs).forEach(key => { s.plugs[key] = true; });
    return s;
  }, ATTACK);
  await importBackup(page, backup);
  assert.equal(await page.evaluate(() => RushFit.state.customFoods.length), 2, 'backup was imported');
  assert.deepEqual(await injectedViews(page), { found: [], attacked: false });
  assert.deepEqual(page.crashes, []);
});

test('cancelling an import keeps current records', async () => {
  const page = await app.open({ edit: () => { RushFit.state.weights['2026-01-01'] = 71; } });
  const backup = await page.evaluate(() => Object.assign(JSON.parse(JSON.stringify(RushFit.state)), { weights: {} }));
  await page.evaluate(() => { RushFit.state.ui.view = 'plugins'; RushFit.render(); });
  await page.setInputFiles('#importFile', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await page.click('#confirmDialog [data-confirm="no"]');
  assert.equal(await page.evaluate(() => RushFit.state.weights['2026-01-01']), 71);
});
