// Click-to-enlarge for feature screenshots. Without JS (or <dialog> support)
// the anchors simply open the full-size image.
(function () {
  var links = document.querySelectorAll('a.shot-link');
  if (!links.length || !window.HTMLDialogElement) return;

  var dlg = document.createElement('dialog');
  dlg.className = 'shot-lightbox';
  dlg.setAttribute('aria-label', 'Enlarged screenshot');
  dlg.innerHTML = '<div class="shot-frame">' +
    '<button class="shot-close" aria-label="Close enlarged screenshot">×</button>' +
    '<img alt=""></div>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('img');
  var opener = null;
  var scrollY = 0;

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var thumb = a.querySelector('img');
      img.src = a.href;
      img.alt = thumb ? thumb.alt : '';
      opener = a;
      scrollY = window.scrollY;
      dlg.showModal();
    });
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('.shot-close').addEventListener('click', function () { dlg.close(); });

  // Put the reader back exactly where they were reading.
  dlg.addEventListener('close', function () {
    if (opener) opener.focus({ preventScroll: true });
    if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
  });
})();

/* Shared navigation: native disclosure works without JS; enhancement closes
   it predictably on Escape, outside clicks, focus leaving and following a link. */
(function () {
  var details = document.querySelector('.nav-apps');
  var menu = document.getElementById('nav-links');
  var toggle = document.querySelector('.nav-toggle');
  if (!details || !menu || !toggle) return;
  function closeMenu() {
    details.open = false;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', function (event) {
    if (!details.contains(event.target)) details.open = false;
    if (menu.contains(event.target) && event.target.closest('a')) closeMenu();
  });
  details.addEventListener('focusout', function (event) {
    // A known outside target covers keyboard navigation without removing a
    // pointer's click target when a browser temporarily reports no focus.
    if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false;
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !details.open) return;
    var returnFocus = details.contains(document.activeElement);
    details.open = false;
    if (returnFocus) details.querySelector('summary').focus();
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', closeMenu);
})();

/* MIT Hirael Feature 08 / Mohammad Shehadeh, via 21st.dev. Native pointer
   adaptation avoids a framework dependency and respects reduced motion. */
(function () {
  var motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('[data-spotlight]').forEach(function (card) {
    card.addEventListener('pointermove', function (event) {
      if (!motion.matches || !finePointer.matches) return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (event.clientY - rect.top) + 'px');
    }, { passive: true });
  });
})();

// Mobile nav toggle.
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    links.classList.toggle('is-open', !open);
  });

  // Close the menu on Escape. Only pull focus back to the toggle when focus
  // was inside the menu system — checked before hiding, because display:none
  // would move focus to <body> and defeat the check.
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && links.classList.contains('is-open')) {
      var inMenu = links.contains(document.activeElement) || document.activeElement === toggle;
      links.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (inMenu) toggle.focus();
    }
  });
})();

/* Outbound app clicks — the hub's one conversion.
   Fires a GA4 event naming which app the visitor left for; consent.js
   defines window.gtag, and consent mode drops the event if analytics
   consent was refused. Beacon transport survives the navigation. */
(function () {
  'use strict';

  var APP_HOSTS = {
    'almoner.app': 'Almoner',
    'crewbook.me': 'CrewBook',
    'crew-qci.com': 'CrewQCI',
    'www.crew-qci.com': 'CrewQCI',
    'studiobooks.app': 'Studiobooks',
    'www.studiobooks.app': 'Studiobooks',
    'our-space.me': 'OurSpace'
  };

  /* The app stores carry more than one of our apps, so the hostname alone
     won't say which. Match on the listing instead. */
  var STORE_LISTINGS = [
    { match: 'id6807538781', app: 'Studiobooks' },
    { match: 'id6775036547', app: 'OurSpace' },
    { match: 'com.base6a0d9576def7780fc56eeb7e.app', app: 'OurSpace' },
    { match: 'id6824189810', app: 'Almoner' }
  ];

  function appForLink(href) {
    var url = new URL(href);
    if (APP_HOSTS[url.hostname]) return APP_HOSTS[url.hostname];
    if (url.hostname !== 'apps.apple.com' && url.hostname !== 'play.google.com') return null;
    for (var i = 0; i < STORE_LISTINGS.length; i++) {
      if (href.indexOf(STORE_LISTINGS[i].match) !== -1) return STORE_LISTINGS[i].app;
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href^="https://"]');
    if (!link || typeof window.gtag !== 'function') return;
    var app = appForLink(link.href);
    if (!app) return;
    window.gtag('event', 'app_click', {
      app_name: app,
      link_url: link.href,
      page_path: location.pathname,
      transport_type: 'beacon'
    });
  });
})();
