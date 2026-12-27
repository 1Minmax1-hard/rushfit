'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { start, show, state } = require('./app');

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const phone = { time: '2026-12-27T15:00:00+08:00', isMobile: true, hasTouch: true };
const launch = '[data-action="aiReport"]';
const text = page => page.inputValue('#reportText');

test('export respects scope, completed sets, local dates and note privacy', async () => {
  const page = await app.open({ ...phone, edit: () => {
    const s = RushFit.state, day = '2026-12-26';
    s.logs[day] = { items: [
      { name: '杠铃卧推', measure: 'external', sets: [{ w: 60, r: 10, done: true }, { w: 80, r: 5, done: true }, { w: 777, r: 1, done: false }] },
      { name: '平板支撑', measure: 'timed', sets: [{ r: 45, done: true }] }
    ] };
    s.weights = { '2026-12-12': 91.25, '2026-12-26': 72.35 };
    s.trainingFeedback[day] = [{ minutes: 50, rpe: 7, tags: [1], note: 'private-note' }];
    s.wellness[day] = { sleep: 430, sore: 0, fatigue: 2, spots: [] };
    s.nutritionLedger[day] = [{ kind: 'food', id: 'a', name: 'meal-sample', g: 150, p: 32, c: 0, f: 4, kcal: 164, sodium: 75, sugar: 0, fiber: 0 }];
  } });
  await show(page, 'plugins');
  const before = await state(page);
  await page.click(launch);
  const report = await text(page);
  for (const value of ['2026-12-14', '2026-12-27', '66.67 kg', '1000 kg', '45 s', '350 AU', '7h 10m', '164 kcal (n=1)', 'meal-sample 150 g', '72.35 kg']) {
    assert.ok(report.includes(value), value);
  }
  assert.doesNotMatch(report, /777 kg|private-note|91\.25 kg|未来 7 天计划/);
  await page.check('#report-notes');
  await page.check('#report-next');
  assert.match(await text(page), /private-note[\s\S]+未来 7 天计划/);
  for (const key of ['training', 'food', 'recovery']) await page.uncheck('#report-' + key);
  assert.doesNotMatch(await text(page), /private-note|350 AU|杠铃|meal-sample|睡眠|未来 7 天计划/);
  await page.fill('#reportContext', 'Limited time next week');
  const selected = await text(page);
  assert.match(selected, /Limited time next week/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-report="download"]')]);
  assert.equal(file.suggestedFilename(), 'RushFit-2026-12-14_2026-12-27.txt');
  assert.equal(await fs.readFile(await file.path(), 'utf8'), selected);
  await page.uncheck('#report-weight');
  assert.equal(await text(page), '');
  assert.equal(await page.isDisabled('[data-report="copy"]'), true);
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(page), before);
  assert.deepEqual(page.crashes, []);
});

test('custom ranges, check-in times and export actions fit a narrow phone', async () => {
  const page = await app.open({ ...phone, viewport: { width: 320, height: 640 } });
  await show(page, 'today');
  await page.click('[data-op="daily"]');
  await page.click('.sleep-clocks summary');
  await page.fill('#wBedtime', '00:05');
  await page.fill('#wWakeTime', '08:30');
  await page.click('#wellDialog [data-local="save"]');
  await page.reload();
  await show(page, 'trends');
  await page.click(launch);
  await page.click('[data-period="0"]');
  await page.fill('#reportFrom', '2026-12-27');
  await page.fill('#reportTo', '2026-12-26');
  await page.locator('#reportTo').blur();
  assert.equal(await page.isDisabled('[data-report="download"]'), true);
  await page.fill('#reportTo', '2026-12-27');
  await page.locator('#reportTo').blur();
  assert.match(await text(page), /入睡 00:05 · 起床 08:30/);
  assert.doesNotMatch(await text(page), /8h 25m/);
  assert.ok(await page.evaluate(() => ['#aiReportDialog', '.report-main', '#aiReportDialog footer'].every(css => {
    const e = document.querySelector(css);
    return e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().bottom <= innerHeight + 1;
  })));
  assert.deepEqual(page.crashes, []);
});
