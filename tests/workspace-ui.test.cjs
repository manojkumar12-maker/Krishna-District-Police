const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');

test('authenticated shell retains its IDs and all nine dashboard destinations', () => {
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'unique IDs');
    for (const id of ['loginScreen', 'loginEmail', 'loginPassword', 'loginBtn', 'loginError',
        'mainHeader', 'mainContainer', 'userRoleBadge', 'userEmail', 'dataCount',
        'excelFileInput', 'adminActions', 'personnelModal', 'poMainContent']) {
        assert.ok(ids.includes(id), id);
    }
    const destinations = [...html.matchAll(/<button[^>]+class="district-tile [^"]+"[^>]+onclick="showPage\('([^']+)'\)"/g)].map(m => m[1]);
    assert.deepEqual(destinations, ['erstwhile', 'krishnaNew', 'deputation', 'promotions',
        'probations', 'increments', 'conversions', 'districtTransfers', 'presidentialOrder']);
    for (const id of destinations) assert.ok(ids.includes(id + 'Count'), id);
    assert.equal((html.match(/class="tile-label">Coming soon/g) || []).length, 5);
    assert.match(html, /Open allocation workflow/);
});

test('login uses labelled form controls and real submit semantics', () => {
    assert.match(html, /<form[^>]+id="loginForm"/);
    assert.match(html, /<label for="loginEmail">/);
    assert.match(html, /<label for="loginPassword">/);
    assert.match(html, /id="loginBtn" type="submit"/);
    assert.match(html, /id="loginError" role="alert"/);
    assert.match(read('app.js'), /getElementById\('loginForm'\)\.addEventListener\('submit'/);
});

test('record tables remain semantic and inside named scroll regions', () => {
    for (const id of ['ewPersonnelTable', 'knPersonnelTable', 'psPersonnelTable', 'searchFilterTable', 'auditLogTable']) {
        assert.match(html, new RegExp('<div class="table-scroll" role="region" aria-label="[^"]+" tabindex="0">\\s*<table id="' + id + '"'));
    }
    assert.match(read('deputation.js'), /class="table-scroll" role="region" aria-label="Deputation personnel records"/);
});

test('navigation updates current page without changing the routed action', () => {
    const attrs = () => new Map();
    const buttons = ['dashboard', 'searchFilter', 'auditLogs'].map(page => {
        const state = attrs();
        return { dataset: { page }, state, setAttribute: (k, v) => state.set(k, v), removeAttribute: k => state.delete(k) };
    });
    const pages = Object.fromEntries(['dashboard', 'searchFilter', 'auditLogs', 'erstwhile'].map(id => {
        const state = new Set();
        return [id, { classList: { add: k => state.add(k), remove: k => state.delete(k) }, state }];
    }));
    const filter = { children: [] };
    let filtered = 0;
    let audited = 0;
    const context = vm.createContext({
        document: {
            querySelectorAll: selector => selector === '.page' ? Object.values(pages) : buttons,
            getElementById: id => pages[id] || filter,
        },
        populateFilterRanks() {},
        applySearchFilter() { filtered++; },
        loadAuditLogs() { audited++; },
    });
    vm.runInContext(read('dashboard.js'), context);
    for (const [destination, current] of [['searchFilter', 'searchFilter'], ['auditLogs', 'auditLogs'], ['erstwhile', 'dashboard']]) {
        context.showPage(destination);
        assert.equal(pages[destination].state.has('active'), true);
        assert.deepEqual(buttons.filter(btn => btn.state.get('aria-current') === 'page').map(btn => btn.dataset.page), [current]);
    }
    assert.equal(filtered, 1);
    assert.equal(audited, 1);
});
