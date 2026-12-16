/* 방문 · 다운로드 기록 (2026-12-17) — 페이지를 열 때 한 번, 다운로드를 누를 때 한 번 서버에 남긴다(빌더 「방문」 에서만 보임).
 *   쿠키 없음. 브라우저 저장공간 nc_v_day 에 「오늘 이미 셌음」 날짜만 둔다(방문자 수).
 *   IP 는 서버가 볼 수 없어 브라우저가 ipify 로 확인해 같이 보낸다 — 개인정보 처리방침(privacy.html)에 적음.
 *   주소의 ? · # 뒤(주문 링크 열쇠 등)는 보내지 않는다. 들어온 곳은 주소의 이름 부분만. */
(function () {
  'use strict';
  var SERVER = 'https://script.google.com/macros/s/AKfycbwcvu1k3HLs8aGLRlp2007acu-CQCtjm4TMZFfDdHQf2p-n0ZCEO9hynKv1byQIhye7/exec';
  if (!/^https:$/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname)) return;   // 빌더 미리보기 · 내 PC 에선 안 셈

  var ipP = null;
  function ip() {
    if (!ipP) ipP = fetch('https://api.ipify.org?format=json').then(function (r) { return r.json(); })
      .then(function (j) { return String((j && j.ip) || ''); }).catch(function () { return ''; });
    return ipP;
  }
  function page() {
    var p = location.pathname.replace(/^\/+/, '');
    return p || 'index.html';
  }
  function dev() {
    var u = navigator.userAgent || '';
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ipad';
    if (/iPhone|iPod/.test(u)) return 'iphone';
    if (/Android/.test(u)) return 'android';
    if (/Macintosh/.test(u)) return 'mac';
    return 'pc';
  }
  function ref() {
    var u = navigator.userAgent || '';
    if (/KAKAOTALK/i.test(u)) return 'kakaotalk';
    if (/NAVER\(inapp/i.test(u)) return 'naverapp';
    if (/Instagram/i.test(u)) return 'instagram';
    var r = document.referrer || '';
    if (!r) return '';
    try {
      var h = new URL(r).hostname;
      return h === location.hostname ? 'self' : h.replace(/^www\./, '');
    } catch (e) { return ''; }
  }
  function first() {
    try {
      var d = new Date(), k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      if (localStorage.getItem('nc_v_day') === k) return 0;
      localStorage.setItem('nc_v_day', k);
      return 1;
    } catch (e) { return 0; }
  }
  function send(kind, what, nw) {
    ip().then(function (a) {
      try {
        fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, keepalive: true, redirect: 'follow',
          body: JSON.stringify({ action: 'site_visit', k: kind, p: what, ip: a, dev: dev(), ref: ref(), nw: nw }) }).catch(function () {});
      } catch (e) {}
    });
  }

  send('v', page(), first());
  // 다운로드 — 오너 라운지 [data-dl] 줄의 링크를 누를 때
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    var row = a && a.closest('[data-dl]');
    if (row) send('d', row.getAttribute('data-dl') || '', 0);
  }, true);
})();
