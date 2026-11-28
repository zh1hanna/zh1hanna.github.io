/* Zhihanna Liu — page editor. Loaded by js/main.js only when the page is
   opened as index.html#edit. Part 1: text editing and "Download updated page".
   Part 2: structure tools (add, move, delete projects, sections, photos, tabs). */
(function () {
  // Editing is only switched on when the page is opened as index.html#edit
  function wantsEdit() { return /(^|[#&?])edit($|[&=])/.test(location.hash) || /(^|[?&])edit($|[&=])/.test(location.search); }
  var EDITABLE = 'h1, h2, h3, p, dt, dd, li, figcaption, footer, .site-tag';
  var editing = false, bar = null;

  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('editing', on);
    Array.prototype.forEach.call(document.querySelectorAll(EDITABLE), function (el) {
      if (el.closest('.edit-bar') || el.closest('#book') || el.closest('[aria-hidden="true"]') || el.closest('.story-gem')) return;
      if (on) el.setAttribute('contenteditable', 'true'); else el.removeAttribute('contenteditable');
    });
    bar.querySelector('.toggle').textContent = on ? 'Stop editing' : 'Edit page';
    bar.querySelector('.hint').textContent = on
      ? 'Click any text to edit it. Use the buttons above each project or section to add, move, or delete, then download.'
      : 'Click Edit page to change this page.';
  }

  function downloadPage() {
    var copy = document.documentElement.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll('.edit-bar, .edit-ui'), function (n) { n.remove(); });
    Array.prototype.forEach.call(copy.querySelectorAll('[contenteditable]'), function (n) { n.removeAttribute('contenteditable'); });
    Array.prototype.forEach.call(copy.querySelectorAll('figcaption[data-empty]'), function (n) { n.remove(); });
    var body = copy.querySelector('body');
    body.classList.remove('editing');
    if (!body.getAttribute('class')) body.removeAttribute('class');
    var pause = copy.querySelector('#pause');
    if (pause) { pause.removeAttribute('hidden'); pause.textContent = 'Pause the animation'; pause.setAttribute('aria-pressed', 'false'); }
    // reset parts the page builds while it runs, so a saved copy stays small and starts fresh
    var bookCopy = copy.querySelector('#book');
    if (bookCopy) { bookCopy.innerHTML = ''; bookCopy.removeAttribute('style'); bookCopy.removeAttribute('class'); }
    Array.prototype.forEach.call(copy.querySelectorAll('style[type="text/css"]'), function (n) { n.remove(); });
    var listCopy = copy.querySelector('#spread-list');
    if (listCopy) { listCopy.innerHTML = ''; listCopy.setAttribute('hidden', ''); }
    var noteCopy = copy.querySelector('#book-note');
    if (noteCopy) { noteCopy.textContent = ''; noteCopy.setAttribute('hidden', ''); }
    ['book-prev', 'book-next', 'book-status', 'book-list-toggle'].forEach(function (id) {
      var el = copy.querySelector('#' + id); if (el) el.removeAttribute('hidden');
    });
    var wrapCopy = copy.querySelector('.book-wrap'); if (wrapCopy) wrapCopy.removeAttribute('hidden');
    var toggleCopy = copy.querySelector('#book-list-toggle'); if (toggleCopy) toggleCopy.textContent = 'Show all spreads';
    var statusCopy = copy.querySelector('#book-status'); if (statusCopy) statusCopy.textContent = 'Cover';
    var homeCopy = copy.querySelector('#top'); if (homeCopy) homeCopy.removeAttribute('hidden');
    var scrapCopy = copy.querySelector('#scrapbook-view'); if (scrapCopy) scrapCopy.setAttribute('hidden', '');
    Array.prototype.forEach.call(copy.querySelectorAll('nav a[aria-current]'), function (n) { n.removeAttribute('aria-current'); });
    var titleCopy = copy.querySelector('title'); if (titleCopy) titleCopy.textContent = 'Zhihanna Liu: mechanical engineering, philosophy, and design';
    // drop the editor script itself; the live page loads it again on #edit
    Array.prototype.forEach.call(copy.querySelectorAll('script[data-editor]'), function (n) { n.remove(); });
    // the scroll story's live state (pinned mode, per-frame styles) is rebuilt on load
    copy.classList.remove('story-on'); if (!copy.getAttribute('class')) copy.removeAttribute('class');
    Array.prototype.forEach.call(copy.querySelectorAll('.story, .story-frame, .story-visual'), function (n) { n.removeAttribute('style'); n.classList.remove('is-off'); });
    Array.prototype.forEach.call(copy.querySelectorAll('canvas.story-paper'), function (n) { n.remove(); });
    var storyLive = copy.querySelector('.story'); if (storyLive) storyLive.classList.remove('paper-on');
    var sceneLive = copy.querySelector('#scene'); if (sceneLive) sceneLive.classList.remove('show-mech');
    var sceneCopy = copy.querySelector('#scene'), keyCopy = copy.querySelector('#mech-legend'), mechCopy = copy.querySelector('#mech-toggle');
    if (sceneCopy) sceneCopy.classList.remove('show-mech');
    if (keyCopy) keyCopy.setAttribute('hidden', '');
    if (mechCopy) { mechCopy.textContent = 'Show the mechanisms'; mechCopy.setAttribute('aria-pressed', 'false'); }
    var html = '<!DOCTYPE html>\n' + copy.outerHTML;
    var url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    var link = document.createElement('a');
    link.href = url; link.download = 'index.html'; link.setAttribute('data-download', 'true');
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function buildBar() {
    if (bar) return;
    bar = document.createElement('div');
    bar.className = 'edit-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Page editor');
    bar.innerHTML = '<button type="button" class="toggle">Edit page</button>' +
      '<button type="button" class="primary download">Download updated page</button>' +
      '<span class="hint"></span>';
    document.body.appendChild(bar);
    bar.querySelector('.toggle').addEventListener('click', function () { setEditing(!editing); });
    bar.querySelector('.download').addEventListener('click', downloadPage);
    setEditing(false);
  }

  function init() {
    if (wantsEdit()) buildBar();
    else if (bar) { setEditing(false); bar.remove(); bar = null; }
  }

  // Keep links from navigating while editing, paste as plain text, and keep each block to one paragraph
  document.addEventListener('click', function (e) {
    if (editing && e.target.closest('a') && !e.target.closest('.edit-bar') && !e.target.closest('[data-download]')) e.preventDefault();
  }, true);
  document.addEventListener('paste', function (e) {
    var el = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!editing || !el) return;
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s*\n+\s*/g, ' ');
    document.execCommand('insertText', false, text);
  });
  document.addEventListener('keydown', function (e) {
    if (editing && e.key === 'Enter' && e.target.closest && e.target.closest('[contenteditable="true"]')) e.preventDefault();
  });

  window.addEventListener('hashchange', init);
  init();
})();

