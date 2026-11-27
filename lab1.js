/* interactive teaching blocks: steps, ohm game, flashcards, mistakes */
(function () {
var C = { gold: '#f4c65a', green: '#1faf5f', blue: '#5aa9ff', red: '#ff6b6b', text: '#e8ecf6', mut: '#8e98b3' };
function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstChild; }
function T(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.s || 16) + '" fill="' + (o.c || C.text) + '" text-anchor="middle" font-weight="700" opacity="' + (o.o == null ? 1 : o.o) + '" direction="ltr" style="unicode-bidi:isolate">' + s + '</text>'; }
var LAB = window.PXLAB = {};

/* ---------- 1) step-by-step animated worked example (parallel resistors) ---------- */
LAB.steps = function (root) {
  var STEPS = [
   { h: 'المسألة', t: 'بطارية 12 V موصلة بمقاومتين: 6 Ω و 3 Ω. احسب التيار الكلي.', hl: 0 },
   { h: 'الخطوة 1: نحدد التوصيل', t: 'طرفي المقاومتين متوصلين على نفس النقطتين، يعني ده توازي. فرق الجهد على كل فرع = 12 V.', hl: 1 },
   { h: 'الخطوة 2: المقاومة المكافئة', t: '1/R′ = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2 ← R′ = 2 Ω (أصغر من أصغر مقاومة ✓)', hl: 2 },
   { h: 'الخطوة 3: التيار الكلي', t: 'I = V ÷ R′ = 12 ÷ 2 = 6 A', hl: 3 },
   { h: 'الخطوة 4: نتأكد', t: 'I₁ = 12 ÷ 6 = 2 A ، I₂ = 12 ÷ 3 = 4 A ← 2 + 4 = 6 A ✓ (الكلي = مجموع الفروع)', hl: 4 }
  ];
  var k = 0, raf = 0, t0 = performance.now();
  root.innerHTML = '<div class="lab"><div class="lhd">🧩 مثال محلول خطوة بخطوة</div><svg viewBox="0 0 640 250" font-family="Cairo,sans-serif"></svg><div class="lst"></div><div class="lnav"><button class="btn sm btn-ghost" data-a="p">السابق</button><span class="lcnt"></span><button class="btn sm btn-gold" data-a="n">التالي</button></div></div>';
  var svg = root.querySelector('svg'), st = root.querySelector('.lst'), cnt = root.querySelector('.lcnt');
  function vzig(x, y0, y1, col) { var p = [], n = 6, L = y1 - y0; for (var i = 0; i <= n; i++) p.push((x + (i === 0 || i === n ? 0 : (i % 2 ? -9 : 9))) + ',' + (y0 + L * i / n)); return '<polyline points="' + p.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="3.5" stroke-linejoin="round"/>'; }
  function draw() {
    var g = (performance.now() - t0) / 1000, h = STEPS[k].hl, s = '', W = '#3a4670';
    s += '<rect width="640" height="250" fill="#0b1020"/>';
    s += '<path d="M120 40 H480 M120 210 H480 M120 40 V105 M120 155 V210 M300 40 V80 M300 170 V210 M440 40 V80 M440 170 V210 M480 40 V210" stroke="' + (h >= 1 ? '#5a6fa8' : W) + '" stroke-width="3" fill="none"/>';
    s += '<rect x="106" y="105" width="28" height="50" rx="4" fill="#1a2240" stroke="' + C.gold + '" stroke-width="2"/>' + T(120, 136, '+', { c: C.gold, s: 20 }) + T(66, 135, '12 V', { c: C.gold, s: 16 });
    s += vzig(300, 80, 170, h >= 1 ? C.red : '#8a5a5a') + vzig(440, 80, 170, h >= 1 ? C.green : '#5a8a6a');
    s += T(300, 30, 'R₁ = 6 Ω', { c: C.red, s: 14 }) + T(440, 30, 'R₂ = 3 Ω', { c: C.green, s: 14 });
    if (h >= 1) {
      for (var i = 0; i < 6; i++) { var u = (i / 6 + g * 0.1) % 1, d = u * 120, y = 40 + d * (170 / 120) ; if (d < 0) d = 0; s += '<circle cx="' + (120 + u * 360).toFixed(1) + '" cy="40" r="3.4" fill="' + C.gold + '"/>'; }
      for (var j = 0; j < 4; j++) { var v = (j / 4 + g * 0.2) % 1; s += '<circle cx="300" cy="' + (40 + v * 170).toFixed(1) + '" r="3.2" fill="' + C.red + '"/>'; }
      for (var q = 0; q < 6; q++) { var w = (q / 6 + g * 0.4) % 1; s += '<circle cx="440" cy="' + (40 + w * 170).toFixed(1) + '" r="3.2" fill="' + C.green + '"/>'; }
    }
    if (h >= 2) s += T(560, 130, "R′ = 2 Ω", { c: C.gold, s: 18 });
    if (h >= 3) s += T(190, 26, 'I = 6 A', { c: C.gold, s: 20 });
    if (h >= 4) s += T(370, 130, 'I₁ = 2 A', { c: C.red, s: 14 }).replace('x="370"', 'x="345"') + T(500, 130, 'I₂ = 4 A', { c: C.green, s: 14 }).replace('x="500"', 'x="498"');
    svg.innerHTML = s;
    st.innerHTML = '<b>' + STEPS[k].h + '</b><br>' + STEPS[k].t;
    cnt.textContent = (k + 1) + ' / ' + STEPS.length;
    raf = requestAnimationFrame(draw);
  }
  root.querySelector('[data-a=p]').onclick = function () { k = Math.max(0, k - 1); };
  root.querySelector('[data-a=n]').onclick = function () { k = Math.min(STEPS.length - 1, k + 1); };
  draw();
  var obs = new MutationObserver(function () { if (!document.body.contains(root)) { cancelAnimationFrame(raf); obs.disconnect(); } });
  obs.observe(document.body, { childList: true, subtree: true });
};

/* ---------- 2) Ohm's law game ---------- */
LAB.ohm = function (root) {
  var TARGETS = [2, 3, 4, 6, 1.5, 2.5], VALS = [1, 2, 3, 4, 6, 8, 12], round = 0, score = 0, V = 6, R = 3, target;
  function newTarget() { target = TARGETS[Math.floor(Math.random() * TARGETS.length)]; }
  newTarget();
  root.innerHTML = '<div class="lab"><div class="lhd">🎮 تحدّي قانون أوم: اضبط الدائرة</div><div class="lgoal"></div><svg viewBox="0 0 640 170" font-family="Cairo,sans-serif"></svg><div class="lctl"><label>فرق الجهد V = <b class="vv"></b> فولت</label><input class="fld vs" type="range" min="1" max="24" step="1"></div><div class="lctl"><label>المقاومة R</label><div class="rs"></div></div><div class="lfb"></div><div class="lnav"><button class="btn sm btn-gold ck">تأكد</button><span class="lsc"></span></div></div>';
  var svg = root.querySelector('svg'), vs = root.querySelector('.vs'), rs = root.querySelector('.rs'), fb = root.querySelector('.lfb'), goal = root.querySelector('.lgoal'), sc = root.querySelector('.lsc');
  vs.value = V;
  VALS.forEach(function (v) { var b = el('<button type="button" class="chip">' + v + ' Ω</button>'); b.onclick = function () { R = v; render(); }; rs.appendChild(b); });
  function bulb(I) { var b = Math.min(1, I / 8); return '<circle cx="480" cy="85" r="34" fill="rgba(244,198,90,' + (0.1 + 0.8 * b).toFixed(2) + ')" stroke="' + C.gold + '" stroke-width="3"/>' + (b > 0.05 ? '<circle cx="480" cy="85" r="' + (40 + 14 * b) + '" fill="rgba(244,198,90,' + (0.12 * b).toFixed(2) + ')"/>' : ''); }
  function render() {
    var I = V / R; root.querySelector('.vv').textContent = V; vs.value = V;
    [].forEach.call(rs.children, function (c, i) { c.style.background = VALS[i] === R ? 'var(--gold)' : ''; c.style.color = VALS[i] === R ? '#201600' : ''; });
    goal.innerHTML = '🎯 المطلوب: اضبط V و R علشان <b>التيار = ' + target + ' A</b> <small style="color:var(--muted)">(الجولة ' + (round + 1) + ' من 4)</small>';
    var s = '<rect width="640" height="170" fill="#0b1020"/><rect x="120" y="40" width="360" height="90" rx="10" fill="none" stroke="#3a4670" stroke-width="3"/>' + bulb(I);
    s += T(120, 92, V + ' V', { c: C.gold, s: 20 }) + T(300, 36, 'R = ' + R + ' Ω', { c: C.red, s: 17 }) + T(300, 158, 'I = V ÷ R = ' + V + ' ÷ ' + R + ' = ' + (Math.round(I * 100) / 100) + ' A', { c: C.text, s: 17 });
    svg.innerHTML = s;
    sc.textContent = 'النقاط: ' + score;
  }
  root.querySelector('.ck').onclick = function () {
    var I = V / R, ok = Math.abs(I - target) < 1e-6;
    if (ok) { score++; fb.innerHTML = '<span style="color:var(--green)">✅ صح! I = ' + V + ' ÷ ' + R + ' = ' + target + ' A</span>'; } else fb.innerHTML = '<span style="color:var(--red)">❌ التيار طلع ' + (Math.round(I * 100) / 100) + ' A. افتكر: I = V ÷ R. زوّد V أو قلّل R لو عايز تيار أكبر.</span>';
    if (ok || true) { round++; if (round >= 4) { fb.innerHTML += '<br><b>خلصت التحدي: ' + score + ' من 4</b>'; round = 0; score = 0; } if (ok) newTarget(); }
    render();
  };
  render();
};

/* ---------- 3) flashcards ---------- */
LAB.cards = function (root, b) {
  var cards = b.cards, i = 0, known = {}, flip = false;
  root.innerHTML = '<div class="lab"><div class="lhd">🃏 كروت المراجعة السريعة</div><div class="fc"></div><div class="lnav"><button class="btn sm btn-ghost" data-a="u">مش عارفها</button><span class="lcnt"></span><button class="btn sm btn-primary" data-a="k">عرفتها ✓</button></div></div>';
  var fc = root.querySelector('.fc'), cnt = root.querySelector('.lcnt');
  function render() {
    if (Object.keys(known).length === cards.length) { fc.innerHTML = '<div class="fcard"><b>🔥 خلصت كل الكروت!</b></div>'; cnt.textContent = ''; return; }
    var c = cards[i]; fc.innerHTML = '<div class="fcard' + (flip ? ' back' : '') + '">' + (flip ? c.b : '<b>' + c.f + '</b><small>اضغط علشان تشوف الإجابة</small>') + '</div>';
    fc.firstChild.onclick = function () { flip = !flip; render(); };
    cnt.textContent = 'عرفت ' + Object.keys(known).length + ' من ' + cards.length;
  }
  function next() { flip = false; for (var n = 1; n <= cards.length; n++) { var j = (i + n) % cards.length; if (!known[j]) { i = j; break; } } render(); }
  root.querySelector('[data-a=k]').onclick = function () { known[i] = 1; next(); };
  root.querySelector('[data-a=u]').onclick = function () { next(); };
  render();
};

/* ---------- 4) common mistakes ---------- */
LAB.mistakes = function (root, b) {
  var h = '<div class="lab"><div class="lhd">⚠️ أغلاط شائعة (اضغط على الغلطة)</div>';
  b.items.forEach(function (m, i) { h += '<div class="mk" data-i="' + i + '"><div class="mw">❌ ' + m.w + '</div><div class="mr">✅ ' + m.r + '</div></div>'; });
  root.innerHTML = h + '</div>';
  [].forEach.call(root.querySelectorAll('.mk'), function (n) { n.onclick = function () { n.classList.toggle('open'); }; });
};
})();
