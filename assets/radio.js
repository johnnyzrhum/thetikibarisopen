/* Tiki Bar Radio: a tube radio. Shuffled original tracks, a Tiki John break every 3-5 songs,
   a card during each break that links to the post (and the shop link if it has one),
   a volume knob, and a tuning dial that slides through every song and break on the station. */
(function () {
  var S = window.STATION; if (!S) return;
  var $ = function (id) { return document.getElementById(id); };
  var au = new Audio(); au.preload = 'none';
  var INSP = { exotica: 'Martin Denny, Arthur Lyman and Les Baxter', steel: 'Sol Hoʻopiʻi, Jerry Byrd and Alfred Apaka', surf: 'Dick Dale, The Ventures and The Chantays', 'vocal-newwave': 'The Go-Go’s', 'vocal-beachparty': 'Frankie Avalon and Annette Funicello', 'vocal-harmony': 'The Beach Boys' };
  var DIAL = S.tracks.concat(S.breaks); // same order as the bands printed on the dial
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function gap() { return 3 + Math.floor(Math.random() * 3); } // 3, 4 or 5 songs
  var tq = [], bq = [], last = null, until = 0, cur = null, started = false;
  function nextTrack() { if (!tq.length) { tq = shuffle(S.tracks); if (last && tq[0] === last && tq.length > 1) tq.push(tq.shift()); } return tq.shift(); }
  function nextBreak() { if (!bq.length) { bq = shuffle(S.breaks); if (last && bq[0] === last && bq.length > 1) bq.push(bq.shift()); } return bq.shift(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pick() {
    var item;
    if (!started) { started = true; item = nextBreak(); until = gap(); }
    else if (until <= 0) { item = nextBreak(); until = gap(); }
    else { item = nextTrack(); until--; }
    return item;
  }
  function label(item) {
    if (!item) return ['Press play to tune in', 'Tiki Bar Radio'];
    if (item.post) return [item.post.title, 'Station break · Tiki John'];
    return [item.title, (item.style.indexOf('vocal') === 0 ? 'Original song · inspired by ' : 'Original music · inspired by ') + INSP[item.style]];
  }
  var set = $('radio'), dial = set.querySelector('.r-dial'), tune = $('r-tune'), needle = $('r-needle');
  // Each band (Exotica, Steel, Surf, Beach pop, Tiki John) gets an equal share of the dial,
  // with its songs spaced evenly inside it.
  function bandOf(it) { return it.post ? 'john' : it.style.indexOf('vocal') === 0 ? 'vocal' : it.style; }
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
  function play(item) {
    cur = item; last = item;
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
  }
  au.addEventListener('ended', function () { play(pick()); });
  au.addEventListener('error', function () { if (cur) setTimeout(function () { play(pick()); }, 800); });
  au.addEventListener('play', render); au.addEventListener('pause', render);
  au.addEventListener('timeupdate', function () { $('r-bar').style.width = (au.duration ? au.currentTime / au.duration * 100 : 0) + '%'; });
  $('r-play').addEventListener('click', function () { if (!cur) play(pick()); else if (au.paused) au.play().catch(function () { }); else au.pause(); });

  // Next knob: each click turns it a notch and skips to the next song in the rotation
  var turns = 0, skip = $('r-skip');
  skip.addEventListener('click', function () { turns += 45; skip.style.transform = 'rotate(' + turns + 'deg)'; play(pick()); });

  // Tuning dial: slide to see what's on each spot, let go to tune it in
  function preview(i) {
    dial.classList.add('drag'); tune.value = i; moveNeedle(i);
    var l = label(DIAL[i]); $('r-now').textContent = l[0]; $('r-kind').textContent = l[1];
  }
  function tuneIn(i) {
    dial.classList.remove('drag');
    var item = DIAL[i];
    started = true;
    if (item.post || until <= 0) until = gap();
    play(item);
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

  var pop = $('r-pop');
  if (pop) pop.addEventListener('click', function () {
    var w = window.open('/radio/player/', 'tikiradio', 'width=440,height=760');
    if (w) { au.pause(); try { window.name = window.name || 'tikibar'; } catch (e) { } }
  });
  if (S.popout) { try { if (window.opener && !window.opener.closed) window.opener.name = window.opener.name || 'tikibar'; } catch (e) { } }
  window.addEventListener('resize', function () { moveNeedle(+tune.value); });
  moveNeedle(0); render();
})();
