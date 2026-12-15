/*
 * 테마 쪽 (2026-12-13 · 계획_테마전체 2단계 · 시안 테마나눔_시안3 · 테마올리기_시안3 · 테마편집_실제UI)
 *
 *   테마 나눔  themes/list.json(빌더가 승인한 것만) → 카드. 글은 전부 textContent(테마 이름 · 닉네임 · 설명에 무엇이 들어 있어도 글자로만).
 *   테마 편집  웹앱을 ?ed 로 연다(같은 주소 iframe · 저장 칸은 웹앱 쪽 edmode.js 가 따로 둠) — 바깥 툴바가 window.ED 를 부른다.
 *              차종 4개 이름표 = themes/labels/<차종>.json(빌더가 만듦 · 이름 · 단위 · 분류만).
 *   올리기     구매자 코드 + 닉네임 + 파일(편집기 core 검사 통과) + 한 줄 설명 → 서버 theme_upload → 접수번호 · 승인 대기.
 *              쪽을 연 구매자 코드(lock.js 가 둔 nc_buyer_v1)가 있으면 그것을 쓰고 코드 칸을 숨긴다.
 *   ?t 를 붙이면 웹앱 시험판(app/test/)으로 편집한다.
 *   ★부팅 화면 나눔(12-13)  boots/list.json(빌더 승인) → 카드(영상 길이 그대로 반복 재생) · 받기 = mp4.
 *              올리기 = 영상 고르기 → 웹앱 「영상 자르기」 와 같은 편집(화면 영역 · 길이 4~8초 · 위치) →
 *              1424 × 280 · 4~8초 mp4 면 원본 그대로, 아니면 브라우저에서 1424 × 280 mp4 로 만들어(WebCodecs + mp4-muxer) 서버 theme_upload(kind boot).
 *   ★배경화면 나눔(12-15 다음판30)  backgrounds/list.json(빌더 승인) → 카드 · 받기 = JPG. 올리기 = 서버 theme_upload(kind bg_horizon · bg_phone).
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
    ['tab-edit', 'btn-new'].forEach(function (id) { $(id).hidden = true; });   // ★부팅 화면 탭이 있어 탭 줄은 남김
    /* ★휴대폰도 올리기는 됨(12-13 사용자) — 파일만 · 검사 · 미리보기는 화면 밖 편집기로 */
    $('pane-edit').classList.add('ed-off'); $('pane-edit').hidden = false;
  }
  // ── 탭 ──
  function tab(w) {
    w = w === true ? 'edit' : w === false ? 'share' : w;
    if (w === 'edit' && !PC) w = 'share';
    $('tab-share').setAttribute('aria-selected', String(w === 'share'));
    $('tab-edit').setAttribute('aria-selected', String(w === 'edit'));
    $('tab-boot').setAttribute('aria-selected', String(w === 'boot'));
    $('tab-bg').setAttribute('aria-selected', String(w === 'bg'));
    $('pane-share').hidden = w !== 'share'; $('pane-edit').hidden = PC ? w !== 'edit' : false; $('pane-boot').hidden = w !== 'boot'; $('pane-bg').hidden = w !== 'bg';
    if (w === 'edit') { history.replaceState(null, '', '#edit'); edStart(); size(); }
    else if (w === 'boot') { history.replaceState(null, '', '#boot'); bootBoard(); }
    else if (w === 'bg') { history.replaceState(null, '', '#bg'); bgBoard(); }
    else history.replaceState(null, '', location.pathname + location.search);
    bootPlay();
  }
  $('tab-share').onclick = function () { tab('share'); };
  $('tab-edit').onclick = function () { tab('edit'); };
  $('tab-boot').onclick = function () { tab('boot'); };
  $('tab-bg').onclick = function () { tab('bg'); };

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
  /** ★12-15 카드 그림 넘겨 보기 — list.json shots(화면마다 p · h 한 글자) 가 2장 이상이면 화살표 · 점 · 「2 / 6」 · 좌우로 밀기.
   *  화면 그림 = themes/<id>_<n>.jpg (빌더가 승인 때 그려 올림). shots 가 없으면 지금처럼 한 장. */
  function shotsNav(pv, im, t) {
    var s = /^[ph]{2,24}$/.test(String(t.shots || '')) ? String(t.shots) : '';
    if (!s) return;
    var n = s.length, i = 0;
    pv.classList.add('nav');
    var prev = el('button', 'tc-ar l', '‹'), next = el('button', 'tc-ar r', '›'), cnt = el('span', 'tc-cnt'), dots = el('div', 'tc-dots');
    prev.type = next.type = 'button'; prev.setAttribute('aria-label', '앞 화면'); next.setAttribute('aria-label', '다음 화면');
    for (var k = 0; k < n; k++) dots.appendChild(el('i'));
    function show(k) {
      i = (k + n) % n;
      im.src = 'themes/' + t.id + '_' + (i + 1) + '.jpg';
      pv.classList.toggle('hz', s[i] === 'h');
      cnt.textContent = (i + 1) + ' / ' + n;
      for (var d = 0; d < n; d++) dots.children[d].className = d === i ? 'on' : '';
    }
    prev.onclick = function () { show(i - 1); }; next.onclick = function () { show(i + 1); };
    var x0 = null;
    pv.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    pv.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 30) show(i + (dx < 0 ? 1 : -1)); }, { passive: true });
    pv.appendChild(prev); pv.appendChild(next); pv.appendChild(cnt); pv.appendChild(dots);
    im.onerror = null;
    show(0);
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
      shotsNav(pv, im, t);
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
    /* ★12-15 사용자 「세로시 밑에 편집바 양옆에 짤림」 — 판이 실제 폰보다 좁아지면(세로 약 250px) 편집바가 잘린다
     *   → 실제 폰 폭(세로 412 · 가로 720)으로 그리고 통째로 줄여서 같은 자리에 맞춤 */
    var need = hz ? 0 : (port ? 412 : 720), sc = need && w < need ? w / need : 1;
    var lw = sc < 1 ? need : w, lh = sc < 1 ? Math.round(h / sc) : h;
    f.style.position = 'absolute'; f.style.top = '0'; f.style.left = Math.max(0, Math.round((sw - w) / 2)) + 'px';
    f.style.transformOrigin = '0 0'; f.style.transform = sc < 1 ? 'scale(' + sc + ')' : 'none';
    f.style.width = lw + 'px'; f.style.height = lh + 'px'; st.style.height = h + 'px';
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
    $('up-nick').value = ls.get('nick', ''); $('up-name').value = ''; $('up-agree').checked = false; $('up-send').disabled = false;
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
      if (ok) { upSrc = { u8: u8, name: name }; upState('검사 통과'); if (!$('up-name').value.trim()) $('up-name').value = String(name || '').slice(0, 30); } else { upSrc = null; upState('고칠 곳 있음', true); }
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
    var tname = $('up-name').value.trim().replace(/\s+/g, ' ');   /* ★12-15 테마도 이름 칸(부팅 화면과 같게) */
    if (!code) { upErr('구매자 코드를 넣어 주세요.'); return; }
    if (nick.length < 2 || nick.length > 12 || !/^[0-9A-Za-z가-힣 _.\-]+$/.test(nick)) { upErr('닉네임은 한글 · 영문 · 숫자 2~12자로 넣어 주세요.'); return; }
    if (!tname || tname.length > 30) { upErr('이름은 1~30자로 넣어 주세요.'); return; }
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
      var body = { action: 'theme_upload', client_type: 'SITE', code: code, nick: nick, desc: desc, name: tname,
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

  // ━━━━━━━━━━━━━━━━ ★부팅 화면 나눔 (2026-12-13) ━━━━━━━━━━━━━━━━
  var BW = 1424, BH = 280, B_MIN = 4000, B_MAX = 8000, B_FPS = 30, B_RATE = 3000000, B_MAXB = 9 * 1024 * 1024;
  var bList = null, bObs = null;
  var okBid = function (id) { return /^B-\d{4,6}$/.test(String(id || '')); };
  async function bootBoard() {
    if (bList) return;
    bList = [];
    try { var r = await fetch('boots/list.json', { cache: 'no-cache' }); var j = r.ok ? await r.json() : null; bList = j && Array.isArray(j.boots) ? j.boots.filter(function (t) { return t && okBid(t.id); }) : []; }
    catch (e) { bList = []; }
    bootDraw();
  }
  /** 보이는 카드만 재생 */
  function bootPlay() {
    var on = !$('pane-boot').hidden;
    document.querySelectorAll('#bgrid video').forEach(function (v) { if (!on || !v._vis) { try { v.pause(); } catch (e) {} } else v.play().catch(function () {}); });
  }
  function bootDraw() {
    var g = $('bgrid'); g.textContent = '';
    var a = bList.slice().sort(function (x, y) {
      if (!!x.rec !== !!y.rec) return x.rec ? -1 : 1;
      return String(y.date || '').localeCompare(String(x.date || '')) || String(y.id).localeCompare(String(x.id));
    });
    $('bempty').hidden = a.length > 0;
    if (bObs) bObs.disconnect();
    bObs = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target._vis = e.isIntersecting; });
      bootPlay();
    }, { threshold: 0.4 }) : null;
    a.forEach(function (t) {
      var c = el('article', 'tc');
      var pv = el('div', 'bc-pv');
      var v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none';
      v.poster = 'boots/' + t.id + '.jpg'; v.src = 'boots/' + t.id + '.mp4';
      pv.appendChild(v);
      var sec = Number(t.sec) || 0; if (sec) pv.appendChild(el('span', 'bc-len', (Math.round(sec * 10) / 10) + '초'));
      c.appendChild(pv);
      if (bObs) bObs.observe(v); else v._vis = true;
      var b = el('div', 'tc-b');
      if (t.rec) { var tg = el('div', 'tc-tags'); tg.appendChild(el('span', 'tc-tag rec', '추천')); b.appendChild(tg); }
      b.appendChild(el('h3', 'tc-n', String(t.name || '')));
      b.appendChild(el('p', 'tc-by', String(t.nick || '') + (t.date ? ' · ' + String(t.date).slice(5).replace('-', '.') : '')));
      if (t.desc) b.appendChild(el('p', 'tc-d', String(t.desc)));
      var bt = el('div', 'tc-btns');
      var dl = el('a', 'btn small primary', '받기'); dl.href = 'boots/' + t.id + '.mp4'; dl.download = safeName(t.name).replace(/ /g, '_') + '.mp4';
      bt.appendChild(dl); b.appendChild(bt);
      c.appendChild(b); g.appendChild(c);
    });
    bootPlay();
  }
  document.addEventListener('visibilitychange', bootPlay);

  // ── 부팅 화면 올리기 ──
  var bv = null;            // { file, url, v(만들기용), lv(반복 재생), dur, w, h, crop, start, len }
  function bErr(t) { var e = $('bup-err'); e.textContent = t || ''; e.hidden = !t; }
  function bClose() { $('bup').hidden = true; bDrop(); }
  function bDrop() {
    if (!bv) return;
    bv.dead = true;
    [bv.v, bv.lv, bv.tv].forEach(function (x) { try { x.pause(); x.removeAttribute('src'); x.load(); } catch (e) {} });
    try { URL.revokeObjectURL(bv.url); } catch (e) {}
    bv = null;
  }
  function openBootUpload() {
    bDrop();
    $('bup-fname').textContent = '영상을 골라 주세요'; $('bup-ed').hidden = true; bErr('');
    $('bup-form').hidden = false; $('bup-done').hidden = true;
    var bc = buyerCode(); $('bup-code').value = bc; $('bup-code').parentNode.hidden = !!bc;
    $('bup-nick').value = ls.get('nick', ''); $('bup-name').value = ''; $('bup-desc').value = '';
    $('bup-agree').checked = false; $('bup-send').disabled = false; $('bup-send').textContent = '올리기';
    $('bup').hidden = false;
  }
  $('btn-bup').onclick = openBootUpload;
  $('bup-cancel').onclick = bClose;
  $('bup-ok').onclick = bClose;
  function vidOpen(url) {
    var v = el('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url;
    return new Promise(function (res, rej) {
      var to = setTimeout(function () { rej(new Error('open')); }, 15000);
      v.onloadeddata = function () { clearTimeout(to); res(v); };
      v.onerror = function () { clearTimeout(to); rej(new Error('open')); };
    });
  }
  function vSeek(v, ms) {
    return new Promise(function (res) {
      var t = Math.max(0, Math.min(v.duration - 0.001, ms / 1000));
      if (Math.abs(v.currentTime - t) < 0.0005 && v.readyState >= 2) { res(); return; }
      var done = function () { v.removeEventListener('seeked', done); clearTimeout(to); res(); };
      var to = setTimeout(done, 3000);
      v.addEventListener('seeked', done); v.currentTime = t;
    });
  }
  function drawCrop(g, v, cr) {
    g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH);
    var vw = v.videoWidth, vh = v.videoHeight;
    g.drawImage(v, cr.l * vw, cr.t * vh, (cr.r - cr.l) * vw, (cr.b - cr.t) * vh, 0, 0, BW, BH);
  }
  $('bup-pick').onclick = function () {
    var p = $('pick'); p.value = ''; p.accept = 'video/*';
    p.onchange = async function () {
      p.accept = '';
      var f = p.files && p.files[0]; if (!f) return;
      bDrop(); bErr(''); $('bup-ed').hidden = true;
      $('bup-fname').textContent = f.name;
      var url = URL.createObjectURL(f), v = null;
      try { v = await vidOpen(url); try { await v.play(); v.pause(); } catch (e) {} } catch (e) { v = null; }
      if (!v || !v.videoWidth) { URL.revokeObjectURL(url); bErr('영상을 열 수 없습니다.'); return; }
      var dur = Math.round(v.duration * 1000);
      if (!(dur >= B_MIN)) { URL.revokeObjectURL(url); bErr('4초 이상 영상만 올릴 수 있어요.'); return; }
      var w = v.videoWidth, h = v.videoHeight, ar = BW / BH, va = w / h;
      var crop = va >= ar ? { l: (1 - ar / va) / 2, t: 0, r: (1 + ar / va) / 2, b: 1 } : { l: 0, t: (1 - va / ar) / 2, r: 1, b: (1 + va / ar) / 2 };
      bv = { file: f, url: url, v: v, dur: dur, w: w, h: h, crop: crop, start: 0, len: Math.min(B_MAX, Math.floor(dur / 1000) * 1000) };
      $('bup-fname').textContent = f.name + ' · ' + (dur / 1000).toFixed(1) + '초';
      $('bup-ed').hidden = false;
      bEditor();
    };
    p.click();
  };
  function bEditor() {
    var my = bv, cv = $('bup-cv');
    var lv = el('video'); lv.muted = true; lv.playsInline = true; lv.setAttribute('playsinline', ''); lv.preload = 'auto'; lv.src = my.url; my.lv = lv;
    var live = false;
    var toStart = function () { try { lv.currentTime = my.start / 1000; } catch (e) {} };
    lv.addEventListener('loadeddata', function () { toStart(); lv.play().then(function () { live = true; }).catch(function () {}); });
    lv.addEventListener('ended', function () { toStart(); lv.play().catch(function () {}); });
    var fcv = document.createElement('canvas');
    function paint() {
      var wd = cv.clientWidth || 560, ht = Math.min(300, Math.round(wd * my.h / my.w)), dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(wd * dpr) || cv.height !== Math.round(ht * dpr)) { cv.style.height = ht + 'px'; cv.width = Math.round(wd * dpr); cv.height = Math.round(ht * dpr); }
      var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, wd, ht);
      var s = Math.min(wd / my.w, ht / my.h), iw = my.w * s, ih = my.h * s, ix = (wd - iw) / 2, iy = (ht - ih) / 2;
      cv._img = { ix: ix, iy: iy, iw: iw, ih: ih };
      if (live && lv.readyState >= 2) g.drawImage(lv, ix, iy, iw, ih); else if (fcv.width) g.drawImage(fcv, ix, iy, iw, ih);
      var c = my.crop, bx = { l: ix + c.l * iw, t: iy + c.t * ih, r: ix + c.r * iw, b: iy + c.b * ih };
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(ix, iy, iw, bx.t - iy); g.fillRect(ix, bx.b, iw, iy + ih - bx.b); g.fillRect(ix, bx.t, bx.l - ix, bx.b - bx.t); g.fillRect(bx.r, bx.t, ix + iw - bx.r, bx.b - bx.t);
      g.strokeStyle = '#A1C4EB'; g.lineWidth = 2; g.strokeRect(bx.l, bx.t, bx.r - bx.l, bx.b - bx.t);
      g.fillStyle = '#A1C4EB'; [bx.l, bx.r].forEach(function (x) { [bx.t, bx.b].forEach(function (y) { g.fillRect(x - 5, y - 5, 10, 10); }); });
    }
    function tick() {
      if (bv !== my || my.dead || $('bup').hidden) { try { lv.pause(); } catch (e) {} return; }
      if (live) {
        var t = lv.currentTime * 1000;
        if (t >= my.start + my.len || t < my.start - 400) toStart();
        if (lv.paused) lv.play().catch(function () {});
      }
      paint();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    // 화면 영역 — 끌어서 옮기기 · 모서리로 크기(비율 고정)
    var mode = 0, lx = 0, ly = 0, ax = 0, ay = 0, ar = BW / BH;
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = function (e) {
      var q = pos(e), x = q[0], y = q[1], m = cv._img; if (!m) return; var c = my.crop;
      var bx = { l: m.ix + c.l * m.iw, t: m.iy + c.t * m.ih, r: m.ix + c.r * m.iw, b: m.iy + c.b * m.ih };
      var cs = [[bx.l, bx.t], [bx.r, bx.t], [bx.l, bx.b], [bx.r, bx.b]], hit = cs.findIndex(function (p) { return Math.abs(x - p[0]) < 22 && Math.abs(y - p[1]) < 22; });
      mode = hit >= 0 ? 2 : (x >= bx.l && x <= bx.r && y >= bx.t && y <= bx.b ? 1 : 0);
      if (hit >= 0) { ax = cs[3 - hit][0]; ay = cs[3 - hit][1]; }
      lx = x; ly = y; if (mode) cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = function (e) {
      if (!mode) return; var q = pos(e), x = q[0], y = q[1], m = cv._img, c = my.crop;
      if (mode === 1) {
        var dx = Math.max(-c.l, Math.min(1 - c.r, (x - lx) / m.iw)), dy = Math.max(-c.t, Math.min(1 - c.b, (y - ly) / m.ih));
        c.l += dx; c.r += dx; c.t += dy; c.b += dy; lx = x; ly = y;
      } else {
        var w = Math.max(60, Math.abs(x - ax)), h = w / ar;
        var maxW = x < ax ? ax - m.ix : m.ix + m.iw - ax, maxH = y < ay ? ay - m.iy : m.iy + m.ih - ay;
        if (w > maxW) { w = maxW; h = w / ar; } if (h > maxH) { h = maxH; w = h * ar; }
        var l = x < ax ? ax - w : ax, t = y < ay ? ay - h : ay;
        my.crop = { l: (l - m.ix) / m.iw, t: (t - m.iy) / m.ih, r: (l + w - m.ix) / m.iw, b: (t + h - m.iy) / m.ih };
      }
    };
    cv.onpointerup = cv.onpointercancel = function () { mode = 0; };
    // 길이 4 ~ 8초 (영상보다 긴 것은 못 누름)
    var chips = $('bup-len'); chips.textContent = '';
    var clampStart = function (v) { return Math.max(0, Math.min(Math.max(0, my.dur - my.len), Math.round(v / 100) * 100)); };
    for (var sec = 4; sec <= 8; sec++) (function (sec) {
      var b = el('button', null, sec + '초'); b.type = 'button'; b.disabled = sec * 1000 > my.dur;
      b.onclick = function () { my.len = sec * 1000; my.start = clampStart(my.start); paintChips(); refresh(); };
      chips.appendChild(b);
    })(sec);
    function paintChips() { chips.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(my.len === (4 + i) * 1000)); }); }
    // 위치 — 띠 끌기(0.1초) · ◀ ▶ 0.5초
    var band = $('bup-band'), fmt = function (ms) { return (ms / 1000).toFixed(1); };
    function drawBand() {
      var W0 = band.clientWidth || 560, l = my.start / my.dur * W0, r = (my.start + my.len) / my.dur * W0;
      $('bup-shl').style.left = '0'; $('bup-shl').style.width = l + 'px'; $('bup-shr').style.left = r + 'px'; $('bup-shr').style.right = '0';
      $('bup-sel').style.left = l + 'px'; $('bup-sel').style.width = (r - l) + 'px';
      $('bup-pos').textContent = fmt(my.start) + ' ~ ' + fmt(my.start + my.len) + '초';
    }
    var drag = false, bx0 = 0, s0 = 0;
    band.onpointerdown = function (e) {
      var r = band.getBoundingClientRect(), x = e.clientX - r.left, W0 = r.width;
      var l = my.start / my.dur * W0, rr = (my.start + my.len) / my.dur * W0;
      if (x < l - 20 || x > rr + 20) my.start = clampStart(x / W0 * my.dur - my.len / 2);
      drag = true; bx0 = e.clientX; s0 = my.start; band.setPointerCapture(e.pointerId); drawBand();
    };
    band.onpointermove = function (e) { if (!drag) return; var W0 = band.clientWidth || 560; my.start = clampStart(s0 + (e.clientX - bx0) / W0 * my.dur); drawBand(); };
    band.onpointerup = band.onpointercancel = function () { if (drag) { drag = false; refresh(); } };
    $('bup-l').onclick = function () { var o = my.start; my.start = clampStart(my.start - 500); if (o !== my.start) refresh(); };
    $('bup-r').onclick = function () { var o = my.start; my.start = clampStart(my.start + 500); if (o !== my.start) refresh(); };
    async function refresh() {
      drawBand(); toStart();
      if (live) return;
      await vSeek(my.v, my.start);                        // 재생이 안 되는 브라우저 — 구간 첫 장면
      if (bv !== my) return;
      fcv.width = my.w; fcv.height = my.h; fcv.getContext('2d').drawImage(my.v, 0, 0);
    }
    // 필름 띠 8장
    var th = $('bup-thumbs'); th.textContent = '';
    (async function () {
      var tv; try { tv = await vidOpen(my.url); } catch (e) { return; }
      my.tv = tv;
      for (var i = 0; i < 8; i++) {
        if (bv !== my) return;
        await vSeek(tv, my.dur * i / 8 + my.dur / 16);
        var c = document.createElement('canvas'); c.width = 160; c.height = Math.max(1, Math.round(160 * my.h / my.w));
        c.getContext('2d').drawImage(tv, 0, 0, c.width, c.height); th.appendChild(c);
      }
    })();
    paintChips(); setTimeout(refresh, 30);
  }
  /** 원본 그대로 올려도 되는가 — 1424 × 280 mp4 · 처음부터 끝까지 · 영역 그대로 */
  function bootAsIs(my) {
    var c = my.crop, full = c.l < 0.002 && c.t < 0.002 && c.r > 0.998 && c.b > 0.998;
    var mp4 = /\.mp4$/i.test(my.file.name) || my.file.type === 'video/mp4';
    return mp4 && my.w === BW && my.h === BH && full && my.start === 0 && my.dur - my.len <= 150 && my.dur <= B_MAX + 150 && my.file.size <= B_MAXB;
  }
  function loadMuxer() {
    if (window.Mp4Muxer) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'assets/mp4-muxer.js'; s.onload = res; s.onerror = function () { rej(new Error('mux')); }; document.head.appendChild(s); });
  }
  async function pickCodec() {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    var list = ['avc1.640028', 'avc1.4D0028', 'avc1.42E028', 'avc1.42E01F'];
    for (var i = 0; i < list.length; i++) {
      try { var r = await VideoEncoder.isConfigSupported({ codec: list[i], width: BW, height: BH, bitrate: B_RATE, framerate: B_FPS }); if (r && r.supported) return list[i]; } catch (e) {}
    }
    return null;
  }
  /** 고른 구간 · 영역 → 1424 × 280 · 30장/초 mp4(H.264 · 소리 없음) */
  async function bootEncode(my, onPct) {
    var codec = await pickCodec();
    if (!codec) throw new Error('이 브라우저에서는 영상을 만들 수 없습니다. PC 크롬이나 엣지에서 올려 주세요.');
    await loadMuxer();
    var M = window.Mp4Muxer, mux = new M.Muxer({ target: new M.ArrayBufferTarget(), video: { codec: 'avc', width: BW, height: BH, frameRate: B_FPS }, fastStart: 'in-memory' });
    var bad = null, enc = new VideoEncoder({ output: function (ch, meta) { mux.addVideoChunk(ch, meta); }, error: function (e) { bad = e; } });
    enc.configure({ codec: codec, width: BW, height: BH, bitrate: B_RATE, framerate: B_FPS, avc: { format: 'avc' } });
    var cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; var g = cv.getContext('2d');
    var n = Math.round(my.len * B_FPS / 1000), us = 1e6 / B_FPS;
    for (var i = 0; i < n; i++) {
      if (bad) throw bad;
      if (bv !== my) throw new Error('그만둠');
      await vSeek(my.v, my.start + i * 1000 / B_FPS);
      drawCrop(g, my.v, my.crop);
      var fr = new VideoFrame(cv, { timestamp: Math.round(i * us), duration: Math.round(us) });
      enc.encode(fr, { keyFrame: i % B_FPS === 0 }); fr.close();
      while (enc.encodeQueueSize > 6) await sleep(5);
      onPct(Math.trunc((i + 1) * 100 / n));
    }
    await enc.flush(); enc.close();
    if (bad) throw bad;
    mux.finalize();
    return new Uint8Array(mux.target.buffer);
  }
  async function bootPoster(my) {
    await vSeek(my.v, my.start + Math.min(my.len / 2, 2000));
    var cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; drawCrop(cv.getContext('2d'), my.v, my.crop);
    var q = 0.82, d = cv.toDataURL('image/jpeg', q);
    while (d.length > 380000 && q > 0.4) { q -= 0.12; d = cv.toDataURL('image/jpeg', q); }
    return d.slice(d.indexOf(',') + 1);
  }
  $('bup-send').onclick = async function () {
    bErr('');
    var code = $('bup-code').value.trim(), nick = $('bup-nick').value.trim().replace(/\s+/g, ' ');
    var name = $('bup-name').value.trim().replace(/\s+/g, ' '), desc = $('bup-desc').value.trim().replace(/\s+/g, ' ');
    if (!code) { bErr('구매자 코드를 넣어 주세요.'); return; }
    if (nick.length < 2 || nick.length > 12 || !/^[0-9A-Za-z가-힣 _.\-]+$/.test(nick)) { bErr('닉네임은 한글 · 영문 · 숫자 2~12자로 넣어 주세요.'); return; }
    if (!bv) { bErr('영상을 골라 주세요.'); return; }
    if (!name || name.length > 30) { bErr('이름을 넣어 주세요(30자까지).'); return; }
    if (desc.length > 40) { bErr('한 줄 설명은 40자까지입니다.'); return; }
    if (!$('bup-agree').checked) { bErr('공개 동의에 체크해 주세요.'); return; }
    var my = bv, btn = $('bup-send'); btn.disabled = true;
    try {
      var u8;
      if (bootAsIs(my)) u8 = new Uint8Array(await my.file.arrayBuffer());
      else { btn.textContent = '영상 만드는 중'; u8 = await bootEncode(my, function (p) { btn.textContent = '영상 만드는 중 ' + p + '%'; }); }
      if (bv !== my) return;
      if (u8.length > B_MAXB) throw new Error('영상을 만들지 못했습니다. 길이를 줄여 다시 올려 주세요.');
      var pv = await bootPoster(my);
      btn.textContent = '올리는 중';
      var body = { action: 'theme_upload', client_type: 'SITE', code: code, nick: nick, desc: desc, name: name, kind: 'boot',
                   len_ms: my.len, file_b64: b64(u8), preview_b64: pv };
      var res = await fetch(SERVER, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
      var j = await res.json();
      if (!j || j.result !== 'success') throw new Error((j && j.message) || '접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      ls.set('nick', nick);
      $('bup-no').textContent = '접수번호 ' + String(j.id || '');
      $('bup-form').hidden = true; $('bup-done').hidden = false; bDrop();
    } catch (e) { bErr((e && e.message) || '접수하지 못했습니다.'); }
    finally { btn.disabled = false; btn.textContent = '올리기'; }
  };

  // ━━━━━━━━━━━━━━━━ ★배경화면 나눔 (2026-12-15 다음판30) ━━━━━━━━━━━━━━━━
  //   backgrounds/list.json(빌더 승인) → 카드 · 받기 = JPG(앱 배경 고르기에서 고름 · 「어둡게」 는 받는 사람이 앱에서).
  //   올리기 = 사진 고르기 → N HORIZON 은 1424 × 280 이 아닐 때만 「화면 영역」 자르기 · 스마트폰 · 태블릿은 자르기 없이(앱이 적용할 때 화면 비율로 자름).
  //   사진은 늘 캔버스로 다시 그려 올린다(찍은 곳 · 기기 같은 사진 정보가 빠진다).
  var G_LONG = 2560, G_MAXB = 3 * 1024 * 1024, G_HZ_MAXB = 600 * 1024;
  var gList = null, gKind = 'horizon', gv = null, gUpKind = 'horizon';
  var okGid = function (id) { return /^G-\d{4,6}$/.test(String(id || '')); };
  var G_FOOT = { horizon: '받은 사진은 앱 › 더보기 › 화면 › N HORIZON › 「배경 사진」에서 고릅니다.', phone: '받은 사진은 앱 › 더보기 › 화면 › 계기판 › 「배경」에서 고릅니다.' };
  async function bgBoard() {
    if (gList) return;
    gList = [];
    try { var r = await fetch('backgrounds/list.json', { cache: 'no-cache' }); var j = r.ok ? await r.json() : null; gList = j && Array.isArray(j.backgrounds) ? j.backgrounds.filter(function (t) { return t && okGid(t.id); }) : []; }
    catch (e) { gList = []; }
    bgDraw();
  }
  function bgDraw() {
    var g = $('ggrid'); g.textContent = ''; g.className = 'th-grid' + (gKind === 'horizon' ? ' bt-grid' : '');
    $('gfoot').textContent = G_FOOT[gKind];
    var a = (gList || []).filter(function (t) { return (t.kind === 'horizon') === (gKind === 'horizon'); }).sort(function (x, y) {
      if (!!x.rec !== !!y.rec) return x.rec ? -1 : 1;
      return String(y.date || '').localeCompare(String(x.date || '')) || String(y.id).localeCompare(String(x.id));
    });
    $('gempty').hidden = a.length > 0;
    a.forEach(function (t) {
      var c = el('article', 'tc');
      var pv = el('div', 'gc-pv' + (t.kind === 'horizon' ? ' hz' : ''));
      var im = el('img'); im.loading = 'lazy'; im.alt = ''; im.src = 'backgrounds/' + t.id + '_s.jpg'; im.onerror = function () { im.remove(); };
      pv.appendChild(im); c.appendChild(pv);
      var b = el('div', 'tc-b');
      if (t.rec) { var tg = el('div', 'tc-tags'); tg.appendChild(el('span', 'tc-tag rec', '추천')); b.appendChild(tg); }
      b.appendChild(el('h3', 'tc-n', String(t.name || '')));
      b.appendChild(el('p', 'tc-by', String(t.nick || '') + (t.date ? ' · ' + String(t.date).slice(5).replace('-', '.') : '')));
      if (t.desc) b.appendChild(el('p', 'tc-d', String(t.desc)));
      var bt = el('div', 'tc-btns');
      var dl = el('a', 'btn small primary', '받기'); dl.href = 'backgrounds/' + t.id + '.jpg'; dl.download = safeName(t.name).replace(/ /g, '_') + '.jpg';
      bt.appendChild(dl); b.appendChild(bt);
      c.appendChild(b); g.appendChild(c);
    });
  }
  seg('gkind', function (v) { gKind = v; bgDraw(); });

  // ── 배경화면 올리기 ──
  function gErr(t) { var e = $('gup-err'); e.textContent = t || ''; e.hidden = !t; }
  function gDrop() { if (gv) { try { URL.revokeObjectURL(gv.url); } catch (e) {} } gv = null; }
  function gClose() { $('gup').hidden = true; gDrop(); }
  function gKindSet(v) {
    gUpKind = v;
    $('gup-kind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    gEditor();
  }
  $('gup-kind').querySelectorAll('button').forEach(function (b) { b.onclick = function () { gKindSet(b.dataset.v); }; });
  function openBgUpload() {
    gDrop();
    $('gup-fname').textContent = '사진을 골라 주세요'; $('gup-ed').hidden = true; gErr('');
    $('gup-form').hidden = false; $('gup-done').hidden = true;
    var bc = buyerCode(); $('gup-code').value = bc; $('gup-code').parentNode.hidden = !!bc;
    $('gup-nick').value = ls.get('nick', ''); $('gup-name').value = ''; $('gup-desc').value = '';
    $('gup-agree').checked = false; $('gup-send').disabled = false; $('gup-send').textContent = '올리기';
    gKindSet(gKind);
    $('gup').hidden = false;
  }
  $('btn-gup').onclick = openBgUpload;
  $('gup-cancel').onclick = gClose;
  $('gup-ok').onclick = gClose;
  function gCropReset(my) {
    var ar = BW / BH, va = my.w / my.h;
    my.crop = va >= ar ? { l: (1 - ar / va) / 2, t: 0, r: (1 + ar / va) / 2, b: 1 } : { l: 0, t: (1 - va / ar) / 2, r: 1, b: (1 + va / ar) / 2 };
  }
  $('gup-pick').onclick = function () {
    var p = $('pick'); p.value = ''; p.accept = 'image/*';
    p.onchange = function () {
      p.accept = '';
      var f = p.files && p.files[0]; if (!f) return;
      gDrop(); gErr(''); $('gup-ed').hidden = true;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        if (!im.naturalWidth || !im.naturalHeight) { URL.revokeObjectURL(url); gErr('사진을 열 수 없습니다.'); return; }
        gv = { url: url, im: im, w: im.naturalWidth, h: im.naturalHeight, name: f.name };
        gCropReset(gv);
        $('gup-fname').textContent = f.name + ' · ' + gv.w + ' × ' + gv.h;
        if (!$('gup-name').value.trim()) $('gup-name').value = String(f.name || '').replace(/\.[^.]+$/, '').slice(0, 30);
        gEditor();
      };
      im.onerror = function () { URL.revokeObjectURL(url); $('gup-fname').textContent = '사진을 골라 주세요'; gErr('사진을 열 수 없습니다.'); };
      im.src = url;
    };
    p.click();
  };
  /** N HORIZON 이고 사진이 1424 × 280 이 아닐 때만 자르기 틀을 보인다 */
  function gNeedCrop() { return !!gv && gUpKind === 'horizon' && !(gv.w === BW && gv.h === BH); }
  function gPaint() {
    var my = gv, cv = $('gup-cv'); if (!my || $('gup-ed').hidden) return;
    var wd = cv.clientWidth || 560, ht = Math.min(340, Math.round(wd * my.h / my.w)), dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(wd * dpr) || cv.height !== Math.round(ht * dpr)) { cv.style.height = ht + 'px'; cv.width = Math.round(wd * dpr); cv.height = Math.round(ht * dpr); }
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, wd, ht);
    var s = Math.min(wd / my.w, ht / my.h), iw = my.w * s, ih = my.h * s, ix = (wd - iw) / 2, iy = (ht - ih) / 2;
    cv._img = { ix: ix, iy: iy, iw: iw, ih: ih };
    g.drawImage(my.im, ix, iy, iw, ih);
    var c = my.crop, bx = { l: ix + c.l * iw, t: iy + c.t * ih, r: ix + c.r * iw, b: iy + c.b * ih };
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(ix, iy, iw, bx.t - iy); g.fillRect(ix, bx.b, iw, iy + ih - bx.b); g.fillRect(ix, bx.t, bx.l - ix, bx.b - bx.t); g.fillRect(bx.r, bx.t, ix + iw - bx.r, bx.b - bx.t);
    g.strokeStyle = '#A1C4EB'; g.lineWidth = 2; g.strokeRect(bx.l, bx.t, bx.r - bx.l, bx.b - bx.t);
    g.fillStyle = '#A1C4EB'; [bx.l, bx.r].forEach(function (x) { [bx.t, bx.b].forEach(function (y) { g.fillRect(x - 5, y - 5, 10, 10); }); });
  }
  function gEditor() {
    var need = gNeedCrop();
    $('gup-ed').hidden = !need;
    if (need) { gPaint(); requestAnimationFrame(gPaint); }
  }
  window.addEventListener('resize', gPaint);
  (function () {   // 화면 영역 — 끌어서 옮기기 · 모서리로 크기(비율 고정) · 부팅 화면 올리기와 같은 틀
    var cv = $('gup-cv'), mode = 0, lx = 0, ly = 0, ax = 0, ay = 0, ar = BW / BH;
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = function (e) {
      var my = gv, q = pos(e), x = q[0], y = q[1], m = cv._img; if (!my || !m) return; var c = my.crop;
      var bx = { l: m.ix + c.l * m.iw, t: m.iy + c.t * m.ih, r: m.ix + c.r * m.iw, b: m.iy + c.b * m.ih };
      var cs = [[bx.l, bx.t], [bx.r, bx.t], [bx.l, bx.b], [bx.r, bx.b]], hit = cs.findIndex(function (p) { return Math.abs(x - p[0]) < 22 && Math.abs(y - p[1]) < 22; });
      mode = hit >= 0 ? 2 : (x >= bx.l && x <= bx.r && y >= bx.t && y <= bx.b ? 1 : 0);
      if (hit >= 0) { ax = cs[3 - hit][0]; ay = cs[3 - hit][1]; }
      lx = x; ly = y; if (mode) cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = function (e) {
      var my = gv; if (!mode || !my) return; var q = pos(e), x = q[0], y = q[1], m = cv._img, c = my.crop;
      if (mode === 1) {
        var dx = Math.max(-c.l, Math.min(1 - c.r, (x - lx) / m.iw)), dy = Math.max(-c.t, Math.min(1 - c.b, (y - ly) / m.ih));
        c.l += dx; c.r += dx; c.t += dy; c.b += dy; lx = x; ly = y;
      } else {
        var w = Math.max(60, Math.abs(x - ax)), h = w / ar;
        var maxW = x < ax ? ax - m.ix : m.ix + m.iw - ax, maxH = y < ay ? ay - m.iy : m.iy + m.ih - ay;
        if (w > maxW) { w = maxW; h = w / ar; } if (h > maxH) { h = maxH; w = h * ar; }
        var l = x < ax ? ax - w : ax, t = y < ay ? ay - h : ay;
        my.crop = { l: (l - m.ix) / m.iw, t: (t - m.iy) / m.ih, r: (l + w - m.ix) / m.iw, b: (t + h - m.iy) / m.ih };
      }
      gPaint();
    };
    cv.onpointerup = cv.onpointercancel = function () { mode = 0; };
  })();
  function jpegOf(cv, q0, maxB) {
    var q = q0, d = cv.toDataURL('image/jpeg', q);
    while (d.length * 0.75 > maxB && q > 0.45) { q -= 0.08; d = cv.toDataURL('image/jpeg', q); }
    return d.length * 0.75 > maxB ? null : d.slice(d.indexOf(',') + 1);
  }
  /** 올릴 사진 · 카드 사진 — { file, pv } (base64) */
  function bgMake(my, kind) {
    var cv = document.createElement('canvas'), g;
    if (kind === 'horizon') {
      cv.width = BW; cv.height = BH; g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, BW, BH);
      var c = (my.w === BW && my.h === BH) ? { l: 0, t: 0, r: 1, b: 1 } : my.crop;
      g.imageSmoothingQuality = 'high';
      g.drawImage(my.im, c.l * my.w, c.t * my.h, (c.r - c.l) * my.w, (c.b - c.t) * my.h, 0, 0, BW, BH);
    } else {
      var k = Math.min(1, G_LONG / Math.max(my.w, my.h));
      cv.width = Math.max(1, Math.round(my.w * k)); cv.height = Math.max(1, Math.round(my.h * k));
      g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
      g.imageSmoothingQuality = 'high'; g.drawImage(my.im, 0, 0, cv.width, cv.height);
    }
    var file = jpegOf(cv, 0.9, kind === 'horizon' ? G_HZ_MAXB : G_MAXB);
    var pw = 720, sc = document.createElement('canvas'); sc.width = Math.min(pw, cv.width); sc.height = Math.max(1, Math.round(cv.height * sc.width / cv.width));
    var sg = sc.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(cv, 0, 0, sc.width, sc.height);
    return { file: file, pv: jpegOf(sc, 0.82, 280 * 1024) };
  }
  $('gup-send').onclick = async function () {
    gErr('');
    var code = $('gup-code').value.trim(), nick = $('gup-nick').value.trim().replace(/\s+/g, ' ');
    var name = $('gup-name').value.trim().replace(/\s+/g, ' '), desc = $('gup-desc').value.trim().replace(/\s+/g, ' ');
    if (!code) { gErr('구매자 코드를 넣어 주세요.'); return; }
    if (nick.length < 2 || nick.length > 12 || !/^[0-9A-Za-z가-힣 _.\-]+$/.test(nick)) { gErr('닉네임은 한글 · 영문 · 숫자 2~12자로 넣어 주세요.'); return; }
    if (!gv) { gErr('사진을 골라 주세요.'); return; }
    if (!name || name.length > 30) { gErr('이름을 넣어 주세요(30자까지).'); return; }
    if (desc.length > 40) { gErr('한 줄 설명은 40자까지입니다.'); return; }
    if (!$('gup-agree').checked) { gErr('공개 동의에 체크해 주세요.'); return; }
    var my = gv, kind = gUpKind, btn = $('gup-send'); btn.disabled = true; btn.textContent = '올리는 중';
    try {
      var m = bgMake(my, kind);
      if (!m.file || !m.pv) throw new Error('사진을 만들지 못했습니다. 다른 사진으로 올려 주세요.');
      var body = { action: 'theme_upload', client_type: 'SITE', code: code, nick: nick, desc: desc, name: name, kind: kind === 'horizon' ? 'bg_horizon' : 'bg_phone',
                   file_b64: m.file, preview_b64: m.pv };
      var res = await fetch(SERVER, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
      var j = await res.json();
      if (!j || j.result !== 'success') throw new Error((j && j.message) || '접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      ls.set('nick', nick);
      $('gup-no').textContent = '접수번호 ' + String(j.id || '');
      $('gup-form').hidden = true; $('gup-done').hidden = false; gDrop();
    } catch (e) { gErr((e && e.message) || '접수하지 못했습니다.'); }
    finally { btn.disabled = false; btn.textContent = '올리기'; }
  };

  // ── 시작 ──
  loadBoard();
  if (location.hash === '#edit') tab('edit');
  else if (location.hash === '#boot') tab('boot');
  else if (location.hash === '#bg') tab('bg');
  }
})();
