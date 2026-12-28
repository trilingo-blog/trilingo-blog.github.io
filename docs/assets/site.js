/* Interaktívne prvky blogu – bez knižníc. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  /* ---- Témy: spodný panel (bottom sheet) ---- */
  var sheet = $('#sheet');
  $$('[data-open-sheet]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (sheet && typeof sheet.showModal === 'function') { e.preventDefault(); sheet.showModal(); }
    });
  });
  if (sheet) {
    $$('[data-close-sheet]', sheet).forEach(function (b) { b.addEventListener('click', function () { sheet.close(); }); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  }

  /* ---- Ukazovateľ prečítania ---- */
  var bar = $('[data-progress]');
  var topBtn = $('[data-top]');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
    if (topBtn) topBtn.classList.toggle('show', h.scrollTop > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---- Zdieľanie ---- */
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      var label = $('span', btn);
      var old = label ? label.textContent : '';
      var done = function () {
        if (!label) return;
        label.textContent = btn.getAttribute('data-copied');
        setTimeout(function () { label.textContent = old; }, 2000);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () {});
    });
  });

  /* ---- Recept: tlač, nezhasínajúci displej, odškrtávanie ---- */
  $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });

  var wl = $('[data-wakelock]');
  if (wl && 'wakeLock' in navigator) {
    var lock = null;
    var want = false;
    var setState = function () { wl.setAttribute('aria-pressed', String(!!lock)); wl.classList.toggle('on', !!lock); };
    var acquire = function () {
      return navigator.wakeLock.request('screen').then(function (l) {
        lock = l;
        lock.addEventListener('release', function () { lock = null; setState(); });
        setState();
      }).catch(function () {});
    };
    wl.hidden = false;
    wl.addEventListener('click', function () {
      want = !lock;
      if (lock) { lock.release(); lock = null; setState(); } else { acquire(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (want && !lock && document.visibilityState === 'visible') acquire();
    });
  }

  var recipe = $('[data-recipe]');
  if (recipe) {
    var key = 'ticks:' + location.pathname;
    var boxes = $$('input[type=checkbox]', recipe);
    var saved = store.get(key) || [];
    boxes.forEach(function (b, i) {
      b.checked = !!saved[i];
      b.addEventListener('change', function () {
        var state = boxes.map(function (x) { return x.checked ? 1 : 0; });
        if (state.indexOf(1) === -1) store.del(key); else store.set(key, state);
      });
    });
    var reset = $('[data-reset]', recipe);
    if (reset) reset.addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); store.del(key); });
  }

  /* ---- Vyhľadávanie ---- */
  var q = $('#q');
  var out = $('#results');
  if (q && out && window.SEARCH_INDEX) {
    var index = window.SEARCH_INDEX;
    var norm = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
    var render = function () {
      var terms = norm(q.value).split(/\s+/).filter(Boolean);
      var hits = index.filter(function (p) { return terms.every(function (t) { return p.x.indexOf(t) !== -1; }); });
      out.innerHTML = hits.length
        ? hits.map(function (p) {
            return '<a class="result" href="' + esc(p.u) + '"><span class="result-emoji" aria-hidden="true">' + p.e + '</span>' +
              '<span class="result-text"><strong>' + esc(p.t) + '</strong><small>' + esc([p.c, p.d].filter(Boolean).join(' · ')) + '</small></span></a>';
          }).join('')
        : '<p class="empty">' + esc(window.SEARCH_EMPTY || '') + '</p>';
    };
    var params = new URLSearchParams(location.search);
    if (params.get('q')) q.value = params.get('q');
    q.addEventListener('input', render);
    q.form.addEventListener('submit', function (e) { e.preventDefault(); q.blur(); });
    render();
    if (!q.value && window.matchMedia('(hover: hover)').matches) q.focus();
  }
  /* ---- Komentáre a srdiečka (Supabase) ---- */
  var cm = $('[data-comments]');
  if (cm && window.fetch) {
    var api = cm.getAttribute('data-url').replace(/\/+$/, '') + '/rest/v1/';
    var postKey = cm.getAttribute('data-key');
    var txt = JSON.parse(cm.getAttribute('data-i18n'));
    var hdr = { apikey: cm.getAttribute('data-apikey'), 'Content-Type': 'application/json' };
    var list = $('[data-comment-list]', cm);
    var total = $('[data-comment-total]', cm);
    var likeBtn = $('[data-like]', cm);
    var likeCount = $('[data-like-count]', cm);
    var likedKey = 'liked:' + postKey;
    var req = function (path, opts) {
      return fetch(api + path, Object.assign({ headers: hdr }, opts)).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.status === 204 || r.status === 201 ? null : r.json();
      });
    };
    var fmt = function (d) {
      try { return new Date(d).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
    };
    var setLikes = function (n) { likeCount.textContent = n > 0 ? n : ''; };
    var setLiked = function (on) { likeBtn.classList.toggle('on', on); likeBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); };

    req('comments?select=name,body,created_at&post_key=eq.' + encodeURIComponent(postKey) + '&order=created_at.asc')
      .then(function (rows) {
        total.textContent = rows.length ? rows.length : '';
        list.innerHTML = rows.length
          ? rows.map(function (c) {
              return '<li class="comment"><p class="comment-head"><strong>' + esc(c.name) + '</strong><time>' + esc(fmt(c.created_at)) + '</time></p>' +
                '<p class="comment-body">' + esc(c.body).replace(/\n/g, '<br>') + '</p></li>';
            }).join('')
          : '<li class="comment-empty">' + esc(txt.empty) + '</li>';
      })
      .catch(function () { list.innerHTML = '<li class="comment-empty">' + esc(txt.loadError) + '</li>'; });

    setLiked(!!store.get(likedKey));
    req('likes?select=count&post_key=eq.' + encodeURIComponent(postKey))
      .then(function (rows) { setLikes(rows.length ? rows[0].count : 0); })
      .catch(function () {});
    likeBtn.addEventListener('click', function () {
      if (store.get(likedKey)) return;
      store.set(likedKey, true);
      setLiked(true);
      setLikes((parseInt(likeCount.textContent, 10) || 0) + 1);
      req('rpc/like_post', { method: 'POST', body: JSON.stringify({ p_key: postKey }) })
        .then(function (n) { if (typeof n === 'number') setLikes(n); })
        .catch(function () { store.del(likedKey); setLiked(false); setLikes((parseInt(likeCount.textContent, 10) || 1) - 1); });
    });

    var form = $('[data-comment-form]', cm);
    var status = $('[data-comment-status]', cm);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.website.value) return; /* robot */
      var btn = $('button[type=submit]', form);
      btn.disabled = true;
      status.textContent = txt.sending;
      req('comments', {
        method: 'POST',
        headers: Object.assign({ Prefer: 'return=minimal' }, hdr),
        body: JSON.stringify({ post_key: postKey, lang: cm.getAttribute('data-lang'), name: form.name.value.trim(), body: form.body.value.trim() }),
      })
        .then(function () { form.reset(); status.textContent = txt.sent; })
        .catch(function () { status.textContent = txt.error; })
        .then(function () { btn.disabled = false; });
    });
  }
})();
