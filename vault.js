/* BraxCode Vault - copy buttons and mobile navigation.
   The page is static: every file lives under /vault/ and is copied
   with fetch + the Clipboard API, or downloaded through its link. */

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

  /* ---------- Copy to clipboard ---------- */

  var status = document.getElementById('vaultStatus');
  var resetTimers = new WeakMap();

  function announce(message) {
    if (status) status.textContent = message;
  }

  async function copyFile(src) {
    var response = await fetch(src);
    if (!response.ok) throw new Error('Could not load ' + src);
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(await response.text());
  }

  function resetLabel(button, label, text) {
    var timer = resetTimers.get(button);
    if (timer) clearTimeout(timer);
    resetTimers.set(button, setTimeout(function () {
      label.textContent = text;
    }, 2200));
  }

  function initCopyButtons() {
    var buttons = document.querySelectorAll('[data-copy-src]');
    Array.prototype.forEach.call(buttons, function (button) {
      var label = button.querySelector('.copy-label') || button;
      var defaultText = label.textContent;

      button.addEventListener('click', async function () {
        try {
          await copyFile(button.dataset.copySrc);
          label.textContent = 'Copied';
          announce('Copied to clipboard');
          resetLabel(button, label, defaultText);
        } catch (error) {
          label.textContent = 'Copy failed, use Download';
          announce('Copy failed');
          resetLabel(button, label, defaultText);
        }
      });
    });
  }

  initNavigation();
  initCopyButtons();
})();
