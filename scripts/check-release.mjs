// Production-package regression checks. Every request is local or mocked; no real login/payment writes.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const liveRoot = process.env.LIVE_THEME_DIR || '/opt/xboard/storage/theme/Xboard';
if (existsSync(liveRoot)) {
  const metadata = existsSync(path.join(liveRoot, 'release.json'))
    ? path.join(liveRoot, 'release.json') : new URL('../tests/live-theme-baseline.json', import.meta.url);
  const { files } = JSON.parse(readFileSync(metadata, 'utf8'));
  assert(files && Object.hasOwn(files, 'dashboard.blade.php'), 'live release metadata must include its template');
  for (const [relative, expected] of Object.entries(files)) {
    const file = path.resolve(liveRoot, relative);
    assert(file.startsWith(path.resolve(liveRoot) + path.sep), 'invalid live metadata path');
    assert(existsSync(file), 'live file missing: ' + relative);
    const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
    assert.equal(actual, expected, '线上文件已变化，先核对并合回源码：' + relative);
  }
  console.log('PASS: live theme integrity (' + Object.keys(files).length + ' files)');
} else {
  assert(!process.env.LIVE_THEME_DIR, 'configured live theme directory does not exist');
  console.log('Live theme not mounted here; browser/package checks still required. Verify live integrity on the deployment host.');
}
if (process.argv[2] === '--live-only') process.exit(0);
const output = path.resolve(process.argv[2] || 'dist');
assert(!readdirSync(path.join(output, 'static')).some(file => /^(?:vi-VN|zh-TW|ja-JP|ko-KR|ru-RU|fa-IR)-/.test(file)),
  'release must only contain Chinese and English locale chunks');
const html = readFileSync(path.join(output, 'dashboard.blade.php'), 'utf8')
  .replace(/@json\(\$title\)/g, JSON.stringify('ZINC regression'))
  .replace(/\{\{\$title\}\}/g, 'ZINC regression');
let chromium;
try { ({ chromium } = require('playwright-core')); }
catch { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || '/usr/lib/node_modules/openclaw/node_modules/playwright-core')); }
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/root/.cache/puppeteer/chrome/linux-154.0.8037.57/chrome-linux64/chrome',
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const origin = 'https://theme.test/';
const subscriptionHosts = ['net.zinc.run', 'sub.zinc.run', 'sub.zinc-zinc.com', 'sub.zinc.mom', 'sub.zinc-zinc.tech', 'sub.zinc.hidns.cc'];
const subscriptionUrls = subscriptionHosts.map((host, index) => 'https://' + host + '/s/mock-token?flag=' + (index === 3 ? 'singbox' : 'clash'));
const now = Math.floor(Date.now() / 1000);
const plan = { id: 1, name: 'Test plan', transfer_enable: 100, capacity_limit: null, content: JSON.stringify([{ feature: '📦 每月 1000 GB 流量', support: true }, { feature: '📱 支持 10 台设备同时在线', support: true }, { feature: '⭐ 包含CN2 GIA、AS9929、CMIN2三网优化线路', support: true }]),
  month_price: 1000, quarter_price: 2500, half_year_price: null, year_price: null,
  two_year_price: null, three_year_price: null, onetime_price: null };
const nodes = ['US 美国S12', 'US 美国S16', 'HK 香港S1'].map((name, index) => ({
  id: index + 1, name, plan_ids: [[1], [1, 908], [908]][index], type: 'hysteria', rate: 10, online: index, is_online: index === 0 ? 1 : 0, ...(index === 2 ? { traffic_status: 'exhausted' } : {}), tags: [], machine_id: index + 1
}));
const machine = { machine: { id: 1, name: 'Test server', is_active: true, last_seen_at: now,
  traffic_quota: { used_bytes: 1024, limit_bytes: 4096, next_reset_date: '2028-02-29' },
  load_status: { cpu: 20, mem: { used: 1, total: 4 }, disk: { used: 1, total: 8 } } },
  history: [now - 60, now].map(recorded_at => ({ recorded_at, cpu: 20, mem_used: 1, mem_total: 4,
    disk_used: 1, disk_total: 8, net_in_speed: 100, net_out_speed: 50 })) };
