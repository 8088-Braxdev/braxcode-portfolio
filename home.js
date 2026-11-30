/* BraxCode Digitals Foundation - homepage behaviour.
   Handles mobile navigation and active section highlighting.
   Live projects are loaded by the shared projects.js. */

(function () {
  'use strict';

  /* ---------- Mobile navigation ---------- */

  function setMenuState(isOpen) {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    nav.classList.toggle('open', isOpen);
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  }

  function initNavigation() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      setMenuState(!nav.classList.contains('open'));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenuState(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setMenuState(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 900) setMenuState(false);
    });
  }

  /* ---------- Active section highlighting ---------- */

  function initActiveNav() {
    var navLinks = document.querySelectorAll('.site-nav a[href^="#"]');
    if (!navLinks.length) return;

    var sectionIds = ['services', 'projects', 'pricing', 'about', 'contact'];
    var sections = sectionIds
      .map(function (id) { return document.getElementById(id); })
      .filter(function (section) {
        return section && !section.hidden;
      });

    if (!sections.length) return;

    if (window.__brxActiveNavObserver) {
      window.__brxActiveNavObserver.disconnect();
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (link) {
          if (link.getAttribute('href') === id) {
            link.setAttribute('aria-current', 'location');
            link.classList.add('is-active');
          } else {
            link.removeAttribute('aria-current');
            link.classList.remove('is-active');
          }
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

    sections.forEach(function (section) {
      observer.observe(section);
    });
    window.__brxActiveNavObserver = observer;
  }

  /* ---------- Start ---------- */

  initNavigation();
  initActiveNav();

  if (window.BraxProjects) {
    window.BraxProjects.init({
      gridId: 'projectGrid',
      sectionId: 'projects',
      navLinkId: 'navProjects',
      limit: 6,
      onRender: initActiveNav
    });
  }
})();
