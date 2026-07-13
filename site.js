/* מוֹשן + טופס — משותף לכל דפי הנחיתה.
   ללא תלות חיצונית: IntersectionObserver + CSS + rAF. מכבד prefers-reduced-motion,
   ובלי JS כלל (fail-safe) התוכן גלוי במלואו. */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = document.querySelectorAll('[data-reveal]');

  function revealAll() { reveals.forEach(function (e) { e.classList.add('in'); }); }

  // ---- countdown (אופציונלי): #countdown[data-target="2026-09-01T17:00:00+03:00"] ----
  (function () {
    var cd = document.getElementById('countdown');
    if (!cd) return;
    var target = cd.getAttribute('data-target');
    var note = document.getElementById('cd-note');
    if (!target) { if (note) note.textContent = 'התאריך ייקבע בקרוב, בעזרת ה\'.'; return; }
    var end = new Date(target).getTime();
    var d = document.getElementById('cd-d'), hh = document.getElementById('cd-h'), m = document.getElementById('cd-m');
    function upd() {
      var diff = end - new Date().getTime();
      if (diff <= 0) { if (note) note.textContent = 'המחזור נפתח!'; return false; }
      if (d) d.textContent = Math.floor(diff / 86400000);
      if (hh) hh.textContent = Math.floor(diff % 86400000 / 3600000);
      if (m) m.textContent = Math.floor(diff % 3600000 / 60000);
      return true;
    }
    if (upd()) setInterval(upd, 30000);
  })();

  if (reduce) {
    revealAll();
  } else {
    // ---- גילוי לפי מיקום גלילה — לא תלוי rAF/IntersectionObserver (אמין גם בטאב לא-פעיל) ----
    var watchers = [];
    function watch(el, cb) { watchers.push({ el: el, cb: cb, done: false }); }
    function inView(el) {
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      return r.top < vh * 0.94 && r.bottom > 0;
    }
    function tick() {
      var allDone = true;
      for (var i = 0; i < watchers.length; i++) {
        var w = watchers[i];
        if (w.done) continue;
        if (inView(w.el)) { w.done = true; w.cb(w.el); } else { allDone = false; }
      }
      return allDone;
    }

    // גילוי תוכן
    reveals.forEach(function (el) { watch(el, function (e) { e.classList.add('in'); }); });

    // ספירה עולה למספרי מחיר
    document.querySelectorAll('.now, .hero-price, .offer .pr').forEach(function (el) {
      var txt = el.textContent.trim();
      if (!/\d/.test(txt)) return;
      var prefix = /₪/.test(txt) ? '₪' : '';
      var suffix = /\+$/.test(txt) ? '+' : '';
      var target = parseInt(txt.replace(/[^\d]/g, ''), 10) || 0;
      el.textContent = prefix + '0' + suffix;
      watch(el, function () { countUp(el, target, prefix, suffix); });
    });

    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
    // setInterval פועל גם כשה-rAF מושהה — רשת ביטחון לגילוי
    var iv = setInterval(function () { if (tick()) clearInterval(iv); }, 250);
    // רשת-על: אחרי 3 ש', כל תוכן שעדיין מוסתר — לגלות (שלא ייתכן מסך ריק לעולם)
    setTimeout(revealAll, 3000);

    // פרלקסה עדינה על כרטיס ה-hero
    var aside = document.querySelector('.hero-aside'), hero = document.querySelector('.hero');
    if (aside && hero) {
      var pTick = false;
      window.addEventListener('scroll', function () {
        if (pTick) return; pTick = true;
        requestAnimationFrame(function () {
          var y = window.scrollY || 0;
          if (y < hero.offsetHeight) aside.style.transform = 'translateY(' + (y * -0.06) + 'px)';
          pTick = false;
        });
      }, { passive: true });
    }

    makeMotes();
  }

  function countUp(el, target, prefix, suffix) {
    var dur = 1100, start = null, done = false;
    function set(v) { el.textContent = prefix + Math.round(v).toLocaleString('en-US') + suffix; }
    function step(ts) {
      if (done) return;
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      set((1 - Math.pow(1 - p, 2)) * target); // ease-out
      if (p < 1) requestAnimationFrame(step); else done = true;
    }
    requestAnimationFrame(step);
    // ערובה: גם אם rAF מושהה — הערך הסופי מוצג
    setTimeout(function () { if (!done) { done = true; set(target); } }, dur + 350);
  }

  // ---- אור-ספרייה: חלקיקי זהב צפים ב-hero ----
  function makeMotes() {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var c = document.createElement('canvas');
    c.className = 'hero-motes'; c.setAttribute('aria-hidden', 'true');
    hero.insertBefore(c, hero.firstChild);
    var ctx = c.getContext('2d'), w = 0, h = 0, dots = [], raf;

    function size() {
      w = c.width = hero.offsetWidth; h = c.height = hero.offsetHeight;
      var n = Math.max(14, Math.min(40, Math.round(w * h / 24000)));
      dots = [];
      for (var i = 0; i < n; i++) dots.push({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.6 + 0.4,
        vx: (Math.random() - 0.5) * 0.14, vy: (Math.random() - 0.5) * 0.14,
        a: Math.random() * 0.35 + 0.12
      });
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0) d.x = w; if (d.x > w) d.x = 0;
        if (d.y < 0) d.y = h; if (d.y > h) d.y = 0;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283);
        ctx.fillStyle = 'rgba(176,138,79,' + d.a + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }
    size(); draw();
    var t;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { cancelAnimationFrame(raf); size(); draw(); }, 200);
    });
  }

  /* ---------------- טופס הרשמה ---------------- */
  var SUPABASE_URL = '';
  var SUPABASE_ANON_KEY = '';
  var TABLE = 'haredi_leads';

  var form = document.getElementById('regForm');
  if (!form) return;

  function invalid(id, on) {
    var f = document.getElementById(id).closest('.field');
    if (f) f.classList.toggle('invalid', on);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = (document.getElementById('f-name').value || '').trim();
    var phone = (document.getElementById('f-phone').value || '').trim();
    var consent = document.getElementById('f-consent').checked;
    var okName = name.length > 1;
    var okPhone = /^[0-9+\-\s]{7,15}$/.test(phone);
    invalid('f-name', !okName);
    invalid('f-phone', !okPhone);
    var msg = document.getElementById('regMsg');
    if (!okName || !okPhone || !consent) {
      msg.textContent = consent ? 'נא לתקן את השדות המסומנים' : 'יש לאשר את התנאים כדי להמשיך';
      msg.className = 'form-msg bad';
      return;
    }
    var cohortEl = document.getElementById('f-cohort');
    var data = {
      name: name, phone: phone,
      cohort: cohortEl ? cohortEl.value : null,
      offer: form.getAttribute('data-offer') || null,
      consent: true
    };
    var btn = document.getElementById('regBtn');
    btn.disabled = true; btn.textContent = 'שולח…';

    try {
      var bak = JSON.parse(localStorage.getItem('haredi_leads_backup') || '[]');
      bak.push(data); localStorage.setItem('haredi_leads_backup', JSON.stringify(bak));
    } catch (_) {}

    function done() {
      msg.textContent = 'תודה! נחזור אלייך בהקדם.';
      msg.className = 'form-msg ok';
      form.reset();
      btn.disabled = false; btn.textContent = 'שמרו לי מקום';
    }

    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      fetch(SUPABASE_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(data)
      }).then(done).catch(done);
    } else {
      done();
    }
  });
})();
