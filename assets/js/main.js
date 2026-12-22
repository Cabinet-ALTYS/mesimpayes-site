/* mesimpayés — animations au défilement et formulaire de diagnostic */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  root.classList.add('js');

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceMQ.matches;
  var hasIO = 'IntersectionObserver' in window;
  var ENDPOINT = 'https://lwndoaahwczdagmnvktp.supabase.co/functions/v1/mesimpayes-site-lead';

  function ready(fn) {
    if (d.readyState !== 'loading') fn();
    else d.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    staggerIndexes();
    reveals();
    counters();
    steps();
    scrollEffects();
    faq();
    form();
  });

  /* Index de décalage pour les groupes [data-stagger] */
  function staggerIndexes() {
    d.querySelectorAll('[data-stagger]').forEach(function (group) {
      var i = 0;
      group.querySelectorAll('[data-reveal]').forEach(function (el) {
        el.style.setProperty('--i', String(Math.min(i++, 8)));
      });
    });
  }

  /* Apparition au défilement */
  function reveals() {
    var els = d.querySelectorAll('[data-reveal]');
    if (reduce || !hasIO) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* Compteurs (valeurs réelles uniquement) */
  function counters() {
    var els = d.querySelectorAll('.count');
    if (reduce || !hasIO) return; // la valeur finale est déjà dans le HTML
    var fmt = new Intl.NumberFormat('fr-FR');
    els.forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-to'));
      var from = el.hasAttribute('data-from') ? parseFloat(el.getAttribute('data-from')) : 0;
      el.textContent = fmt.format(from);
      el.setAttribute('aria-hidden', 'true');
      var sr = d.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = fmt.format(to);
      el.parentNode.insertBefore(sr, el);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        run(e.target);
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });

    function run(el) {
      var to = parseFloat(el.getAttribute('data-to'));
      var from = el.hasAttribute('data-from') ? parseFloat(el.getAttribute('data-from')) : 0;
      var dur = 1300;
      var t0 = null;
      function tick(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt.format(Math.round(from + (to - from) * eased));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  /* Étapes « Comment ça marche » : étape active + panneau collant */
  function steps() {
    var list = d.querySelector('.steps');
    if (!list) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.step'));
    var notes = Array.prototype.slice.call(d.querySelectorAll('.pn'));
    var counter = d.querySelector('.panel-step');
    var bar = d.querySelector('.panel-bar');
    var current = -1;

    function setActive(n) {
      if (n === current) return;
      current = n;
      items.forEach(function (it, i) {
        it.classList.toggle('is-active', i === n);
        it.classList.toggle('is-done', i < n);
      });
      notes.forEach(function (pn, i) {
        pn.classList.toggle('on', i <= n);
        pn.classList.toggle('current', i === n);
      });
      if (counter) counter.textContent = String(n + 1);
      if (bar) bar.style.setProperty('--pp', ((n + 1) / items.length).toFixed(4));
    }

    if (!hasIO) { setActive(items.length - 1); return; }
    setActive(0);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setActive(items.indexOf(e.target));
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    items.forEach(function (it) { io.observe(it); });
  }

  /* Barre de progression, parallaxe, rail des étapes, barre d'action mobile */
  function scrollEffects() {
    var bar = d.querySelector('.progress span');
    var list = d.querySelector('.steps');
    var imgs = Array.prototype.slice.call(d.querySelectorAll('[data-parallax]'));
    var mcta = d.querySelector('.mcta');
    var hero = d.querySelector('.hero');
    var diag = d.getElementById('diagnostic');
    var ticking = false;

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      var max = root.scrollHeight - vh;
      if (bar) bar.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : '0');

      if (list) {
        var r = list.getBoundingClientRect();
        var f = (vh * 0.5 - r.top) / Math.max(r.height, 1);
        list.style.setProperty('--fill', Math.max(0, Math.min(1, f)).toFixed(4));
      }

      if (!reduce) {
        imgs.forEach(function (img) {
          var box = img.parentNode.getBoundingClientRect();
          if (box.bottom < 0 || box.top > vh) return;
          var off = (box.top + box.height / 2 - vh / 2) / vh; // -1 … 1
          img.style.setProperty('--py', (off * -40).toFixed(1) + 'px');
        });
      }

      if (mcta && hero && diag) {
        var pastHero = hero.getBoundingClientRect().bottom < 0;
        var dr = diag.getBoundingClientRect();
        var atForm = dr.top < vh && dr.bottom > 0;
        mcta.classList.toggle('show', pastHero && !atForm);
      }
    }

    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  /* FAQ : une seule réponse ouverte à la fois */
  function faq() {
    var all = d.querySelectorAll('.faq-list details');
    all.forEach(function (det) {
      det.addEventListener('toggle', function () {
        if (!det.open) return;
        all.forEach(function (o) { if (o !== det) o.open = false; });
      });
    });
  }

  /* Formulaire de diagnostic */
  function form() {
    var f = d.getElementById('diag-form');
    if (!f) return;
    var btn = d.getElementById('f-submit');
    var box = d.getElementById('form-error');
    var label = btn.textContent;

    var rules = [
      { id: 'f-nom', err: 'e-nom', test: function (v) { return v.trim().length >= 2; }, msg: 'Indiquez votre nom.' },
      { id: 'f-email', err: 'e-email', test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: 'Indiquez une adresse e-mail valide, par exemple nom@entreprise.fr.' },
      { id: 'f-tel', err: 'e-tel', test: function (v) { var n = v.replace(/\D/g, ''); return /^[+\d\s().-]+$/.test(v.trim()) && n.length >= 9 && n.length <= 15; }, msg: 'Indiquez un numéro de téléphone, par exemple 06 12 34 56 78.' },
      { id: 'f-consent', err: 'e-consent', test: function (_, el) { return el.checked; }, msg: 'Cochez cette case pour que nous puissions vous répondre.' }
    ];

    function setErr(rule, show) {
      var el = d.getElementById(rule.id);
      var p = d.getElementById(rule.err);
      if (show) {
        el.setAttribute('aria-invalid', 'true');
        p.textContent = rule.msg;
        p.hidden = false;
      } else {
        el.removeAttribute('aria-invalid');
        p.textContent = '';
        p.hidden = true;
      }
    }

    function check(rule) {
      var el = d.getElementById(rule.id);
      var ok = rule.test(el.value || '', el);
      setErr(rule, !ok);
      return ok;
    }

    // Revalider un champ déjà signalé dès que la personne le corrige
    rules.forEach(function (rule) {
      var el = d.getElementById(rule.id);
      var evt = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        if (el.getAttribute('aria-invalid') === 'true') check(rule);
      });
      if (el.type !== 'checkbox') {
        el.addEventListener('blur', function () {
          if (el.value.trim() !== '') check(rule);
        });
      }
    });

    function utm() {
      var out = {};
      try {
        new URLSearchParams(window.location.search).forEach(function (v, k) {
          if (k.indexOf('utm_') === 0) out[k] = String(v).slice(0, 200);
        });
      } catch (e) { /* navigateur ancien : pas d'UTM */ }
      return out;
    }

    function showError(html) {
      box.innerHTML = html;
      box.hidden = false;
      box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      box.hidden = true;
      box.textContent = '';

      var firstBad = null;
      rules.forEach(function (rule) {
        if (!check(rule) && !firstBad) firstBad = d.getElementById(rule.id);
      });
      if (firstBad) { firstBad.focus(); return; }

      var val = function (name) { var el = f.elements[name]; return el ? String(el.value || '').trim() : ''; };
      var payload = {
        nom: val('nom'),
        entreprise: val('entreprise'),
        email: val('email'),
        telephone: val('telephone'),
        montant: val('montant'),
        retard: val('retard'),
        message: val('message'),
        website: f.elements.website ? f.elements.website.value : '',
        page: window.location.href,
        utm: utm()
      };

      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.textContent = 'Envoi en cours…';

      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (timer) clearTimeout(timer);
        if (res.ok) {
          // Pour la sortie WhatsApp de la page merci (message pré-rempli)
          try {
            sessionStorage.setItem('mip_wa', JSON.stringify({
              nom: payload.nom, entreprise: payload.entreprise,
              montant: payload.montant, retard: payload.retard
            }));
          } catch (e) { /* stockage indisponible : message générique */ }
          window.location.href = 'merci.html';
          return;
        }
        throw new Error('HTTP ' + res.status);
      }).catch(function () {
        if (timer) clearTimeout(timer);
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        btn.textContent = label;
        showError('L\u2019envoi n\u2019a pas abouti. Réessayez dans un instant, ou écrivez-nous à <a href="mailto:mesimpayes@gmail.com">mesimpayes@gmail.com</a>.');
      });
    });
  }
})();
