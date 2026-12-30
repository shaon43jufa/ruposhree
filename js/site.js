/* Ruposhree Hajong — portfolio motion and interaction
   Lenis (smooth scroll) + GSAP/ScrollTrigger. If the libraries fail to load,
   or the visitor prefers reduced motion, the pages show their static layout. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var libsReady = typeof window.gsap !== 'undefined' &&
                  typeof window.ScrollTrigger !== 'undefined' &&
                  typeof window.Lenis !== 'undefined';
  var loader = document.getElementById('loader');

  initTabs();
  initNav();
  initNavHide();
  initScrollSpy();

  if (reduce || !libsReady) {
    root.classList.add('static');
    if (loader) loader.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // ---------- Smooth scroll ----------
  var lenis = new Lenis({
    duration: 1.2,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);

  // Smooth in-page links (only "#top" on these pages)
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var href = a.getAttribute('href');
      if (href.length < 2) return;
      var target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0 });
    });
  });

  // ---------- Home loader: a handfan draws itself, then the curtain lifts ----------
  if (loader) {
    var counter = loader.querySelector('.count');
    var n = { v: 0 };

    var draw = gsap.timeline({ defaults: { ease: 'expo.out' } });
    draw.fromTo('.fan-arc', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2 })
        .fromTo('.fan-rib', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.1 }, '-=0.6')
        .fromTo('.fan-handle', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6 }, '-=0.3');

    gsap.to(n, {
      v: 100,
      duration: 1.8,
      ease: 'power2.inOut',
      onUpdate: function () {
        if (counter) counter.textContent = String(Math.round(n.v)).padStart(3, '0');
      }
    });

    // The site's start states are applied when the curtain starts to lift, so the
    // content is never visible before its entrance animation begins.
    gsap.timeline({
      delay: 2.0,
      onComplete: function () { loader.remove(); }
    })
      .to('#loader svg', { opacity: 0, duration: 0.5, ease: 'power2.out' })
      .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut', onStart: startSite }, '-=0.1');
  } else {
    startSite();
  }

  function startSite() {
    root.classList.add('loaded');

    gsap.from('.nav', { yPercent: -100, duration: 1, delay: 0.2, ease: 'expo.out' });

    // Cover (home page only)
    if (document.querySelector('.hero')) {
      gsap.from('.hero-title .line > span', { yPercent: 110, duration: 1.3, stagger: 0.12, ease: 'expo.out' });
      gsap.fromTo('.hero-img', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
      gsap.from('.hero-img img', { scale: 1.2, duration: 2.2, ease: 'expo.out' });
      gsap.from('.hero .reveal', { opacity: 0, y: 24, duration: 1, stagger: 0.12, delay: 0.5, ease: 'expo.out' });
      gsap.to('.hero-img img', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Reveals
    gsap.utils.toArray('.reveal').forEach(function (el) {
      if (el.closest('.hero')) return;
      gsap.from(el, {
        opacity: 0,
        y: 70,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });

    gsap.utils.toArray('.img-reveal').forEach(function (el) {
      gsap.fromTo(el,
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } }
      );
      var img = el.querySelector('img');
      if (img) {
        gsap.fromTo(img, { scale: 1.16 }, { scale: 1, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
      }
    });

    // The Story of Hajong Tale (in Works): pinned, verses swap as you scroll (desktop only)
    if (document.querySelector('.story-pin')) {
      ScrollTrigger.matchMedia({
        '(min-width: 900px)': function () {
          var pin = document.querySelector('.story-pin');
          var phrases = gsap.utils.toArray('.phrase');
          if (!pin || !phrases.length) return;

          var tl = gsap.timeline({
            scrollTrigger: {
              trigger: pin,
              start: 'top top+=90',
              end: '+=' + (phrases.length * 100) + '%',
              pin: true,
              scrub: 0.6
            }
          });

          phrases.forEach(function (p, i) {
            tl.fromTo(p, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: 'none' });
            if (i < phrases.length - 1) {
              tl.to(p, { opacity: 0, y: -40, duration: 1, ease: 'none' }, '+=0.4');
            }
          });

          // Hold the last verse for a moment before the section lets go
          tl.to({}, { duration: 0.4 });

          tl.fromTo('.story-scene img', { scale: 1.15 }, { scale: 1, duration: tl.duration(), ease: 'none' }, 0);
        }
      });
    }

    // Home: slanted band loops endlessly
    var band = document.querySelector('.band-track');
    if (band) {
      gsap.to(band, { xPercent: -50, repeat: -1, duration: 30, ease: 'none' });
    }

    // Home: drifting motes in the cover
    var canvas = document.getElementById('dust');
    if (canvas) {
      var ctx = canvas.getContext('2d');
      var parts = [];
      var w = 0, h = 0, dpr = 1;

      var size = function () {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      size();
      window.addEventListener('resize', size);

      for (var i = 0; i < 46; i++) {
        parts.push({
          x: Math.random(),
          y: Math.random(),
          r: Math.random() * 1.6 + 0.4,
          s: Math.random() * 0.00035 + 0.00008,
          d: Math.random() * Math.PI * 2
        });
      }

      gsap.ticker.add(function () {
        ctx.clearRect(0, 0, w, h);
        for (var k = 0; k < parts.length; k++) {
          var p = parts[k];
          p.d += 0.004;
          p.y -= p.s;
          p.x += Math.sin(p.d) * 0.0006;
          if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(181, 71, 47, 0.45)';
          ctx.fill();
        }
      });
    }

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    // Late web fonts change text heights, which moves the pinned section's start point.
    // (Images carry width/height in the HTML, so they reserve their space up front.)
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  }

  // ---------- Homepage menu: highlights the section in view (in-page links only) ----------
  function initScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav ul a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    var pairs = links.map(function (link) {
      var id = link.getAttribute('href').slice(1);
      if (id === 'top') id = 'cover';
      return { link: link, el: document.getElementById(id) };
    }).filter(function (p) { return p.el; });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        pairs.forEach(function (p) {
          if (p.el === en.target) p.link.setAttribute('aria-current', 'page');
          else p.link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    pairs.forEach(function (p) { io.observe(p.el); });
  }

  // ---------- Desktop nav bar: slides away when scrolling down, returns when scrolling up ----------
  // (On mobile the round button stays put, so this only runs on wide screens.)
  function initNavHide() {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var desktop = window.matchMedia('(min-width: 901px)');
    var lastY = window.pageYOffset;
    var ticking = false;

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = window.pageYOffset;
        var delta = y - lastY;
        if (!desktop.matches || y < 80 || delta < -6) nav.classList.remove('is-hidden');
        else if (delta > 6 && y > 200) nav.classList.add('is-hidden');
        lastY = y;
        ticking = false;
      });
    }, { passive: true });
  }

  // ---------- Nav: a round button at top right that expands into the menu (mobile) ----------
  function initNav() {
    var nav = document.querySelector('.nav');
    var toggle = document.querySelector('.nav-toggle');
    if (!nav || !toggle) return;

    function setOpen(open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('click', function () {
      setOpen(!nav.classList.contains('open'));
    });

    // Close after choosing a link, on Escape, or on a click anywhere outside the menu
    nav.querySelectorAll('.nav-body a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target)) setOpen(false);
    });
  }

  // ---------- Works page: series tabs (keyboard accessible, linkable with #weaving etc.) ----------
  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    function select(tab) {
      var id = tab.getAttribute('aria-controls');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      document.querySelectorAll('[role="tabpanel"]').forEach(function (p) {
        p.hidden = p.id !== id;
      });
      history.replaceState(null, '', '#' + tab.id.replace('tab-', ''));
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (next) { e.preventDefault(); select(next); next.focus(); }
      });
    });

    var fromHash = location.hash.replace('#', '');
    var start = tabs.filter(function (t) { return t.id === 'tab-' + fromHash; })[0] || tabs[0];
    select(start);
  }
})();
