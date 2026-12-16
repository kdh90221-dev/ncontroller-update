/*
 * 후기 (2026-12-16 사이트 개편) — reviews/list.json(빌더가 승인한 것만)을 읽어 카드로.
 *   승인 후기가 3개 모이기 전엔 아무것도 안 보인다(윗메뉴 「후기」 · 홈 칸 · 소개 쪽 칸 모두 [data-rv] hidden).
 *   [data-rv-list] 칸 — data-rv-max(몇 개) · data-rv-prod(제품 거르기 "V2X,N HORIZON") · data-rv-page(후기 쪽: 거르기 칩).
 *   글은 textContent 로만 넣는다.
 */
(function () {
  'use strict';
  var MIN = 3;
  var me = document.currentScript;
  var BASE = me ? me.src.replace(/assets\/reviews\.js.*$/, '') : '';
  var LIST = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function media(r, i) { return BASE + 'reviews/' + r.id + (i == null ? '.mp4' : i === 'v' ? '_v.jpg' : '_' + i + '.jpg'); }
  function dur(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function day(d) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(d || ''); return m ? (+m[1]) + '.' + (+m[2]) : ''; }

  function card(r) {
    var b = el('button', 'rv'); b.type = 'button';
    var ph = el('div', 'ph');
    ph.style.backgroundImage = 'url("' + (r.video ? media(r, 'v') : media(r, 1)) + '")';
    if (r.video) { ph.appendChild(el('span', 'play')); if (r.sec) ph.appendChild(el('span', 'dur', dur(r.sec))); }
    else if (r.photos > 1) ph.appendChild(el('span', 'cnt', r.photos + '장'));
    b.appendChild(ph);
    var bd = el('div', 'bd'), who = el('div', 'who');
    who.appendChild(el('b', '', r.nick));
    who.appendChild(el('span', 'tag info', (r.products || []).join(' · ')));
    who.appendChild(el('span', 'dt', day(r.date)));
    bd.appendChild(who);
    bd.appendChild(el('p', 'tx', r.text));
    b.appendChild(bd);
    b.addEventListener('click', function () { view(r); });
    return b;
  }

  function view(r) {
    var ov = el('div', 'rv-view'), box = el('div', 'box'), md = el('div', 'media');
    ov.setAttribute('role', 'dialog');
    var items = [];
    if (r.video) items.push({ v: true });
    for (var i = 1; i <= (r.photos || 0); i++) items.push({ i: i });
    function show(k) {
      md.innerHTML = '';
      var it = items[k];
      if (it.v) { var v = el('video'); v.src = media(r); v.poster = media(r, 'v'); v.controls = true; v.playsInline = true; v.autoplay = true; md.appendChild(v); }
      else { var im = el('img'); im.src = media(r, it.i); im.alt = ''; md.appendChild(im); }
      [].slice.call(th.children).forEach(function (t, j) { t.classList.toggle('on', j === k); });
    }
    var th = el('div', 'thumbs');
    items.forEach(function (it, k) {
      var t = el('img'); t.src = it.v ? media(r, 'v') : media(r, it.i); t.alt = ''; t.addEventListener('click', function () { show(k); }); th.appendChild(t);
    });
    box.appendChild(md);
    if (items.length > 1) box.appendChild(th);
    var bd = el('div', 'bd'), x = el('button', 'x', '×');
    x.type = 'button'; x.setAttribute('aria-label', '닫기');
    bd.appendChild(x);
    var who = el('div', 'who');
    who.appendChild(el('b', '', r.nick));
    who.appendChild(el('span', 'tag info', (r.products || []).join(' · ')));
    who.appendChild(el('span', 'dt', day(r.date)));
    bd.appendChild(who);
    var p = el('p', '', r.text); p.style.whiteSpace = 'pre-line'; p.style.color = 'var(--sub)'; p.style.margin = '6px 0 0';
    bd.appendChild(p);
    box.appendChild(bd);
    ov.appendChild(box);
    function close() { ov.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); }
    x.addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(ov);
    if (items.length) show(0);
  }

  function fill(box) {
    var prod = (box.getAttribute('data-rv-prod') || '').split(',').filter(Boolean);
    var max = parseInt(box.getAttribute('data-rv-max') || '0', 10) || 0;
    var list = LIST.filter(function (r) { return !prod.length || (r.products || []).some(function (p) { return prod.indexOf(p) >= 0; }); });
    var page = box.hasAttribute('data-rv-page');
    function draw(f) {
      box.innerHTML = '';
      var l = list.filter(function (r) { return f === '전체' || (f === '영상' ? r.video : (r.products || []).indexOf(f) >= 0); });
      if (max) l = l.slice(0, max);
      if (!l.length) { box.appendChild(el('div', 'empty', '아직 후기가 없습니다.')); return; }
      l.forEach(function (r) { box.appendChild(card(r)); });
    }
    if (page) {
      var chips = el('div', 'chips');
      ['전체', 'V2X', 'N HORIZON', 'V2E', '영상'].forEach(function (f, i) {
        var c = el('button', '', f); c.type = 'button'; c.setAttribute('aria-pressed', i ? 'false' : 'true');
        c.addEventListener('click', function () {
          [].slice.call(chips.children).forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
          draw(f);
        });
        chips.appendChild(c);
      });
      box.parentNode.insertBefore(chips, box);
    }
    if (!page && !list.length) { var sec = box.closest('[data-rv]'); if (sec) sec.hidden = true; return; }
    draw('전체');
  }

  function apply() {
    if (!LIST) return;
    [].slice.call(document.querySelectorAll('[data-rv-page]')).forEach(function (b) { if (!b.getAttribute('data-rv-done')) { b.setAttribute('data-rv-done', '1'); fill(b); } });
    if (LIST.length < MIN) return;
    [].slice.call(document.querySelectorAll('[data-rv]')).forEach(function (e) { e.hidden = false; });
    [].slice.call(document.querySelectorAll('[data-rv-list]')).forEach(function (b) { if (!b.getAttribute('data-rv-done')) { b.setAttribute('data-rv-done', '1'); fill(b); } });
  }

  fetch(BASE + 'reviews/list.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { reviews: [] }; })
    .then(function (j) { LIST = (j && j.reviews) || []; apply(); })
    .catch(function () { LIST = []; });
  document.addEventListener('nc-unlocked', apply);   // 설명서 쪽은 풀린 뒤 몸통이 바뀐다
})();
