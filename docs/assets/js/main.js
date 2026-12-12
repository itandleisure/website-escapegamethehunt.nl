/* Escape Game The Hunt: menu en boekingsformulier. Geen trackers, geen externe scripts. */
(function () {
  'use strict';

  /* Menu op mobiel */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.add('anim');  // animatie alleen bij openen/sluiten, niet bij het draaien of verkleinen van het scherm
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* Trailer: eigen mp4, pas geladen na een klik. play() direct in de klik, zodat hij ook op iPhone meteen met geluid start. */
  document.querySelectorAll('.trailer[data-video]').forEach(function (box) {
    box.querySelector('.play').addEventListener('click', function () {
      var img = box.querySelector('img');
      var v = document.createElement('video');
      v.src = box.getAttribute('data-video');
      v.controls = true;
      v.playsInline = true;
      v.preload = 'auto';
      if (img) v.poster = img.currentSrc || img.src;
      v.setAttribute('title', 'Trailer Escape Game The Hunt');
      box.innerHTML = '';
      box.appendChild(v);
      box.classList.add('playing');
      var p = v.play();
      if (p && p.catch) p.catch(function () {});  // lukt automatisch starten niet, dan staat de play-knop van de speler klaar
      if (window.gtag) gtag('event', 'trailer_play', { pagina: location.pathname });
    });
  });

  /* Videoband: korte loop (eigen mp4, gedempt) starten zodra hij in beeld komt en pauzeren daarbuiten.
     Bij "minder beweging" in de systeeminstellingen blijft de poster (foto) staan. */
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function play(v) { var p = v.play(); if (p && p.catch) { p.catch(function () {}); } }
  var vids = document.querySelectorAll('video[data-autoplay]');
  if (vids.length && 'IntersectionObserver' in window && !still) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (!v.dataset.loaded) {
            v.dataset.loaded = '1';
            v.autoplay = true;            // de browser start zelf zodra er genoeg geladen is
            v.preload = 'auto';
            v.addEventListener('canplay', function () { play(v); }, { once: true });
            v.load();
          } else { play(v); }
        } else { v.pause(); }
      });
    }, { rootMargin: '150px' });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* Formulieren (boeking en sollicitatie).
     Elke inzending gaat tegelijk naar twee plekken:
     - Formspree (data-formspree, uit "formspree_url" in src/data/site.json): overzicht van alle aanvragen + mail naar info@;
     - het Google Apps Script (data-google, uit "google_form_url"): zet hem in de Google Sheet (statistieken) en mailt hem door.
     Lukt één van de twee, dan gaat de bezoeker naar de pagina in data-next. Zo gaat er geen aanvraag verloren als
     Google het script weigert. Lukken ze allebei niet, dan blijft alles ingevuld staan en verschijnt een melding
     met telefoon en e-mail. Het review-formulier heeft geen data-formspree en gaat alleen naar Google. */
  var opened = Date.now();
  function naarGoogle(url, data) {
    return fetch(url, { method: 'POST', body: data })
      .then(function (r) { return r.json(); })
      .then(function (res) { if (!res.ok) { throw new Error(res.fout || 'mislukt'); } });
  }
  function naarFormspree(url, form, data) {
    var fd = new FormData();
    data.forEach(function (v, k) { if (k !== '_honey' && k !== 'duur') { fd.append(k, v); } });
    var soort = data.get('form') === 'sollicitatie' ? 'Sollicitatie' : 'Aanvraag';
    fd.append('_subject', soort + ' The Hunt: ' + (data.get('naam') || '') + (data.get('stad') ? ' (' + data.get('stad') + ')' : ''));
    if (data.get('email')) { fd.append('_replyto', data.get('email')); }
    return fetch(url, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) { throw new Error('formspree ' + r.status); } });
  }
  // Slaagt zodra één van de pogingen slaagt; faalt pas als ze allemaal falen.
  function eenLukt(pogingen) {
    return new Promise(function (ok, nee) {
      var over = pogingen.length;
      if (!over) { nee(new Error('geen route')); return; }
      pogingen.forEach(function (p) { p.then(ok, function () { if (--over === 0) { nee(new Error('mislukt')); } }); });
    });
  }
  document.querySelectorAll('form[data-booking]').forEach(function (form) {
    var google = form.getAttribute('data-google');
    var formspree = form.getAttribute('data-formspree');
    var fout = form.querySelector('[data-form-error]');
    var btn = form.querySelector('[type=submit]');
    function mislukt() {
      btn.disabled = false;
      if (fout) { fout.hidden = false; fout.scrollIntoView({ block: 'nearest' }); }
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (fout) { fout.hidden = true; }
      if ((!google && !formspree) || !window.fetch || !window.URLSearchParams || !window.Promise) { mislukt(); return; }
      btn.disabled = true;
      var data = new URLSearchParams(new FormData(form));
      data.append('pagina', location.pathname);
      var duur = Date.now() - opened;
      data.append('duur', String(duur));
      // Spam (verborgen veld ingevuld of binnen 3 seconden verstuurd) niet naar Formspree sturen; Google filtert het zelf stil weg.
      var spam = !!data.get('_honey') || duur < 3000;
      var pogingen = [];
      if (google) { pogingen.push(naarGoogle(google, data)); }
      if (formspree && !spam) { pogingen.push(naarFormspree(formspree, form, data)); }
      eenLukt(pogingen)
        .then(function () {
          var soort = form.querySelector('[name="form"]');
          if (window.gtag) {
            var stad = form.querySelector('[name="stad"]');
            // Een sollicitatie is geen boekingsaanvraag: eigen event, zodat het niet als lead/conversie telt.
            gtag('event', soort && soort.value === 'sollicitatie' ? 'sollicitatie' : 'generate_lead',
              { stad: stad ? stad.value : '', pagina: location.pathname });
          }
          // Even wachten zodat de andere route ook kan afronden voordat de pagina wisselt (maximaal 4 seconden).
          var verder = function () { location.href = form.getAttribute('data-next') || '/bedankt/'; };
          var klaar = 0, timer = setTimeout(verder, 4000);
          pogingen.forEach(function (p) {
            p.then(null, function () {}).then(function () { if (++klaar === pogingen.length) { clearTimeout(timer); verder(); } });
          });
        })
        .catch(mislukt);
    });
  });

  /* Klik op een telefoonnummer of e-mailadres meten als event in Google Analytics (klik_bellen / klik_mailen). */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (a && window.gtag) {
      gtag('event', a.getAttribute('href').indexOf('tel:') === 0 ? 'klik_bellen' : 'klik_mailen', { pagina: location.pathname });
    }
  });

  /* Foto's vergroten: bezoekers tikten op foto's en de kaart van het speelveld zonder dat er iets gebeurde (dode klikken in Clarity). */
  var zoomSel = '.gallery img, .field-map img, img.city-photo, .clock img';
  var zoomImgs = document.querySelectorAll(zoomSel);
  if (zoomImgs.length) {
    var box = document.createElement('div');
    box.className = 'zoom';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Vergrote foto');
    box.innerHTML = '<button type="button" class="zoom-close" aria-label="Sluiten">×</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);
    var zImg = box.querySelector('img'), zCap = box.querySelector('figcaption'), zClose = box.querySelector('.zoom-close'), zFrom = null;
    var groot = function (img) {
      var set = img.getAttribute('srcset');
      if (set) { var delen = set.split(',').map(function (d) { return d.trim().split(/\s+/)[0]; }); return delen[delen.length - 1]; }
      return img.currentSrc || img.src;
    };
    var sluit = function () { box.hidden = true; document.documentElement.classList.remove('zoom-open'); zImg.removeAttribute('src'); if (zFrom) { zFrom.focus(); } };
    zoomImgs.forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () {
        zFrom = img;
        zImg.src = groot(img);
        zImg.alt = img.alt;
        zCap.textContent = img.alt;
        box.hidden = false;
        document.documentElement.classList.add('zoom-open');
        zClose.focus();
        if (window.gtag) { gtag('event', 'foto_vergroot', { pagina: location.pathname }); }
      });
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); } });
    });
    box.addEventListener('click', function (e) { if (e.target !== zImg) { sluit(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) { sluit(); } });
  }

  /* Cookiemelding voor Google Analytics en Google Ads-conversiemeting (Consent Mode, zie GA_HEAD in tools/render.py). */
  var bar = document.getElementById('cookiebar');
  if (bar) {
    var keuze = null;
    try { keuze = localStorage.getItem('cookiekeuze-v2'); } catch (e) {}
    if (!keuze) { bar.hidden = false; }
    bar.querySelectorAll('[data-cookie]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ja = b.getAttribute('data-cookie') === 'ja';
        try { localStorage.setItem('cookiekeuze-v2', ja ? 'ja' : 'nee'); } catch (e) {}
        if (window.gtag) { var g = ja ? 'granted' : 'denied'; gtag('consent', 'update', { analytics_storage: g, ad_storage: g, ad_user_data: g }); }
        if (window.clarity) { clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: ja ? 'granted' : 'denied' }); }
        bar.hidden = true;
      });
    });
    document.querySelectorAll('[data-cookie-open]').forEach(function (b) {
      b.addEventListener('click', function () { bar.hidden = false; });
    });
  }
})();
