/* Tiki Bar Radio: a tube radio. Shuffled original tracks, a Tiki John break every 3-5 songs,
   a card during each break that links to the post (and the shop link if it has one),
   a volume knob, and a tuning dial that slides through every song and break on the station. */
(function () {
  var S = window.STATION; if (!S) return;
  var $ = function (id) { return document.getElementById(id); };
  var au = new Audio(); au.preload = 'none';
  var INSP = { exotica: 'Martin Denny, Arthur Lyman and Les Baxter', steel: 'Sol Hoʻopiʻi, Jerry Byrd and Alfred Apaka', surf: 'Dick Dale, The Ventures and The Chantays', 'vocal-newwave': 'The Go-Go’s', 'vocal-beachparty': 'Frankie Avalon and Annette Funicello', 'vocal-harmony': 'The Beach Boys', 'vocal-80s-night': 'Don Henley', 'vocal-80s-anthem': 'Bryan Adams', rock: 'The Rolling Stones', 'rock-vocal': 'The Rolling Stones', 'rock-anthem': 'Sammy Hagar, Van Halen, AC/DC and The Ventures', 'vocal-romance-shore': 'Bruce Springsteen', 'vocal-romance-piano': 'Billy Joel', 'vocal-showman': 'David Lee Roth' };
  var DIAL = S.tracks.concat(S.breaks); // same order as the bands printed on the dial
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function gap() { return 3 + Math.floor(Math.random() * 3); } // 3, 4 or 5 songs
  var tq = [], bq = [], last = null, lastSong = null, until = 0, cur = null, started = false;
  // Welcome: the first time someone tunes in during a visit, Tiki John greets them before anything else.
  var WELCOME = S.welcome ? { src: S.welcome, welcome: true } : null, queued = null;
  var welcomed = (function () { try { return sessionStorage.getItem('tikiWelcomed') === '1'; } catch (e) { return false; } })();
  function start(item) {
    if (WELCOME && !welcomed) { welcomed = true; try { sessionStorage.setItem('tikiWelcomed', '1'); } catch (e) { } queued = item; play(WELCOME); }
    else play(item);
  }
  // A shared link (/radio/?song=id) lines that song up first.
  var asked = (function () { try { return new URLSearchParams(location.search).get('song'); } catch (e) { return null; } })(), shared0 = null;
  if (asked) S.tracks.forEach(function (t) { if (t.id === asked) shared0 = t; });
  // Shared links open at the top of the page, header and all, even if the browser remembers an old scroll spot.
  if (asked) { try { history.scrollRestoration = 'manual'; } catch (e) { } window.scrollTo(0, 0); }
  var mode = 'shuffle', listOrder = S.tracks.slice(), pool = S.tracks; // listOrder = the song list as sorted and filtered; pool = songs in the chosen genre
  function nextTrack() {
    if (mode === 'order') { var i = lastSong ? listOrder.indexOf(lastSong) : -1; return listOrder[(i + 1) % listOrder.length]; }
    if (!tq.length) { tq = shuffle(pool); if (last && tq[0] === last && tq.length > 1) tq.push(tq.shift()); } return tq.shift(); }
  function nextBreak() { if (!bq.length) { bq = shuffle(S.breaks); if (last && bq[0] === last && bq.length > 1) bq.push(bq.shift()); } return bq.shift(); }
  // Sharing: the phone's share sheet where there is one, otherwise copy the link.
  var toast = null;
  function say(msg) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'r-toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
    toast.textContent = msg; toast.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  function share(t) {
    var url = location.origin + '/radio/song/' + t.id + '/';
    // Link and title only: some apps glue a "text" onto the end of the link and break it.
    if (navigator.share) { navigator.share({ title: t.title + ' · Tiki Bar Radio', url: url }).catch(function () { }); return; }
    var done = function () { say('Link copied. Paste it anywhere to share ' + t.title + '.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); });
    else window.prompt('Copy this link:', url);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Tiki John one-liners: about one break in three gets a quip just before or just after it.
  var qq = [], quipBefore = false, afterBreak = false;
  function quip(when) {
    var all = (S.quips || []).filter(function (q) { return q.when === 'any' || q.when === when; });
    if (!all.length || Math.random() > 0.35) return null;
    qq = qq.filter(function (q) { return all.indexOf(q) >= 0; });
    if (!qq.length) qq = shuffle(all);
    return qq.shift();
  }
  function pick() {
    var item;
    if (queued) { item = queued; queued = null; return item; }
    if (!started) {
      started = true; until = gap();
      if (shared0) { item = shared0; shared0 = null; return item; }
      if (WELCOME && !welcomed) return nextTrack();       // the welcome already does the talking, so open on a song
      item = nextBreak(); afterBreak = true;
    }
    else if (until <= 0) {
      item = !quipBefore && quip('before');
      if (item) quipBefore = true; else { quipBefore = false; item = nextBreak(); until = gap(); afterBreak = true; }
    }
    else {
      item = afterBreak && quip('after'); afterBreak = false;
      if (!item) { item = nextTrack(); until--; }
    }
    return item;
  }
  function label(item) {
    if (!item) return shared0 ? ['Press play to hear ' + shared0.title, 'Shared with you · Tiki Bar Radio'] : ['Press play to tune in', 'Tiki Bar Radio'];
    if (item.welcome) return ['Welcome to Tiki Bar Radio', 'Tiki John says aloha'];
    if (item.quip) return ['A word from Tiki John', 'Station break · Tiki John'];
    if (item.post) return [item.post.title, 'Station break · Tiki John'];
    if (item.style.indexOf('xmas') === 0) return [item.title, 'Christmas classic · public-domain carol, our island arrangement'];
    return [item.title, (/vocal|anthem/.test(item.style) ? 'Original song · inspired by ' : 'Original music · inspired by ') + INSP[item.style]];
  }
  var set = $('radio'), dial = set.querySelector('.r-dial'), tune = $('r-tune'), needle = $('r-needle');
  // Each band (Exotica, Steel, Surf, Summer songs, Rock, Tiki John) gets an equal share of the dial,
  // with its songs spaced evenly inside it.
  function bandOf(it) { return it.post ? 'john' : it.style.indexOf('vocal') === 0 ? 'vocal' : it.style.indexOf('rock') === 0 ? 'rock' : it.style.indexOf('xmas') === 0 ? 'xmas' : it.style; }
  var BANDS = [], members = {};
  DIAL.forEach(function (it, i) { var b = bandOf(it); if (!members[b]) { members[b] = []; BANDS.push(b); } members[b].push(i); });
  var POS = [];
  BANDS.forEach(function (b, k) { var m = members[b]; m.forEach(function (i, j) { POS[i] = (k + (j + 0.5) / m.length) / BANDS.length; }); });
  function fromFrac(f) {
    f = Math.max(0, Math.min(0.9999, f));
    var k = Math.floor(f * BANDS.length), m = members[BANDS[k]];
    return m[Math.min(m.length - 1, Math.floor((f * BANDS.length - k) * m.length))];
  }
  function moveNeedle(i) { needle.style.left = (tune.offsetLeft + POS[i] * tune.offsetWidth) + 'px'; }
  var hist = [], goingBack = false; // what played before, for the Back side of the knob
  function play(item) {
    if (cur && cur !== item && !goingBack) { hist.push(cur); if (hist.length > 50) hist.shift(); }
    goingBack = false;
    cur = item; if (!item.welcome) last = item; if (!item.post && !item.quip && !item.welcome) lastSong = item;
    au.src = item.src; au.play().catch(function () { });
    var i = DIAL.indexOf(item); if (i >= 0) { tune.value = i; moveNeedle(i); }
    render();
  }
  function render() {
    var l = label(cur), b = cur && cur.post;
    $('r-now').textContent = l[0]; $('r-kind').textContent = l[1];
    set.classList.toggle('on', !au.paused);
    $('r-play').setAttribute('aria-label', au.paused ? 'Play Tiki Bar Radio' : 'Pause');
    tune.setAttribute('aria-valuetext', l[0]);
    var card = $('r-card');
    if (b) {
      var p = cur.post, tgt = S.popout ? ' target="tikibar"' : '';
      card.innerHTML = (p.img ? '<img src="' + esc(p.img) + '" alt="">' : '') +
        '<div><span>Tiki John is talking about</span><b>' + esc(p.title) + '</b>' +
        '<a class="btn" href="' + esc(p.url) + '"' + tgt + '>' + esc(p.cta) + '</a>' +
        (p.shop ? '<a class="btn sun" href="' + esc(p.shop) + '" target="_blank" rel="sponsored noopener">Shop the bar</a>' : '') + '</div>';
      card.hidden = false;
    } else card.hidden = true;
    if (window.tikiList) window.tikiList.mark(cur);
    var sl = $('r-sharelbl'); if (sl) sl.textContent = lastSong ? 'Share this song' : 'Share Tiki Bar Radio';
  }
  au.addEventListener('ended', function () { play(pick()); });
  au.addEventListener('error', function () { if (cur) setTimeout(function () { play(pick()); }, 800); });
  au.addEventListener('play', render); au.addEventListener('pause', render);
  // Song position: the bar fills as it plays; drag or click it to jump to any point.
  var seek = $('r-seek'), seeking = false;
  function showPos() { var f = au.duration ? au.currentTime / au.duration : 0; $('r-bar').style.width = f * 100 + '%'; if (!seeking) seek.value = Math.round(f * 1000); }
  au.addEventListener('timeupdate', showPos);
  seek.addEventListener('input', function () { seeking = true; $('r-bar').style.width = seek.value / 10 + '%'; if (au.duration) au.currentTime = seek.value / 1000 * au.duration; });
  seek.addEventListener('change', function () { seeking = false; });
  seek.addEventListener('pointerup', function () { seeking = false; });
  $('r-play').addEventListener('click', function () { if (!cur) start(pick()); else if (au.paused) au.play().catch(function () { }); else au.pause(); });

  // Back · Next knob: the right side turns it forward to the next song, the left side turns it back.
  // Back restarts the song if it's more than a few seconds in, like any player; tap again to go to the one before.
  var turns = 0, skip = $('r-skip');
  $('r-next').addEventListener('click', function () { turns += 45; skip.style.transform = 'rotate(' + turns + 'deg)'; if (!cur) start(pick()); else play(pick()); });
  $('r-prev').addEventListener('click', function () {
    turns -= 45; skip.style.transform = 'rotate(' + turns + 'deg)';
    if (!cur) return start(pick());
    if (au.currentTime > 4 || !hist.length) { au.currentTime = 0; au.play().catch(function () { }); return; }
    var back = hist.pop(); goingBack = true;
    if (!cur.post && !cur.quip && !cur.welcome) tq.unshift(cur); // Next brings you back to where you were
    play(back);
  });

  // Tuning dial: slide to see what's on each spot, let go to tune it in
  function preview(i) {
    dial.classList.add('drag'); tune.value = i; moveNeedle(i);
    var l = label(DIAL[i]); $('r-now').textContent = l[0]; $('r-kind').textContent = l[1];
  }
  function tuneIn(i) {
    dial.classList.remove('drag');
    var item = DIAL[i];
    var first = !started; started = true; shared0 = null;
    if (item.post || until <= 0) until = gap();
    if (first) start(item); else play(item);
  }
  tune.addEventListener('input', function () { preview(+tune.value); });   // keyboard
  tune.addEventListener('change', function () { tuneIn(+tune.value); });
  var hit = $('r-hit'), held = false;                                         // mouse and touch
  function at(e) { var r = hit.getBoundingClientRect(); return fromFrac((e.clientX - r.left) / r.width); }
  hit.addEventListener('pointerdown', function (e) { held = true; hit.setPointerCapture(e.pointerId); preview(at(e)); });
  hit.addEventListener('pointermove', function (e) { if (held) preview(at(e)); });
  hit.addEventListener('pointerup', function (e) { if (!held) return; held = false; tuneIn(at(e)); });
  hit.addEventListener('pointercancel', function () { held = false; dial.classList.remove('drag'); render(); });

  // Volume knob: a real range input laid over the knob; the knob turns with it (-135° to +135°)
  var vol = $('r-vol'), vk = $('r-vknob');
  function setVol() { au.volume = vol.value / 100; vk.style.transform = 'rotate(' + (-135 + vol.value * 2.7) + 'deg)'; }
  try { var v = localStorage.getItem('tikiVol'); if (v !== null) vol.value = v; } catch (e) { }
  setVol();
  vol.addEventListener('input', function () { setVol(); try { localStorage.setItem('tikiVol', vol.value); } catch (e) { } });
  vol.parentNode.addEventListener('wheel', function (e) { e.preventDefault(); vol.value = Math.max(0, Math.min(100, +vol.value - Math.sign(e.deltaY) * 5)); vol.dispatchEvent(new Event('input')); }, { passive: false });

  var sn = $('r-sharenow');
  if (sn) sn.addEventListener('click', function () {
    if (lastSong) return share(lastSong);
    var url = location.origin + '/radio/';
    if (navigator.share) { navigator.share({ title: 'Tiki Bar Radio', url: url }).catch(function () { }); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say('Link copied. Paste it anywhere to share Tiki Bar Radio.'); }, function () { window.prompt('Copy this link:', url); });
    else window.prompt('Copy this link:', url);
  });
  var pop = $('r-pop');
  if (pop) pop.addEventListener('click', function () {
    var w = window.open('/radio/player/', 'tikiradio', 'width=1040,height=860');
    if (w) { au.pause(); try { window.name = window.name || 'tikibar'; } catch (e) { } }
  });
  if (S.popout) { try { if (window.opener && !window.opener.closed) window.opener.name = window.opener.name || 'tikibar'; } catch (e) { } }
  window.addEventListener('resize', function () { moveNeedle(+tune.value); });

  // ---------- Song list: pick a song, play in order or shuffle, stars and favorites ----------
  var list = $('r-list');
  if (list) {
    var KEY = function (t) { return t.src.split('/').pop(); };
    var BANDNAME = { exotica: 'Exotica', steel: 'Steel guitar', surf: 'Surf', vocal: 'Summer songs', rock: 'Rock', xmas: 'Christmas' };
    var store = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    var save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    var stars = store('tikiStars', {}), favs = store('tikiFavs', {}), shared = {};
    // Shared "most loved" counts need a small server; STATION.api is empty until one exists.
    function send(body) { if (S.api) try { fetch(S.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }); } catch (e) { } }
    if (S.api) fetch(S.api).then(function (r) { return r.json(); }).then(function (d) { shared = d || {}; draw(); }).catch(function () { });
    var sortSel = $('r-sort');
    if (S.api) { var o = document.createElement('option'); o.value = 'loved'; o.textContent = 'Most loved'; sortSel.insertBefore(o, sortSel.options[1]); }
    function score(t) { var s = shared[KEY(t)]; return s ? (s.avg || 0) * Math.log(2 + (s.count || 0)) + (s.favs || 0) * 0.5 : 0; }
    function sorted() {
      var a = S.tracks.filter(function (t) { return genre === 'all' || bandOf(t) === genre; }), how = sortSel.value;
      if (how === 'title') a.sort(function (x, y) { return x.title.localeCompare(y.title); });
      if (how === 'fav') a.sort(function (x, y) { return (favs[KEY(y)] ? 1 : 0) - (favs[KEY(x)] ? 1 : 0) || (stars[KEY(y)] || 0) - (stars[KEY(x)] || 0); });
      if (how === 'rating') a.sort(function (x, y) { return (stars[KEY(y)] || 0) - (stars[KEY(x)] || 0); });
      if (how === 'loved') a.sort(function (x, y) { return score(y) - score(x); });
      return a;
    }
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>';
    var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
    var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
    var genre = 'all', gBox = $('r-genres');
    function draw() {
      listOrder = sorted(); pool = listOrder.length ? listOrder : S.tracks;
      $('r-count').textContent = genre === 'all' ? 'All ' + S.tracks.length + ' songs' : BANDNAME[genre] + ' · ' + listOrder.length + ' songs';
      list.innerHTML = listOrder.map(function (t, n) {
        var k = KEY(t), r = stars[k] || 0, f = !!favs[k], band = bandOf(t), sh = shared[k];
        var st = '';
        for (var i = 1; i <= 5; i++) st += '<button class="r-star' + (i <= r ? ' on' : '') + '" data-k="' + k + '" data-r="' + i + '" aria-label="Rate ' + esc(t.title) + ' ' + i + ' star' + (i > 1 ? 's' : '') + '" aria-pressed="' + (i === r) + '">' + STAR + '</button>';
        return '<li class="r-row" data-k="' + k + '"><button class="r-pick" data-k="' + k + '"><span class="r-num">' + (n + 1) + '</span><span class="r-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="r-t"><b>' + esc(t.title) + '</b><small>' + BANDNAME[band] + (sh && sh.count ? ' · ' + sh.avg.toFixed(1) + '★ from ' + sh.count : '') + '</small></span></button>' +
          '<span class="r-rate" role="group" aria-label="Your rating">' + st + '</span>' +
          '<button class="r-fav' + (f ? ' on' : '') + '" data-k="' + k + '" aria-pressed="' + f + '" aria-label="Favorite ' + esc(t.title) + '">' + HEART + '</button>' +
          '<button class="r-share" data-k="' + k + '" aria-label="Share ' + esc(t.title) + '">' + SHARE + '</button></li>';
      }).join('');
      mark(cur);
    }
    function mark(item) {
      var k = item && !item.post && !item.quip && !item.welcome ? KEY(item) : null;
      [].forEach.call(list.children, function (li) { var on = li.getAttribute('data-k') === k; li.classList.toggle('playing', on); li.classList.toggle('paused', on && au.paused); });
    }
    function byKey(k) { for (var i = 0; i < S.tracks.length; i++) if (KEY(S.tracks[i]) === k) return S.tracks[i]; }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (b.classList.contains('r-pick')) {
        var t = byKey(k);
        if (cur === t) { if (au.paused) au.play().catch(function () { }); else au.pause(); return; }
        var first = !started; started = true; shared0 = null; if (until <= 0) until = gap();
        tq = tq.filter(function (x) { return x !== t; });
        if (first) start(t); else play(t);
      } else if (b.classList.contains('r-share')) {
        share(byKey(k));
      } else if (b.classList.contains('r-star')) {
        var r = +b.getAttribute('data-r'); if (stars[k] === r) r = 0;
        if (r) stars[k] = r; else delete stars[k];
        save('tikiStars', stars); send({ song: k, stars: r }); draw();
        var again = list.querySelector('.r-star[data-k="' + k + '"][data-r="' + (r || 1) + '"]'); if (again) again.focus();
      } else if (b.classList.contains('r-fav')) {
        if (favs[k]) delete favs[k]; else favs[k] = 1;
        save('tikiFavs', favs); send({ song: k, fav: !!favs[k] }); draw();
        var hb = list.querySelector('.r-fav[data-k="' + k + '"]'); if (hb) hb.focus();
      }
    });
    sortSel.addEventListener('change', draw);
    function setGenre(g) {
      genre = g; tq = [];
      [].forEach.call(gBox.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-g') === g); });
      try { localStorage.setItem('tikiGenre', g); } catch (e) { }
      draw();
    }
    gBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setGenre(b.getAttribute('data-g')); });
    try { var g0 = localStorage.getItem('tikiGenre'); if (g0 && gBox.querySelector('[data-g="' + g0 + '"]')) setGenre(g0); } catch (e) { }
    function setMode(m) {
      mode = m; tq = [];
      $('r-m-shuf').setAttribute('aria-pressed', m === 'shuffle'); $('r-m-ord').setAttribute('aria-pressed', m === 'order');
      try { localStorage.setItem('tikiMode', m); } catch (e) { }
    }
    $('r-m-shuf').addEventListener('click', function () { setMode('shuffle'); });
    $('r-m-ord').addEventListener('click', function () { setMode('order'); });
    try { if (localStorage.getItem('tikiMode') === 'order') setMode('order'); } catch (e) { }
    window.tikiList = { mark: mark };
    draw();
    if (shared0) { var row = list.querySelector('.r-row[data-k="' + KEY(shared0) + '"]'); if (row) row.classList.add('shared'); }
  }
  moveNeedle(0); render();

  // While the radio is playing, links to other pages on the site open in a new tab so the music keeps going.
  document.addEventListener('click', function (e) {
    if (au.paused || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault(); window.open(u.href, '_blank', 'noopener');
  });
})();
