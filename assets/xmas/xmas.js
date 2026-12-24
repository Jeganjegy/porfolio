/* Christmas layer (trial). Optional and removable:
   - delete the assets/xmas folder, and
   - delete the lines marked XMAS in index.html.
   The page hooks are guarded (window.XMAS && ...), so the site also works without this file.
   Visitors can switch the effects off and on with the button at the bottom right. */
(function () {
  'use strict';

  var DEFAULT_ON = true;                       // set to false to start with Christmas off for everyone
  var GIFT_EVERY = 4;                          // snowballs the allay must catch before he opens a gift
  var KEY = 'jegan-xmas', N_KEY = 'jegan-xmas-n', G_KEY = 'jegan-xmas-g', HINT_KEY = 'jegan-xmas-hint';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: fine */ } }

  var saved = read(KEY);
  var on = saved === null ? DEFAULT_ON : saved !== '0';
  var caught = parseInt(read(N_KEY), 10) || 0;      // snowballs caught, all visits
  var sinceGift = parseInt(read(G_KEY), 10) || 0;   // snowballs caught since the last gift opened
  var orbList = null;                               // the allay's orb list, handed over by bind()
  var giftOut = false;                              // a gift box is on its way to the allay

  function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); }
  function art(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); draw(g); return c.toDataURL();
  }

  /* ---------- snowball art: replaces the XP orb the allay collects (7 px, same size) ---------- */
  var BALL = [0, 1].map(function (v) {
    return art(7, 7, function (g) {
      for (var y = 0; y < 7; y++) for (var x = 0; x < 7; x++) {
        var d = Math.hypot(x - 3, y - 3);
        if (d > 3.3) continue;
        g.fillStyle = d > 2.6 ? '#9cc9e4' : d > 1.5 ? '#dbeffa' : '#ffffff';
        g.fillRect(x, y, 1, 1);
      }
      px(g, '#ffffff', 2, 1);
      if (v) px(g, '#ffffff', 5, 1);             // second frame adds a twinkle
    });
  });

  /* ---------- Santa cap for the allay: drawn on his 16x16 pixel canvas, sitting on top of the head ---------- */
  function hat(g) {
    px(g, '#d62828', 4, 0, 8, 2);                // red cap
    px(g, '#a81b1b', 4, 1, 8, 1);                // shade under the cap
    px(g, '#d62828', 12, 0, 2, 1);               // tip flops over to one side
    px(g, '#d62828', 13, 1, 2, 1);
    px(g, '#ffffff', 3, 2, 10, 2);               // white fur brim
    px(g, '#dfe9f5', 3, 3, 10, 1);               // brim shade
    px(g, '#ffffff', 14, 2, 2, 2);               // pompom
  }

  /* ---------- gift box: closed (floats to the allay) and open (shown where he opened it) ---------- */
  var GIFT = art(12, 12, function (g) {
    px(g, '#c81e1e', 1, 5, 10, 6);               // box
    px(g, '#8f1414', 1, 10, 10, 1);              // shade
    px(g, '#ef4444', 0, 3, 12, 2);               // lid
    px(g, '#f2c14e', 5, 3, 2, 8);                // ribbon down the box
    px(g, '#f2c14e', 0, 3, 5, 1);                // ribbon across the lid
    px(g, '#f2c14e', 7, 3, 5, 1);
    px(g, '#f2c14e', 3, 0, 2, 2);                // bow
    px(g, '#f2c14e', 7, 0, 2, 2);
  });
  var OPEN = art(12, 12, function (g) {
    px(g, '#5a0c0c', 1, 5, 10, 3);               // inside of the box
    px(g, '#ffd23f', 2, 5, 8, 1);                // warm light inside
    px(g, '#c81e1e', 1, 8, 10, 4);               // box front
    px(g, '#8f1414', 1, 11, 10, 1);
    px(g, '#f2c14e', 5, 5, 2, 7);                // ribbon
    px(g, '#ef4444', 0, 1, 12, 2);               // lid, lifted
    px(g, '#ff6b6b', 0, 1, 12, 1);
    px(g, '#f2c14e', 5, 0, 2, 1);
    px(g, '#ffffff', 0, 0, 1, 1);                // sparkles
    px(g, '#ffffff', 11, 0, 1, 1);
    px(g, '#ffffff', 11, 10, 1, 1);
  });
  var CONFETTI = ['#ef4444', '#62d82e', '#f2c14e', '#4fc3ff', '#ffffff'];

  /* ---------- Christmas tree beside the hero: pixel tree with twinkling lights ---------- */
  var LIGHTS = [[7, 5], [9, 5], [6, 9], [9, 9], [4, 12], [11, 12], [8, 14], [5, 16], [10, 16]];
  var LIGHT_ON = ['#ff3b3b', '#ffd23f', '#4fc3ff', '#ff8ad8'];
  var LIGHT_OFF = ['#6e1d1d', '#6e5a1a', '#1d4f6e', '#6e2a5c'];
  function drawTree(g, phase) {
    g.clearRect(0, 0, 16, 22);
    var G1 = '#1f7a2a', G2 = '#2fa84a', G3 = '#3fc25b', SNOW = '#f4fbff';
    var tiers = [{ y: 2, h: 7, hw: 4 }, { y: 6, h: 8, hw: 5.5 }, { y: 11, h: 9, hw: 7 }];
    tiers.forEach(function (t, ti) {
      if (ti > 0) {                              // snow lying on the branch below
        var sw = Math.round(t.hw * 0.6);
        px(g, SNOW, 8 - sw, t.y - 1, sw * 2 + 1, 1);
      }
      for (var k = 0; k < t.h; k++) {
        var r = t.y + k, w = Math.max(1, Math.round(t.hw * (k + 1) / t.h));
        var x0 = 8 - w, x1 = 7 + w;
        for (var x = x0; x <= x1; x++) px(g, k === 0 ? G3 : (x < 8 ? G2 : G1), x, r);
        if (k % 2 === 0) { px(g, SNOW, x0, r); px(g, SNOW, x1, r); }
      }
    });
    px(g, '#6b4423', 7, 19, 2, 3);               // trunk
    px(g, '#ffd23f', 7, 0);                      // star
    px(g, '#ffd23f', 6, 1, 3, 1);
    LIGHTS.forEach(function (p, i) {
      var lit = (i + phase) % 3 !== 0;
      px(g, lit ? LIGHT_ON[i % 4] : LIGHT_OFF[i % 4], p[0], p[1]);
    });
  }

  /* ---------- snowfall, dust, the sleigh (one canvas) ---------- */
  var cv = null, cx = null, W = 0, H = 0, DPR = 1, flakes = [], dust = [];
  var sleigh = null, lastDust = 0, nextSleigh = 0, lastT = 0;
  var S = 4;                                     // size of one pixel of the sleigh art, in CSS px

  function makeFlake(fromTop) {
    return { x: Math.random() * W, y: fromTop ? -12 : Math.random() * H,
             r: 0.8 + Math.random() * 2.2, vy: 0.35 + Math.random() * 0.9,
             sp: 0.4 + Math.random() * 0.8, ph: Math.random() * 6.28 };
  }

  function sizeCanvas() {
    if (!cv) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var want = Math.round(Math.min(120, Math.max(40, W / 11)));
    while (flakes.length < want) flakes.push(makeFlake(false));
    flakes.length = want;
  }

  function drawSleigh(g, ox, oy, t) {
    function P(c, x, y, w, h) { g.fillStyle = c; g.fillRect(ox + x * S, oy + y * S, (w || 1) * S, (h || 1) * S); }
    oy += Math.round(Math.sin(t / 120)) * S;     // gentle bob, in whole pixels
    [18, 28, 38].forEach(function (dx, i) {      // reindeer, heads to the front
      P('#8a5a32', dx, 0, 6, 3);                 // body
      P('#6b4423', dx + 1, 3, 1, 2);             // legs
      P('#6b4423', dx + 4, 3, 1, 2);
      P('#8a5a32', dx + 6, -2, 2, 3);            // neck
      P('#8a5a32', dx + 7, -3, 3, 3);            // head
      P('#d9b48f', dx + 7, -5, 1, 2);            // antlers
      P('#d9b48f', dx + 9, -5, 1, 2);
      P('#111111', dx + 9, -2, 1, 1);            // eye
      P('#8a5a32', dx - 1, 0, 1, 1);             // tail
      if (i === 0) P('#ff3b3b', dx + 10, -1, 1, 1); // Rudolph's nose
    });
    P('#c9a24a', 14, 1, 4, 1);                   // reins
    P('#2fbf71', 1, 0, 4, 3);                    // present
    P('#f2c14e', 2, 0, 1, 3);                    // ribbon
    P('#b3121b', 0, 3, 14, 5);                   // sleigh body
    P('#b3121b', 13, 1, 2, 3);                   // curled front
    P('#f2c14e', 0, 3, 14, 1);                   // gold rim
    P('#f2c14e', -2, 8, 18, 1);                  // runner
    P('#d62828', 5, -2, 4, 2);                   // Santa's hat
    P('#ffffff', 8, -3, 1, 1);                   // pompom
    P('#ffffff', 4, 0, 6, 1);                    // brim
    P('#f2c7a0', 5, 1, 4, 2);                    // face
    P('#ffffff', 5, 2, 4, 1);                    // beard
  }

  function startSleigh(now) {
    sleigh = { t0: now, dur: 12000 + Math.random() * 4000, fromLeft: Math.random() < 0.5,
               y: H * (0.14 + Math.random() * 0.14), w: 50 * S };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(3, (now - lastT) / 16.67 || 1);
    lastT = now;
    if (!cx) return;
    cx.clearRect(0, 0, W, H);
    if (!on) return;

    var wind = Math.sin(now / 3100) * 0.6 + Math.sin(now / 1170) * 0.25;
    cx.fillStyle = '#ffffff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.ph += 0.02 * dt;
      f.x += (wind * f.sp + Math.sin(f.ph) * 0.35) * dt;
      f.y += f.vy * dt;
      if (f.y > H + 12 || f.x < -24 || f.x > W + 24) { flakes[i] = makeFlake(true); continue; }
      cx.globalAlpha = 0.5 + f.r * 0.15;
      cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.2832); cx.fill();
    }

    for (var j = dust.length - 1; j >= 0; j--) {
      var d = dust[j];
      d.x += d.vx * dt; d.y += d.vy * dt; d.vy += (d.g || 0.02) * dt; d.life -= dt;
      if (d.life <= 0) { dust.splice(j, 1); continue; }
      cx.globalAlpha = Math.min(1, d.life / 30) * 0.9;
      cx.fillStyle = d.c || '#ffffff';
      cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, 6.2832); cx.fill();
    }
    cx.fillStyle = '#ffffff';

    if (sleigh) {
      var p = (now - sleigh.t0) / sleigh.dur;
      if (p >= 1) { sleigh = null; }
      else {
        var span = W + sleigh.w + 160;
        var x = sleigh.fromLeft ? -sleigh.w - 80 + p * span : W + 80 - p * span;
        cx.globalAlpha = 1;
        cx.save();
        if (sleigh.fromLeft) { drawSleigh(cx, x, sleigh.y, now); }
        else { cx.translate(x + sleigh.w, 0); cx.scale(-1, 1); drawSleigh(cx, 0, sleigh.y, now); }
        cx.restore();
        if (now - lastDust > 110) {
          lastDust = now;
          dust.push({ x: x + sleigh.w * 0.35 + Math.random() * 6, y: sleigh.y + 8 * S,
                      vx: (sleigh.fromLeft ? -1 : 1) * (0.2 + Math.random() * 0.4) - wind * 0.2,
                      vy: -0.3 + Math.random() * 0.6, life: 45 + Math.random() * 25, r: 1 + Math.random() * 1.4 });
        }
      }
    }
    if (!sleigh && now > nextSleigh) { startSleigh(now); nextSleigh = now + 38000 + Math.random() * 30000; }
    cx.globalAlpha = 1;
  }

  /* ---------- gifts: the allay opens one after GIFT_EVERY snowballs ---------- */
  function spawnGift(x, y) {
    if (!orbList || giftOut) return;
    giftOut = true;
    var side = Math.random() < 0.5 ? -1 : 1;
    var gx = Math.min(Math.max(x + side * (170 + Math.random() * 70), 60), W - 60);
    var gy = Math.min(Math.max(y - 30 + Math.random() * 40, 150), H - 150);
    var el = document.createElement('img');
    el.className = 'xpo xm-gift'; el.alt = ''; el.src = GIFT;
    el.style.width = el.style.height = '48px';
    document.body.appendChild(el);
    orbList.push({ el: el, x: gx, y: gy, vx: 0, vy: 0, t: 0, sz: 48, cx: gx, cy: gy,
                   ph: Math.random() * 1000, hold: 500, gift: true });
  }

  function openGift(x, y) {
    giftOut = false;
    sinceGift = Math.max(0, sinceGift - GIFT_EVERY);
    write(G_KEY, String(sinceGift));
    if (!on) return;
    for (var i = 0; i < 26; i++) {
      dust.push({ x: x, y: y, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 4,
                  life: 60 + Math.random() * 40, r: 1.5 + Math.random() * 1.8,
                  c: CONFETTI[i % CONFETTI.length], g: 0.12 });
    }
    var box = document.createElement('img');
    box.className = 'xpo xm-open'; box.alt = ''; box.src = OPEN;
    box.style.left = x + 'px'; box.style.top = y + 'px';
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 1700);
    var msg = document.createElement('div');
    msg.className = 'xm-prize'; msg.setAttribute('role', 'status');
    msg.textContent = 'Gift opened! Merry Christmas from Jegan.';
    msg.style.left = Math.min(Math.max(x, 170), W - 170) + 'px';
    msg.style.top = Math.max(y - 40, 150) + 'px';
    document.body.appendChild(msg);
    setTimeout(function () { msg.classList.add('out'); }, 3000);
    setTimeout(function () { msg.remove(); }, 3900);
  }

  /* called by the allay's code for every orb he catches (gift = true for a gift box) */
  function caughtHook(x, y, isGift) {
    if (isGift) { openGift(x, y); return; }
    caught++; write(N_KEY, String(caught));
    sinceGift++; write(G_KEY, String(sinceGift));
    paint();
    if (on && sinceGift >= GIFT_EVERY && !giftOut) spawnGift(x, y);
  }

  /* ---------- on / off button and counter ---------- */
  var pill = null, pillN = null, pillL = null;

  function paint() {
    if (!pill) return;
    pill.setAttribute('aria-pressed', on ? 'true' : 'false');
    pill.title = on ? 'Switch Christmas mode off' : 'Switch Christmas mode on';
    pillL.textContent = on ? 'Christmas on' : 'Christmas off';
    pillN.textContent = '\u2744 ' + caught;
  }

  function set(v) {
    on = !!v;
    write(KEY, on ? '1' : '0');
    document.documentElement.classList.toggle('xm-off', !on);
    paint();
  }

  function hintOnce() {
    if (!on || read(HINT_KEY)) return;
    write(HINT_KEY, '1');
    var h = document.createElement('div');
    h.className = 'xm-hint';
    h.setAttribute('role', 'status');
    h.textContent = 'Merry Christmas! Click anywhere and the allay gathers snowballs.';
    document.body.appendChild(h);
    setTimeout(function () { h.classList.add('out'); }, 6000);
    setTimeout(function () { h.remove(); }, 7000);
  }

  function init() {
    document.documentElement.classList.toggle('xm-off', !on);

    // snow drifts on every section heading (class only; the look is in xmas.css)
    document.querySelectorAll('section h2').forEach(function (h) { h.classList.add('xm-cap'); });

    // the tree beside the hero
    var hello = document.getElementById('hello');
    if (hello) {
      var tree = document.createElement('canvas');
      tree.className = 'xm-tree'; tree.width = 16; tree.height = 22;
      tree.setAttribute('aria-hidden', 'true');
      hello.appendChild(tree);
      var tg = tree.getContext('2d'), phase = 0;
      drawTree(tg, phase);
      if (!reduce) setInterval(function () { phase++; drawTree(tg, phase); }, 450);
    }

    if (!reduce) {                               // reduced motion: no falling snow or sleigh
      cv = document.createElement('canvas');
      cv.className = 'xm-snow';
      cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      cx = cv.getContext('2d');
      sizeCanvas();
      window.addEventListener('resize', sizeCanvas);
      nextSleigh = performance.now() + 9000;
      requestAnimationFrame(frame);
    }

    pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'xm-toggle';
    pill.innerHTML = '<span class="xm-dot" aria-hidden="true"></span><span class="xm-lbl"></span><span class="xm-n"></span>';
    pillL = pill.querySelector('.xm-lbl');
    pillN = pill.querySelector('.xm-n');
    pill.addEventListener('click', function () { set(!on); });
    document.body.appendChild(pill);
    paint();
    hintOnce();
  }

  /* public hooks used by index.html (all guarded there) */
  window.XMAS = {
    get on() { return on; },
    ball: BALL,
    hat: hat,
    bind: function (list) { orbList = list; },
    caught: caughtHook,
    set: set,
    sleigh: function () { if (cx) startSleigh(performance.now()); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
