/* Благодать — скрипты сайта (общие для всех страниц) */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var SITE = window.SITE || {};
  /* ===== защита от копирования (сдерживающая: полностью запретить копирование в браузере нельзя) ===== */
  // нельзя встроить сайт в чужую страницу (кроме предпросмотра у разработчика)
  if (window.top !== window.self && /github\.io$|blagodat/i.test(location.hostname)) { try { window.top.location = window.self.location; } catch (e) {} }
  // фото и видео: без меню «Сохранить картинку» и без перетаскивания
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('img, video, figure, .frame')) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') e.preventDefault(); });
  // при копировании большого куска текста — подпись с источником
  document.addEventListener('copy', function (e) {
    var sel = String(window.getSelection ? window.getSelection() : '');
    if (sel.length < 120 || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', sel + '\n\n© Массажный кабинет «Благодать», Ярославль. Источник: ' + location.href);
    e.preventDefault();
  });
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== тёмная тема: ползунок и плавная смена ===== */
  var themeBtn = $('#theme');
  if (!root.dataset.theme && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';
  function syncSwitch() {
    var dark = root.dataset.theme === 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-checked', dark);
    var m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#1B1714' : '#F7F3EC';
  }
  function applyTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    syncSwitch();
  }
  syncSwitch();
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (reduce) return applyTheme(next);
    if (document.startViewTransition) {
      root.classList.add('theme-switch');
      themeBtn.setAttribute('aria-checked', next === 'dark');      // ползунок едет сразу
      var vt = document.startViewTransition(function () { applyTheme(next); });
      vt.finished.then(function () { root.classList.remove('theme-switch'); }, function () { root.classList.remove('theme-switch'); });
    } else {
      root.classList.add('theme-fade');
      applyTheme(next);
      setTimeout(function () { root.classList.remove('theme-fade'); }, 650);
    }
  });

  /* ===== шапка, панель связи, текущий раздел (одна проверка на кадр) ===== */
  var top = $('#top'), dock = $('.dock');
  var navLinks = $$('.nav a'), secIds = ['services', 'prices', 'session', 'about', 'contacts'];
  var secs = $('#services') ? secIds.map(function (id) { return document.getElementById(id); }) : [];
  var contacts = document.getElementById('contacts');
  var lockNav = 0, ticking = false, lastScrolled = null, lastDock = null, lastCur;
  function setCurrent(id) {
    if (id === lastCur) return; lastCur = id;
    navLinks.forEach(function (l) { l.classList.toggle('is-current', l.getAttribute('href').split('#')[1] === id); });
  }
  function update() {
    ticking = false;
    var y = window.scrollY;
    var sc = y > 10; if (sc !== lastScrolled) { top.classList.toggle('is-scrolled', sc); lastScrolled = sc; }
    var dk = y > 420 && !(contacts && y + window.innerHeight > contacts.offsetTop + 160); if (dock && dk !== lastDock) { dock.classList.toggle('is-on', dk); lastDock = dk; }
    if (!secs.length || Date.now() < lockNav) return;
    var line = y + window.innerHeight * .35, cur = '';
    if (y + window.innerHeight >= document.documentElement.scrollHeight - 4) cur = secIds[secIds.length - 1];
    else secs.forEach(function (s, i) { if (s && s.offsetTop - 90 <= line) cur = secIds[i]; });
    setCurrent(cur);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
  navLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      var id = a.getAttribute('href').split('#')[1];
      if (secs.length && id) { setCurrent(id); lockNav = Date.now() + 1200; }
    });
  });
  window.addEventListener('scrollend', function () { if (lockNav) { lockNav = 0; } });

  /* ===== мобильное меню ===== */
  var burger = $('#burger'), nav = $('#nav');
  burger.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  navLinks.forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); });
  });

  /* ===== кнопка «Все услуги»: назад к тому же месту ===== */
  var back = $('#back');
  if (back) back.addEventListener('click', function (e) {
    var ref = document.referrer;
    if (ref && ref.indexOf(location.origin) === 0 && history.length > 1 && !/\/uslugi\//.test(ref)) { e.preventDefault(); history.back(); }
  });

  /* ===== плавный переход между страницами (если браузер не умеет сам) ===== */
  var hasVT = 'onpagereveal' in window;
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || hasVT || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(tel|mailto|https?):/i.test(href)) return;
    var u = new URL(a.href, location.href);
    if (u.pathname === location.pathname) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(function () { location.href = a.href; }, 240);
  });
  window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });

  /* ===== появление блоков ===== */
  if ('IntersectionObserver' in window) {
    var rev = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rev.unobserve(e.target); } });
    }, { threshold: .1 });
    $$('.reveal, .card').forEach(function (el) { el.classList.add('reveal'); rev.observe(el); });

    /* фразы и этапы: появляются при прокрутке вниз, уходят при прокрутке вверх */
    var seqObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('on');
        else if (e.boundingClientRect.top > 0) e.target.classList.remove('on');
      });
    }, { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    $$('.seq').forEach(function (el) { seqObs.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
    $$('.seq').forEach(function (el) { el.classList.add('on'); });
  }

  /* ===== вкладки услуг ===== */
  var tabs = $$('.tab'), ink = $('.tabs__ink'), cards = $$('#grid .card');
  function moveInk(t) {
    if (!t || !ink) return;
    ink.style.left = t.offsetLeft + 'px'; ink.style.top = t.offsetTop + 'px';
    ink.style.width = t.offsetWidth + 'px'; ink.style.height = t.offsetHeight + 'px';
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.toggle('is-active', x === t); x.setAttribute('aria-selected', x === t); });
      moveInk(t);
      if (t.parentNode.scrollWidth > t.parentNode.clientWidth) t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      var f = t.dataset.filter;
      cards.forEach(function (c) { if (!c.classList.contains('is-hidden')) c.classList.add('is-hiding'); });
      setTimeout(function () {
        cards.forEach(function (c) {
          var show = f === 'all' || c.dataset.cat.split(' ').indexOf(f) >= 0;
          c.classList.toggle('is-hidden', !show);
          c.classList.add('is-hiding');
        });
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          var k = 0;
          cards.forEach(function (c) {
            if (c.classList.contains('is-hidden')) return;
            c.style.transitionDelay = (k++ % 4) * 60 + 'ms';
            c.classList.remove('is-hiding'); c.classList.add('is-in');
          });
          setTimeout(function () { cards.forEach(function (c) { c.style.transitionDelay = ''; }); }, 800);
        }); });
      }, 280);
    });
  });
  if (tabs.length) {
    requestAnimationFrame(function () { moveInk($('.tab.is-active')); });
    window.addEventListener('resize', function () { moveInk($('.tab.is-active')); });
    if (document.fonts) document.fonts.ready.then(function () { moveInk($('.tab.is-active')); });
  }

  /* ===== галерея на странице услуги ===== */
  var slides = $$('.stage img'), thumbs = $$('.thumbs button'), cur = 0, timer;
  function show(i) {
    cur = i;
    slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    thumbs.forEach(function (b, k) { b.classList.toggle('is-on', k === i); });
  }
  if (slides.length > 1) {
    thumbs.forEach(function (b, i) { b.addEventListener('click', function () { clearInterval(timer); show(i); }); });
    timer = setInterval(function () { show((cur + 1) % slides.length); }, 4500);
  }

  /* ===== видео: без звука, по кругу, без концовки с заставкой ===== */
  var video = $('#video'), play = $('#play');
  if (video) {
    var END = parseFloat(video.dataset.end) || 0;
    video.muted = true;
    var startV = function () { var p = video.play(); if (p && p.catch) p.catch(function () {}); };
    play.addEventListener('click', startV);
    video.addEventListener('click', function () { video.paused ? startV() : video.pause(); });
    video.addEventListener('play', function () { play.classList.add('is-gone'); });
    video.addEventListener('pause', function () { play.classList.remove('is-gone'); });
    if (END) {
      var check = function () { if (video.currentTime >= END) video.currentTime = 0; };
      if (video.requestVideoFrameCallback) {
        var loopFrame = function () { check(); video.requestVideoFrameCallback(loopFrame); };
        video.requestVideoFrameCallback(loopFrame);
      } else video.addEventListener('timeupdate', check);
      video.addEventListener('ended', function () { video.currentTime = 0; startV(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) startV(); else video.pause(); });
      }, { threshold: .35 }).observe(video);
    }
  }

  /* ===== MAX ===== */
  var sheet = $('#maxsheet');
  function closeSheet() {
    sheet.classList.remove('is-open');
    setTimeout(function () { sheet.hidden = true; document.body.classList.remove('lock'); }, 380);
  }
  $$('.js-max').forEach(function (a) {
    if (SITE.max) { a.href = SITE.max; a.target = '_blank'; a.rel = 'noopener'; return; }
    a.addEventListener('click', function (e) {
      e.preventDefault();
      sheet.hidden = false; document.body.classList.add('lock');
      requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add('is-open'); }); });
    });
  });
  if (sheet) {
    $$('[data-close]', sheet).forEach(function (el) { el.addEventListener('click', closeSheet); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
    var cp = $('#copynum');
    cp.addEventListener('click', function () {
      var done = function () { cp.textContent = 'Номер скопирован ✓'; setTimeout(function () { cp.textContent = 'Скопировать номер'; }, 2200); };
      var fail = function () { cp.textContent = 'Скопируйте номер выше'; };
      try { navigator.clipboard.writeText(SITE.num.replace(/[^\d+]/g, '')).then(done, fail); } catch (e) { fail(); }
    });
  }
})();
