/*
 * 테마 쪽 (2026-12-13 · 계획_테마전체 2단계 · 시안 테마나눔_시안3 · 테마올리기_시안3 · 테마편집_실제UI)
 *
 *   테마 나눔  themes/list.json(빌더가 승인한 것만) → 카드. 글은 전부 textContent(테마 이름 · 닉네임 · 설명에 무엇이 들어 있어도 글자로만).
 *   테마 편집  웹앱을 ?ed 로 연다(같은 주소 iframe · 저장 칸은 웹앱 쪽 edmode.js 가 따로 둠) — 바깥 툴바가 window.ED 를 부른다.
 *              차종 4개 이름표 = themes/labels/<차종>.json(빌더가 만듦 · 이름 · 단위 · 분류만).
 *   올리기     구매자 코드 + 닉네임 + 파일(편집기 core 검사 통과) + 한 줄 설명 → 서버 theme_upload → 접수번호 · 승인 대기.
 *              쪽을 연 구매자 코드(lock.js 가 둔 nc_buyer_v1)가 있으면 그것을 쓰고 코드 칸을 숨긴다.
 *   ?t 를 붙이면 웹앱 시험판(app/test/)으로 편집한다.
 */
(function () {
  'use strict';
  /* ★12-13 구매자 코드 잠금 — 사이트가 잠겨 있으면 나눔 · 편집 칸이 lock.js 가 풀어야 생긴다. 생긴 뒤에 시작 */
  if (document.getElementById('tab-share')) boot();
  else document.addEventListener('nc-unlocked', function once() { if (!document.getElementById('tab-share')) return; document.removeEventListener('nc-unlocked', once); boot(); });
  function boot() {
  var SERVER = 'https://script.google.com/macros/s/AKfycbwcvu1k3HLs8aGLRlp2007acu-CQCtjm4TMZFfDdHQf2p-n0ZCEO9hynKv1byQIhye7/exec';
  var Q = new URLSearchParams(location.search);
  var APP_URL = (Q.has('t') || /theme-test\.html$/.test(location.pathname)) ? 'app/test/' : 'app/';   // 시험 쪽은 웹앱 시험판으로 편집
  var MAX = 10 * 1024 * 1024;
  var CARS = [
    ['CN7N_PE-DCT', '더 뉴 아반떼 N · DCT', 'CN7N_PE', 'DCT'],
    ['CN7N_PE-MT', '더 뉴 아반떼 N · 수동', 'CN7N_PE', 'MT'],
    ['CN7N-DCT', '아반떼 N · DCT', 'CN7N', 'DCT'],
    ['CN7N-MT', '아반떼 N · 수동', 'CN7N', 'MT']
  ];
  var DEVS = [
    ['s24', '갤럭시 S24 · 2340 × 1080', 2340, 1080],
    ['flip', '갤럭시 Z 플립 · 2640 × 1080', 2640, 1080],
    ['fold', '갤럭시 Z 폴드 펼침 · 2176 × 1812', 2176, 1812],
    ['ip15', '아이폰 15 · 2556 × 1179', 2556, 1179],
    ['ip15m', '아이폰 15 Pro Max · 2796 × 1290', 2796, 1290],
    ['tabs9', '갤럭시 탭 S9 · 2560 × 1600', 2560, 1600],
    ['ipad', '아이패드 · 2360 × 1640', 2360, 1640]
  ];
  var $ = function (id) { return document.getElementById(id); };
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem('ncs_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ncs_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  // ── 알림 창 ──
  function msg(title, body, o) {
    o = o || {};
    return new Promise(function (res) {
      $('msg-t').textContent = title || '';
      $('msg-b').textContent = body || '';
      $('msg-copy').hidden = !o.copy; $('msg-no').hidden = !o.cancel;
      $('msg-ok').textContent = o.ok || '확인';
      var done = function (v) { $('msg').hidden = true; $('msg-ok').onclick = $('msg-no').onclick = $('msg-copy').onclick = null; res(v); };
      $('msg-ok').onclick = function () { done(true); };
      $('msg-no').onclick = function () { done(false); };
      $('msg-copy').onclick = function () { try { navigator.clipboard.writeText(o.copy).then(function () { $('msg-copy').textContent = '복사됨'; }); } catch (e) {} };
      $('msg-copy').textContent = '결과 복사';
      $('msg').hidden = false;
    });
  }

  // ── PC 만 편집 (12-13 사용자 「모바일은 너무 작아 다 겹침 · 앱이나 웹앱 쓰면 됨」) — 마우스 있는 넓은 화면만 ──
  var PC = !!(window.matchMedia && matchMedia('(pointer: fine)').matches) && window.innerWidth >= 1000;
  if (!PC) {
    ['tab-edit', 'btn-new'].forEach(function (id) { $(id).hidden = true; });
    var tabs = document.querySelector('.th-tabs'); if (tabs) tabs.hidden = true;
    /* ★휴대폰도 올리기는 됨(12-13 사용자) — 파일만 · 검사 · 미리보기는 화면 밖 편집기로 */
    $('pane-edit').classList.add('ed-off'); $('pane-edit').hidden = false;
  }
  // ── 탭 ──
  function tab(edit) {
    if (edit && !PC) edit = false;
    $('tab-share').setAttribute('aria-selected', String(!edit));
    $('tab-edit').setAttribute('aria-selected', String(!!edit));
    $('pane-share').hidden = !!edit; $('pane-edit').hidden = PC ? !edit : false;
    if (edit) { history.replaceState(null, '', '#edit'); edStart(); size(); }
    else history.replaceState(null, '', location.pathname + location.search);
  }
  $('tab-share').onclick = function () { tab(false); };
  $('tab-edit').onclick = function () { tab(true); };

  // ── 테마 나눔 ──
  var list = [], sort = 'rec', kind = 'all';
  function seg(id, cb) {
    var box = $(id);
    box.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); cb(b.dataset.v); };
    });
  }
  seg('sort', function (v) { sort = v; draw(); });
  seg('kind', function (v) { kind = v; draw(); });
  var okId = function (id) { return /^T-\d{4,6}$/.test(String(id || '')); };
  async function loadBoard() {
    try { var r = await fetch('themes/list.json', { cache: 'no-cache' }); var j = r.ok ? await r.json() : null; list = j && Array.isArray(j.themes) ? j.themes.filter(function (t) { return t && okId(t.id); }) : []; }
    catch (e) { list = []; }
    draw();
  }
  function safeName(s) { return String(s || '테마').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 40) || '테마'; }
  function draw() {
    var g = $('grid'); g.textContent = '';
    var a = list.filter(function (t) {
      if (kind === 'phone') return t.kind === 'phone' || t.kind === 'both';
      if (kind === 'horizon') return t.kind === 'horizon' || t.kind === 'both';
      return true;
    });
    a.sort(function (x, y) {
      if (sort === 'rec' && !!x.rec !== !!y.rec) return x.rec ? -1 : 1;
      return String(y.date || '').localeCompare(String(x.date || ''));
    });
    $('empty').hidden = a.length > 0;
    a.forEach(function (t) {
      var c = el('article', 'tc');
      var pv = el('div', 'tc-pv' + (t.kind === 'horizon' ? ' hz' : ''));
      var im = el('img'); im.loading = 'lazy'; im.alt = ''; im.src = 'themes/' + t.id + '.jpg'; im.onerror = function () { im.remove(); };
      pv.appendChild(im); c.appendChild(pv);
      var b = el('div', 'tc-b');
      var tags = el('div', 'tc-tags');
      if (t.rec) tags.appendChild(el('span', 'tc-tag rec', '추천'));
      if (t.kind === 'phone' || t.kind === 'both') tags.appendChild(el('span', 'tc-tag', '스마트폰'));
      if (t.kind === 'horizon' || t.kind === 'both') tags.appendChild(el('span', 'tc-tag hz', 'N HORIZON'));
      b.appendChild(tags);
      b.appendChild(el('h3', 'tc-n', String(t.name || '')));
      b.appendChild(el('p', 'tc-by', String(t.nick || '')));
      if (t.desc) b.appendChild(el('p', 'tc-d', String(t.desc)));
      var bt = el('div', 'tc-btns');
      var dl = el('a', 'btn small primary', '내려받기'); dl.href = 'themes/' + t.id + '.nctheme'; dl.download = safeName(t.name) + '.nctheme';
      var op = el('button', 'btn small', '편집기로 열기'); op.type = 'button'; op.onclick = function () { openInEditor(t); };
      bt.appendChild(dl); if (PC) bt.appendChild(op); b.appendChild(bt);
      c.appendChild(b); g.appendChild(c);
    });
  }
  async function openInEditor(t) {
    tab(true);
    var ed = await edStart(); if (!ed) return;
    try {
      var r = await fetch('themes/' + t.id + '.nctheme', { cache: 'no-cache' });
      if (!r.ok) throw new Error();
      await loadBytes(new Uint8Array(await r.arrayBuffer()), String(t.name || ''));
    } catch (e) { msg('불러오지 못했습니다', '잠시 뒤 다시 시도해 주세요.'); }
  }
  $('btn-new').onclick = function () { tab(true); };
  $('btn-up').onclick = function () { if (PC) tab(true); openUpload(); };

  // ── 테마 편집 ──
  var edP = null, hz = false, port = !!ls.get('port', false);
  var car = ls.get('car', CARS[0][0]); if (!CARS.some(function (c) { return c[0] === car; })) car = CARS[0][0];
  var dev = ls.get('dev', DEVS[0][0]); if (!DEVS.some(function (d) { return d[0] === dev; })) dev = DEVS[0][0];
  CARS.forEach(function (c) { var o = el('option', null, c[1]); o.value = c[0]; $('sel-car').appendChild(o); });
  DEVS.forEach(function (d) { var o = el('option', null, d[1]); o.value = d[0]; $('sel-dev').appendChild(o); });
  $('sel-car').value = car; $('sel-dev').value = dev;
  $('orient').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.v === 'port') === port)); });
  var W = function () { var f = $('ed-frame'); return f && f.contentWindow && f.contentWindow.ED; };

  async function labels(id) {
    var r = await fetch('themes/labels/' + id + '.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('labels');
    return r.text();
  }
  function edStart() {
    if (edP) return edP;
    edP = (async function () {
      size();
      var f = $('ed-frame');
      // ★정식 웹앱에 편집기 모드(edmode)가 아직 없으면 시험판으로 — 정식 웹앱을 고객판으로 내면 저절로 정식으로
      var base = APP_URL;
      if (base === 'app/') { try { var t = await (await fetch('app/', { cache: 'no-cache' })).text(); if (t.indexOf('nced_') < 0) base = 'app/test/'; } catch (e) { base = 'app/test/'; } }
      await new Promise(function (res) { f.onload = res; f.src = base + '?ed=1'; });
      for (var i = 0; i < 200 && !W(); i++) await sleep(50);
      var ed = W(); if (!ed) throw new Error('editor');
      await ed.ready();
      var c = CARS.find(function (x) { return x[0] === car; });
      await ed.setCar(await labels(car), c[2], c[3]);
      if (port) ed.orient(true);
      $('ed-wait').hidden = true;
      return ed;
    })().catch(function () { edP = null; $('ed-wait').textContent = '편집기를 열지 못했습니다'; return null; });
    return edP;
  }
  /** 판 크기 — 고른 기기 비율 · 가로 · 세로 · N HORIZON 은 띠 */
  function size() {
    var st = $('stage'), f = $('ed-frame');
    var sw = Math.max(320, st.clientWidth || 960), maxH = Math.max(300, Math.min(window.innerHeight * 0.74, 820));
    var w, h;
    if (hz) { w = sw; h = Math.round(sw * 280 / 1424) + 190; }
    else {
      var d = DEVS.find(function (x) { return x[0] === dev; }) || DEVS[0];
      var r = Math.max(d[2], d[3]) / Math.min(d[2], d[3]);
      if (!port) { w = sw; h = Math.round(sw / r); if (h > maxH) { h = Math.round(maxH); w = Math.round(h * r); } }
      else { h = Math.round(maxH); w = Math.round(h / r); }
    }
    f.style.width = w + 'px'; f.style.height = h + 'px'; st.style.height = h + 'px';
    var ed = W(); if (ed) setTimeout(function () { try { ed.relayout(); } catch (e) {} }, 60);
  }
  window.addEventListener('resize', function () { if (!$('pane-edit').hidden) size(); });
  function edTab(h) {
    hz = !!h;
    $('ed-phone').setAttribute('aria-selected', String(!hz)); $('ed-hz').setAttribute('aria-selected', String(hz));
    document.querySelector('.ed-ph').hidden = hz;
    size();
    edStart().then(function (ed) { if (ed) ed.target(hz); });
  }
  $('ed-phone').onclick = function () { edTab(false); };
  $('ed-hz').onclick = function () { edTab(true); };
  $('sel-car').onchange = async function () {
    car = this.value; ls.set('car', car);
    var ed = await edStart(); if (!ed) return;
    var c = CARS.find(function (x) { return x[0] === car; });
    try { await ed.setCar(await labels(car), c[2], c[3]); } catch (e) { msg('차종 값을 불러오지 못했습니다', ''); }
  };
  $('sel-dev').onchange = function () { dev = this.value; ls.set('dev', dev); size(); };
  seg('orient', function (v) {
    port = v === 'port'; ls.set('port', port); size();
    edStart().then(function (ed) { if (ed) ed.orient(port); });
  });

  // 불러오기 ▾
  var dd = $('dd-load'), menu = dd.querySelector('.dd-menu');
  $('btn-load').onclick = function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener('click', function () { menu.hidden = true; });
  menu.querySelectorAll('button').forEach(function (b) {
    b.onclick = async function () {
      menu.hidden = true;
      var ed = await edStart(); if (!ed) return;
      if (b.dataset.v === 'file') { pickFile(function (u8, name) { loadBytes(u8, name); }); return; }
      if (b.dataset.v === 'base') {
        try { var r = await fetch('themes/base.nctheme', { cache: 'no-cache' }); if (!r.ok) throw new Error(); await loadBytes(new Uint8Array(await r.arrayBuffer()), '기본 테마'); }
        catch (e) { msg('불러오지 못했습니다', ''); }
        return;
      }
      if (await msg('처음부터', '지금 편집한 화면은 지워집니다.', { cancel: true, ok: '처음부터' })) await ed.blank();
    };
  });
  function pickFile(cb) {
    var p = $('pick'); p.value = '';
    p.onchange = async function () {
      var f = p.files && p.files[0]; if (!f) return;
      if (f.size > 20 * 1024 * 1024) { msg('파일이 너무 큽니다', '20MB 이하 테마 파일만 열 수 있습니다.'); return; }
      cb(new Uint8Array(await f.arrayBuffer()), f.name.replace(/\.nctheme$/i, ''));
    };
    p.click();
  }
  /** 읽고 검사 → 통과면 편집기에 적용 · 아니면 고칠 곳 */
  async function loadBytes(u8, name) {
    var ed = await edStart(); if (!ed) return false;
    var r = null;
    try { r = await ed.read(u8); } catch (e) { r = null; }
    if (!r) { msg('테마 파일이 아닙니다', 'theme.json · img 폴더를 zip 으로 묶은 뒤 이름 끝을 .nctheme 로 바꿔 주세요.'); return false; }
    if (!r.ok) { msg('고칠 곳 ' + r.errors + '개', r.text, { copy: r.text }); return false; }
    var err = await ed.apply(r.pk);
    if (err) { msg('적용하지 못했습니다', err); return false; }
    try { var hv = ed.has(); if (hz ? !hv.hz && hv.phone : !hv.phone && hv.hz) edTab(!hz); } catch (e) {}   // 든 화면 칸으로
    if (r.text && r.text.indexOf('참고') === 0) msg(r.name || name || '테마', r.text);
    return true;
  }
  $('btn-export').onclick = async function () {
    var ed = await edStart(); if (!ed) return;
    var r = await ed.export();
    if (!r || r.error) { msg('내보내지 못했습니다', (r && r.error) || ''); return; }
    var a = el('a'); a.href = URL.createObjectURL(new Blob([r.bytes], { type: 'application/octet-stream' }));
    a.download = safeName(r.name).replace(/ /g, '_') + '.nctheme'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  };
  $('btn-share').onclick = function () { openUpload(); };

  // ── 테마 올리기 ──
  var upSrc = null;          // null = 지금 편집한 테마 · {u8, name}
  /** 이 쪽을 연 구매자 코드 — lock.js 저장 칸(같은 salt · 기간 안) */
  function buyerCode() {
    try {
      var m = document.querySelector('meta[name="nc-lock"]'), o = JSON.parse(localStorage.getItem('nc_buyer_v1') || 'null');
      if (m && o && o.c && o.s === m.getAttribute('content').split('.')[0] && o.t > Date.now()) return String(o.c);
    } catch (e) {}
    return '';
  }
  function upState(t, bad) { var s = $('up-st'); s.textContent = t || ''; s.className = 'up-st' + (bad ? ' bad' : ''); }
  function openUpload() {
    upSrc = null; $('up-fname').textContent = PC ? '지금 편집한 테마' : '테마 파일을 골라 주세요'; upState('');
    $('up-err').hidden = true; $('up-form').hidden = false; $('up-done').hidden = true;
    var bc = buyerCode(); $('up-code').value = bc; $('up-code').parentNode.hidden = !!bc;
    $('up-nick').value = ls.get('nick', ''); $('up-agree').checked = false; $('up-send').disabled = false;
    $('up').hidden = false;
  }
  $('up-cancel').onclick = function () { $('up').hidden = true; };
  $('up-ok').onclick = function () { $('up').hidden = true; };
  $('up-pick').onclick = function () {
    pickFile(async function (u8, name) {
      if (u8.length > MAX) { upState('10MB 초과', true); return; }
      upState('검사 중'); upErr('');
      $('up-fname').textContent = name + '.nctheme · ' + Math.max(1, Math.round(u8.length / 1024)) + 'KB';
      var ok = await loadBytes(u8, name);
      if (ok) { upSrc = { u8: u8, name: name }; upState('검사 통과'); } else { upSrc = null; upState('고칠 곳 있음', true); }
    });
  };
  function upErr(t) { var e = $('up-err'); e.textContent = t; e.hidden = !t; }
  function b64(u8) { var s = '', n = 0x8000; for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s); }
  function kindOf(json) {
    try { var j = JSON.parse(json || '{}'); if (j.target === 'horizon') return 'horizon'; return j.horizon && Array.isArray(j.horizon.screens) && j.horizon.screens.length ? 'both' : 'phone'; }
    catch (e) { return 'phone'; }
  }
  $('up-send').onclick = async function () {
    upErr('');
    var code = $('up-code').value.trim(), nick = $('up-nick').value.trim().replace(/\s+/g, ' '), desc = $('up-desc').value.trim().replace(/\s+/g, ' ');
    if (!code) { upErr('구매자 코드를 넣어 주세요.'); return; }
    if (nick.length < 2 || nick.length > 12 || !/^[0-9A-Za-z가-힣 _.\-]+$/.test(nick)) { upErr('닉네임은 한글 · 영문 · 숫자 2~12자로 넣어 주세요.'); return; }
    if (desc.length > 40) { upErr('한 줄 설명은 40자까지입니다.'); return; }
    if (!PC && !upSrc) { upErr('테마 파일을 골라 주세요.'); return; }
    if (!$('up-agree').checked) { upErr('공개 동의에 체크해 주세요.'); return; }
    var btn = $('up-send'); btn.disabled = true; btn.textContent = '올리는 중';
    try {
      var ed = await edStart(); if (!ed) throw new Error('편집기를 열지 못했습니다.');
      var u8;
      if (!PC && !upSrc) throw new Error('테마 파일을 골라 주세요.');
      if (upSrc) u8 = upSrc.u8;
      else { var x = await ed.export(); if (!x || x.error) throw new Error((x && x.error) || '테마를 만들지 못했습니다.'); u8 = x.bytes; }
      if (u8.length > MAX) throw new Error('테마 파일은 10MB 까지입니다.');
      var r = await ed.read(u8);
      if (!r || !r.ok) throw new Error('검사를 통과한 테마만 올릴 수 있습니다.');
      var pv = await ed.snapshot(720);
      var body = { action: 'theme_upload', client_type: 'SITE', code: code, nick: nick, desc: desc, name: r.name || '테마',
                   kind: kindOf(r.pk && r.pk.json), file_b64: b64(u8), preview_b64: pv ? pv.slice(pv.indexOf(',') + 1) : '' };
      var res = await fetch(SERVER, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
      var j = await res.json();
      if (!j || j.result !== 'success') throw new Error((j && j.message) || '접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      ls.set('nick', nick);
      $('up-no').textContent = '접수번호 ' + String(j.id || '');
      $('up-form').hidden = true; $('up-done').hidden = false;
    } catch (e) { upErr((e && e.message) || '접수하지 못했습니다.'); }
    finally { btn.disabled = false; btn.textContent = '올리기'; }
  };

  // ── 시작 ──
  loadBoard();
  if (location.hash === '#edit') tab(true);
  }
})();
