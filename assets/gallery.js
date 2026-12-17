/* Photo viewer for galleries (the Scrapbook): opens a picture over the page and lets you step through
   the whole set with the arrows, the keyboard (left/right, Esc) or a swipe, without going back to the thumbnails.
   The phone's Back button closes the viewer instead of leaving the page. */
(function () {
  var links = [].slice.call(document.querySelectorAll('.gallery a.g-item'));
  if (!links.length) return;
  var i = 0, open = false, lastFocus = null;
  var box = document.createElement('div');
  box.className = 'lb'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo viewer');
  var ARROW = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  box.innerHTML =
    '<div class="lb-stage"><img class="lb-img" alt=""><div class="lb-spin" aria-hidden="true"></div></div>' +
    '<button class="lb-btn lb-prev" aria-label="Previous picture">' + ARROW('M15 5l-7 7 7 7') + '</button>' +
    '<button class="lb-btn lb-next" aria-label="Next picture">' + ARROW('M9 5l7 7-7 7') + '</button>' +
    '<button class="lb-btn lb-close" aria-label="Close">' + ARROW('M6 6l12 12M18 6L6 18') + '</button>' +
    '<div class="lb-count" aria-live="polite"></div>';
  document.body.appendChild(box);
  var img = box.querySelector('.lb-img'), count = box.querySelector('.lb-count'), stage = box.querySelector('.lb-stage');

  function preload(n) { var p = new Image(); p.src = links[(n + links.length) % links.length].href; }
  function show(n) {
    i = (n + links.length) % links.length;
    box.classList.add('loading');
    img.onload = function () { box.classList.remove('loading'); };
    img.src = links[i].href;
    img.alt = links[i].querySelector('img') ? links[i].querySelector('img').alt : '';
    count.textContent = (i + 1) + ' / ' + links.length;
    preload(i + 1); preload(i - 1);
  }
  function openAt(n) {
    lastFocus = document.activeElement; show(n);
    if (!open) { open = true; box.hidden = false; document.documentElement.classList.add('lb-on'); try { history.pushState({ lb: 1 }, ''); } catch (e) { } }
    box.querySelector('.lb-next').focus();
  }
  function close(fromHistory) {
    if (!open) return;
    open = false; box.hidden = true; document.documentElement.classList.remove('lb-on'); img.removeAttribute('src');
    if (!fromHistory) { try { if (history.state && history.state.lb) history.back(); } catch (e) { } }
    if (lastFocus) lastFocus.focus();
  }
  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let people open in a new tab
      e.preventDefault(); openAt(n);
    });
  });
  box.querySelector('.lb-prev').addEventListener('click', function () { show(i - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(i + 1); });
  box.querySelector('.lb-close').addEventListener('click', function () { close(); });
  stage.addEventListener('click', function (e) { if (e.target === stage) close(); }); // tap the dark area around the picture
  window.addEventListener('popstate', function () { if (open) close(true); });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { // keep focus inside the viewer
      var b = [].slice.call(box.querySelectorAll('button')), k = b.indexOf(document.activeElement);
      e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
  // Swipe left or right on a phone
  var x0 = null, y0 = 0;
  box.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
  });
})();
