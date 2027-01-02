/*
 * 오너 라운지 (2026-12-16 사이트 개편) — 공지 · 다운로드 · 설치 방법 · 설명서 · 업데이트 내역 (테마는 theme.html).
 *   탭 내용은 빌더가 구매자 코드로 잠가 올린다(lock.js 가 풀고 「nc-unlocked」). 풀린 뒤 탭 · 다운로드 · 내역 · 공지를 건다.
 *   주소 #notice · #download · #install · #manual · #notes 와 옛 칸(#dl-v1 · #dl-v2 · #dl-rc · #install-v1 · #install-v2x)은 그 탭으로.
 */
(function () {
  'use strict';
  var D = {};
  try { D = JSON.parse(document.getElementById('site-data').textContent) || {}; } catch (e) { D = {}; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var KEYS = ['notice', 'download', 'install', 'manual', 'notes'];
  var INNER = { 'dl-v1': 'download', 'dl-v2': 'download', 'dl-rc': 'download', 'install-v1': 'manual', 'install-v2x': 'manual', 'install-v2e': 'manual' };

  function tab(k, scrollTo) {
    if (KEYS.indexOf(k) < 0) return;
    $$('.ltabs button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-k') === k ? 'true' : 'false'); });
    $$('.lpane').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-k') === k); });
    if (scrollTo) { var t = document.getElementById(scrollTo); if (t) setTimeout(function () { t.scrollIntoView({ behavior: 'smooth' }); }, 30); }
  }
  function fromHash() {
    var h = location.hash.slice(1);
    if (INNER[h]) tab(INNER[h], h);
    else if (KEYS.indexOf(h) >= 0) tab(h);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ltabs button[data-k]');
    if (b) { var k = b.getAttribute('data-k'); tab(k); history.replaceState(null, '', '#' + k); return; }
    var a = e.target.closest && e.target.closest('a[href^="#"]');   // 탭 안의 「설치 방법」 · 「다운로드」 같은 링크
    if (!a || !$('.lpane')) return;
    var h = a.getAttribute('href').slice(1);
    if (KEYS.indexOf(h) >= 0 || INNER[h]) { e.preventDefault(); history.replaceState(null, '', '#' + h); fromHash(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  window.addEventListener('hashchange', fromHash);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function post(body) {
    return fetch(D.server, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); });
  }

  // ── 공지 (서버 공지_V2 · 라운지 안에서만) ──
  function notices() {
    var box = $('#ntcList');
    if (!box) return;
    if (!D.server) { box.innerHTML = '<div class="empty">공지가 없습니다.</div>'; return; }
    post({ action: 'site_notices' }).then(function (r) {
      var list = (r && r.result === 'success' && r.notices) || [];
      if (!list.length) { box.innerHTML = '<div class="empty">공지가 없습니다.</div>'; return; }
      box.innerHTML = '';
      list.forEach(function (n) {
        var d = document.createElement('article'); d.className = 'ntc';
        d.innerHTML = '<div class="d"></div><h3></h3><p class="b"></p>';
        d.querySelector('.d').textContent = n.date || '';
        var h = d.querySelector('h3');
        if (n.pin) { var p = document.createElement('span'); p.className = 'pin'; p.textContent = '고정'; h.appendChild(p); }
        h.appendChild(document.createTextNode(n.title || ''));
        if (n.body) d.querySelector('.b').textContent = n.body; else d.querySelector('.b').remove();
        box.appendChild(d);
      });
    }).catch(function () { box.innerHTML = '<div class="empty">공지를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</div>'; });
  }

  // ── 업데이트 내역 — v1은 사이트에 적은 것, v2는 앱과 같은 서버 내역(없으면 올릴 때 받아 둔 것) ──
  var notes = [], filter = 'all', shown = 10;
  function setNotes(v2) {
    notes = (D.notes_v1 || []).map(function (n) { return Object.assign({ g: 'v1' }, n); })
      .concat((v2 || []).map(function (n) { return Object.assign({ g: 'v2' }, n); }));
    notes.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    draw();
  }
  function draw() {
    var box = $('#noteList');
    if (!box) return;
    var list = notes.filter(function (n) { return filter === 'all' || n.g === filter; });
    if (!list.length) { box.innerHTML = '<div class="empty">아직 올라온 내역이 없습니다.</div>'; $('#noteMore').hidden = true; return; }
    box.innerHTML = list.slice(0, shown).map(function (n) {
      return '<article><div class="row"><span class="date">' + esc(n.date) + '</span>' +
        '<span class="tag info">' + (n.g === 'v1' ? 'v1' : 'v2') + (n.kind ? ' · ' + esc(n.kind) : '') + '</span></div>' +
        '<h3>' + esc(n.title) + '</h3>' + (n.body ? '<div class="body">' + esc(n.body) + '</div>' : '') + '</article>';
    }).join('');
    $('#noteMore').hidden = list.length <= shown;
  }

  var started = false;
  function init() {
    if (started || !$('.lpane')) return;
    started = true;
    document.body.classList.remove('nc-wait');
    // 다운로드
    var DL = D.downloads || {};
    $$('[data-dl]').forEach(function (row) {
      var k = row.getAttribute('data-dl'), d = DL[k];
      if (k === 'web') return;
      if (!d || !d.url) { row.hidden = true; return; }
      var a = row.querySelector('[data-href]');
      a.href = d.url;
    });
    // 설치 방법 안 탭(안드로이드 · PC · 아이폰)
    function itab(k) {
      $$('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === k ? 'true' : 'false'); });
      $$('[data-panel]').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === k); });
    }
    $$('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { itab(b.getAttribute('data-tab')); }); });
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) itab('iphone');
    else if (!/Android/.test(navigator.userAgent) && /Windows/.test(navigator.userAgent)) itab('pc');
    // 업데이트 내역
    $('#noteMore').addEventListener('click', function () { shown += 20; draw(); });
    $$('#chips button').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-f'); shown = 10;
        $$('#chips button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        draw();
      });
    });
    setNotes(D.notes_v2 || []);
    if (D.server) post({ action: 'v2_notes' }).then(function (r) { if (r && r.result === 'success' && Array.isArray(r.notes)) setNotes(r.notes); }).catch(function () {});
    notices();
    fromHash();
  }
  document.addEventListener('nc-unlocked', init);
  // 잠그지 않은 미리보기(빌더 「미리보기」)면 바로
  if (!document.querySelector('meta[name="nc-lock"]')) init();
})();
