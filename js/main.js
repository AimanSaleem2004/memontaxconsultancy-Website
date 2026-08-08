/* ============================================================
   Memon Tax Consultancy — interactions
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Logo intro animation (center → arrow grows → fly to header) ---------- */
  (function logoIntro() {
    var intro = document.getElementById('logo-intro');
    var logo = intro && intro.querySelector('.intro-logo');
    var navLogo = document.getElementById('nav-logo');
    if (!intro || !logo || !navLogo) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { if (intro.parentNode) intro.parentNode.removeChild(intro); return; }

    function cleanup() {
      intro.classList.add('intro-done');
      window.setTimeout(function () {
        if (intro.parentNode) intro.parentNode.removeChild(intro);
      }, 500);
    }

    function flyToHeader() {
      try {
        // Drop the finished entrance animation so our inline transform takes effect
        logo.style.animation = 'none';
        var from = logo.getBoundingClientRect();
        var to = navLogo.getBoundingClientRect();
        var scale = to.width / from.width;
        var dx = to.left - from.left;
        var dy = to.top - from.top;

        void logo.offsetWidth; // force reflow so the transition animates from here
        logo.classList.add('intro-fly');
        logo.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')';

        var done = false;
        function finish() { if (done) return; done = true; cleanup(); }
        logo.addEventListener('transitionend', finish, { once: true });
        window.setTimeout(finish, 1100); // fallback if transitionend doesn't fire
      } catch (e) {
        cleanup();
      }
    }

    // entrance (~0.5s) + arrow draw (~0.75s), then fly to the header
    window.setTimeout(flyToHeader, 1400);
  })();

  /* ---------- Current year in footer ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Navbar: change style on scroll ---------- */
  var navbar = document.getElementById('navbar');
  function onScroll() {
    if (window.scrollY > 40) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');

    var toTop = document.getElementById('to-top');
    if (window.scrollY > 500) toTop.classList.remove('hidden');
    else toTop.classList.add('hidden');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('mobile-menu');
  var iconOpen = document.getElementById('icon-open');
  var iconClose = document.getElementById('icon-close');

  function closeMenu() {
    menu.classList.add('hidden');
    iconOpen.classList.remove('hidden');
    iconClose.classList.add('hidden');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', function () {
    var isHidden = menu.classList.toggle('hidden');
    iconOpen.classList.toggle('hidden', !isHidden);
    iconClose.classList.toggle('hidden', isHidden);
    toggle.setAttribute('aria-expanded', String(!isHidden));
  });
  // Close mobile menu after clicking a link
  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  /* ---------- Back to top ---------- */
  document.getElementById('to-top').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Animated stat counters ---------- */
  var stats = document.querySelectorAll('.stat-num');
  function animateStat(el) {
    var target = parseInt(el.getAttribute('data-target'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = 0;
    var duration = 1600;
    var startTime = null;
    function step(ts) {
      if (!startTime) startTime = ts;
      var progress = Math.min((ts - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      el.textContent = Math.floor(eased * target).toLocaleString() + (progress === 1 ? suffix : '');
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var statObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateStat(entry.target);
          statObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    stats.forEach(function (el) { statObserver.observe(el); });
  } else {
    stats.forEach(function (el) {
      el.textContent = el.getAttribute('data-target') + (el.getAttribute('data-suffix') || '');
    });
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');

  function showStatus(msg, ok) {
    status.textContent = msg;
    status.classList.remove('hidden');
    status.style.color = ok ? '#15803d' : '#dc2626';
  }

  form.addEventListener('submit', function (e) {
    var action = form.getAttribute('action') || '';
    var keyField = form.querySelector('input[name="access_key"]');
    var key = keyField ? keyField.value : '';

    // Web3Forms not configured yet -> fall back to a mailto: draft
    if (!key || key.indexOf('YOUR_WEB3FORMS_ACCESS_KEY') !== -1) {
      e.preventDefault();
      var name = encodeURIComponent(form.name.value);
      var svc = encodeURIComponent(form.service.value);
      var body = encodeURIComponent(
        'Name: ' + form.name.value +
        '\nPhone: ' + form.phone.value +
        '\nEmail: ' + form.email.value +
        '\nService: ' + form.service.value +
        '\n\n' + form.message.value
      );
      window.location.href =
        'mailto:saleememon86@gmail.com?subject=' +
        'Consultation%20Request%20-%20' + svc + '%20(' + name + ')&body=' + body;
      showStatus('Opening your email app to send the message…', true);
      return;
    }

    // Web3Forms configured -> submit via fetch for a smooth inline response
    e.preventDefault();
    var btn = form.querySelector('button[type="submit"]');
    var original = btn.textContent;
    btn.textContent = 'Sending…';
    btn.disabled = true;

    fetch(action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (res) { return res.json().catch(function () { return {}; }); })
      .then(function (data) {
        if (data && data.success) {
          form.reset();
          showStatus('Thank you! Your message has been sent — we\'ll be in touch shortly.', true);
        } else {
          showStatus('Something went wrong. Please call us at +92 321-2680882.', false);
        }
      })
      .catch(function () {
        showStatus('Network error. Please WhatsApp us at +92 321-2680882.', false);
      })
      .finally(function () {
        btn.textContent = original;
        btn.disabled = false;
      });
  });
})();
