/* 메리성형외과 진료 가이드 — 세로 스크롤을 가로 이동으로 변환 (넓은 화면 전용, 점진적 향상)
   JS가 없거나 화면이 좁으면 모든 콘텐츠는 일반 세로 문서로 읽힌다. */
(function () {
  var root = document.documentElement;
  var hs = document.querySelector('[data-hscroll]');
  var head = document.querySelector('.site-head');
  var foot = document.querySelector('.site-foot');
  var goPanelRef = null;   /* 가로 트랙 이동 함수(아래에서 연결) */

  /* 항상 첫 화면(히어로)부터 시작:
     - 새로고침해도 이전 스크롤 위치를 복원하지 않음
     - 페이지 안 이동 링크(#의료진 등)는 주소창에 #을 남기지 않음 → 공유·재방문 시 맨 위에서 시작 */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function cleanHash() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  window.addEventListener('pageshow', function (e) {
    if (location.hash) setTimeout(cleanHash, 60);          /* 다른 페이지에서 #의료진 등으로 들어온 경우: 이동 후 주소 정리 */
    else if (!e.persisted) window.scrollTo(0, 0);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href*="#"]');
    if (!a || a.target === '_blank') return;
    var url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    var t = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!t) return;
    if (hs && hs.contains(t) && root.classList.contains('js-h')) {   /* 가로 트랙 안 목적지(성형·피부 등) */
      if (!goPanelRef || hs.contains(a)) return;                    /* 트랙 안 링크는 아래 핸들러가 처리 */
      e.preventDefault(); cleanHash(); goPanelRef(t, true); return;
    }
    e.preventDefault();
    t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    cleanHash();
  });

  /* 모바일 메뉴 */
  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mobile-nav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      mnav.classList.add('is-open'); burger.setAttribute('aria-expanded', 'true');
      var f = mnav.querySelector('a, button'); if (f) f.focus();
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('.close') || e.target.closest('a')) {
        mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mnav.classList.contains('is-open')) {
        mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.focus();
      }
    });
  }

  /* 푸터(녹색) 위에서는 블렌드 헤더 숨김 */
  if (foot && head && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      head.classList.toggle('is-hidden', en[0].isIntersecting && en[0].intersectionRect.top < 80);
    }, { rootMargin: '0px 0px -' + (window.innerHeight - 70) + 'px 0px' }).observe(foot);
  }

  if (!hs) return;
  var sticky = hs.querySelector('.hs-sticky');
  var track = hs.querySelector('.hs-track');
  var panels = [].slice.call(track.querySelectorAll('[data-panel]'));
  var cur = hs.querySelector('[data-cur]');
  var tot = hs.querySelector('[data-tot]');
  var bar = hs.querySelector('.hs-progress i');
  var prev = hs.querySelector('[data-prev]');
  var next = hs.querySelector('[data-next]');
  var mq = window.matchMedia('(min-width: 1024px) and (min-height: 660px)');
  var dist = 0, on = false, ticking = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  if (tot) tot.textContent = pad(panels.length);

  function top() { return hs.getBoundingClientRect().top + window.scrollY; }

  function measure() {
    on = mq.matches;
    root.classList.toggle('js-h', on);
    if (!on) { hs.style.height = ''; track.style.transform = ''; return; }
    dist = Math.max(0, track.scrollWidth - window.innerWidth);
    hs.style.height = (dist + window.innerHeight) + 'px';
    update();
  }

  function idx(x) {
    var i = 0, mid = x + window.innerWidth * 0.35;
    panels.forEach(function (p, k) { if (p.offsetLeft <= mid) i = k; });
    return i;
  }

  function update() {
    ticking = false;
    if (!on) return;
    var x = Math.min(dist, Math.max(0, window.scrollY - top()));
    track.style.transform = 'translate3d(' + (-x) + 'px,0,0)';
    var i = idx(x);
    if (cur) cur.textContent = pad(i + 1);
    if (bar) bar.style.width = (dist ? (x / dist) * 100 : 0) + '%';
    if (prev) prev.disabled = x <= 2;
    if (next) next.disabled = x >= dist - 2;
  }

  function goPanel(el, smooth) {
    if (!on || !el) return;
    var p = el.closest('[data-panel]') || el;
    var x = Math.min(dist, p.offsetLeft - (panels.indexOf(p) === 0 ? 0 : 0));
    window.scrollTo({ top: top() + x, behavior: smooth ? 'smooth' : 'auto' });
  }

  goPanelRef = goPanel;

  function step(d) {
    var x = Math.min(dist, Math.max(0, window.scrollY - top()));
    var i = idx(x), t = panels[Math.min(panels.length - 1, Math.max(0, i + d))];
    if (d > 0 && t.offsetLeft <= x + 4) t = panels[Math.min(panels.length - 1, i + d + 1)];
    goPanel(t, true);
  }
  if (prev) prev.addEventListener('click', function () { step(-1); });
  if (next) next.addEventListener('click', function () { step(1); });

  /* 키보드 포커스가 화면 밖 패널로 이동하면 그 위치로 스크롤 */
  track.addEventListener('focusin', function (e) {
    if (!on) return;
    var p = e.target.closest('[data-panel]');
    if (!p) return;
    var x = window.scrollY - top();
    if (p.offsetLeft < x || p.offsetLeft + p.offsetWidth > x + window.innerWidth) goPanel(p, false);
  });

  /* #앵커가 가로 트랙 안에 있으면 해당 패널로 */
  function hash() {
    if (!location.hash) return;
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!t) return;
    if (track.contains(t)) goPanel(t, false);
    else t.scrollIntoView({ block: 'start' });   /* 가로 영역 높이 계산 후 다시 정확히 이동 */
  }
  window.addEventListener('hashchange', hash);
  track.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || !on) return;
    var t = document.getElementById(a.getAttribute('href').slice(1));
    if (t && track.contains(t)) { e.preventDefault(); cleanHash(); goPanel(t, true); }
  });

  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', measure);
  if (mq.addEventListener) mq.addEventListener('change', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', function () { measure(); hash(); });
  measure();
})();
