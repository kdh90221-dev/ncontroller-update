/*
 * 후기 올리기 (2026-12-16) — 구매 코드 · 닉네임 · 제품 · 사진 5장 · 영상 1개(1분 · 400MB) · 글 500자.
 *   사진은 여기서 긴 변 1600 JPG 로 다시 그려 보낸다(위치 등 사진 정보는 안 따라감 · 용량도 줄임).
 *   영상은 원본 그대로 5MB 씩 조각으로(서버 review_chunk) — 빌더가 승인 때 다시 만든다.
 *   받은 것은 확인 뒤 사이트에 올라간다(서버 「후기_V2」 · 빌더 승인).
 */
(function () {
  'use strict';
  var SERVER = 'https://script.google.com/macros/s/AKfycbwcvu1k3HLs8aGLRlp2007acu-CQCtjm4TMZFfDdHQf2p-n0ZCEO9hynKv1byQIhye7/exec';
  var MAXP = 5, VMAX = 400 * 1024 * 1024, VSEC = 60;
  var $ = function (id) { return document.getElementById(id); };
  var photos = [], video = null, vsec = 0, busy = false;

  function msg(t, err) { var m = $('upMsg'); m.textContent = t || ''; m.className = 'msg' + (err ? ' err' : ''); }
  function post(body) {
    return fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); });
  }

  // 오너 라운지에서 넣은 코드가 있으면 채워 둔다(같은 브라우저 · 30일)
  try { var o = JSON.parse(localStorage.getItem('nc_buyer_v1') || 'null'); if (o && o.c && o.t > Date.now()) $('upCode').value = o.c; } catch (e) {}

  [].slice.call(document.querySelectorAll('#upProd button')).forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  });
  $('upText').addEventListener('input', function () { $('upCount').textContent = $('upText').value.length + ' / 500'; });

  // ── 사진 — 긴 변 1600 JPG ──
  function shrink(file) {
    var load = window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); })
      : new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(file); });
    return load.then(function (img) {
      var w = img.width, h = img.height, k = Math.min(1, 1600 / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.85); });
    });
  }
  function drawPics() {
    var box = $('upPics'); box.innerHTML = '';
    photos.forEach(function (p, i) {
      var s = document.createElement('span'); s.style.backgroundImage = 'url("' + p.url + '")';
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', '빼기');
      x.addEventListener('click', function () { URL.revokeObjectURL(p.url); photos.splice(i, 1); drawPics(); });
      s.appendChild(x); box.appendChild(s);
    });
  }
  $('upPhotos').addEventListener('change', function () {
    var fs = [].slice.call(this.files || []); this.value = '';
    if (photos.length + fs.length > MAXP) { msg('사진은 ' + MAXP + '장까지입니다.', true); fs = fs.slice(0, MAXP - photos.length); }
    fs.reduce(function (pr, f) {
      return pr.then(function () {
        return shrink(f).then(function (b) { if (b) { photos.push({ blob: b, url: URL.createObjectURL(b) }); drawPics(); } })
          .catch(function () { msg('읽지 못한 사진이 있습니다.', true); });
      });
    }, Promise.resolve());
  });

  // ── 영상 — 1분 · 400MB ──
  $('upVideo').addEventListener('change', function () {
    var f = (this.files || [])[0]; video = null; vsec = 0; $('upVinfo').textContent = '';
    if (!f) return;
    if (f.size > VMAX) { this.value = ''; msg('영상은 400MB 까지 올릴 수 있습니다.', true); return; }
    var v = document.createElement('video'), u = URL.createObjectURL(f), inp = this;
    v.preload = 'metadata';
    v.onloadedmetadata = function () {
      URL.revokeObjectURL(u);
      if (!(v.duration > 0) || !isFinite(v.duration)) { inp.value = ''; msg('영상 길이를 읽지 못했습니다. 다른 영상으로 해 주세요.', true); return; }
      if (v.duration > VSEC + 0.5) { inp.value = ''; msg('영상은 1분까지 올릴 수 있습니다.', true); return; }
      video = f; vsec = v.duration; msg('');
      $('upVinfo').textContent = Math.round(v.duration) + '초 · ' + Math.max(1, Math.round(f.size / 1048576)) + 'MB';
    };
    v.onerror = function () { URL.revokeObjectURL(u); inp.value = ''; msg('영상을 읽지 못했습니다. 다른 영상으로 해 주세요.', true); };
    v.src = u;
  });

  function b64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).replace(/^data:[^,]*,/, '')); };
      r.onerror = no;
      r.readAsDataURL(blob);
    });
  }
  function bar(p) { $('upBar').hidden = false; $('upBar').firstChild.style.width = Math.round(p * 100) + '%'; }

  $('upForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var code = $('upCode').value.trim(), nick = $('upNick').value.trim(), text = $('upText').value.trim();
    var prods = [].slice.call(document.querySelectorAll('#upProd button[aria-pressed="true"]')).map(function (b) { return b.getAttribute('data-p'); });
    if (!code) return msg('구매 코드를 넣어 주세요.', true);
    if (nick.length < 2) return msg('닉네임을 넣어 주세요.', true);
    if (!prods.length) return msg('제품을 골라 주세요.', true);
    if (!photos.length && !video) return msg('사진이나 영상을 하나 이상 넣어 주세요.', true);
    if (text.length < 5) return msg('후기를 써 주세요.', true);
    if (!$('upAgree').checked) return msg('공개 동의에 표시해 주세요.', true);
    busy = true; $('upGo').disabled = true; msg('올리는 중…'); bar(0);
    Promise.all(photos.map(function (p) { return b64(p.blob); })).then(function (ps) {
      var body = { action: 'review_upload', code: code, nick: nick, products: prods, text: text, photos: ps };
      if (video) body.video = { size: video.size, sec: Math.round(vsec * 10) / 10, type: video.type || 'video/mp4' };
      return post(body);
    }).then(function (r) {
      if (!r || r.result !== 'success') throw new Error((r && r.message) || '올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      if (!r.token) return true;
      var size = r.chunk, parts = r.parts, n = 0;
      function one() {
        if (n >= parts) return Promise.resolve(true);
        var tries = 0;
        function go() {
          return b64(video.slice(n * size, Math.min(video.size, (n + 1) * size)))
            .then(function (s) { return post({ action: 'review_chunk', id: r.id, token: r.token, n: n, b64: s }); })
            .then(function (q) { if (!q || q.result !== 'success') throw new Error((q && q.message) || '영상을 올리지 못했습니다.'); return q; })
            .catch(function (er) { if (++tries < 3) return new Promise(function (ok) { setTimeout(ok, 2000); }).then(go); throw er; });
        }
        return go().then(function () { n++; bar(n / parts); msg('영상 올리는 중… ' + Math.round(n / parts * 100) + '%'); return one(); });
      }
      return one();
    }).then(function () {
      bar(1); msg('접수됐습니다. 확인 뒤 올라갑니다.');
      photos.forEach(function (p) { URL.revokeObjectURL(p.url); }); photos = []; drawPics();
      video = null; $('upVideo').value = ''; $('upVinfo').textContent = ''; $('upText').value = ''; $('upCount').textContent = '0 / 500';
      $('upAgree').checked = false;
    }).catch(function (er) { msg(er.message || '올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.', true); })
      .then(function () { busy = false; $('upGo').disabled = false; });
  });
})();
