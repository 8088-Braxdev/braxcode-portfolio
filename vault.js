/* BraxCode Vault - live items from Supabase plus mobile navigation.
   Items are fetched with plain fetch (no SDK) and rendered with
   createElement/textContent only. Prompts are copied from memory or saved
   as a .txt Blob; files link straight to their public storage URL. */

(function () {
  'use strict';

  var SUPABASE_URL = 'https://lopjjyxeypggctwxgrjo.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_bGkDJCOyiE1srtMaxr1RRg_DAAHjxCf';
  var VAULT_QUERY = SUPABASE_URL +
    '/rest/v1/vault_items?select=slug,title,tag,description,kind,prompt_text,file_url,file_name' +
    '&published=eq.true&order=sort_order.asc,created_at.desc';
  var FILE_PREFIX = SUPABASE_URL + '/storage/v1/object/public/vault-files/';
  var WHATSAPP_URL = 'https://wa.me/255618811359';
  var MAX_ITEMS = 60;
  var TIMEOUT_MS = 8000;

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

  /* ---------- Vault items ---------- */

  var grid = document.getElementById('vaultGrid');
  var status = document.getElementById('vaultStatus');
  var resetTimers = new WeakMap();
  var filters = document.getElementById('vaultFilters');
  var TAG_PARAM = 'tag';
  var allItems = [];
  var currentTag = readTagFromUrl();

  function announce(message) {
    if (status) status.textContent = message;
  }

  function text(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function isValidItem(item) {
    if (!item || typeof item !== 'object' || text(item.title) === '') return false;
    if (item.kind === 'prompt') return text(item.prompt_text) !== '';
    if (item.kind === 'file') return text(item.file_url).indexOf(FILE_PREFIX) === 0;
    return false;
  }

  function resetLabel(button, label, message) {
    var timer = resetTimers.get(button);
    if (timer) clearTimeout(timer);
    resetTimers.set(button, setTimeout(function () {
      label.textContent = message;
    }, 2200));
  }

  function legacyCopy(value) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.left = '-1000px';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);

    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(area);

    if (!copied) throw new Error('Copy command failed');
  }

  function copyText(value) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(value).catch(function () {
        legacyCopy(value);
      });
    }
    return new Promise(function (resolve) {
      legacyCopy(value);
      resolve();
    });
  }

  function buildCopyButton(item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-primary';

    var label = document.createElement('span');
    label.className = 'copy-label';
    label.textContent = 'Copy';
    button.appendChild(label);

    button.addEventListener('click', function () {
      copyText(item.prompt_text).then(function () {
        label.textContent = 'Copied';
        announce('Copied to clipboard');
        resetLabel(button, label, 'Copy');
      }).catch(function (error) {
        console.error('Vault copy failed', error);
        label.textContent = 'Copy failed';
        announce('Copy failed');
        resetLabel(button, label, 'Copy');
      });
    });

    return button;
  }

  function buildPromptDownload(item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-ghost';
    button.textContent = 'Download';

    button.addEventListener('click', function () {
      var blob = new Blob([item.prompt_text], { type: 'text/plain' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      var name = text(item.slug).replace(/[^a-zA-Z0-9._-]+/g, '-') || 'vault-item';

      link.href = url;
      link.download = name + '.txt';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });

    return button;
  }

  function buildFileLink(item) {
    var link = document.createElement('a');
    link.className = 'btn btn-primary';
    link.href = text(item.file_url);
    link.textContent = 'Download';
    link.setAttribute('download', text(item.file_name));
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function buildCard(item) {
    var card = document.createElement('li');
    card.className = 'card vault-card';

    if (text(item.tag) !== '') {
      var tag = document.createElement('p');
      tag.className = 'vault-tag';
      tag.textContent = text(item.tag);
      card.appendChild(tag);
    }

    var title = document.createElement('h3');
    title.textContent = text(item.title);
    card.appendChild(title);

    if (text(item.description) !== '') {
      var description = document.createElement('p');
      description.textContent = text(item.description);
      card.appendChild(description);
    }

    var actions = document.createElement('div');
    actions.className = 'vault-actions';

    if (item.kind === 'prompt') {
      actions.appendChild(buildCopyButton(item));
      actions.appendChild(buildPromptDownload(item));
    } else {
      actions.appendChild(buildFileLink(item));
    }

    card.appendChild(actions);
    return card;
  }

  /* ---------- Tag filter ---------- */

  /* Tags are matched case-insensitively; the chip keeps the first spelling
     the database returned, so "Prompt" and "prompt" are one filter. */
  function tagKey(value) {
    return text(value).toLowerCase();
  }

  function readTagFromUrl() {
    try {
      var value = new URLSearchParams(window.location.search).get(TAG_PARAM);
      return tagKey(value);
    } catch (error) {
      return '';
    }
  }

  function writeTagToUrl(tag) {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    var url = new URL(window.location.href);
    if (tag) url.searchParams.set(TAG_PARAM, tag);
    else url.searchParams.delete(TAG_PARAM);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function collectTags(items) {
    var seen = new Map();
    items.forEach(function (item) {
      var label = text(item.tag);
      if (label === '') return;
      var key = tagKey(label);
      if (!seen.has(key)) seen.set(key, label);
    });
    return Array.from(seen, function (entry) {
      return { key: entry[0], label: entry[1] };
    });
  }

  function tagLabel(tags) {
    for (var i = 0; i < tags.length; i += 1) {
      if (tags[i].key === currentTag) return tags[i].label;
    }
    return '';
  }

  function buildFilters(tags) {
    if (!filters) return;

    filters.replaceChildren();

    /* One type is not worth a filter row: it would only show "All". */
    if (tags.length < 2) {
      filters.hidden = true;
      return;
    }

    if (!tags.some(function (tag) { return tag.key === currentTag; })) currentTag = '';

    var options = [{ key: '', label: 'All' }].concat(tags);
    options.forEach(function (option) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'vault-filter';
      button.textContent = option.label;
      button.setAttribute('aria-pressed', option.key === currentTag ? 'true' : 'false');

      button.addEventListener('click', function () {
        if (currentTag === option.key) return;
        currentTag = option.key;
        writeTagToUrl(currentTag);
        buildFilters(tags);
        renderItems(tags);
      });

      filters.appendChild(button);
    });

    filters.hidden = false;
  }

  function renderItems(tags) {
    if (!grid) return;

    var items = currentTag === ''
      ? allItems
      : allItems.filter(function (item) { return tagKey(item.tag) === currentTag; });

    grid.replaceChildren();
    items.forEach(function (item) {
      grid.appendChild(buildCard(item));
    });

    var label = tagLabel(tags);
    announce(items.length + (items.length === 1 ? ' item' : ' items') +
      (label ? ' tagged ' + label : '') + ' in the Vault');
  }

  function renderState(message, withRetry) {
    if (!grid) return;

    var card = document.createElement('li');
    card.className = 'card vault-card';

    var paragraph = document.createElement('p');
    paragraph.textContent = message;
    card.appendChild(paragraph);

    if (withRetry) {
      var actions = document.createElement('div');
      actions.className = 'vault-actions';

      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn-primary';
      retry.textContent = 'Retry';
      retry.addEventListener('click', function () { load(); });
      actions.appendChild(retry);

      var whatsapp = document.createElement('a');
      whatsapp.className = 'btn btn-ghost';
      whatsapp.href = WHATSAPP_URL;
      whatsapp.textContent = 'Chat on WhatsApp';
      whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer';
      actions.appendChild(whatsapp);

      card.appendChild(actions);
    }

    grid.replaceChildren(card);
  }

  async function load() {
    if (!grid) return;

    grid.setAttribute('aria-busy', 'true');
    renderState('Loading the Vault...');
    announce('Loading the Vault...');

    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

    try {
      var response = await fetch(VAULT_QUERY, {
        method: 'GET',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + SUPABASE_KEY,
          Accept: 'application/json'
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error('Vault fetch failed');
      var rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('Invalid vault data');

      var items = rows.filter(isValidItem).slice(0, MAX_ITEMS);

      if (items.length === 0) {
        renderState('New tools land here soon. Follow BraxCode on Facebook.');
        announce('The Vault is empty');
        return;
      }

      allItems = items;
      var tags = collectTags(items);
      buildFilters(tags);
      renderItems(tags);
    } catch (error) {
      console.error('Vault fetch failed', error);
      renderState('Could not load the Vault. Check your connection and try again.', true);
      announce('Could not load the Vault');
    } finally {
      grid.setAttribute('aria-busy', 'false');
      clearTimeout(timeoutId);
    }
  }

  initNavigation();
  load();
})();
