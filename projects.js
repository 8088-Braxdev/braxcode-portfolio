/* BraxCode Digitals Foundation - shared live-project loader.
   Fetches live projects from Supabase and renders the homepage project cards
   and skeleton states. Used by index.html and braxton.html. */

(function () {
  'use strict';

  var SUPABASE_URL = 'https://lopjjyxeypggctwxgrjo.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_bGkDJCOyiE1srtMaxr1RRg_DAAHjxCf';
  var FETCH_LIMIT = 12;
  var CACHE_KEY = 'brx_projects_v1';
  var CACHE_TTL = 10 * 60 * 1000;

  function getTagList(project) {
    var raw = project && project.tags;
    var list = Array.isArray(raw) ? raw : (typeof raw === 'string' ? raw.split(',') : []);
    return list
      .map(function (tag) { return String(tag).trim(); })
      .filter(function (tag) { return tag.length > 0; });
  }

  function buildProjectCard(project) {
    var card = document.createElement('li');
    card.className = 'project-card';

    if (project.image_url) {
      var media = document.createElement('div');
      media.className = 'project-media';
      var image = document.createElement('img');
      image.src = project.image_url;
      image.alt = project.title || '';
      image.width = 640;
      image.height = 360;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.onerror = function () {
        var placeholder = document.createElement('div');
        placeholder.className = 'project-media-placeholder';
        placeholder.textContent = 'No image';
        if (media.parentNode) media.replaceChild(placeholder, image);
      };
      media.appendChild(image);
      card.appendChild(media);
    } else {
      var emptyMedia = document.createElement('div');
      emptyMedia.className = 'project-media';
      var placeholder = document.createElement('div');
      placeholder.className = 'project-media-placeholder';
      placeholder.textContent = 'No image';
      emptyMedia.appendChild(placeholder);
      card.appendChild(emptyMedia);
    }

    var body = document.createElement('div');
    body.className = 'project-body';

    var title = document.createElement('h3');
    title.textContent = project.title || '';
    body.appendChild(title);

    if (project.description) {
      var description = document.createElement('p');
      description.className = 'project-desc';
      description.textContent = project.description;
      body.appendChild(description);
    }

    var tags = getTagList(project);
    if (tags.length > 0) {
      var tagList = document.createElement('ul');
      tagList.className = 'project-tags';
      tags.forEach(function (tag) {
        var item = document.createElement('li');
        item.textContent = tag;
        tagList.appendChild(item);
      });
      body.appendChild(tagList);
    }

    var links = document.createElement('div');
    links.className = 'project-links';

    if (project.live_url && String(project.live_url).trim() !== '') {
      var live = document.createElement('a');
      live.href = String(project.live_url).trim();
      live.target = '_blank';
      live.rel = 'noopener noreferrer';
      live.textContent = 'Live site';
      links.appendChild(live);
    }

    if (project.github_url) {
      var code = document.createElement('a');
      code.href = project.github_url;
      code.target = '_blank';
      code.rel = 'noopener noreferrer';
      code.textContent = 'Code';
      links.appendChild(code);
    }

    if (links.childElementCount > 0) body.appendChild(links);
    card.appendChild(body);
    return card;
  }

  function readCache() {
    try {
      var raw = window.sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.data) || typeof parsed.ts !== 'number') return null;
      if (Date.now() - parsed.ts > CACHE_TTL) return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ v: 1, data: data, ts: Date.now() }));
    } catch (error) {
      /* storage unavailable */
    }
  }

  function isLive(project) {
    return !!project && typeof project.live_url === 'string' && project.live_url.trim() !== '';
  }

  /* Renders into the grid matching the given ids. Pages opt in with:
       BraxProjects.init({ gridId, sectionId, navLinkId, limit, onRender }) */
  function init(options) {
    var opts = options || {};
    var grid = document.getElementById(opts.gridId || 'projectGrid');
    if (!grid) return;

    var section = opts.sectionId ? document.getElementById(opts.sectionId) : null;
    var navLink = opts.navLinkId ? document.getElementById(opts.navLinkId) : null;
    var limit = typeof opts.limit === 'number' ? opts.limit : 6;
    var onRender = typeof opts.onRender === 'function' ? opts.onRender : null;

    function hideProjects() {
      if (section) section.hidden = true;
      if (navLink) navLink.hidden = true;
      grid.setAttribute('aria-busy', 'false');
    }

    function renderProjects(projects) {
      grid.replaceChildren();
      projects.forEach(function (project) {
        grid.appendChild(buildProjectCard(project));
      });
      if (section) section.hidden = false;
      if (navLink) navLink.hidden = false;
      grid.setAttribute('aria-busy', 'false');
      if (onRender) onRender();
    }

    async function loadProjects() {
      var cached = readCache();
      if (cached && cached.data.length > 0) {
        renderProjects(cached.data);
      }

      var controller = new AbortController();
      var timeoutId = setTimeout(function () { controller.abort(); }, 8000);

      try {
        var url = SUPABASE_URL + '/rest/v1/projects?select=title,description,tags,image_url,live_url,github_url,created_at&live_url=not.is.null&order=created_at.desc&limit=' + FETCH_LIMIT;
        var response = await fetch(url, {
          method: 'GET',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: 'Bearer ' + SUPABASE_KEY,
            Accept: 'application/json'
          },
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error('Project fetch failed');
        var rows = await response.json();
        if (!Array.isArray(rows)) throw new Error('Invalid project data');

        var projects = rows.filter(isLive).slice(0, limit);

        if (projects.length === 0) {
          if (!cached) hideProjects();
          return;
        }

        var changed = !cached || JSON.stringify(cached.data) !== JSON.stringify(projects);
        if (changed || !cached) {
          renderProjects(projects);
        }
        writeCache(projects);
      } catch (error) {
        console.error('Project fetch failed', error);
        if (!cached) hideProjects();
      } finally {
        clearTimeout(timeoutId);
      }
    }

    loadProjects();
  }

  window.BraxProjects = { init: init };
})();
