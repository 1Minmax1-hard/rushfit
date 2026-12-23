'use strict';
/* 测试公用：起一个本地服务器，用浏览器打开 index.html。
   依次尝试 Playwright 自带的 Chromium、系统 Chrome、Edge，Windows 上通常不用另外下载浏览器。 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

async function launch() {
  const errors = [];
  for (const options of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { return await chromium.launch(options); } catch (error) { errors.push(error.message.split('\n')[0]); }
  }
  throw new Error('No browser found. Install Chrome or Edge, or run: npx playwright install chromium\n' + errors.join('\n'));
}

function serve() {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(request.url.split('?')[0]).replace(/\/$/, '/index.html');
    const file = path.join(ROOT, name);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/* 每个测试文件启动一次；open() 每次都给一个存储全新的页面。 */
async function start() {
  const [browser, server] = await Promise.all([launch(), serve()]);
  const url = `http://localhost:${server.address().port}/`;
  return {
    async open({ time, edit, arg, ...options } = {}) {
      const context = await browser.newContext({ locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', viewport: { width: 390, height: 844 }, ...options });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.crashes = [];
      page.on('pageerror', error => page.crashes.push(error.message));
      if (time) await page.clock.install({ time: new Date(time) });
      await page.goto(url);
      await page.evaluate(() => {
        const state = RushFit.state;
        state.goalConfigured = true;
        state.nutritionProfileConfirmed = true;
        state.ui.guide = { v: 99, done: true };
        RushFit.save();
      });
      if (edit) await page.evaluate(edit, arg);
      await page.evaluate(() => RushFit.save());
      await page.reload();
      return page;
    },
    async stop() { await browser.close(); server.close(); }
  };
}

const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('rushfit.v1')));
const show = (page, view) => page.evaluate(name => { RushFit.state.ui.view = name; RushFit.render(); }, view);

module.exports = { start, state, show };
