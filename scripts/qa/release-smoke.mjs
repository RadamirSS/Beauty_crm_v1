import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';

// This smoke test writes one fictional booking to the selected HTTPS deployment,
// then cancels it. It is deliberately opt-in and does not read local secret files.
if (process.env.CONFIRM_RELEASE_SMOKE !== 'yes') {
    throw new Error('Set CONFIRM_RELEASE_SMOKE=yes to authorize the fictional create/cancel smoke test.');
}
const base = new URL(process.env.RELEASE_BASE_URL || '');
if (base.protocol !== 'https:') throw new Error('RELEASE_BASE_URL must use HTTPS.');
const owner = {username: process.env.RELEASE_OWNER_USER, password: process.env.RELEASE_OWNER_PASSWORD};
const tester = {username: process.env.RELEASE_TESTER_USER, password: process.env.RELEASE_TESTER_PASSWORD};
for (const value of [...Object.values(owner), ...Object.values(tester)]) {
    if (!value) throw new Error('Provide owner and tester credentials through RELEASE_* environment variables.');
}
const expectedRevision = process.env.RELEASE_EXPECTED_REVISION || '';
const executablePath = process.env.QA_CHROMIUM_PATH;
const browser = await chromium.launch({headless: true, ...(executablePath ? {executablePath} : {})});
const results = {};
let booking;
async function readJson(response, label) {
    const body = await response.text();
    if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}.`);
    try { return JSON.parse(body); } catch { throw new Error(`${label} returned invalid JSON.`); }
}
async function login(page, credentials, count) {
    await page.goto(new URL('/studio/workspace/?lang=ru', base).href);
    await page.locator('input[autocomplete=username]').fill(credentials.username);
    await page.locator('input[autocomplete="current-password"]').fill(credentials.password);
    await page.locator('.login-panel button').click();
    await page.locator('#nav a').nth(count - 1).waitFor({state: 'attached'});
    assert.equal(await page.locator('#nav a').count(), count);
}
async function manage(token, action) {
    return readJson(await fetch(new URL('/studio/api/manage', base), {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({token, action}),
    }), `booking ${action}`);
}
try {
    for (const [name, path] of [['website', '/studio/demo.html'], ['booking', '/studio/prenota.html'], ['simulator', '/studio/chat.html']]) {
        const response = await fetch(new URL(path, base), {redirect: 'manual'});
        assert.equal(response.status, 200, `${name} page`);
        assert.match(await response.text(), /<html/i);
        results[name] = 'HTTP 200';
    }
    const health = await readJson(await fetch(new URL('/studio/api/health', base)), 'health');
    assert.equal(health.crmConfigured, true);
    if (expectedRevision) assert.equal(health.revision, expectedRevision);
    results.revision = health.revision;

    const context = await browser.newContext({viewport: {width: 1440, height: 960}});
    const ownerPage = await context.newPage();
    const pageErrors = [];
    ownerPage.on('pageerror', error => pageErrors.push(error.message));
    await login(ownerPage, owner, 14);
    const ownerSession = await readJson(await ownerPage.evaluate(() => fetch('/studio/api/workspace/session')), 'owner session');
    assert.equal(ownerSession.role, 'owner');
    results.owner = 'authenticated; 14 navigation sections';

    const catalog = await readJson(await fetch(new URL('/studio/api/catalog', base)), 'catalog');
    assert.ok(catalog.length > 0);
    const service = catalog[0];
    const provider = service.providers[0];
    let slot;
    for (let offset = 2; offset < 20 && !slot; offset++) {
        const day = new Date();
        day.setDate(day.getDate() + offset);
        const date = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Rome'}).format(day);
        const query = new URLSearchParams({serviceId: service.id, providerId: provider.id, date});
        const times = await readJson(await fetch(new URL('/studio/api/slots?' + query, base)), 'availability');
        if (times.length) slot = {date, time: times[0]};
    }
    assert.ok(slot, 'future available slot');
    const requestId = randomUUID();
    const phone = '+3934' + String(Date.now()).slice(-8);
    const created = await readJson(await fetch(new URL('/studio/api/book', base), {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: 'Pilot Release Check', email: `release-${requestId}@example.invalid`, phone,
            serviceId: service.id, providerId: provider.id, date: slot.date, time: slot.time,
            expectedPriceCents: Math.round(provider.price * 100), requestId}),
    }), 'public booking');
    booking = created;
    assert.ok(booking.id && booking.manageToken);

    const query = new URLSearchParams({serviceId: service.id, providerId: provider.id, date: slot.date});
    let times = await readJson(await fetch(new URL('/studio/api/slots?' + query, base)), 'booked availability');
    assert.ok(!times.includes(slot.time), 'booked time must disappear');
    const snapshotUrl = '/studio/api/workspace/snapshot?' + new URLSearchParams({from: slot.date, to: slot.date});
    const visible = await ownerPage.evaluate(async ({url, id}) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`owner snapshot HTTP ${response.status}`);
        return (await response.json()).appointments.some(item => String(item.id) === String(id));
    }, {url: snapshotUrl, id: booking.id});
    assert.ok(visible, 'booking must appear in owner calendar data');
    await manage(booking.manageToken, 'cancel');
    booking = null;
    times = await readJson(await fetch(new URL('/studio/api/slots?' + query, base)), 'canceled availability');
    assert.ok(times.includes(slot.time), 'canceled time must reopen');
    results.booking = 'created, visible to owner, canceled; slot reopened';

    const testerContext = await browser.newContext({viewport: {width: 1440, height: 960}});
    const testerPage = await testerContext.newPage();
    await login(testerPage, tester, 4);
    assert.equal(await testerPage.evaluate(async () => (await fetch('/studio/api/workspace/site-preview')).status), 403);
    results.tester = 'authenticated; 4 sections; owner-only preview denied';
    assert.deepEqual(pageErrors, []);
    await testerContext.close();
    await context.close();
} finally {
    if (booking?.manageToken) await manage(booking.manageToken, 'cancel').catch(() => {});
    await browser.close();
}
console.log(JSON.stringify(results, null, 2));