const context = await browser.newContext({ locale: 'zh-CN', colorScheme: 'light', viewport: { width: 1440, height: 900 } });
const requests = [], errors = [], unexpected = [];
let languageRegression = false;
let machineAccess = true;
let loginAttempts = 0, verificationAttempts = 0;
let googleEnabled = false, googleBound = false, googleStarts = 0;
let googleSignup = false, googleCompleted = 0, googleLink = false;
let loginConfigGate, googleStatusGate;
let loginCaptchaRequired, registerCaptchaRequired, resetCaptchaRequired;
let shopCurrencyGate, orderCurrencyGate, skeletonGate, nodeChunk;
let cancelAttempts = 0, checkoutCancelled = false;
let resetOrderScenario = false, resetOrderSubmissions = 0;
let emptyOrders = false;
const ticket = { id: 17, status: 0, level: 0, subject: 'Mobile reply test' };
const ticketMessages = [];
let orderCurrency = 'USD', invalidOrderCurrency = true, checkoutRefresh = false;
const holdCurrency = () => {
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  return { wait, release };
};
let chartAttempts = 0, failCharts = false, planVersion = 1, docVersion = 0, releaseEnglish, releaseCharts;
let dashboardVersion = 1, holdDashboard = false, releaseDashboard, failSubscribe = false, releaseStats;
const initialStats = new Promise(resolve => { releaseStats = resolve; });
let dashboardRefresh;
let sawChartRetry;
const chartRetryRequested = new Promise(resolve => { sawChartRetry = resolve; });
try {
  for (const { locale, stored, route, title, failure, retry, lang } of [
    { locale: 'zh-CN', stored: 'en-US', route: '/login', title: 'Loading sign-in page', failure: 'Unable to load the sign-in page', retry: 'Reload', lang: 'en-US' },
    { locale: 'en-GB', route: '/landing', title: 'Loading home page', failure: 'Unable to load the page', retry: 'Reload', lang: 'en-US' },
    { locale: 'en-US', stored: 'zh-TW', route: '/shop', title: '正在加载页面', failure: '页面加载失败', retry: '重新加载', lang: 'zh-CN' },
  ]) {
    const boot = await browser.newPage({ locale });
    try {
      if (stored) await boot.addInitScript(language => localStorage.setItem('language', language), stored);
      await boot.route('**/*', req => req.request().isNavigationRequest()
        ? req.fulfill({ contentType: 'text/html; charset=utf-8', body: html }) : req.abort());
      await boot.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
      await boot.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
      await boot.goto(origin + '#' + route);
      assert.equal(await boot.locator('html').getAttribute('lang'), lang);
      const spinner = boot.locator('.app-boot-spinner');
      const card = boot.locator('.app-boot-card');
      await boot.clock.fastForward(299);
      assert(await spinner.isHidden() && await card.isHidden());
      await boot.clock.fastForward(1);
      assert(await spinner.isVisible() && await card.isHidden());
      assert.equal(await boot.locator('#appBootState').getAttribute('aria-label'), title);
      assert.deepEqual(await spinner.evaluate(el => [el.offsetWidth, el.offsetHeight]), [28, 28]);
      assert.equal(await boot.locator('#app').innerHTML(), '');
      if (lang === 'en-US') assert(!/\p{Script=Han}/u.test(await boot.locator('#appBootState').innerText()));
      await boot.clock.fastForward(14699);
      assert(await spinner.isVisible() && await card.isHidden());
      await boot.clock.fastForward(1);
      assert(await spinner.isHidden() && await card.isVisible());
      assert.equal(await boot.locator('#appBootTitle').innerText(), failure);
      const button = boot.locator('.app-boot-retry');
      assert(await button.isVisible());
      assert.equal(await button.innerText(), retry);
      if (lang === 'en-US') assert(!/\p{Script=Han}/u.test(await boot.locator('#appBootState').innerText()));
    } finally {
      await boot.close();
    }
  }
  console.log('PASS: pre-Vue boot languages and timeout/reload copy');
  await context.addInitScript(() => {
    if (!localStorage.getItem('language')) localStorage.setItem('language', 'zh-CN');
    window.testNow = Date.now();
    Date.now = () => window.testNow;
    const setInterval = window.setInterval;
    const noticeTimers = new Map();
    window.setInterval = (callback, delay, ...args) => {
      const id = setInterval.call(window, callback, delay === 11000 ? 2147483647 : delay, ...args);
      if (delay === 11000) {
        noticeTimers.set(id, () => callback(...args));
        window.noticeRotationId = id;
      }
      return id;
    };
    for (const name of ['clearTimeout', 'clearInterval']) {
      const clear = window[name];
      window[name] = id => {
        noticeTimers.delete(id);
        return clear.call(window, id);
      };
    }
    window.noticeTimerCount = () => noticeTimers.size;
    window.tickNoticeRotation = (id = window.noticeRotationId) => noticeTimers.get(id)?.();
  });
  let failNextGuestPlans = false;
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    requests.push(url.href);
    if (subscriptionHosts.includes(url.hostname)) {
      assert.equal(url.pathname + url.search, '/api/v1/client/subscribe');
      assert.equal(request.method(), 'HEAD');
      return url.hostname === 'net.zinc.run' ? route.abort() : route.fulfill({ status: 204 });
    }
    if (url.hostname === 'challenges.cloudflare.com' && url.pathname === '/turnstile/v0/api.js') {
      return route.fulfill({ contentType: 'text/javascript', body: `
        const widgets = new Map();
        let nextWidget = 0;
        window.turnstile = {
          render(element, options) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.testCaptcha = options.language;
            button.dataset.size = options.size;
            button.textContent = 'Mock CAPTCHA';
            button.onclick = () => options.callback('regression-captcha');
            element.append(button);
            const id = 'mock-captcha-' + ++nextWidget;
            widgets.set(id, button);
            return id;
          },
          reset() {},
          remove(id) { widgets.get(id)?.remove(); widgets.delete(id); }
        };
        window[new URL(document.currentScript.src).searchParams.get('onload')]();
      ` });
    }
    if (url.pathname.startsWith('/api/v1/')) {
      const endpoint = url.pathname.slice('/api/v1'.length);
      if (skeletonGate?.match(url)) {
        const gate = skeletonGate;
        await gate.wait;
        if (gate.response) return route.fulfill({ json: { data: gate.response } });
      }
      let data;
      if (/^\/(?:user|passport)\/google\//.test(endpoint)) {
        const account = endpoint.startsWith('/user/');
        const action = endpoint.split('/').pop();
        if (account && action === 'status' && !request.headers().authorization) {
          return route.fulfill({ status: 403, json: { message: 'Not authenticated' } });
        }
        assert.equal(Boolean(request.headers().authorization), account);
        assert.equal(request.method(), action === 'status' ? 'GET' : 'POST');
        if (action === 'status') {
          if (!account) await googleStatusGate?.wait;
          data = { enabled: googleEnabled, bound: googleBound, eligible: true, signup: googleSignup };
        }
        else if (action === 'start') {
          if (account) assert.equal(request.postDataJSON().password, 'mock-password');
          else assert.equal(request.postDataJSON().allow_signup, googleSignup);
          googleStarts++;
          data = { url: 'https://accounts.google.com/mock?target=' + (account ? 'profile' : 'login') };
        } else if (action === 'finish') {
          if (account) googleBound = true;
          data = account ? true : googleLink ? { next: 'link', email: 'existing@example.test' } : googleSignup ? { next: 'signup', email: 'new@example.test', captcha: true } : { token: 'regression-only', auth_data: 'regression-only' };
        } else if (action === 'complete') {
          assert.deepEqual(request.postDataJSON(), { turnstile_token: 'regression-captcha' });
          googleCompleted++;
          data = { token: 'regression-only', auth_data: 'regression-only' };
        } else if (action === 'unlink') {
          assert.equal(request.postDataJSON().password, 'mock-password');
          googleBound = false;
          data = { current_session_revoked: false };
        } else assert.fail('Unexpected Google action');
        return route.fulfill({ json: { status: 'success', data } });
      }
      if (request.method() !== 'GET' && !['/guest/auth/login', '/passport/comm/sendEmailVerify', '/user/order/save', '/user/order/cancel', '/user/order/checkout', '/user/gift-card/redeem', '/user/ticket/reply'].includes(endpoint)) {
        unexpected.push(request.method() + ' ' + endpoint);
        return route.abort();
      }
      if (endpoint.endsWith('/plan/fetch')) {
        if (failNextGuestPlans && endpoint === '/guest/plan/fetch') {
          failNextGuestPlans = false;
          return route.fulfill({ status: 503, json: { message: 'offline' } });
        }
        const single = url.searchParams.has('id');
        await (single ? orderCurrencyGate : shopCurrencyGate)?.wait;
        const currency = url.searchParams.has('pricing_quote') ? orderCurrency : 'USD';
        const currencyFields = single && invalidOrderCurrency && orderCurrencyGate ? {} : {
          currency, currency_symbol: currency === 'USD' ? '$' : '¥'
        };
        const selectedPlan = { ...plan, ...currencyFields, month_price: currency === 'CNY' ? 6682 : 1000,
          reset_price: currency === 'CNY' ? 996 : 149, name: languageRegression ? 'Standard 标准' : 'Test plan ' + planVersion };
        data = single ? selectedPlan : [selectedPlan, { ...selectedPlan, id: 908, name: "Flex Lite", month_price: null, quarter_price: null, onetime_price: 388 }];
      }
      else if (endpoint.endsWith('/comm/config') || endpoint === '/g/conf') {
        await loginConfigGate?.wait;
        data = { currency: 'USD', currency_symbol: '$', is_email_verify: 1, is_captcha: 1, is_recaptcha: 1, captcha_login_required: loginCaptchaRequired, captcha_registration_required: registerCaptchaRequired, captcha_reset_required: resetCaptchaRequired, captcha_type: 'turnstile', turnstile_site_key: 'mock-site-key' };
      }
      else if (endpoint === '/user/order/save') {
        if (resetOrderScenario) {
          assert.equal(++resetOrderSubmissions, 1);
          assert.deepEqual(request.postDataJSON(), { plan_id: '1', period: 'reset_price', pricing_currency: 'USD', quoted_amount: '149' });
          return route.fulfill({ status: 400, json: { message: 'An order was created in another tab' } });
        }
        assert.deepEqual(request.postDataJSON(), { plan_id: '1', period: 'month_price', pricing_currency: 'CNY', quoted_amount: '6682' });
        assert(!checkoutRefresh);
        checkoutRefresh = true;
        orderCurrency = 'USD';
        return route.fulfill({ status: 409, json: { message: 'Price changed' } });
      }
      else if (endpoint.endsWith('/server/fetch')) return route.fulfill({ json: { data: nodes, online_total: 3, online_devices: 7, online_devices_partial: true } });
      else if (endpoint.endsWith('/server/machine')) data = machineAccess ? machine : null;
      else if (endpoint.endsWith('/knowledge/fetch')) {
        if (url.searchParams.get('language') === 'en-US') {
          await new Promise(resolve => { releaseEnglish = resolve; });
          data = { Test: [{ id: 1, title: 'Stale English', updated_at: now }] };
        } else data = { Test: [{ id: 1, title: ++docVersion === 1 ? '中文初始文档' : '中文最新文档', updated_at: now }] };
      }
      else if (endpoint === '/user/checkLogin') data = { is_login: true };
      else if (endpoint === '/passport/comm/sendEmailVerify') {
        const body = new URLSearchParams(request.postData());
        const scope = body.get('isForgetPassword') === 'true' ? resetCaptchaRequired : registerCaptchaRequired;
        assert.equal(body.get('turnstile_token'), scope === 0 ? null : 'regression-captcha');
        verificationAttempts++;
        if (new URLSearchParams(request.postData()).get('email') === 'blocked@disposable.example') {
          return route.fulfill({ status: 400, json: { message: 'Please use a permanent email address.' } });
        }
        data = true;
      }
      else if (endpoint === '/guest/auth/login') {
        assert.equal(new URLSearchParams(request.postData()).get('turnstile_token'), 'regression-captcha');
        if (++loginAttempts === 1) return route.fulfill({ status: 400, json: { message: 'Mock password rejected' } });
        data = { token: 'regression-only', auth_data: 'regression-only' };
      }
      else if (endpoint === '/user/info') {
        if (holdDashboard) await dashboardRefresh;
        data = { plan_id: dashboardVersion === 0 ? null : 1, email: 'test@example.test', balance: dashboardVersion * 100, transfer_enable: 1000000000, u: 0, d: 0 };
      }
      else if (endpoint === '/user/getSubscribe') {
        if (holdDashboard) await dashboardRefresh;
        if (failSubscribe) {
          failSubscribe = false;
          return route.fulfill({ status: 503, json: { message: 'Dashboard retry check' } });
        }
        data = { plan: dashboardVersion === 0 ? null : { ...plan, name: 'Dashboard plan ' + dashboardVersion },
          expired_at: dashboardVersion === 2 ? Math.floor(Date.now() / 1000) + 864000 : null,
          online_count: 4, online_devices: dashboardVersion === 2 ? null : 0, device_limit: 5, transfer_enable: dashboardVersion === 4 ? 0 : 1000000000,
          u: 100000000, d: 100000000, subscribe_url: subscriptionUrls[0], subscribe_urls: [...subscriptionUrls.slice(1), subscriptionUrls[0]] };
      }
      else if (endpoint === '/user/gift-card/redeem') {
        assert.equal(request.method(), 'POST');
        assert.deepEqual(Object.fromEntries(new URLSearchParams(request.postData())), { code: 'REGRESSION-TRIAL' });
        data = { message: '兑换成功！' };
      }
      else if (endpoint === '/user/getActiveSession') data = [{ id: 1, ua: null, ip: null, login_at: now }];
      else if (endpoint === '/user/getStat') { await initialStats; data = [0, 0]; }
      else if (endpoint === '/guest/notice/fetch' || endpoint === '/user/notice/fetch') data = [
        { id: 1, title: '服务器购买建议', content: '节点页面可以前往探针查看服务器状态。', created_at: now },
        { id: 2, title: 'Next notice', content: '### Next notice body' + '\n\nAdditional notice details.'.repeat(40), created_at: now },
      ];
      else if (endpoint === '/user/order/checkout') {
        assert.equal(request.postDataJSON().trade_no, 'mock');
        assert(!checkoutCancelled);
        checkoutCancelled = true;
        return route.fulfill({ status: 409, json: { message: '订单已取消。' } });
      }
      else if (endpoint === '/user/order/detail') data = {
        id: url.searchParams.get('trade_no') === 'legacy' ? 99 : 1,
        currency_symbol: url.searchParams.get('trade_no') === 'legacy' ? '¥' : '$',
        trade_no: url.searchParams.get('trade_no'),
        status: checkoutCancelled && url.searchParams.get('trade_no') === 'mock' ? 2 : 0, total_amount: 700,
        checkout_held: url.searchParams.get('trade_no') === 'legacy',
        checkout_hold_remaining: url.searchParams.get('trade_no') === 'legacy' ? 150 : 0,
        surplus_amount: 400, surplus_credit: 100, period: 'month_price',
        plan: { ...plan, month_price: 1300, name: languageRegression ? 'Standard 标准' : plan.name }, created_at: now
      };
      else if (endpoint === '/user/order/cancel') {
        assert.equal(new URLSearchParams(request.postData()).get('trade_no'), cancelAttempts === 0 ? 'mock' : 'legacy');
        cancelAttempts++;
        return route.fulfill({ status: 409, json: { status: 'fail', message: 'An active payment may still settle.', data: { checkout_hold_remaining: 90 } } });
      }
      else if (endpoint === '/user/ticket/fetch') {
        data = url.searchParams.has('id') ? { ...ticket, message: ticketMessages } : [ticket];
      }
      else if (endpoint === '/user/ticket/reply') {
        assert.equal(request.method(), 'POST');
        const { id, message } = Object.fromEntries(new URLSearchParams(request.postData()));
        assert.equal(id, String(ticket.id));
        assert.equal(message, 'Mobile reply submitted');
        ticketMessages.push({ id: 1, message, created_at: now, is_me: true });
        data = true;
      }
      else if (endpoint === '/user/order/fetch' && emptyOrders) data = [];
      else if (endpoint === '/user/order/fetch' && resetOrderScenario) {
        data = resetOrderSubmissions ? [{ plan_id: 1, status: 0, period: 'reset_price', trade_no: 'mock' }] : [];
      }
      else if (endpoint === '/user/order/fetch') data = [{ id: 1, status: 0, total_amount: 700, currency_symbol: '$', trade_no: 'mock', created_at: now }, { id: 99, status: 3, total_amount: 900, currency_symbol: '¥', trade_no: 'legacy', created_at: now }];
      else if (endpoint === '/user/order/getPaymentMethod') data = [{ id: 1, name: 'Waffo test', charge_amount: 4677, charge_currency: 'CNY', charge_symbol: '¥', display_fee: 0, icon: 'https://theme.test/theme/Xboard/images/logo.webp' }];
      else data = [];
      return route.fulfill({ json: { data } });
    }
    if (url.origin === 'https://card.net.coffee' && url.pathname === '/v1/card.svg') {
      return route.fulfill({ body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="200"/>', contentType: 'image/svg+xml' });
    }
    if (url.origin !== origin.slice(0, -1)) { unexpected.push(url.href); return route.abort(); }
    if (url.pathname === '/') return route.fulfill({ body: html, contentType: 'text/html' });
    if (!url.pathname.startsWith('/theme/Xboard/')) { unexpected.push(url.href); return route.abort(); }
    const relative = decodeURIComponent(url.pathname.slice('/theme/Xboard/'.length));
    if (nodeChunk && relative.startsWith('static/NodeList-') && relative.endsWith('.js')) await nodeChunk.wait;
    const file = path.resolve(output, relative);
    assert(file.startsWith(output + path.sep), 'asset must remain inside release');
    if (failCharts && /(?:charts|nodeCharts)-.*\.js$/.test(file)) {
      chartAttempts++;
      if (chartAttempts === 1) return route.fulfill({ status: 503, contentType: 'text/javascript', body: '' });
      assert(url.searchParams.has('retry'), 'retry must change failed module URL');
      if (chartAttempts === 2) await new Promise(resolve => { releaseCharts = resolve; sawChartRetry(); });
    }
    assert(existsSync(file), 'missing release asset: ' + relative);
    const contentType = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
      '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html' }[path.extname(file)] || 'application/octet-stream';
    return route.fulfill({ body: readFileSync(file), contentType });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  const navigate = async route => { await page.evaluate(route => { location.hash = '#' + route; }, route); };
  await page.route(url => url.pathname === '/api/v1/guest/comm/config', route => route.fulfill({ status: 503, json: { message: 'Mock config unavailable' } }), { times: 1 });
  await page.route(/^https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?/, route => route.fulfill({ contentType: 'text/javascript', body: '' }), { times: 1 });
  const configFailed = page.waitForResponse(r => r.url().includes('/guest/comm/config') && r.status() === 503);
  await page.goto(origin + '#/login');
  await configFailed;
  await page.locator('.auth-form').waitFor();
  assert.equal(await page.locator('.auth-form .login-captcha').count(), 0);
  await page.locator('input[type=email]').fill('test@example.test');
  await page.locator('input[type=password]').fill('mock-password');
  await page.locator('.auth-form button[type=submit]').click();
  assert.equal(loginAttempts, 0, 'no login POST before the server policy is known');
  const retryCaptcha = page.locator('.auth-form [role=status] button');
  await retryCaptcha.click({ timeout: 20000 });
  await page.locator('.auth-form [data-test-captcha]').waitFor();
  await page.waitForFunction(() => !document.getElementById('appBootState'));
  await page.getByRole('button', { name: '使用 Google 登录' }).waitFor({ state: 'hidden' });
  assert((await page.title()).endsWith('ZINC regression'));
  await page.locator('.language-btn').click();
  assert.deepEqual(await page.locator('.language-item .lang-name').allTextContents(), ['简体中文', 'English']);
  assert.equal(await page.locator('[data-test-captcha]').getAttribute('data-test-captcha'), 'zh-cn');
  await page.locator('[data-test-captcha][data-size="flexible"]').waitFor();
  const loginBounds = await page.locator('.auth-form .turnstile-widget').boundingBox();
  const emailBounds = await page.locator('#email').boundingBox();
  assert(Math.abs(loginBounds.x - emailBounds.x) < 2 && Math.abs(loginBounds.width - emailBounds.width) < 2);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.locator('[data-test-captcha][data-size="compact"]').waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-test-captcha][data-size="flexible"]').waitFor();

  for (const [label, language] of [['English', 'en'], ['简体中文', 'zh-cn']]) {
    await page.locator('.language-item .lang-name').getByText(label, { exact: true }).click();
    await page.locator('.auth-form [data-test-captcha="' + language + '"]').waitFor();
    assert.equal(await page.locator('.auth-form [data-test-captcha]').count(), 1);
    if (language === 'en') await page.locator('.language-btn').click();
  }
  assert.equal(new Set(requests.filter(url => /(?:zh-CN|en-US|vi-VN|zh-TW|ja-JP|ko-KR|ru-RU|fa-IR)-/.test(url))).size, 2);
  assert(!requests.some(url => /txz\.png|fonts\.googleapis/.test(url)));
  const authDimensions = () => page.locator('.zinc-auth-card:has(.auth-form)').evaluate(card => {
    const { paddingInlineStart, paddingBlockStart } = getComputedStyle(card);
    return [card.getBoundingClientRect().width, paddingInlineStart, paddingBlockStart,
      card.querySelector('.auth-logo img').getBoundingClientRect().width];
  });
  const loginDimensions = await authDimensions();
  assert.equal(loginDimensions[3], 54);
  for (const route of ['/register', '/forgot-password']) {
    await navigate(route);
    await page.locator(route === '/register' ? '#password' : '#newPassword').waitFor();
    await page.locator('.zinc-auth-card:has(.auth-form)').waitFor();
    assert.deepEqual(await authDimensions(), loginDimensions, route + ' card and logo should match login');
    assert.equal(await page.locator('#verificationCode').getAttribute('placeholder'), '请输入验证码');
    if (route === '/register') {
      const inline = page.locator('.captcha-container [data-test-captcha][data-size="flexible"]');
      await inline.waitFor();
      await page.locator('#email').fill('test@example.test');
      await page.locator('.send-code-btn').click();
      await page.getByText('请完成人机验证', { exact: true }).waitFor();
      assert.equal(verificationAttempts, 0);
      assert.equal(await page.locator('.captcha-modal').count(), 0);
      await inline.click();
      await page.locator('.send-code-btn').click();
      await page.waitForFunction(() => /\d+s/.test(document.querySelector('.send-code-btn')?.textContent || ''));
      assert.equal(verificationAttempts, 1);
      assert.equal(await page.locator('.captcha-modal').count(), 0);
    }
    if (route === '/forgot-password') assert.match(await page.locator('label[for="newPassword"]').textContent(), /新密码/);
  }
  for (const [language, message] of [
    ['zh-CN', '请勿使用临时邮箱'],
    ['en-US', 'Please do not use a temporary email address.'],
  ]) {
    await page.evaluate(language => localStorage.setItem('language', language), language);
    await page.goto(origin + '#/register');
    await page.reload();
    await page.locator('#email').fill('blocked@disposable.example');
    await page.locator('.captcha-container [data-test-captcha]').click();
    await page.locator('.send-code-btn').click();
    await page.getByText(message, { exact: true }).waitFor();
    assert.equal(await page.getByText('auth.permanentEmailRequired', { exact: true }).count(), 0);
  }
  assert.equal(verificationAttempts, 3);
  await page.evaluate(() => localStorage.setItem('language', 'zh-CN'));
  await page.reload();
  await page.locator('.captcha-container [data-test-captcha]').waitFor();
  await page.locator('#email').fill('scope@example.test');
  registerCaptchaRequired = 0;
  await page.locator('.send-code-btn').click();
  await page.waitForFunction(() => /\d+s/.test(document.querySelector('.send-code-btn')?.textContent || ''));
  assert.equal(verificationAttempts, 4);
  assert.equal(await page.locator('.captcha-container [data-test-captcha]').count(), 0);
  registerCaptchaRequired = 1;
  resetCaptchaRequired = 0;
  const recoveryConfig = page.waitForResponse(r => r.url().includes('/guest/comm/config') && r.ok());
  await navigate('/forgot-password');
  await recoveryConfig;
  await page.locator('#newPassword').waitFor();
  assert.equal(await page.locator('.reset-turnstile').count(), 0);
  await page.locator('#email').fill('scope@example.test');
  resetCaptchaRequired = 1;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const recoveryCaptcha = page.locator('.auth-form .reset-turnstile [data-test-captcha]');
  await recoveryCaptcha.waitFor();
  await page.locator('.send-code-btn').click();
  await page.getByText('请完成人机验证', { exact: true }).waitFor();
  assert.equal(verificationAttempts, 4);
  assert.equal(await page.locator('.captcha-modal').count(), 0);
  assert(await recoveryCaptcha.evaluate(el => {
    const captcha = el.closest('.reset-turnstile').getBoundingClientRect();
    return document.querySelector('.send-code-btn').getBoundingClientRect().bottom <= captcha.top
      && captcha.bottom <= document.querySelector('#newPassword').getBoundingClientRect().top;
  }), 'recovery CAPTCHA belongs below the email code');
  const configPath = url => url.pathname === '/api/v1/guest/comm/config';
  const configError = page.getByText('配置加载失败，请刷新页面重试', { exact: true });
  let failures = 0;
  const failConfig = async route => {
    failures++;
    await route.fulfill({ status: 503, json: { message: 'Mock config unavailable' } });
  };
  await page.route(configPath, failConfig);
  const failedRefresh = page.waitForResponse(r => configPath(new URL(r.url())) && r.status() === 503);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) window.dispatchEvent(new Event('focus'));
  });
  await (await failedRefresh).finished();
  assert.equal(failures, 1, 'concurrent refreshes should share a request');
  assert.equal(await configError.count(), 0, 'background config errors should be quiet');
  await recoveryCaptcha.click();
  await page.locator('.send-code-btn').click();
  await configError.waitFor();
  assert.equal(await configError.count(), 1);
  assert.equal(verificationAttempts, 4, 'a config error must block sending a code');
  await page.unroute(configPath, failConfig);
  assert.equal(verificationAttempts, 4, 'CAPTCHA must not send email by itself');
  await page.locator('.send-code-btn').click();
  await page.waitForFunction(() => /\d+s/.test(document.querySelector('.send-code-btn')?.textContent || ''));
  assert.equal(verificationAttempts, 5);
  console.log('PASS: registration and password recovery read their current email-code scopes');
  console.log('PASS: Chinese and English disposable email rejection toasts');
  await page.evaluate(() => localStorage.setItem('language', 'zh-CN'));
  await page.goto(origin + '#/login');
  await page.reload();
  await page.locator('.legal-link').first().click();
  await page.locator('.legal-dialog[open]').waitFor();
  await page.locator('.legal-dialog-close').click();
  const guestPlanPath = '/api/v1/guest/plan/fetch';
  shopCurrencyGate = holdCurrency();
  await Promise.all([
    page.waitForRequest(request => new URL(request.url()).pathname === guestPlanPath),
    navigate('/shop')
  ]);
  const planPlaceholder = page.locator('.plan-card.content-skeleton');
  await planPlaceholder.first().waitFor();
  assert.equal(await page.locator('.plan-card .price-display').count(), 0);
  assert(await planPlaceholder.first().locator('.period-tag').first().evaluate(el => {
    const style = getComputedStyle(el);
    return style.borderTopWidth === '0px' && style.backgroundColor === getComputedStyle(el.closest('.plan-card').querySelector('.skeleton-button')).backgroundColor;
  }), 'period placeholder should use the same fill as the action placeholders');
  const planShape = () => planPlaceholder.evaluateAll(cards => cards.map(card => [
    card.querySelectorAll('.period-tag').length, card.querySelectorAll('.feature-item').length,
    card.querySelectorAll('.discount-calculation').length, card.querySelectorAll('.skeleton-button').length
  ]));
  assert.deepEqual(await planShape(), [[2, 6, 1, 2], [2, 6, 1, 2], [2, 7, 1, 2], [2, 7, 1, 2]]);
  await page.locator('.filter-option').last().click();
  assert.deepEqual(await planShape(), [[1, 6, 0, 2], [1, 6, 0, 2]]);
  await page.locator('.filter-option').first().click();
  const planPositions = () => page.locator('.plan-card').first().evaluate(card =>
    ['.price-row', '.period-labels', '.discount-calculation', '.plan-features'].map(selector => {
      const box = card.querySelector(selector).getBoundingClientRect();
      return Math.round(box.top - card.getBoundingClientRect().top);
    }));
  const placeholderPositions = await planPositions();
  shopCurrencyGate.release();
  await page.waitForFunction(() => document.querySelector('.plan-card .currency')?.textContent === '$');
  assert.deepEqual(await planPositions(), placeholderPositions, 'plan skeleton and content positions must match');
  assert.equal(await page.locator('.plan-card .feature-item .feature-icon.enabled').count(), JSON.parse(plan.content).length);
  // A translated label can change width after mount, without a window resize.
  const tabsAligned = await page.locator('.slide-tabs-nav').evaluate(async nav => {
    const first = nav.querySelector('.nav-item');
    const selected = nav.querySelector('.nav-item.active');
    const slider = nav.querySelector('.slider-indicator');
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    first.style.width = (first.offsetWidth + 31) + 'px';
    await frame();
    await frame();
    const aligned = Math.abs(slider.getBoundingClientRect().left - selected.getBoundingClientRect().left) < 1
      && slider.offsetWidth === selected.offsetWidth;
    first.style.removeProperty('width');
    return aligned;
  });
  assert(tabsAligned, 'the slider must track tab size changes before the next paint');
  const toggleSidebar = page.locator('.side-toggle');
  const sidebar = page.locator('#side-navigation');
  assert.equal(await toggleSidebar.getAttribute('aria-expanded'), 'false');
  const checkShopHeading = async () => {
    assert.equal(await page.locator('.content-area h1').count(), 1);
    await page.waitForFunction(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const shop = rect('.shop-inner');
      return ['.side-page-title', '.side-page-heading p'].every(selector => {
        const heading = rect(selector);
        return heading.height > 0 && heading.bottom <= shop.top && Math.abs(heading.left - shop.left) < 1;
      });
    });
  };
  assert(await page.locator('.side-page-title').isHidden());
  await toggleSidebar.click();
  await sidebar.waitFor();
  await page.waitForFunction(() => {
    const left = selector => document.querySelector(selector).getBoundingClientRect().left;
    return left('#publicComplianceFooter') >= document.querySelector('#side-navigation').offsetWidth &&
      Math.abs(left('#publicComplianceFooter') - left('.main-board > .content-area')) < 1;
  });
  assert.deepEqual(await sidebar.locator('section:first-child a').evaluateAll(links => links.map(a => a.hash)),
    ['#/dashboard', '#/shop', '#/nodes']);
  assert.deepEqual(await sidebar.locator('h2').allTextContents(), ['常用服务', '个人中心', '帮助支持']);
  assert.equal(await page.locator('.side-page-title').innerText(), await sidebar.locator('a[href$="/shop"]').innerText());
  assert.deepEqual(await toggleSidebar.evaluate(el => {
    const toggle = el.getBoundingClientRect();
    const logo = document.querySelector('.site-logo').getBoundingClientRect();
    return [logo.left - toggle.right, logo.top - toggle.top, logo.bottom - toggle.bottom];
  }), [8, 0, 0]);
  await page.locator('.side-page-title').waitFor();
  await checkShopHeading();
  assert.equal(await sidebar.locator('a[href$="/more"]').count(), 0);
  const checkShopSelection = async () => {
    const selected = sidebar.locator('.side-link.selected');
    assert.equal(await selected.getAttribute('href'), '#/shop');
    assert(await sidebar.locator('.side-selection').evaluate(el => {
      const current = el.parentElement.querySelector('.selected');
      const rect = el.getBoundingClientRect();
      const link = current.getBoundingClientRect();
      return rect.height > 0 && rect.y === link.y && rect.height === link.height;
    }));
  };
  await sidebar.locator('a[href$="/dashboard"]').hover();
  await checkShopSelection();
  const guestPrompt = page.locator('.login-prompt[open]');
  const shopTitle = await page.title();
  const shopUrl = page.url();
  await sidebar.locator('a[href$="/orders"]').click();
  await guestPrompt.getByText('需要登录').waitFor();
  assert.equal(page.url(), shopUrl);
  assert.equal(await page.title(), shopTitle);
  await checkShopSelection();
  await page.keyboard.press('Escape');
  await guestPrompt.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 1024, height: 768 });
  await sidebar.waitFor({ state: 'hidden' });
  const tabletWidth = await page.locator('.shop-container').evaluate(el => el.offsetWidth);
  await toggleSidebar.click();
  await sidebar.waitFor();
  assert(await sidebar.evaluate(el => el.matches(':modal')));
  assert.equal(await page.locator('.shop-container').evaluate(el => el.offsetWidth), tabletWidth);
  await page.keyboard.press('Escape');
  await sidebar.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 390, height: 800 });
  assert(await page.locator('.side-page-title').isHidden());
  assert(await sidebar.isHidden() && await page.locator('.nav-item[href$="/more"]').isVisible());
  const mobileLeft = await page.locator('.shop-container').evaluate(el => el.getBoundingClientRect().left);
  await toggleSidebar.click();
  await sidebar.waitFor();
  assert(await sidebar.evaluate(el => el.matches(':modal') && el.offsetWidth < innerWidth));
  await checkShopSelection();
  assert.equal(await page.locator('.shop-container').evaluate(el => el.getBoundingClientRect().left), mobileLeft);
  await sidebar.locator('a[href$="/orders"]').click();
  await guestPrompt.waitFor();
  await sidebar.waitFor({ state: 'hidden' });
  assert.equal(page.url(), shopUrl);
  await page.keyboard.press('Escape');
  await guestPrompt.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => localStorage.getItem('zinc.sidebarOpen')), 'true');
  console.log('PASS: mobile drawer overlays the page and closes before guest login');
  await page.setViewportSize({ width: 1440, height: 900 });
  await toggleSidebar.click();
  await sidebar.waitFor({ state: 'hidden' });
  const filters = page.locator('.shop-container .filter-option');
  assert.equal(await filters.count(), 2);
  assert.equal(await filters.first().evaluate(el => el.classList.contains('active')), true);
  assert.equal(await page.locator('.plan-card .period-tag').count(), 2);
  await filters.last().click();
  await page.locator('.plan-card').getByText('Flex Lite', { exact: true }).waitFor();
  assert.equal(await page.locator('.plan-card').count(), 1);
  assert.equal(await page.locator('.plan-card .period-tag').count(), 1);
  assert.equal(await page.locator('.plan-card .period-tag.active .tag-icon.check').count(), 1);
  for (const width of [320, 375, 430]) {
    await page.setViewportSize({ width, height: 700 });
    assert.equal(await page.locator('.plan-card :is(.period, .supported-periods):visible').count(), 0);
    assert(await page.locator('.plan-card .amount').isVisible());
    assert.equal(await page.locator('.plan-actions button:visible').count(), 2);
    assert(await page.locator('.plan-card').evaluate(card => card.scrollWidth <= card.clientWidth));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await filters.first().click();
  await page.locator('.plan-card').filter({ hasText: 'Test plan' }).waitFor();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 640 });
    assert.equal(await page.locator('.shop-container').evaluate(el => getComputedStyle(el).paddingBottom), '0px');
    assert(await page.evaluate(() => {
      const scroller = document.body.getBoundingClientRect();
      return scroller.top === 0 && scroller.height < innerHeight && document.scrollingElement.scrollHeight <= innerHeight;
    }), 'scroll content to the top while keeping a separate mobile scroller');
    await page.locator('.period-tag').nth(1).click();
    const purchase = page.locator('.btn-purchase').first();
    await purchase.scrollIntoViewIfNeeded();
    assert(await purchase.evaluate(el => {
      const nodes = el.parentElement.querySelector('.plan-nodes-btn').getBoundingClientRect();
      const buy = el.getBoundingClientRect();
      return nodes.right < buy.left && Math.abs(nodes.top - buy.top) < 1;
    }), 'view nodes belongs left of purchase');
    const shopScroll = await page.evaluate(() => document.body.scrollTop);
    await purchase.click();
    await guestPrompt.getByText('取消').click();
    assert.equal(page.url(), shopUrl);
    assert.equal(await page.evaluate(() => document.body.scrollTop), shopScroll);
    assert(await page.locator('.period-tag').nth(1).evaluate(el => el.classList.contains('active')));
    await page.evaluate(() => document.body.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => document.body.scrollTop > 0);
    assert(await page.locator('.static-layout').evaluate(el => {
      const logo = el.querySelector('.site-logo').getBoundingClientRect();
      const tools = el.querySelector('.top-toolbar').getBoundingClientRect();
      const gap = document.elementFromPoint((logo.right + tools.left) / 2, logo.top + logo.height / 2);
      return el.getBoundingClientRect().top === 0 && logo.top > 0 && tools.top > 0 &&
        !el.contains(gap) && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)';
    }), 'floating controls stay visible and leave the gap interactive');
    await page.waitForFunction(() => document.querySelector('#termsLabel').getBoundingClientRect().bottom
      < document.querySelector('.slide-tabs-container').getBoundingClientRect().top);
    assert.equal(await page.locator('#pricingLabel').getAttribute('href'), '#/shop');
    const legalEntry = page.locator('#publicComplianceFooter .legal-link');
    assert.equal(await legalEntry.textContent(), '条款与隐私');
    await legalEntry.click();
    const legalReader = page.locator('.legal-dialog[open]');
    await legalReader.getByRole('button', { name: '服务条款', pressed: true }).waitFor();
    await legalReader.getByRole('button', { name: '隐私政策' }).click();
    await legalReader.getByRole('button', { name: '隐私政策', pressed: true }).waitFor();
    await page.locator('.legal-dialog-close').click();
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.period-tag').nth(1).click();
  const holdSkeletonRequest = (match, response) => {
    skeletonGate = { ...holdCurrency(), match, response };
    return () => {
      skeletonGate.release();
      skeletonGate = undefined;
    };
  };
  const checkSkeleton = async (selector, block = '.content-skeleton-block') => {
    const skeleton = page.locator(selector);
    const placeholder = skeleton.locator(block).first();
    await placeholder.waitFor();
    assert.equal(await skeleton.locator('.loading-spinner').count(), 0);
    const [dark, color] = await placeholder.evaluate(el => [document.body.classList.contains('dark-theme'), getComputedStyle(el).backgroundColor]);
    assert.equal(color, dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)');
    const sweep = await placeholder.evaluate(el => {
      const style = getComputedStyle(el, '::after');
      return [style.animationName, style.animationDuration, style.animationIterationCount];
    });
    assert.deepEqual(sweep, ['content-skeleton-shimmer', '2.5s', 'infinite']);
    assert(await skeleton.getAttribute('aria-label'));
    console.log('PASS: visible skeleton ' + selector);
  };
  const selectedPeriod = await page.locator('.period-tag.active').innerText();
  await page.evaluate(() => { window.testLayout = document.querySelector('.main-board'); });
  const releaseNodes = holdSkeletonRequest(url => url.pathname === '/api/v1/guest/server/fetch');
  nodeChunk = holdCurrency();
  await navigate('/nodes');
  const progress = page.locator('.route-progress');
  await progress.waitFor({ timeout: 4000 });
  const progressWidth = () => progress.evaluate(el => el.getBoundingClientRect().width / innerWidth);
  const startWidth = await progressWidth();
  await page.waitForTimeout(250);
  const midWidth = await progressWidth();
  await page.waitForTimeout(400);
  const halfWidth = await progressWidth();
  assert(startWidth < midWidth && midWidth < halfWidth && halfWidth > .45, 'progress should glide past halfway');
  await page.waitForTimeout(700);
  const waitingWidth = await progressWidth();
  assert(waitingWidth > Math.max(halfWidth, .70) && waitingWidth < .96, 'slow routes should coast near three quarters');
  nodeChunk.release();
  nodeChunk = undefined;
  await checkSkeleton('.nodes-content.content-skeleton');
  await progress.waitFor({ state: 'detached', timeout: 1500 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.nodes-content .content-skeleton-block').first().evaluate(
    el => getComputedStyle(el, '::after').animationName), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const firstCardLayout = () => page.locator('.node-item').first().evaluate(card => [
    card.offsetWidth, card.offsetHeight, card.querySelector('.node-tags').offsetTop
  ]);
  const skeletonLayouts = new Map();
  for (const width of [375, 320, 768, 769, 1024, 1920, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() => {
      const bottom = document.querySelector('.node-items .node-item:last-child').getBoundingClientRect().bottom;
      return bottom >= innerHeight && bottom < innerHeight + 250;
    });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    skeletonLayouts.set(width, await firstCardLayout());
  }
  releaseNodes();
  await page.locator('.node-name').first().waitFor();
  const firstNode = await page.locator('.node-name').first().elementHandle();
  assert.equal(await page.locator('.nodes-content').evaluate(el => getComputedStyle(el).animationName), 'none');
  assert(await page.locator('.node-meta').first().evaluate(el => getComputedStyle(el).animationName.startsWith('nodes-in')));
  assert.equal(await page.locator('.nodes-container').evaluate(el => getComputedStyle(el).animationName.startsWith('view-in')), true);
  assert(await page.locator('.node-item').evaluateAll(items => items.every(el => getComputedStyle(el).animationName === 'none')),
    'individual rows must not fade in separately');
  for (const width of [1440, 1920, 1024, 769, 768, 320, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() => [...document.querySelectorAll('.node-flag')].every(img => img.complete && img.naturalWidth > 0));
    assert.deepEqual(await firstCardLayout(), skeletonLayouts.get(width), 'node placeholder mismatch: ' + width);
    const columns = await page.locator('.node-items').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    assert.equal(columns, width >= 1440 ? 4 : width >= 1024 ? 3 : width >= 768 ? 2 : 1, 'node columns: ' + width);
    if (width >= 1440) assert.equal(await page.locator('.nodes-inner').evaluate(el => el.offsetWidth), 1200);
    assert(await page.locator('.node-tags').evaluateAll(rows => rows.every(el => el.scrollWidth <= el.clientWidth + 1)),
      'node tags should fit: ' + width);
    assert(await page.locator('.node-name').evaluateAll(names => names.every(el =>
      el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))), 'node names stay on one line: ' + width);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow: ' + width);
    assert(await page.locator('.node-summary-tag').evaluate(tag => {
      const label = tag.querySelector('.summary-label');
      const probe = document.querySelector('.node-probe-link');
      return label.innerText === '在线账号' && tag.querySelector('.node-summary-count').innerText === '3' && label.offsetWidth > 0 &&
        tag.getBoundingClientRect().right <= probe.getBoundingClientRect().left;
    }), 'online account total should match online_total and fit: ' + width);
    const guestLogin = page.getByRole('button', { name: '登录', exact: true });
    assert.equal(await guestLogin.innerText(), '');
    assert(await guestLogin.locator('svg').isVisible());
    if (width <= 768) {
      assert(await page.evaluate(() => document.querySelector('.site-logo').getBoundingClientRect().right
        <= document.querySelector('.static-layout .top-toolbar').getBoundingClientRect().left), 'mobile header overlap: ' + width);
    }
  }
  const machineRequests = () => requests.filter(url => url.includes('/server/machine')).length;
  await page.setViewportSize({ width: 375, height: 480 });
  await page.evaluate(() => document.body.scrollTo(0, document.body.scrollHeight));
  await page.waitForFunction(() => {
    const list = document.querySelector('.nodes-content').getBoundingClientRect();
    const footer = document.querySelector('#termsLabel').getBoundingClientRect();
    const nav = document.querySelector('.slide-tabs-container').getBoundingClientRect();
    return footer.top - list.bottom <= 48 && footer.top >= list.bottom && footer.bottom < nav.top;
  }, null, { timeout: 5000 });
  await page.setViewportSize({ width: 375, height: 900 });
  const purchaseHint = page.getByText('购买套餐后显示当前服务器详细状态', { exact: true });
  await page.locator('.more-btn').first().click();
  await purchaseHint.waitFor();
  assert.equal(machineRequests(), 0);
  assert.equal(await page.locator('.modal-probe-link').count(), 0);
  await page.locator('.modal-close-btn').click();
  assert(await page.locator('.node-item').nth(2).locator('.node-status.warning:not(.offline)').isVisible());
  const cards = await page.locator('.node-item').allTextContents();
  assert.match(cards[0], /CN2/); assert.match(cards[0], /CMIN2/); assert(!cards[0].includes('9929'));
  assert.match(cards[1], /CN2/); assert.match(cards[1], /9929/); assert.match(cards[1], /CMIN2/);
  assert(!/CN2|9929|CMIN2/.test(cards[2]));
  assert(await page.locator('.status-indicator.online').first().evaluate(el => getComputedStyle(el).animationName.startsWith('pulse')));
  assert(await page.locator('.node-status.offline .status-indicator').evaluate(el => getComputedStyle(el).animationName.startsWith('pulse')));
  assert(!requests.some(url => /(?:charts|nodeCharts)-.*\.js/.test(url)), 'closed details must not download charts');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await navigate('/shop');
  await page.locator('.plan-card').waitFor();
  assert.equal(await page.locator('.period-tag.active').innerText(), selectedPeriod);
  assert.equal(requests.filter(url => url.includes('/guest/plan/fetch')).length, 1);
  const nodeFilter = page.locator('.node-filter-trigger');
  for (const [filter, id, labels] of [[filters.first(), '1', ['美国S12｜10倍', '美国S16｜10倍']], [filters.last(), '908', ['美国S16｜10倍', '香港S1｜10倍']]]) {
    await filter.click();
    await page.locator('.plan-nodes-btn').click();
    await page.waitForURL('**/#/nodes?plan=' + id);
    await nodeFilter.waitFor();
    assert.equal(await nodeFilter.getAttribute('value'), id);
    if (id === '1') assert(await firstNode.evaluate(el => el === document.querySelector('.node-name')), 'returning to nodes must reuse the list');
    assert.deepEqual((await page.locator('.node-name').allInnerTexts()).map(name => name.trim()), labels);
    await nodeFilter.click();
    const menu = page.locator('.node-plan-menu');
    await page.waitForFunction(() => document.querySelector('.node-plan-menu')?.getAnimations()
      .some(animation => animation.transitionProperty === 'opacity'));
    assert(await nodeFilter.evaluate(el => el.getAnimations({ subtree: true }).length === 0),
      'only the dropdown should move, not the node filter button');
    assert(await menu.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const trigger = document.querySelector('.node-filter-trigger').getBoundingClientRect();
      const probe = document.querySelector('.node-probe-link').getBoundingClientRect();
      return probe.right <= trigger.left && Math.abs(rect.right - trigger.right) < 1 && rect.left >= 0;
    }), 'node filter and dropdown should align on the right');
    assert.equal(await menu.locator('[aria-checked="true"]').getAttribute('value'), id);
    assert.equal(await menu.locator('[aria-checked="true"] strong').innerText(), String(labels.length));
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    assert(await nodeFilter.evaluate(el => el === document.activeElement));
    await nodeFilter.click();
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/#/nodes');
    await page.locator('.node-name').nth(2).waitFor();
    assert.equal(await page.locator('.node-name').count(), 3);
    await page.goBack();
    await page.locator('.plan-card').waitFor();
  }
  await filters.first().click();
  assert.equal(await page.locator('.period-tag.active').innerText(), selectedPeriod);
  console.log('PASS: plan node lists filter by membership, reuse the guest cache and preserve selection');
  await navigate('/nodes');
  await page.locator('.node-item').first().waitFor();
  assert.equal(await nodeFilter.getAttribute('value'), '');
  assert.equal(requests.filter(url => url.includes('/guest/server/fetch')).length, 1);
  failNextGuestPlans = true;
  await page.evaluate(() => { window.testNow += 31000; });
  await navigate('/shop');
  const retryPlans = page.locator('.no-plans-message[role=alert] button');
  await retryPlans.waitFor();
  assert(await page.locator('.btn-purchase').first().isDisabled());
  planVersion = 2;
  await retryPlans.click();
  await page.getByText('Test plan 2', { exact: true }).waitFor();
  assert.equal(await page.locator('.period-tag.active').innerText(), selectedPeriod);
  assert(await page.evaluate(() => document.querySelector('.main-board') === window.testLayout && !document.body.classList.contains('page-transitioning')));
  const releaseDocs = holdSkeletonRequest(url => url.pathname.endsWith('/guest/knowledge/fetch') && !url.searchParams.has('id'));
  await navigate('/docs');
  await checkSkeleton('.doc-category.content-skeleton');
  releaseDocs();
  await page.getByText('中文初始文档', { exact: true }).waitFor();
  await page.locator('.language-btn').click();
  await page.getByText('English', { exact: true }).last().click();
  await page.waitForFunction(() => document.querySelector('.docs-inner')?.getAttribute('aria-busy') === 'true');
  assert(await page.getByText('中文初始文档', { exact: true }).isVisible());
  await page.locator('.language-btn').click();
  await page.getByText('简体中文', { exact: true }).last().click();
  await page.getByText('中文最新文档', { exact: true }).waitFor();
  releaseEnglish();
  assert.equal(await page.locator('.docs-inner').getAttribute('aria-busy'), 'false');
  assert.equal(await page.getByText('Stale English', { exact: true }).count(), 0);
  const releaseDoc = holdSkeletonRequest(url => url.pathname.endsWith('/guest/knowledge/fetch') && url.searchParams.get('id') === '1',
    { id: 1, title: '测试文档详情', body: '测试文档正文', updated_at: now });
  await page.getByText('中文最新文档', { exact: true }).click();
  await checkSkeleton('.doc-content.content-skeleton');
  releaseDoc();
  await page.getByText('测试文档正文', { exact: true }).waitFor();
  await navigate('/more');
  const moreTab = page.locator('.nav-item[href$="/more"]');
  const visibleFace = moreTab.locator('.more-face[aria-hidden="false"] .nav-text');
  const tabPosition = () => moreTab.evaluate(el => [el.offsetLeft, el.offsetWidth]);
  await page.locator('.more-link[href$="/docs"]').waitFor();
  assert.equal(await page.locator('.more-link[href$="/docs"] .more-copy span').textContent(), '查找使用指南与常见问题');
  assert.deepEqual(await page.locator('.more-group').evaluateAll(groups => groups.map(group => [
    group.querySelector('h2').innerText, ...Array.from(group.querySelectorAll('a strong'), title => title.innerText)
  ])), [['个人中心', '订单', '流量', '邀请'], ['帮助支持', '文档', '工单'], ['账号设置', '账号']]);
  const morePosition = await tabPosition();
  await page.locator('.more-link[href$="/docs"]').click();
  await page.waitForURL('**/#/docs');
  assert.equal(await visibleFace.textContent(), '返回');
  assert.deepEqual(await tabPosition(), morePosition);
  await moreTab.click();
  await page.waitForURL('**/#/more');
  assert.equal(await visibleFace.textContent(), '更多');
  assert.deepEqual(await tabPosition(), morePosition);
  // Test full reloads separately from the shop's in-session request count.
  await page.setViewportSize({ width: 1440, height: 900 });
  await toggleSidebar.click();
  await sidebar.waitFor();
  await page.reload();
  await sidebar.waitFor();
  assert.equal(await toggleSidebar.getAttribute('aria-expanded'), 'true');
  await toggleSidebar.click();
  await sidebar.waitFor({ state: 'hidden' });
  await page.reload();
  await moreTab.waitFor();
  assert.equal(await toggleSidebar.getAttribute('aria-expanded'), 'false');
  assert(await sidebar.isHidden());
  console.log('PASS: manual sidebar choice survives refresh in both modes');
  const [publicNotice] = await Promise.all([
    page.waitForRequest(req => new URL(req.url()).pathname === '/api/v1/guest/notice/fetch'),
    navigate('/dashboard')
  ]);
  assert.equal(publicNotice.headers().authorization, undefined);
  await page.locator('.notice-preview').getByText('节点页面可以前往探针查看服务器状态。', { exact: true }).waitFor();
  await page.locator('.notice-item .notice-details').click();
  await page.locator('.notice-modal-overlay[open]').getByText('节点页面可以前往探针查看服务器状态。', { exact: true }).waitFor();
  assert.equal(await guestPrompt.count(), 0);
  assert.equal(await page.evaluate(() => window.noticeTimerCount()), 0, 'no rotation timer while reading a notice');
  await page.keyboard.press('Escape');
  await page.locator('.notice-modal-overlay').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => window.noticeTimerCount()), 1);
  await navigate('/more');
  await page.locator('.more-link').first().waitFor();
  assert(await page.locator('.side-page-title').isHidden());
  assert.equal(await page.locator('.content-area h1').count(), 1, 'More keeps a single heading in both navigation modes');
  assert.equal(await page.evaluate(() => window.noticeTimerCount()), 0, 'cached dashboard must stop rotating');
  const releasePopup = holdSkeletonRequest(url => url.pathname.endsWith('/guest/notice/fetch'), [
    { id: 82, title: 'Delayed popup', content: 'Background response', tags: ['弹窗'] }
  ]);
  const popupRequest = page.waitForRequest('**/guest/notice/fetch*');
  await navigate('/dashboard');
  const delayedRequest = await popupRequest;
  await navigate('/more');
  await page.locator('.more-link').first().waitFor();
  releasePopup();
  await (await delayedRequest.response()).finished();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.evaluate(() => sessionStorage.getItem('popup_notice_shown_82')), null, 'a hidden page cannot acknowledge a popup');
  console.log('PASS: guest notices, rotation cleanup and delayed popup');
  await page.locator('.more-link[href$="/profile"]').click();
  await guestPrompt.getByText('立即登录').waitFor();
  assert.equal(new URL(page.url()).hash, '#/more');
  await guestPrompt.getByText('立即登录').click();
  await page.waitForURL('**/#/login');
  await guestPrompt.waitFor({ state: 'hidden' });
  console.log('PASS: guest actions prompt in place and only sign in on request');
  await page.locator('input[type=email]').fill('test@example.test');
  await page.locator('input[type=password]').fill('mock-password');
  const captcha = page.locator('.auth-form [data-test-captcha]');
  await captcha.waitFor();
  const loginButton = page.locator('.auth-form button[type=submit]');
  assert(await loginButton.isDisabled());
  await captcha.click();
  await loginButton.click();
  await page.getByText('Mock password rejected', { exact: true }).waitFor();
  assert(await loginButton.isDisabled());
  await captcha.click();
  await loginButton.click();
  await page.waitForURL('**/#/dashboard');
  await page.getByText('Dashboard plan 1', { exact: true }).waitFor();
  const overview = page.locator('.plan-overview');
  assert.equal(await overview.locator('.online-devices strong').textContent(), '0 / 5');
  assert(await overview.locator('.account-balance strong').isVisible(), 'slow pending-items API must not block the balance');
  assert.equal(await overview.locator('.account-shortcuts button').count(), 2);
  assert.equal(await overview.getByText('剩余流量', { exact: true }).count(), 1);
  assert.equal(await overview.getByRole('meter').getAttribute('aria-valuenow'), '80');
  assert.equal(await page.locator('.dashboard-container .skeleton-card').count(), 0);
  assert(!requests.some(url => /qrcode-.*\.js/.test(url)), 'closed QR dialog must not load encoder');
  await page.evaluate(() => { window.testDashboard = document.querySelector('.dashboard-container'); });
  releaseStats();
  for (const width of [1440, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert(await page.locator('#subscription-import .copy-action').isVisible(), 'persistent import: ' + width);
    assert(await overview.evaluate(el => el.scrollWidth <= el.clientWidth), 'plan overview overflow: ' + width);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'dashboard overflow: ' + width);
    await page.waitForFunction(() => document.querySelector('.site-logo-img')?.naturalWidth > 0);
    const logo = page.locator('.site-logo-img');
    const { width: logoWidth, height: logoHeight } = await logo.boundingBox();
    const expectedLogoSize = width > 768 ? 28 : width <= 355 ? 19 : 24;
    assert.deepEqual([logoWidth, logoHeight], [expectedLogoSize, expectedLogoSize]);
    assert.match(await logo.getAttribute('src'), /\/images\/zinc-logo-large\.webp$/);
    assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'), await logo.getAttribute('src'));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.mouse.move(0, 0);
  assert(await page.evaluate(() => !document.querySelector('.dashboard-container').getAnimations({ subtree: true })
    .some(animation => animation.effect.getTiming().iterations === Infinity)), 'dashboard must not run decorative loops');
  if (process.env.REGRESSION_SCREENSHOT) await page.screenshot({ path: process.env.REGRESSION_SCREENSHOT, fullPage: true });
  const maskedLink = page.locator('.subscription-link-value');
  assert.match(await maskedLink.textContent(), /^•+$/);
  await page.locator('.link-visibility').click();
  assert.match(await maskedLink.textContent(), /^https:/);
  await page.locator('.link-visibility').click();
  assert.match(await maskedLink.textContent(), /^•+$/);
  await page.locator('.link-visibility').click();
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
      if (window.rejectCopy) throw new Error('Blocked clipboard');
      window.lastCopied = text;
    }}});
    window.rejectCopy = true;
  });
  const backups = page.getByRole('dialog', { name: '订阅地址' });
  const link = page.locator('.subscription-link-value');
  const defaultUrl = 'https://net.zinc.run/s/mock-token?flag=clash';
  const backupUrl = subscriptionUrls[3];
  assert.equal(await link.textContent(), defaultUrl);
  const currentProbe = page.locator('.subscription-link-status');
  await currentProbe.filter({ hasText: '建议更换域名' }).waitFor();
  assert.equal(await currentProbe.getAttribute('title'), '连接失败或超时');
  assert.deepEqual(requests.filter(url => url.endsWith('/api/v1/client/subscribe') && subscriptionHosts.includes(new URL(url).hostname)),
    ['https://net.zinc.run/api/v1/client/subscribe']);
  await page.locator('.copy-action').click();
  await page.getByText('复制失败，请手动复制', { exact: true }).waitFor();
  assert.equal(await backups.count(), 0);
  await page.evaluate(() => { window.rejectCopy = false; });
  await page.locator('.copy-action').click();
  await page.locator('.copy-action[aria-label="已复制"]').waitFor();
  assert.equal(await page.evaluate(() => window.lastCopied), defaultUrl);
  await page.getByRole('button', { name: '更换域名' }).click();
  await backups.waitFor();
  const timings = backups.locator('.probe-latency').filter({ hasText: /^[1-9]\d* ms$/ });
  await timings.nth(1).waitFor();
  assert.deepEqual(await backups.locator('.backup-subscription-row strong').allTextContents(),
    [...subscriptionHosts.slice(1), subscriptionHosts[0]]);
  assert.equal(await backups.getByText(/长期域名|备用域名|默认域名/).count(), 0);
  const failedProbe = backups.getByText('连接失败或超时', { exact: true });
  await failedProbe.waitFor();
  assert.equal(await failedProbe.evaluate(el => getComputedStyle(el).color), 'rgb(245, 63, 63)');
  assert.equal(await backups.locator('[aria-current="true"] strong').textContent(), 'net.zinc.run');
  await backups.locator('button.backup-subscription-row').filter({ has: page.getByText(subscriptionHosts[3], { exact: true }) }).click();
  await backups.waitFor({ state: 'hidden' });
  assert.equal(await link.textContent(), backupUrl);
  await currentProbe.locator('span').filter({ hasText: /^[1-9][0-9]* ms$/ }).waitFor();
  await page.setViewportSize({ width: 375, height: 900 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'subscription status overflows mobile viewport');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.copy-action').click();
  await page.locator('.copy-action[aria-label="已复制"]').waitFor();
  assert.equal(await page.evaluate(() => window.lastCopied), backupUrl);
  await page.locator('.qrcode-action').click();
  const qr = page.getByRole('dialog', { name: '扫描二维码订阅' });
  const qrImage = qr.getByRole('img', { name: 'QR Code' });
  await qrImage.waitFor();
  const expectedQr = await require('qrcode').toDataURL(backupUrl, { width: 200, margin: 2 });
  assert(await qrImage.evaluate(async (image, expected) => {
    const reference = new Image();
    reference.src = expected;
    await Promise.all([image.decode(), reference.decode()]);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 200;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const pixels = source => {
      context.drawImage(source, 0, 0);
      return context.getImageData(0, 0, 200, 200).data;
    };
    const actual = pixels(image);
    return pixels(reference).every((value, index) => value === actual[index]);
  }, expectedQr), 'QR must encode the selected subscription URL');
  await page.keyboard.press('Escape');
  await qr.waitFor({ state: 'hidden' });
  assert(await page.locator('.qrcode-action').evaluate(button => document.activeElement === button));
  await page.setViewportSize({ width: 320, height: 740 });
  assert(await link.evaluate(element => element.parentElement.scrollWidth <= element.parentElement.clientWidth));
  await page.setViewportSize({ width: 1440, height: 900 });
  await navigate('/nodes');
  await page.locator('.node-item').first().waitFor();
  dashboardVersion = 2;
  const releaseLateInfo = holdSkeletonRequest(url => url.pathname === '/api/v1/user/info');
  const lateInfo = page.waitForRequest('**/user/info*');
  holdDashboard = true;
  dashboardRefresh = new Promise(resolve => { releaseDashboard = resolve; });
  const refreshRequested = page.waitForRequest(request => new URL(request.url()).pathname === '/api/v1/user/getSubscribe');
  await navigate('/dashboard');
  await refreshRequested;
  assert(await page.evaluate(() => document.querySelector('.dashboard-container') === window.testDashboard), 'dashboard must reuse DOM on return');
  assert(await page.getByText('Dashboard plan 1', { exact: true }).isVisible(), 'retain data during refresh');
  assert.equal(await page.locator('.dashboard-container .skeleton-card, .dashboard-container .skeleton-loading').count(), 0);
  holdDashboard = false;
  releaseDashboard();
  await page.getByText('Dashboard plan 2', { exact: true }).waitFor();
  assert.equal(await overview.locator('.online-devices strong').textContent(), '— / 5');
  const validity = page.locator('.plan-validity');
  const datedPlan = await validity.innerText();
  assert.match(datedPlan, /到期/);
  await lateInfo;
  releaseLateInfo();
  await overview.locator('.account-balance strong').filter({ hasText: '2.00' }).waitFor();
  assert.equal(await validity.innerText(), datedPlan, 'a late account response without expired_at must not turn a dated subscription into a permanent one');
  await page.evaluate(() => { window.testNow += 16000; });
  const releaseRefresh = holdSkeletonRequest(url => url.pathname.endsWith('/guest/server/fetch'));
  const refreshingNodes = page.waitForRequest('**/guest/server/fetch*');
  await navigate('/nodes');
  await refreshingNodes;
  assert(await page.locator('.node-name').first().isVisible(), 'keep signed-in nodes visible during refresh');
  assert.equal(await page.locator('.nodes-content.content-skeleton').count(), 0);
  releaseRefresh();
  failSubscribe = true;
  dashboardVersion = 3;
  await navigate('/dashboard');
  await page.locator('.dashboard-load-error button').waitFor();
  assert(await page.getByText('Dashboard plan 2', { exact: true }).isVisible(), 'failed refresh must retain data');
  await page.locator('.dashboard-load-error button').click();
  await page.getByText('Dashboard plan 3', { exact: true }).waitFor();
  assert.equal(await page.locator('.dashboard-load-error').count(), 0);
  await navigate('/nodes');
  await page.locator('.node-item').first().waitFor();
  dashboardVersion = 0;
  await navigate('/dashboard');
  await page.locator('.no-plan-card').waitFor();
  assert.equal(await page.locator('.no-plan-actions .secondary + .primary:last-child').count(), 1);
  const beforeResize = page.viewportSize();
  let previousPrompt;
  for (const width of [1024, 978, 977, 960, 977, 978]) {
    await page.setViewportSize({ ...beforeResize, width });
    const prompt = await page.locator('.no-plan-card').evaluate(card => {
      const icon = card.querySelector('.no-plan-icon');
      const actions = card.querySelector('.no-plan-actions');
      return [card.offsetHeight, icon.offsetWidth, Math.round(actions.getBoundingClientRect().top - card.getBoundingClientRect().top)];
    });
    if (previousPrompt) assert(prompt.every((value, i) => Math.abs(value - previousPrompt[i]) <= 2), 'plan prompt jumped at ' + width);
    previousPrompt = prompt;
  }
  await page.setViewportSize(beforeResize);
  assert.equal(await page.locator('.subscription-card').count(), 0);
  await navigate('/nodes');
  await page.locator('.node-item').first().waitFor();
  dashboardVersion = 4;
  await navigate('/dashboard');
  await page.getByText('Dashboard plan 4', { exact: true }).waitFor();
  assert.equal(await page.locator('.traffic-amount strong').first().textContent(), '0 B', 'zero quota must replace cached traffic');
  assert.equal(await page.locator('.traffic-track > div').evaluate(el => el.style.width), '0%');
  // Hovering the copy confirmation pauses its timer and covers the theme control.
  await page.mouse.move(0, 0);
  await page.locator('.toast-content').filter({ hasText: '订阅链接已复制到剪贴板' }).first().waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.locator('.theme-toggle').click();
  const themeOptions = page.locator('.theme-dropdown button');
  assert.deepEqual(await themeOptions.allInnerTexts(), ['跟随系统', '浅色', '深色']);
  await page.locator('.theme-dropdown button[value="dark"]').click();
  await page.locator('.theme-toggle').click();
  assert.equal(await page.locator('.theme-dropdown [aria-pressed=true]').getAttribute('value'), 'dark');
  await page.locator('.theme-dropdown button[value="system"]').click();
  await page.locator('body.dark-theme').waitFor();
  assert(await page.evaluate(() => document.querySelector('.dashboard-container').getAnimations({ subtree: true }).length === 0));
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  resetOrderScenario = true;
  await page.locator('.reset-traffic-btn').click();
  await page.getByText('重置价格：$1.49', { exact: true }).waitFor();
  assert.equal(resetOrderSubmissions, 0, 'opening the quote must not create an order');
  await page.getByRole('button', { name: '创建订单并前往支付', exact: true }).click();
  await page.waitForURL('**/#/payment?trade_no=mock');
  await navigate('/dashboard');
  await page.locator('.reset-traffic-btn').click();
  await page.waitForURL('**/#/payment?trade_no=mock');
  assert.equal(resetOrderSubmissions, 1, 'reopening an unpaid reset order must not submit again');
  resetOrderScenario = false;
  await page.locator('.method-icon img').waitFor();
  await page.locator('.order-info .amount').filter({ hasText: '$10.00' }).waitFor();
  await page.locator('.order-info .final').filter({ hasText: '$7.00' }).waitFor();
  await page.getByText('-$3.00', { exact: true }).waitFor();
  await page.getByText('¥46.77', { exact: true }).waitFor();
  const payButton = page.getByRole('button', { name: '立即支付', exact: true });
  await payButton.click();
  await page.locator('.toast-warning').getByText('订单已取消。', { exact: true }).waitFor();
  await payButton.waitFor({ state: 'hidden' });
  assert(checkoutCancelled);
  checkoutCancelled = false;
  const sampleOrders = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, status: 2, trade_no: 'sample' + i,
    total_amount: 1000, currency_symbol: '¥', created_at: now, period: 'month_price', plan: { name: 'Lite' } }));
  const releaseOrders = holdSkeletonRequest(url => url.pathname.endsWith('/user/order/fetch'), sampleOrders);
  await navigate('/orders');
  await page.locator('.order-placeholders .pagination').waitFor();
  // The route entrance animation temporarily changes the table's offsetParent.
  await page.waitForFunction(() => document.querySelector('.orders-container')?.getAnimations().length === 0);
  const orderLayout = async () => {
    const positions = [];
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      positions.push(await page.locator('.order-table').evaluate(table => [table.offsetTop, table.rows[1].offsetTop, table.rows.length, table.rows[1].offsetHeight]));
    }
    return positions;
  };
  const beforeOrders = await orderLayout();
  releaseOrders();
  await page.locator('.orders-content .page-info').waitFor();
  const afterOrders = await orderLayout();
  console.log('Order geometry', JSON.stringify({ beforeOrders, afterOrders }));
  assert.deepEqual(beforeOrders, afterOrders);
  await navigate('/more');
  await page.locator('.order-table').waitFor({ state: 'hidden' });
  emptyOrders = true;
  await page.setViewportSize({ width: 360, height: 662 });
  await navigate('/orders');
  const emptyCard = page.locator('.orders-empty');
  await emptyCard.waitFor();
  assert.equal(await emptyCard.evaluate(el => getComputedStyle(el).borderRadius), '12px');
  await navigate('/mobile/tickets');
  await page.getByText(ticket.subject, { exact: true }).click();
  const replyBox = page.locator('.reply-box');
  const checkScrollBoundary = async selector => {
    const region = page.locator(selector);
    await region.waitFor();
    assert.equal(await region.evaluate(el => getComputedStyle(el).overscrollBehaviorY), 'contain', selector);
  };
  await checkScrollBoundary('.messages-container');
  await checkScrollBoundary('.reply-box textarea');
  for (const width of [360, 768]) {
    await page.setViewportSize({ width, height: 662 });
    await page.waitForFunction(() => {
      const reply = document.querySelector('.reply-box');
      const nav = document.querySelector('.slide-tabs-wrapper');
      return reply && nav && reply.getBoundingClientRect().bottom <= nav.getBoundingClientRect().top;
    });
  }
  await page.setViewportSize({ width: 360, height: 662 });
  await replyBox.locator('textarea').fill('Mobile reply submitted');
  await replyBox.locator('.send-btn').last().click();
  await page.locator('.message-text').getByText('Mobile reply submitted', { exact: true }).waitFor();
  console.log('PASS: mobile order empty card and ticket reply above bottom navigation');
  await page.setViewportSize({ width: 1280, height: 660 });
  await toggleSidebar.click();
  await sidebar.locator('a[href$="/tickets"]').click();
  await page.waitForURL('**/#/tickets');
  await toggleSidebar.click();
  await moreTab.waitFor();
  assert.equal(await visibleFace.textContent(), '返回');
  await page.locator('.ticket-list .ticket-item').filter({ hasText: ticket.subject }).click();
  await checkScrollBoundary('.ticket-list');
  await checkScrollBoundary('.ticket-detail-content');
  await checkScrollBoundary('.reply-container textarea');
  console.log('PASS: ticket panes and reply fields contain vertical scrolling');
  await moreTab.click();
  await page.waitForURL('**/#/more');
  assert.equal(await visibleFace.textContent(), '更多');
  console.log('PASS: closing the sidebar on tickets shows Back and opens More');
  emptyOrders = false;
  await page.setViewportSize({ width: 1440, height: 900 });
  await navigate('/orders');
  await page.getByText('$7.00', { exact: true }).waitFor();
  await page.getByText('¥9.00', { exact: true }).waitFor();
  const cancelButton = page.locator('.cancel-button').and(page.getByRole('button', { name: '取消订单', exact: true })).filter({ visible: true }).first();
  assert(await cancelButton.isEnabled());
  await cancelButton.click();
  let cancellationMessage;
  const captureCancellationDialog = async dialog => { cancellationMessage = dialog.message(); await dialog.accept(); };
  page.once('dialog', captureCancellationDialog);
  await page.getByRole('button', { name: '确认', exact: true }).click();
  const heldOrder = page.getByRole('button', { name: /付款链接已生成，1 分 \d+ 秒后可取消/ });
  await heldOrder.waitFor();
  assert(await heldOrder.isDisabled());
  assert.equal(cancelAttempts, 1);
  assert.equal(cancellationMessage, undefined);
  page.off('dialog', captureCancellationDialog);
  assert.equal(await page.locator('.toast-error').filter({ hasText: /付款链接|取消订单/ }).count(), 0);
  await page.evaluate(() => { window.testNow += 91000; });
  await page.locator('.cancel-button:enabled').filter({ visible: true }).waitFor();
  assert(await cancelButton.isEnabled());
  await page.goto(origin + '#/payment?trade_no=legacy');
  await page.reload();
  await page.locator('.order-info .final').filter({ hasText: '¥7.00' }).waitFor();
  await page.getByText(/付款链接已生成，2 分 \d+ 秒后可取消/).waitFor();
  const detailCancel = page.getByRole('button', { name: '取消订单', exact: true });
  assert(await detailCancel.isDisabled());
  await page.evaluate(() => { window.testNow += 151000; });
  await page.getByText(/付款链接已生成，\d+ 分 \d+ 秒后可取消/).waitFor({ state: 'hidden' });
  assert(await detailCancel.isEnabled());
  await detailCancel.click();
  await page.locator('.cancel-modal .confirm-btn').click();
  await page.getByText(/付款链接已生成，1 分 \d+ 秒后可取消/).waitFor();
  assert(await detailCancel.isDisabled());
  assert.equal(cancelAttempts, 2);
  assert.equal(await page.locator('.toast-error').filter({ hasText: /付款链接|取消订单/ }).count(), 0);
  for (const [width, expected] of [[1440, 270], [375, 180]]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.locator('.method-icon').evaluate(el => el.getBoundingClientRect().width), expected);
  }
  await navigate('/nodes');
  machineAccess = false;
  const beforeMachineRequests = machineRequests();
  await page.locator('.more-btn').first().click();
  await purchaseHint.waitFor();
  assert.equal(machineRequests(), beforeMachineRequests + 1);
  assert.equal(await page.locator('.modal-probe-link').count(), 0);
  await page.locator('.modal-close-btn').click();
  machineAccess = true;
  failCharts = true;
  const releaseMachine = holdSkeletonRequest(url => url.pathname.endsWith('/server/machine'));
  const detailButton = page.locator('.more-btn').first();
  const pendingMachine = page.waitForRequest('**/server/machine*');
  await detailButton.hover();
  await pendingMachine;
  await detailButton.click();
  await page.locator('.probe-summary[aria-busy=true]').waitFor();
  assert.match(await page.locator('.probe-meta-grid').innerText(), /hysteria/i);
  assert.equal(machineRequests(), beforeMachineRequests + 2);
  releaseMachine();
  const retry = page.locator('.node-detail-modal-overlay [role=alert] button');
  await retry.waitFor();
  await retry.click();
  await Promise.race([chartRetryRequested, new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error('chart retry did not reach network')), 12000);
    timer.unref();
  })]);
  await page.locator('.node-detail-modal-overlay [role=status]').waitFor();
  await page.locator('.modal-close-btn').click();
  releaseCharts();
  await page.locator('.more-btn').first().click();
  await page.locator('.probe-chart-canvas canvas').first().waitFor();
  assert.equal(chartAttempts, 2);
  assert.equal(await page.locator('.probe-reset time').innerText(), '2028-02-29');
  machine.machine.traffic_quota.next_reset_date = null;
  await page.setViewportSize({ width: 375, height: 640 });
  await page.locator('.node-detail-modal-body').evaluate(body => { body.scrollTop = body.scrollHeight; });
  // The toolbar now follows the page. Test overlap with its avatar on screen.
  await page.evaluate(() => { document.body.scrollTop = 0; });
  assert(await page.locator('.modal-close-btn').evaluate(btn => {
    const rect = btn.getBoundingClientRect();
    const avatar = document.querySelector('.user-avatar-container').getBoundingClientRect();
    return btn.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)) &&
      !!document.elementFromPoint(avatar.x + avatar.width / 2, avatar.y + avatar.height / 2).closest('.node-detail-modal-overlay');
  }), 'node details must cover the avatar and keep the close button reachable');
  assert.equal(await page.locator('.node-detail-modal-overlay [role=alert]').count(), 0);
  await page.locator('.modal-close-btn').click();
  await page.locator('.more-btn').first().click();
  await page.locator('.probe-chart-canvas canvas').first().waitFor();
  assert.equal(chartAttempts, 2);
  assert(await page.locator('.probe-traffic').isVisible());
  assert.equal(await page.locator('.probe-reset').count(), 0);
  languageRegression = true;
  failCharts = false;
  // Reload clears the intentionally failed module URL before independent locale checks.
  await page.reload();
  const changeLanguage = async label => {
    await page.locator('.language-btn').click();
    await page.getByText(label, { exact: true }).last().click();
    const locale = label === 'English' ? 'en-US' : 'zh-CN';
    await page.waitForFunction(locale => localStorage.getItem('language') === locale
      && document.documentElement.lang === locale, locale);
  };
  await navigate('/dashboard');
  await changeLanguage('English');
  await page.getByText('Current exit IP check', { exact: true }).waitFor();
  assert.equal(await page.locator('#termsLabel').textContent(), 'Terms & Privacy');
  await page.locator('#termsLabel').click();
  await page.getByRole('heading', { name: 'Terms of Service', exact: true }).waitFor();
  assert(!/[\u3400-\u9fff]/u.test(await page.locator('.legal-dialog').innerText()));
  await page.locator('.legal-dialog-close').click();
  assert.equal(await page.locator('.client-guide-tabs').getAttribute('aria-label'), 'Select operating system');
  const tools = page.locator('.dashboard-tools');
  await tools.locator('.ip-card-image.ready').waitFor();
  const exitCard = new URL(await tools.locator('.ip-card-image').getAttribute('src'));
  assert.equal(exitCard.searchParams.get('style'), 'minimal');
  assert.equal(exitCard.searchParams.get('sticker'), 'none');
  const platforms = tools.locator('.client-guide-tab');
  assert.equal(await platforms.count(), 4);
  const downloadLayout = () => tools.evaluate(root =>
    ['.ip-check-card', '.ip-card-display', '.client-guide-section', '.client-download-item'].map(selector => {
      const el = root.querySelector(selector);
      return [el.offsetWidth, el.offsetHeight];
    }));
  const initialDownloadLayout = await downloadLayout();
  for (const index of [0, 1, 3, 2]) {
    await platforms.nth(index).click();
    assert.equal(await platforms.nth(index).getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await downloadLayout(), initialDownloadLayout, 'switching platforms must not resize the dashboard tools');
    const links = tools.locator('.client-download-item');
    assert(await links.evaluateAll(items => items.length > 0 && items.every(link => link.href && link.getAttribute('aria-label'))));
  }
  assert(!/[\u3400-\u9fff]/u.test(await page.locator('.client-guide-section').innerText()));
  await page.getByText('服务器购买建议', { exact: true }).waitFor();
  const noticeTrigger = page.locator('.notice-item .notice-details');
  assert(await noticeTrigger.evaluate(el => el === el.parentElement.lastElementChild));
  await noticeTrigger.click();
  await page.locator('.notice-modal').getByText('节点页面可以前往探针查看服务器状态。', { exact: true }).waitFor();
  const noticeModal = page.locator('.notice-modal');
  const previousNotice = noticeModal.getByRole('button', { name: 'Previous', exact: true });
  const nextNotice = noticeModal.getByRole('button', { name: 'Next', exact: true });
  const noticeBody = noticeModal.locator('.notice-modal-content');
  const noticeTopInset = () => noticeBody.evaluate(body =>
    body.querySelector('.notice-content').firstElementChild.getBoundingClientRect().top - body.getBoundingClientRect().top
  );
  const noticeLayout = () => noticeModal.evaluate(async modal => {
    // Responsive button padding transitions can temporarily wrap the footer.
    await new Promise(resolve => requestAnimationFrame(resolve));
    await Promise.allSettled(modal.getAnimations({ subtree: true })
      .filter(animation => Number.isFinite(animation.effect.getComputedTiming().endTime))
      .map(animation => animation.finished));
    const { x, y, width, height } = modal.getBoundingClientRect();
    return [x, y, width, height, modal.querySelector('.notice-modal-footer').getBoundingClientRect().top];
  });
  const previousViewport = page.viewportSize();
  for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    const initialLayout = await noticeLayout();
    const initialTopInset = await noticeTopInset();
    await previousNotice.click();
    await noticeModal.getByRole('heading', { name: 'Next notice', exact: true }).waitFor();
    await nextNotice.click();
    await noticeModal.getByRole('heading', { name: '服务器购买建议', exact: true }).waitFor();
    for (const button of [previousNotice, nextNotice]) {
      assert(await button.isVisible());
      const { x, y, width, height } = await button.boundingBox();
      assert(x >= 0 && y >= 0 && x + width <= viewport.width && y + height <= viewport.height);
      if (viewport.width === 320) assert(height >= 44);
    }
    await nextNotice.click();
    await noticeModal.getByRole('heading', { name: 'Next notice', exact: true }).waitFor();
    await noticeModal.getByText('Next notice body', { exact: true }).waitFor();
    assert.deepEqual(await noticeLayout(), initialLayout, 'longer notice must keep dialog and footer in place');
    assert.equal(await noticeTopInset(), initialTopInset, 'heading and paragraph must start at the same inset');
    assert(await noticeBody.evaluate(body => { body.scrollTop = body.scrollHeight; return body.scrollTop > 0; }));
    await previousNotice.click();
    await noticeModal.getByRole('heading', { name: '服务器购买建议', exact: true }).waitFor();
    assert.deepEqual(await noticeLayout(), initialLayout);
    assert.equal(await noticeBody.evaluate(body => body.scrollTop), 0);
  }
  await page.setViewportSize(previousViewport);
  await page.evaluate(() => window.tickNoticeRotation());
  assert.equal(await page.locator('.notice-modal .popup-title').textContent(), '服务器购买建议');
  const noticeDialog = page.getByRole('dialog', { name: '服务器购买建议' });
  const noticeHeaderClose = noticeDialog.locator('.popup-close-btn');
  assert.equal(await noticeDialog.locator('.notice-modal-footer button').count(), 2);
  assert(await noticeDialog.locator('.notice-modal-footer').evaluate(el => {
    const right = el.clientWidth - parseFloat(getComputedStyle(el).paddingRight);
    const last = el.lastElementChild;
    return Math.abs(last.getBoundingClientRect().right - el.getBoundingClientRect().left - right) < 2;
  }), 'notice controls should align to the right edge');
  assert(await noticeDialog.evaluate(dialog => dialog.matches(':modal')));
  await noticeHeaderClose.focus();
  await page.keyboard.press('Shift+Tab');
  assert(await nextNotice.evaluate(button => document.activeElement === button));
  await page.keyboard.press('Tab');
  assert(await noticeHeaderClose.evaluate(button => document.activeElement === button));
  await page.keyboard.press('Escape');
  await noticeDialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.matches('.notice-card .notice-details'));
  await page.evaluate(() => {
    window.noticeSlideDistances = [];
    window.noticeNav = document.querySelector('.notice-item .notice-nav');
    document.addEventListener('transitionrun', event => {
      if (event.propertyName !== 'transform' || !event.target.matches('.notice-slide')) return;
      const animation = event.target.getAnimations().find(animation => animation.transitionProperty === 'transform');
      if (!animation) return;
      const [start, end] = animation.effect.getKeyframes();
      window.noticeSlideDistances.push(new DOMMatrix(end.transform).m41 - new DOMMatrix(start.transform).m41);
    });
    window.tickNoticeRotation();
  });
  await page.locator('.notice-item .notice-title').getByText('Next notice', { exact: true }).waitFor();
  assert(await page.locator('.notice-preview').evaluate(el => {
    const style = getComputedStyle(el);
    return el.textContent.startsWith('Next notice body') && style.webkitLineClamp === '2' &&
      style.overflow === 'hidden' && el.clientHeight === 2 * parseFloat(style.lineHeight);
  }), 'keep the body intact when its first heading only partly matches the title, limited to two lines');
  await page.waitForFunction(() => window.noticeSlideDistances.length === 2);
  await page.evaluate(() => window.tickNoticeRotation());
  await page.locator('.notice-item .notice-title').getByText('服务器购买建议', { exact: true }).waitFor();
  await page.waitForFunction(() => window.noticeSlideDistances.length === 4);
  const oldRotation = await page.evaluate(() => window.noticeRotationId);
  await page.locator('.notice-item .btn-notice').first().click();
  await page.locator('.notice-item .notice-title').getByText('Next notice', { exact: true }).waitFor();
  await page.waitForFunction(() => window.noticeSlideDistances.length === 6);
  await page.locator('.notice-item .notice-next').click();
  await page.waitForFunction(() => window.noticeSlideDistances.length === 8);
  assert(await page.evaluate(() => window.noticeNav === document.querySelector('.notice-item .notice-nav')), 'keep the announcement controls mounted');
  assert.deepEqual(await page.evaluate(() => window.noticeSlideDistances.map(Math.sign)), [-1, -1, -1, -1, 1, 1, -1, -1]);
  assert.notEqual(await page.evaluate(() => window.noticeRotationId), oldRotation, 'manual navigation must start a fresh interval');
  await page.evaluate(id => window.tickNoticeRotation(id), oldRotation);
  assert.equal(await page.locator('.notice-item .notice-title').last().textContent(), '服务器购买建议');
  await changeLanguage('简体中文');
  await page.getByText('当前出口检测', { exact: true }).waitFor();
  await page.getByText('服务器购买建议', { exact: true }).waitFor();
  await noticeTrigger.click();
  await noticeDialog.getByText('节点页面可以前往探针查看服务器状态。', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await noticeDialog.waitFor({ state: 'hidden' });
  await changeLanguage('English');
  await page.evaluate(() => { window.testNow += 31000; });
  await navigate('/shop');
  await page.locator('.plan-card .card-title').filter({ hasText: /^Standard 标准$/ }).waitFor();
  await page.getByText('📦 每月 1000 GB 流量', { exact: true }).waitFor();
  await page.locator('.discount-info').filter({ hasText: /Quarterly: save about \d+% \(\$[\d.]+\)/ }).waitFor();
  await page.getByText('⭐ 包含CN2 GIA、AS9929、CMIN2三网优化线路', { exact: true }).waitFor();
  await page.getByText('📱 支持 10 台设备同时在线', { exact: true }).waitFor();
  await changeLanguage('简体中文');
  await page.getByText('Standard 标准', { exact: true }).waitFor();
  await page.getByText('📦 每月 1000 GB 流量', { exact: true }).waitFor();
  await changeLanguage('English');
  orderCurrencyGate = holdCurrency();
  await Promise.all([page.waitForRequest(request => new URL(request.url()).searchParams.get('id') === '1'),
    navigate('/order-confirm?id=1&period=month_price')]);
  assert.equal(await page.locator('.period-price, .summary-row.total .summary-value:not(.skeleton-text)').count(), 0);
  assert(await page.locator('.btn-order').isDisabled());
  orderCurrencyGate.release();
  const currencyRetry = page.getByRole('alert').getByRole('button', { name: 'Retry' });
  await currencyRetry.waitFor();
  assert(await page.locator('.btn-order').isDisabled());
  orderCurrency = 'CNY';
  invalidOrderCurrency = false;
  await currencyRetry.click();
  const total = page.locator('.summary-row.total .summary-value:not(.skeleton-text)');
  await total.filter({ hasText: '¥66.82' }).waitFor();
  await page.locator('.period-price .amount').filter({ hasText: '¥66.82' }).waitFor();
  await page.locator('.btn-order').click();
  const confirmOrder = page.locator('.order-confirm-modal .btn-confirm');
  if (await confirmOrder.count()) await confirmOrder.click();
  await total.filter({ hasText: '$10.00' }).waitFor();
  await page.locator('.period-price .amount').filter({ hasText: '$10.00' }).waitFor();
  await page.getByText('📦 每月 1000 GB 流量', { exact: true }).waitFor();
  await page.getByText('⭐ 包含CN2 GIA、AS9929、CMIN2三网优化线路', { exact: true }).waitFor();
  await changeLanguage('简体中文');
  await page.getByText('Standard 标准', { exact: true }).waitFor();
  await changeLanguage('English');
  await navigate('/payment?trade_no=mock');
  await page.locator('.product-info .info-value').filter({ hasText: /^Standard 标准$/ }).waitFor();
  await changeLanguage('简体中文');
  await page.getByText('Standard 标准', { exact: true }).waitFor();
  await changeLanguage('English');
  await page.reload();
  assert.equal(await page.evaluate(() => localStorage.getItem('language')), 'en-US');
  await navigate('/dashboard');
  await page.getByText('Current exit IP check', { exact: true }).waitFor();
  await navigate('/nodes');
  await page.getByText('United States S12｜10x', { exact: true }).waitFor();
  const monitorLink = page.getByRole('link', { name: 'Open server monitor', exact: true });
  await monitorLink.waitFor();
  assert.equal(await monitorLink.innerText(), page.viewportSize().width <= 520 ? 'Monitor' : 'Open server monitor');
  await page.locator('.more-btn').first().click();
  await page.locator('.probe-chart-canvas canvas').first().waitFor();
  assert(!/[\u3400-\u9fff]/u.test(await page.locator('.node-detail-modal-container').innerText()));
  await page.locator('.modal-close-btn').click();
  await changeLanguage('简体中文');
  await page.getByText('美国S12｜10倍', { exact: true }).waitFor();
  for (const previous of ['zh-TW', 'ja-JP', 'ko-KR', 'ru-RU', 'fa-IR', 'vi-VN', 'invalid']) {
    const expected = previous.startsWith('zh') ? 'zh-CN' : 'en-US';
    await page.evaluate(previous => localStorage.setItem('language', previous), previous);
    await page.reload();
    await page.waitForFunction(expected => localStorage.getItem('language') === expected
      && document.documentElement.lang === expected, expected);
    await page.getByText(expected === 'zh-CN' ? '美国S12｜10倍' : 'United States S12｜10x', { exact: true }).waitFor();
  }
  assert(!requests.some(url => /\/(?:vi-VN|zh-TW|ja-JP|ko-KR|ru-RU|fa-IR)-/.test(url)));
  await page.evaluate(() => {
    window.addEventListener('contextmenu', event => {
      document.body.dataset.contextMenuPrevented = String(event.defaultPrevented);
    }, { once: true });
  });
  const { width, height } = page.viewportSize();
  await page.mouse.click(width - 2, height - 2, { button: 'right' });
  assert.equal(await page.locator('body').getAttribute('data-context-menu-prevented'), 'false');
  assert.equal(await page.locator('.custom-context-menu').count(), 0);
  googleEnabled = true;
  await page.route(url => url.origin === 'https://accounts.google.com' && url.pathname === '/mock', route => {
    const target = new URL(route.request().url()).searchParams.get('target');
    assert(['profile', 'login'].includes(target));
    const callback = origin + '#/' + target + '?google=ready';
    return route.fulfill({ contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(callback) + ')</script>' });
  });
  await changeLanguage('简体中文');
  let releaseGoogleStatus;
  const profileStatusGate = new Promise(resolve => { releaseGoogleStatus = resolve; });
  await page.route('**/api/v1/user/google/status', async route => {
    await profileStatusGate;
    await route.fallback();
  }, { times: 1 });
  let telegramLinked = false;
  await page.route('**/api/v1/user/telegram/binding', route => route.fulfill({ json: { data: { linked: telegramLinked } } }));
  const releaseProfile = holdSkeletonRequest(url => url.pathname === '/api/v1/user/info');
  await page.goto(origin + '#/profile');
  await checkSkeleton('.profile-skeleton', '.skeleton-title');
  await page.evaluate(() => document.body.classList.toggle('dark-theme'));
  await checkSkeleton('.profile-skeleton', '.skeleton-title');
  await page.evaluate(() => document.body.classList.toggle('dark-theme'));
  releaseProfile();
  console.log('PASS: delayed content requests render visible skeletons for nodes, documents and profile');
  const googleRow = page.locator('.google-account');
  const telegramRow = page.locator('.telegram-binding');
  const googlePassword = page.getByLabel('确认当前密码');
  const googleConnect = page.getByRole('button', { name: '绑定 Google', exact: true });
  const telegramConnect = telegramRow.getByRole('button', { name: '绑定 Telegram', exact: true });
  await googleRow.getByText('正在查询…', { exact: true }).waitFor();
  await telegramConnect.waitFor();
  // The route's entrance transform temporarily changes offsetParent.
  const telegramTop = () => telegramRow.evaluate(row => Math.round(
    row.getBoundingClientRect().top - row.closest('.profile-container').getBoundingClientRect().top
  ));
  const initialTelegramTop = await telegramTop();
  releaseGoogleStatus();
  await googleConnect.waitFor();
  assert.equal(await telegramTop(), initialTelegramTop, 'Google status must not move the Telegram row');
  const legalEntry = page.locator('.profile-content').getByRole('button', { name: '条款与隐私' });
  const reader = page.locator('#legalDialog[open]');
  const legalContent = reader.locator('#legalDialogContent');
  await legalEntry.click();
  await reader.getByRole('button', { name: '服务条款', pressed: true }).waitFor();
  assert.equal(await legalContent.locator('h3').count(), 8);
  await legalContent.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await reader.getByRole('button', { name: '隐私政策' }).click();
  assert.equal(await legalContent.locator('h3').count(), 7);
  assert.equal(await legalContent.evaluate(el => el.scrollTop), 0);
  await page.keyboard.press('Escape');
  await reader.waitFor({ state: 'hidden' });
  assert(await legalEntry.evaluate(el => el === document.activeElement));
  const bindingUrl = 'https://oauth.telegram.org/auth?state=binding';
  await page.route(bindingUrl, route => route.fulfill({ contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(origin + '#/profile?telegram_binding=ready') + ')</script>' }));
  for (const action of ['start', 'finish']) {
    await page.route('**/api/v1/passport/telegram/binding-' + action, route => {
      assert.equal(route.request().method(), 'POST');
      assert(route.request().headers().authorization);
      if (action === 'finish') telegramLinked = true;
      return route.fulfill({ json: { data: action === 'start' ? { url: bindingUrl } : { result: 'ok' } } });
    });
  }
  await page.route('**/api/v1/passport/telegram/binding-finish', route => route.fulfill({ json: { data: { result: 'conflict' } } }), { times: 1 });
  await telegramConnect.click();
  await page.getByText('已绑定其他账号', { exact: true }).waitFor();
  await telegramConnect.waitFor();
  assert(!telegramLinked);
  const [bindingFinished] = await Promise.all([page.waitForResponse(res => res.url().endsWith('/telegram/binding-finish')), telegramConnect.click()]);
  assert(bindingFinished.ok());
  await page.waitForURL('**/#/profile');
  await page.route('**/api/v1/user/telegram/unlink', route => {
    assert.equal(route.request().method(), 'POST');
    assert(route.request().headers().authorization);
    telegramLinked = false;
    return route.fulfill({ json: { data: { linked: false } } });
  });
  const telegramUnlink = telegramRow.getByRole('button', { name: '解除绑定', exact: true });
  await telegramUnlink.waitFor();
  assert.equal(await telegramRow.getByRole('button').count(), 1);
  page.once('dialog', dialog => dialog.dismiss());
  await telegramUnlink.click();
  assert(telegramLinked);
  page.once('dialog', dialog => dialog.accept());
  await telegramUnlink.click();
  await page.getByRole('button', { name: '绑定 Telegram', exact: true }).waitFor();
  assert(!telegramLinked);
  assert.equal(await page.locator('.top-toolbar .gift-btn').count(), 0);
  await page.locator('.avatar-wrapper').click();
  const avatarMenu = page.locator('.user-avatar-container .dropdown-menu');
  assert.deepEqual(await avatarMenu.locator('.menu-item').allInnerTexts(), ['账号', '头像', '退出']);
  const avatarViewport = page.viewportSize();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 760 });
    await page.waitForFunction(() => {
      const menu = document.querySelector('.user-avatar-container .dropdown-menu');
      const rect = menu?.getBoundingClientRect();
      return rect && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight &&
        [...menu.querySelectorAll('.menu-item')].every(item => item.offsetLeft >= 6 && item.offsetWidth <= menu.clientWidth - 12);
    });
  }
  await page.setViewportSize(avatarViewport);
  await avatarMenu.getByRole('button', { name: '头像' }).click();
  await avatarMenu.getByRole('button', { name: '猫咪' }).click();
  await page.locator('.identity-avatar .tabler-icon-cat, .identity-avatar .icon-tabler-cat').first().waitFor();
  await page.locator('.avatar-wrapper').click();
  await avatarMenu.getByRole('link', { name: '账号' }).click();
  const giftCard = page.locator('.gift-card-form');
  await giftCard.waitFor();
  await giftCard.locator('input').fill(' REGRESSION-TRIAL ');
  const redemption = page.waitForResponse(res => res.url().endsWith('/user/gift-card/redeem'));
  await giftCard.getByRole('button').click();
  assert.equal((await redemption).status(), 200);
  await page.waitForFunction(() => document.querySelector('.gift-card-form input')?.value === '');
  assert.equal(await page.locator('.device-item').count(), 1, 'a session with missing browser information must render');
  assert.equal(await googleConnect.getAttribute('aria-expanded'), 'false');
  assert.equal(await googlePassword.isVisible(), false);
  const googleViewport = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 740 });
  await googleConnect.click();
  assert.equal(await googlePassword.evaluate(input => input === document.activeElement), true);
  const googleCard = await page.locator('.google-account').boundingBox();
  const passwordBounds = await googlePassword.boundingBox();
  assert(passwordBounds.x >= googleCard.x && passwordBounds.x + passwordBounds.width <= googleCard.x + googleCard.width);
  await googlePassword.fill('discarded');
  await page.locator('#google-account-form').getByRole('button', { name: '取消', exact: true }).click();
  assert.equal(await googleConnect.evaluate(button => button === document.activeElement), true);
  await page.setViewportSize(googleViewport);
  await googleConnect.click();
  assert.equal(await googlePassword.inputValue(), '');
  const googleContinue = page.getByRole('button', { name: '继续绑定', exact: true });
  await page.route('**/api/v1/user/google/start', route => route.fulfill({ status: 400, json: { status: 'fail', message: 'Invalid password' } }), { times: 1 });
  await googlePassword.fill('wrong-password');
  await googleContinue.click();
  await googleRow.getByText('授权操作未完成。请检查当前密码后重试。', { exact: true }).waitFor();
  await page.route('**/api/v1/user/google/finish', route => route.fulfill({ status: 409, json: { status: 'fail', message: 'This Google account is already linked.' } }), { times: 1 });
  await googlePassword.fill('mock-password');
  await googleContinue.click();
  await page.getByText('已绑定其他账号', { exact: true }).waitFor();
  assert(!googleBound);
  await googleConnect.click();
  await googlePassword.fill('mock-password');
  await googleContinue.click();
  await page.getByText('已绑定 Google。', { exact: true }).waitFor().catch(async error => {
    throw new Error('Google bind failed at ' + page.url() + '; attempts: ' + googleStarts + '; bound: ' + googleBound +
      '; status: ' + (await page.locator('.google-authorization').allTextContents()).join(' ') + '; errors: ' + errors.join('; '), { cause: error });
  });
  const googleUnlink = googleRow.getByRole('button', { name: '解除绑定', exact: true });
  await googleUnlink.waitFor();
  assert.equal(await googleRow.getByRole('button').count(), 1);
  await googleUnlink.click();
  await googlePassword.fill('mock-password');
  await page.getByRole('button', { name: '确认解绑', exact: true }).click();
  await page.getByText('已解绑 Google。', { exact: true }).waitFor();
  assert.equal(await googlePassword.isVisible(), false);
  const unauthenticatedProfileReads = [];
  const profileApi = url => ['info', 'getSubscribe', 'google/status', 'telegram/binding']
    .some(path => url.pathname === '/api/v1/user/' + path);
  const rejectUnauthenticatedProfileRead = route => {
    if (route.request().headers().authorization) return route.fallback();
    unauthenticatedProfileReads.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 403, json: { message: 'Not authenticated' } });
  };
  await page.route(profileApi, rejectUnauthenticatedProfileRead);
  await page.locator('.avatar-wrapper').click();
  await page.locator('.logout-item').click();
  await page.waitForURL('**/#/login');
  await page.getByRole('button', { name: '使用 Google 登录', exact: true }).waitFor();
  assert.deepEqual(unauthenticatedProfileReads, [], 'Sign-out must not remount the profile without credentials');
  assert.equal(await page.locator('.toast-error').count(), 0);
  await page.unroute(profileApi, rejectUnauthenticatedProfileRead);
  console.log('PASS: profile sign-out reaches login without unauthenticated profile requests or error toasts');
  await page.getByRole('button', { name: '使用 Google 登录', exact: true }).click();
  await page.waitForURL('**/#/dashboard');
  assert.equal(googleStarts, 3);
  googleSignup = true;
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(origin + '#/login');
  loginCaptchaRequired = 0;
  loginConfigGate = holdCurrency();
  googleStatusGate = holdCurrency();
  await page.reload();
  const googleButton = page.getByRole('button', { name: '使用 Google 登录', exact: true });
  await googleButton.waitFor();
  assert(await googleButton.isDisabled());
  const create = page.getByRole('link', { name: '创建账户', exact: true });
  const boundsBefore = await create.boundingBox();
  assert.equal(await page.locator('.auth-form .login-captcha').count(), 0);
  const configLoaded = page.waitForResponse(r => r.url().includes('/guest/comm/config') && r.ok());
  loginConfigGate.release();
  googleStatusGate.release();
  loginConfigGate = googleStatusGate = undefined;
  await configLoaded;
  await page.waitForFunction(() => document.querySelector('.google-sign-in')?.disabled === false);
  assert.equal(await page.locator('.auth-form .login-captcha').count(), 0);
  assert(Math.abs((await create.boundingBox()).y - boundsBefore.y) <= 2, 'Disabled CAPTCHA or late Google status moved the footer');
  assert.equal(await page.getByText('首次使用 Google 登录即创建账户', { exact: false }).count(), 0);
  loginCaptchaRequired = 0;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(() => document.querySelector('.auth-form button[type=submit]')?.disabled === false);
  assert.equal(await page.locator('.auth-form .login-captcha').count(), 0);
  await page.locator('input[type=email]').fill('test@example.test');
  await page.locator('input[type=password]').fill('mock-password');
  loginCaptchaRequired = 1;
  await page.locator('.auth-form button[type=submit]').click();
  await page.locator('.auth-form [data-test-captcha]').waitFor();
  assert.equal(loginAttempts, 2, 'do not post credentials with stale CAPTCHA config');
  loginCaptchaRequired = 0;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForFunction(() => document.querySelector('.auth-form button[type=submit]')?.disabled === false);
  console.log('PASS: open login switches CAPTCHA off and on without a reload');
  googleLink = true;
  await googleButton.click();
  const linkTitle = page.getByRole('heading', { name: '绑定 Google 账号' });
  await linkTitle.waitFor();
  assert.equal(await page.locator('.auth-form').count(), 0);
  assert.equal(await page.locator('.turnstile-widget').count(), 0);
  assert(await page.getByLabel('ZINC NET 密码').isVisible());
  assert(await linkTitle.evaluate(el => document.activeElement === el));
  await page.getByRole('button', { name: '返回登录' }).click();
  await create.waitFor();
  googleLink = false;
  await page.getByRole('button', { name: '使用 Google 登录', exact: true }).click();
  await page.getByText('new@example.test', { exact: true }).waitFor();
  assert.equal(await page.locator('.auth-form').count(), 0);
  assert.equal(googleCompleted, 0);
  await page.getByRole('button', { name: 'Mock CAPTCHA', exact: true }).click();
  await page.waitForURL('**/#/dashboard');
  assert.equal(googleCompleted, 1);
  console.log('PASS: browser Google sign-in, connection and disconnection with mock authorization');
  const telegramUrl = 'https://oauth.telegram.org/auth?state=mock';
  await page.route('**/api/v1/passport/telegram/start', route => route.fulfill({ json: { data: { url: telegramUrl } } }));
  await page.route(telegramUrl, route => route.fulfill({ contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(origin + '#/login?telegram=ready') + ')</script>' }));
  await page.route('**/api/v1/passport/telegram/finish', route => route.fulfill({ json: { data: { result: 'ok', token: 'mock-token', auth_data: 'Bearer mock-auth' } } }));
  await context.clearCookies();
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(origin + '#/login');
  await page.reload();
  await page.setViewportSize({ width: 320, height: 740 });
  const googleIcon = page.getByRole('button', { name: /使用 Google 登录|Sign in with Google/ });
  const telegramIcon = page.getByRole('button', { name: /使用 Telegram 登录|Sign in with Telegram/ });
  await googleIcon.waitFor();
  assert(await telegramIcon.isVisible(), 'Telegram must render with Google, without a status request');
  for (const viewport of [{ width: 320, height: 740 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    const [googleBox, telegramBox] = await page.locator('.social-login-icon').evaluateAll(icons => icons.map(icon => icon.getBoundingClientRect().toJSON()));
    assert.equal(googleBox.y, telegramBox.y);
    assert.equal(googleBox.width, telegramBox.width);
    assert.equal(googleBox.height, telegramBox.height);
    assert(googleBox.height >= 44);
    assert.equal(await googleIcon.innerText(), '');
    assert.equal(await telegramIcon.innerText(), '');
  }
  await telegramIcon.click();
  await page.waitForURL('**/#/dashboard');
  console.log('PASS: Telegram icon renders immediately and mock official authorization signs in');
  await page.route('**/api/v1/passport/telegram/finish', route => route.fulfill({ json: { data: { result: 'signup', captcha: true, site_key: 'mock-site-key', invite: true } } }));
  await page.route('**/api/v1/passport/telegram/email', route => {
    assert.deepEqual(route.request().postDataJSON(), { email: 'telegram@example.test', turnstile_token: 'regression-captcha' });
    return route.fulfill({ json: { status: 'success', data: true } });
  });
  await page.route('**/api/v1/passport/telegram/register', route => {
    assert.deepEqual(route.request().postDataJSON(), { email: 'telegram@example.test', email_code: '123456', invite_code: 'invite' });
    return route.fulfill({ json: { data: { token: 'mock-token', auth_data: 'Bearer mock-auth' } } });
  });
  await context.clearCookies();
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(origin + '#/login');
  await page.reload();
  await page.setViewportSize({ width: 320, height: 740 });
  await telegramIcon.click();
  const signup = page.locator('.telegram-signup');
  await signup.getByRole('heading', { name: /继续 Telegram 登录|Continue with Telegram/ }).waitFor();
  assert.equal(await page.locator('.auth-form').count(), 0);
  assert.equal(await googleIcon.count(), 0);
  const codeRow = signup.locator('.social-auth-code-row');
  for (const viewport of [{ width: 320, height: 740 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    const [row, input, button] = await Promise.all([codeRow.boundingBox(), codeRow.locator('input').boundingBox(), codeRow.locator('button').boundingBox()]);
    assert(input.height >= 42 && input.x + input.width <= button.x && button.x + button.width <= row.x + row.width + 1);
  }
  await signup.getByRole('button', { name: /返回登录|Back to sign-in/ }).click();
  await page.locator('.auth-form').waitFor();
  await telegramIcon.click();
  await signup.locator('input[type=email]').fill('telegram@example.test');
  const sendTelegramCode = signup.getByRole('button', { name: /发送验证码|Send code/ });
  assert.equal(await sendTelegramCode.isEnabled(), false);
  await signup.locator('[data-test-captcha]').click();
  await sendTelegramCode.click();
  await signup.getByRole('button', { name: /验证码已发送|Code sent/ }).waitFor();
  await signup.locator('[autocomplete=one-time-code]').fill('123456');
  await signup.getByLabel(/邀请码|Invitation code/).fill('invite');
  await signup.getByRole('button', { name: /验证并登录|Verify and sign in/ }).click();
  await page.waitForURL('**/#/dashboard');
  console.log('PASS: new Telegram user verifies email and signs in after registration');
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  console.log('PASS: production package, mock login, legal, locales, cache/refresh, dashboard stability/refresh/retry/QR, docs race, flags/tags/layout, motion, payment icons and cancellation countdown, currency loading and retry, chart failure/retry, Chinese/English dashboard/notice/shop/order/payment/nodes, two-language menu, legal copy and legacy locale migration');
} finally {
  loginConfigGate?.release();
  googleStatusGate?.release();
  nodeChunk?.release();
  skeletonGate?.release();
  shopCurrencyGate?.release();
  orderCurrencyGate?.release();
  releaseStats?.();
  releaseDashboard?.();
  releaseEnglish?.();
  releaseCharts?.();
  await context.close();
  await browser.close();
}