(function () {
  'use strict';
  // Page editor, structure tools. Works on top of the text editor: open the page as index.html#edit,
  // press "Edit page", then add, move, or delete projects and sections, add photos, and manage categories.
  var EDITABLE = 'h1, h2, h3, p, dt, dd, li, figcaption, footer, .site-tag';
  var main = document.getElementById('top');
  var dirty = false, fileTarget = null, fileInput = null, sizeTimer = null;

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function editing() { return document.body.classList.contains('editing'); }
  function slug(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
  function uniqueId(base, skip) { var id = base, n = 2, hit; while ((hit = document.getElementById(id)) && hit !== skip) { id = base + '-' + (n++); } return id; }
  function uid() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function make(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function selectAll(node) {
    node.focus();
    var r = document.createRange(); r.selectNodeContents(node);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }
  function touch() {
    dirty = true;
    clearTimeout(sizeTimer); sizeTimer = setTimeout(updateSize, 300);
  }
  function updateSize() {
    var out = qs('.edit-bar .size'); if (!out) return;
    var mb = new Blob([document.documentElement.outerHTML]).size / 1048576;
    out.textContent = 'Page size: ' + mb.toFixed(1) + ' MB' + (mb > 20 ? ' (GitHub accepts up to 25 MB)' : '');
    out.className = 'size' + (mb > 20 ? ' warn' : '');
  }
  function makeEditable(root) {
    var nodes = qsa(EDITABLE, root);
    if (root.matches && root.matches(EDITABLE)) nodes.push(root);
    nodes.forEach(function (n) {
      if (n.closest('.edit-bar') || n.closest('.edit-tools') || n.closest('#book') || n.closest('[aria-hidden="true"]') || n.closest('.story-gem')) return;
      n.setAttribute('contenteditable', 'true');
    });
    qsa('.links a', root).forEach(function (a) { a.setAttribute('contenteditable', 'true'); });
  }

  /* ---------- categories (the project tabs) ---------- */
  function tabsEl() { return qs('.tabs'); }
  function catIds() { return qsa('.tab-radio', tabsEl()).map(function (r) { return r.id.replace(/^cat-/, ''); }); }
  function currentCat() { var r = qs('.tab-radio:checked', tabsEl()); return r ? r.id.replace(/^cat-/, '') : null; }
  function panelOf(id) { return document.getElementById('panel-' + id); }
  function labelOf(id) { return qs('.tablist label[for="cat-' + id + '"]'); }
  function showCat(id) { var r = document.getElementById('cat-' + id); if (r) r.checked = true; }
  function writeTabRules() {
    var ids = catIds(), st = document.getElementById('tab-rules');
    if (!st) { st = document.createElement('style'); st.id = 'tab-rules'; document.head.appendChild(st); }
    st.textContent = '\n' +
      ids.map(function (k) { return '#cat-' + k + ':checked ~ .tabpanels #panel-' + k; }).join(',\n') + ' { display: block; }\n' +
      ids.map(function (k) { return '#cat-' + k + ':checked ~ .tablist label[for="cat-' + k + '"]'; }).join(',\n') +
        ' { background: var(--ink); color: var(--paper); box-shadow: 1px 1px 0 var(--ink); transform: rotate(0) translate(2px, 2px); }\n' +
      ids.map(function (k) { return '#cat-' + k + ':focus-visible ~ .tablist label[for="cat-' + k + '"]'; }).join(',\n') +
        ' { outline: 2.5px solid var(--matcha); outline-offset: 3px; }\n';
  }
  function refreshSelects() {
    qsa('select[data-act="p-cat"]').forEach(function (sel) {
      var art = sel.closest('article.project'), panel = art && art.closest('.tabpanel');
      sel.innerHTML = '';
      catIds().forEach(function (k) {
        var o = document.createElement('option'); o.value = 'panel-' + k; o.textContent = labelOf(k).textContent.trim();
        if (panel && panel.id === o.value) o.selected = true;
        sel.appendChild(o);
      });
    });
  }
  function addCategory() {
    var name = window.prompt('Name for the new category (for example, Design or Music):');
    if (!name || !name.trim()) return;
    var base = slug(name) || 'category', k = base, n = 2;
    while (document.getElementById('cat-' + k) || document.getElementById('panel-' + k)) k = base + '-' + (n++);
    var radio = make('input', 'tab-radio'); radio.type = 'radio'; radio.name = 'proj-cat'; radio.id = 'cat-' + k;
    var tabs = tabsEl(); tabs.insertBefore(radio, qs('.tablist', tabs));
    var lab = make('label'); lab.setAttribute('for', 'cat-' + k); lab.textContent = name.trim(); qs('.tablist', tabs).appendChild(lab);
    var panel = make('div', 'tabpanel'); panel.id = 'panel-' + k; panel.setAttribute('data-radio', 'cat-' + k); qs('.tabpanels', tabs).appendChild(panel);
    writeTabRules(); showCat(k); refreshSelects(); touch();
  }
  function renameCategory() {
    var id = currentCat(), lab = id && labelOf(id); if (!lab) return;
    var name = window.prompt('New name for this category:', lab.textContent.trim());
    if (name && name.trim()) { lab.textContent = name.trim(); refreshSelects(); touch(); }
  }
  function removeCategory() {
    var ids = catIds(), id = currentCat();
    if (ids.length < 2) { window.alert('Keep at least one category.'); return; }
    var panel = panelOf(id);
    if (qs('article.project, .also', panel)) { window.alert('This category still has projects in it. Move or delete them first (each project has a Category menu).'); return; }
    if (!window.confirm('Remove the "' + labelOf(id).textContent.trim() + '" category?')) return;
    var r = document.getElementById('cat-' + id), l = labelOf(id);
    r.remove(); l.remove(); panel.remove();
    showCat(catIds()[0]); writeTabRules(); refreshSelects(); touch();
  }

  /* ---------- projects ---------- */
  function projectTools() {
    return make('div', 'edit-tools edit-ui',
      '<span class="edit-tools-title">Project</span>' +
      '<button type="button" data-act="p-up">Move up</button>' +
      '<button type="button" data-act="p-down">Move down</button>' +
      '<label>Category <select data-act="p-cat" aria-label="Move this project to another category"></select></label>' +
      '<button type="button" data-act="p-detail">+ Detail</button>' +
      '<button type="button" data-act="p-para">+ Paragraph</button>' +
      '<button type="button" data-act="p-photo">+ Photos</button>' +
      '<button type="button" data-act="p-link">+ Link</button>' +
      '<button type="button" class="danger" data-act="p-del">Delete project</button>');
  }
  function rightColumn(art) { var d = qsa(':scope > div:not(.edit-tools)', art); return d[d.length - 1]; }
  function leftColumn(art) { return qsa(':scope > div:not(.edit-tools)', art)[0]; }
  function addProject() {
    var id = currentCat(), panel = id && panelOf(id); if (!panel) return;
    var art = make('article', 'project',
      '<div><h3>New project</h3><dl><dt>Type</dt><dd>What kind of project is it?</dd><dt>Status</dt><dd>Where does it stand?</dd></dl></div>' +
      '<div><p>Describe the project in a sentence or two.</p></div>');
    art.id = 'project-' + uid();
    panel.insertBefore(art, qs(':scope > .also', panel));
    decorate(); makeEditable(art);
    art.scrollIntoView({ behavior: 'smooth', block: 'center' });
    selectAll(qs('h3', art)); touch();
  }
  function addDetail(art) {
    var dl = qs('dl', art);
    if (!dl) { dl = document.createElement('dl'); leftColumn(art).appendChild(dl); }
    var dt = make('dt', null, 'Label'), dd = make('dd', null, 'Details');
    dl.appendChild(dt); dl.appendChild(dd); makeEditable(dl); selectAll(dt); touch();
  }
  function addParagraph(container, afterNode) {
    var p = make('p', null, 'New paragraph.');
    var last = afterNode || qsa(':scope > p, :scope > ul', container).pop();
    if (last) last.parentNode.insertBefore(p, last.nextSibling); else container.insertBefore(p, container.firstChild);
    makeEditable(p); selectAll(p); touch();
  }
  function addLink(container) {
    var url = window.prompt('Web address for the link (for example https://example.com):', 'https://');
    if (!url || url.trim() === 'https://') return;
    url = url.trim();
    if (!/^(https?:|mailto:|\/|#)/i.test(url) && !/\.pdf$/i.test(url)) url = 'https://' + url;
    var text = window.prompt('Text for the link:', 'Read more'); if (!text || !text.trim()) return;
    var d = make('div', 'links'), a = document.createElement('a');
    a.href = url; a.textContent = text.trim();
    if (/^https?:/i.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
    d.appendChild(a); container.appendChild(d); a.setAttribute('contenteditable', 'true'); touch();
  }

  /* ---------- photos ---------- */
  function ensureFileInput() {
    if (fileInput) return;
    fileInput = make('input', 'edit-ui edit-file'); fileInput.type = 'file'; fileInput.accept = 'image/*'; fileInput.multiple = true; fileInput.style.display = 'none';
    fileInput.setAttribute('aria-hidden', 'true'); fileInput.tabIndex = -1;
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fileInput.files || []), target = fileTarget;
      fileInput.value = '';
      if (!files.length || !target) return;
      files.reduce(function (chain, f) {
        return chain.then(function () { return processFile(f).then(function (r) { appendFigure(target, r); }); });
      }, Promise.resolve()).catch(function () {
        window.alert('This browser could not read that photo. Try a JPG or PNG (iPhone photos can be shared as "Most Compatible").');
      });
    });
  }
  function processFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = reject;
      fr.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var max = 1400, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL('image/webp', 0.85);
          if (url.indexOf('data:image/webp') !== 0) url = file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85);
          resolve({ src: url, w: c.width, h: c.height });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function addRemoveButton(fig) {
    if (qs('.remove-photo', fig)) return;
    var b = make('button', 'remove-photo edit-ui', 'Remove photo'); b.type = 'button'; b.setAttribute('data-act', 'photo-del'); fig.insertBefore(b, fig.firstChild);
  }
  function appendFigure(container, r) {
    var fig = make('figure'); fig.setAttribute('data-added', '1');
    var img = document.createElement('img'); img.src = r.src; img.width = r.w; img.height = r.h; img.alt = ''; img.loading = 'lazy';
    var cap = make('figcaption', null, 'Add a caption'); cap.setAttribute('data-empty', '1');
    fig.appendChild(img); fig.appendChild(cap); addRemoveButton(fig);
    container.appendChild(fig); makeEditable(fig); fig.scrollIntoView({ behavior: 'smooth', block: 'center' }); touch();
  }
  function pickPhotos(container) { ensureFileInput(); fileTarget = container; fileInput.click(); }

  /* ---------- sections ---------- */
  function navEl() { return qs('header nav'); }
  function syncNavOrder() {
    var nav = navEl(); if (!nav) return;
    qsa(':scope > section', main).forEach(function (sec) { var a = qs('a[href="#' + sec.id + '"]', nav); if (a) nav.appendChild(a); });
  }
  function sectionTools(sec) {
    var custom = sec.hasAttribute('data-custom');
    return make('div', 'edit-tools edit-ui',
      '<span class="edit-tools-title">Section</span>' +
      '<button type="button" data-act="s-up">Move up</button>' +
      '<button type="button" data-act="s-down">Move down</button>' +
      (custom ? '<button type="button" data-act="s-para">+ Paragraph</button><button type="button" data-act="s-photo">+ Photos</button><button type="button" data-act="s-link">+ Link</button><button type="button" class="danger" data-act="s-del">Delete section</button>' : ''));
  }
  function addSection() {
    var sec = make('section', 'custom-section', '<h2>New section</h2><p>Write something here.</p>');
    sec.id = 'section-' + uid(); sec.setAttribute('data-custom', 'true');
    main.insertBefore(sec, document.getElementById('contact'));
    var nav = navEl(), a = document.createElement('a'); a.href = '#' + sec.id; a.textContent = 'New section';
    nav.insertBefore(a, qs('a[href="#contact"]', nav));
    decorate(); makeEditable(sec); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); selectAll(qs('h2', sec)); touch();
  }
  function moveSibling(node, dir, selector) {
    var other = dir < 0 ? node.previousElementSibling : node.nextElementSibling;
    while (other && !other.matches(selector)) other = dir < 0 ? other.previousElementSibling : other.nextElementSibling;
    if (!other) return false;
    if (dir < 0) node.parentNode.insertBefore(node, other); else node.parentNode.insertBefore(other, node);
    node.scrollIntoView({ behavior: 'smooth', block: 'center' }); return true;
  }

  /* ---------- show / hide the controls ---------- */
  function decorate() {
    ensureFileInput();
    qsa('article.project', main).forEach(function (a) { if (!qs(':scope > .edit-tools', a)) a.insertBefore(projectTools(), a.firstChild); });
    qsa(':scope > section', main).forEach(function (s) { if (!qs(':scope > .edit-tools', s)) s.insertBefore(sectionTools(s), s.firstChild); });
    qsa('figure', main).forEach(addRemoveButton);
    refreshSelects(); makeEditable(main);
    var bar = qs('.edit-bar'); if (bar) updateSize();
  }
  function undecorate() {
    qsa('.edit-tools, .remove-photo').forEach(function (n) { n.remove(); });
    qsa('.links a[contenteditable]').forEach(function (a) { a.removeAttribute('contenteditable'); });
  }
  function buildGroup(bar) {
    var g = make('span', 'structure',
      '<button type="button" data-act="add-project">+ Project</button>' +
      '<button type="button" data-act="add-section">+ Section</button>' +
      '<button type="button" data-act="cat-add">+ Category</button>' +
      '<button type="button" data-act="cat-rename">Rename category</button>' +
      '<button type="button" data-act="cat-remove">Remove category</button>' +
      '<span class="size" aria-live="polite"></span>');
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Add and arrange');
    bar.insertBefore(g, qs('.download', bar) || null);
  }
  function sync() {
    var bar = qs('.edit-bar');
    if (bar && !qs('.structure', bar)) buildGroup(bar);
    if (bar && editing()) decorate(); else undecorate();
  }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-act]'); if (!t || !editing()) return;
    var act = t.getAttribute('data-act'), art = t.closest('article.project'), sec = t.closest('section');
    if (act === 'add-project') addProject();
    else if (act === 'add-section') addSection();
    else if (act === 'cat-add') addCategory();
    else if (act === 'cat-rename') renameCategory();
    else if (act === 'cat-remove') removeCategory();
    else if (act === 'p-up') { if (moveSibling(art, -1, 'article.project')) touch(); }
    else if (act === 'p-down') { if (moveSibling(art, 1, 'article.project')) touch(); }
    else if (act === 'p-detail') addDetail(art);
    else if (act === 'p-para') addParagraph(rightColumn(art));
    else if (act === 'p-photo') pickPhotos(rightColumn(art));
    else if (act === 'p-link') addLink(rightColumn(art));
    else if (act === 'p-del') { if (window.confirm('Delete this whole project? This cannot be undone (you can reload the page to start over).')) { art.remove(); touch(); } }
    else if (act === 's-up') { if (moveSibling(sec, -1, 'section')) { syncNavOrder(); touch(); } }
    else if (act === 's-down') { if (moveSibling(sec, 1, 'section')) { syncNavOrder(); touch(); } }
    else if (act === 's-para') addParagraph(sec, qsa(':scope > p', sec).pop());
    else if (act === 's-photo') pickPhotos(sec);
    else if (act === 's-link') addLink(sec);
    else if (act === 's-del') {
      if (window.confirm('Delete this whole section?')) {
        var a = qs('a[href="#' + sec.id + '"]', navEl()); if (a) a.remove(); sec.remove(); touch();
      }
    }
    else if (act === 'photo-del') { t.closest('figure').remove(); touch(); }
  });
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('select[data-act="p-cat"]'); if (!sel || !editing()) return;
    var art = sel.closest('article.project'), panel = document.getElementById(sel.value); if (!art || !panel) return;
    panel.insertBefore(art, qs(':scope > .also', panel));
    showCat(panel.id.replace(/^panel-/, '')); refreshSelects();
    art.scrollIntoView({ behavior: 'smooth', block: 'center' }); touch();
  });

  /* ---------- small conveniences ---------- */
  document.addEventListener('focusin', function (e) {
    var c = e.target.closest && e.target.closest('figcaption[data-empty]');
    if (c && editing()) selectAll(c);
  });
  document.addEventListener('input', function (e) {
    if (!editing()) return;
    dirty = true;
    var c = e.target.closest && e.target.closest('figcaption[data-empty]');
    if (c) c.removeAttribute('data-empty');
  });
  // Emptying a paragraph, detail, list item, or link removes it
  document.addEventListener('focusout', function (e) {
    if (!editing() || !e.target.closest) return;
    var h = e.target.closest('.custom-section > h2');
    if (h) { var a = qs('a[href="#' + h.parentNode.id + '"]', navEl()); if (a) a.textContent = h.textContent.trim() || 'Untitled'; }
    var t = e.target.closest('.project p, .project li, .project dt, .project dd, .custom-section > p, .also li, .links a');
    if (!t || t.textContent.trim() !== '') return;
    if (t.tagName === 'DT' && t.nextElementSibling && t.nextElementSibling.tagName === 'DD') t.nextElementSibling.remove();
    else if (t.tagName === 'DD' && t.previousElementSibling && t.previousElementSibling.tagName === 'DT') t.previousElementSibling.remove();
    else if (t.tagName === 'A' && t.parentNode.classList.contains('links')) t = t.parentNode;
    t.remove(); touch();
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  // Tidy up the page just before it is downloaded
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('.edit-bar .download'))) return;
    qsa('.tab-radio', tabsEl()).forEach(function (r, i) { if (i === 0) r.setAttribute('checked', ''); else r.removeAttribute('checked'); });
    writeTabRules();
    qsa('article.project', main).forEach(function (a) {
      if (!a.id || /^project-/.test(a.id)) { var h = qs('h3', a); a.id = uniqueId(slug(h && h.textContent) || 'project', a); }
    });
    qsa(':scope > section[data-custom]', main).forEach(function (sec) {
      var h = qs('h2', sec), txt = (h && h.textContent.trim()) || 'Untitled', old = sec.id, nid = uniqueId(slug(txt) || 'section', sec);
      var a = qs('a[href="#' + old + '"]', navEl()); sec.id = nid;
      if (a) { a.setAttribute('href', '#' + nid); a.textContent = txt; }
    });
    syncNavOrder();
    qsa('figure[data-added] img', main).forEach(function (img) {
      var c = qs('figcaption', img.parentNode); img.alt = (c && !c.hasAttribute('data-empty')) ? c.textContent.trim() : '';
    });
    dirty = false;
  }, true);

  // React when the text editor turns on or off, and when its bar appears
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true });
  sync();
})();
