/* Lesson 1 animated explainer: audio is the master clock, scenes are drawn as SVG per frame */
(function () {
var BOUNDS = [0, 13, 33, 42.6, 54, 68.5, 76.7, 84.3];
var NAMES = ['الفكرة', 'التيار', 'الجهد', 'المقاومة', 'قانون أوم', 'مثال', 'ختام'];
var CAPS = [
 ['تخيّل إن الدائرة الكهربية دي ماسورة مياه.', 'البطارية هي الطلمبة، والشحنات هي المياه اللي بتجري جواها.', 'تعالى نفهم الفيزياء بالصورة، مش بالحفظ.'],
 ['أول حاجة: شدة التيار.', 'كمية الشحنة اللي بتعدّي في أي نقطة في الثانية الواحدة.', 'I = Q ÷ t ، ووحدتها الأمبير.', 'عدد الإلكترونات: Q = n × e', 'e = 1.6 × 10⁻¹⁹ كولوم'],
 ['تاني حاجة: فرق الجهد.', 'الشغل اللي بيتبذل لنقل شحنة 1 كولوم بين نقطتين.', 'بيتقاس بالفولت، وهو زي قوة دفع الطلمبة.'],
 ['تالت حاجة: المقاومة.', 'بتعارض مرور التيار، زي ضيق الماسورة.', 'بتزيد مع طول السلك وبتقل مع سُمكه.', 'وبتتأثر بنوع المادة ودرجة الحرارة. ووحدتها الأوم.'],
 ['قانون أوم:', 'فرق الجهد = التيار × المقاومة ، V = I × R', 'ثبّت المقاومة وزوّد الجهد: التيار بيزيد بنفس النسبة.', 'والرسم بينهم خط مستقيم.'],
 ['مثال: بطارية 12 فولت ومقاومة 4 أوم.', 'I = V ÷ R = 12 ÷ 4', 'يعني التيار = 3 أمبير. بسيطة كده!'],
 ['جرّب بنفسك في المحاكاة اللي تحت،', 'وحل أسئلة الدرس.', 'وكمّل لباقي الباب!']
];
var NS = 'http://www.w3.org/2000/svg';
var C = { bg: '#0b1020', gold: '#f4c65a', green: '#1faf5f', blue: '#5aa9ff', red: '#ff6b6b', text: '#e8ecf6', mut: '#8e98b3' };
function T(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.s || 18) + '" fill="' + (o.c || C.text) + '" text-anchor="' + (o.a || 'middle') + '" font-weight="' + (o.w || 700) + '" opacity="' + (o.o == null ? 1 : o.o) + '"' + (o.ltr ? ' direction="ltr" style="unicode-bidi:isolate"' : '') + '>' + s + '</text>'; }
function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function loopPt(x0, y0, w, h, u) { u = ((u % 1) + 1) % 1; var p = 2 * (w + h), d = u * p;
  if (d < w) return [x0 + d, y0]; d -= w; if (d < h) return [x0 + w, y0 + d]; d -= h; if (d < w) return [x0 + w - d, y0 + h]; d -= w; return [x0, y0 + h - d]; }
function dots(x0, y0, w, h, n, t, speed, color, r) { var s = ''; for (var i = 0; i < n; i++) { var p = loopPt(x0, y0, w, h, i / n + t * speed); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (r || 4) + '" fill="' + color + '"/>'; } return s; }
function battery(x, y, label) { return '<g><rect x="' + (x - 14) + '" y="' + (y - 30) + '" width="28" height="60" rx="4" fill="#1a2240" stroke="' + C.gold + '" stroke-width="2"/><rect x="' + (x - 6) + '" y="' + (y - 36) + '" width="12" height="7" fill="' + C.gold + '"/>' + T(x, y + 6, '+', { c: C.gold, s: 22 }) + (label ? T(x - 34, y + 6, label, { s: 15, c: C.gold, ltr: 1 }) : '') + '</g>'; }
function resistor(x, y, w, label, col) { var pts = [], n = 6, a = 9; for (var i = 0; i <= n; i++) pts.push((x + w * i / n).toFixed(1) + ',' + (y + (i === 0 || i === n ? 0 : (i % 2 ? -a : a)))); return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + (col || C.red) + '" stroke-width="3.5" stroke-linejoin="round"/>' + (label ? T(x + w / 2, y - 22, label, { s: 15, c: col || C.red, ltr: 1 }) : ''); }

var SC = [
 function (t, g) { /* scene 1: analogy */
  var s = '', a = ease(t / 1.2);
  s += T(160, 36, 'دائرة كهربية', { c: C.gold, s: 17 }) + T(480, 36, 'ماسورة مياه', { c: C.blue, s: 17 });
  s += '<rect x="70" y="70" width="180" height="150" rx="10" fill="none" stroke="#3a4670" stroke-width="3"/>' + battery(70, 145, '') + resistor(130, 70, 70, '', C.red);
  s += dots(70, 70, 180, 150, 14, g, 0.06, C.gold, 4.2);
  s += '<rect x="390" y="70" width="180" height="150" rx="10" fill="none" stroke="#3a6ea8" stroke-width="12" opacity=".55"/>';
  s += dots(390, 70, 180, 150, 18, g, 0.06, C.blue, 3.6);
  s += '<circle cx="390" cy="145" r="22" fill="#14325a" stroke="' + C.blue + '" stroke-width="3"/>' + T(390, 150, 'طلمبة', { s: 12, c: C.blue });
  s += '<rect x="470" y="62" width="40" height="16" fill="#0b1020" stroke="' + C.blue + '" stroke-width="2"/>';
  var items = [['البطارية = الطلمبة', C.gold], ['الشحنات = المياه', C.text], ['السلك = الماسورة', C.mut]];
  items.forEach(function (it, i) { var o = ease((t - 3 - i * 2.4) / 0.8); s += T(320, 262 + i * 26, it[0], { c: it[1], s: 17, o: o }); });
  return s; },
 function (t, g) { /* scene 2: current */
  var s = '', y = 130;
  s += '<rect x="30" y="' + (y - 28) + '" width="580" height="56" rx="28" fill="#141c36" stroke="#3a4670" stroke-width="2"/>';
  s += '<line x1="320" y1="' + (y - 44) + '" x2="320" y2="' + (y + 44) + '" stroke="' + C.gold + '" stroke-width="2.5" stroke-dasharray="5 4"/>';
  var cnt = 0;
  for (var i = 0; i < 12; i++) { var u = ((i / 12 + g * 0.07) % 1); var x = 50 + u * 540; s += '<circle cx="' + x.toFixed(1) + '" cy="' + (y + (i % 3 - 1) * 14) + '" r="5.5" fill="' + C.gold + '"/><text x="' + x.toFixed(1) + '" y="' + (y + (i % 3 - 1) * 14 + 3.5) + '" font-size="9" fill="#201600" text-anchor="middle" font-weight="900">−</text>'; }
  s += T(320, y - 56, 'مقطع السلك', { s: 13, c: C.gold });
  s += T(320, 62, 'شدة التيار', { s: 20, c: C.gold });
  var q = Math.floor(t * 3); s += T(480, y + 82, 'Q عدّت = ' + q + ' وحدة', { s: 14, c: C.mut });
  if (t > 4) s += T(320, 232, 'I = Q ÷ t', { s: 40, c: C.text, o: ease((t - 4) / 0.8), ltr: 1 });
  if (t > 7) s += T(320, 262, 'الوحدة: أمبير (A)', { s: 16, c: C.green, o: ease((t - 7) / 0.8) });
  if (t > 11.5) s += T(320, 300, 'Q = n × e   ،   e = 1.6×10⁻¹⁹ C', { s: 21, c: C.blue, o: ease((t - 11.5) / 0.8), ltr: 1 });
  return s; },
 function (t, g) { /* scene 3: voltage */
  var s = '';
  s += '<rect x="170" y="70" width="300" height="140" rx="10" fill="none" stroke="#3a4670" stroke-width="3"/>' + battery(170, 140, '') + resistor(300, 70, 90, '', C.red);
  s += dots(170, 70, 300, 140, 16, g, 0.07, C.gold, 4.2);
  var push = 8 * Math.sin(g * 6);
  s += '<g transform="translate(' + (130 + push) + ',140)"><path d="M0,0 l-26,-14 v28 z" fill="' + C.blue + '" opacity=".9"/></g>' + T(78, 146, 'دفعة', { s: 14, c: C.blue });
  s += T(320, 40, 'فرق الجهد  V', { s: 22, c: C.gold });
  if (t > 2.5) s += T(320, 252, 'V = W ÷ Q', { s: 38, o: ease((t - 2.5) / 0.8), ltr: 1 });
  if (t > 5.5) s += T(320, 286, 'الوحدة: فولت (V)  =  جول ÷ كولوم', { s: 16, c: C.green, o: ease((t - 5.5) / 0.8) });
  return s; },
 function (t, g) { /* scene 4: resistance */
  var s = '', long = 0.5 + 0.5 * ease(t / 2) ;
  s += T(320, 34, 'المقاومة  R', { s: 22, c: C.gold });
  /* thin long vs thick short */
  s += '<rect x="40" y="82" width="420" height="14" rx="7" fill="#2a1d1d" stroke="' + C.red + '" stroke-width="2"/>' + T(250, 70, 'سلك طويل ورفيع: مقاومة أكبر', { s: 14, c: C.red });
  for (var i = 0; i < 9; i++) { var u = ((i / 9 + g * 0.035) % 1); s += '<circle cx="' + (45 + u * 410).toFixed(1) + '" cy="89" r="3.2" fill="' + C.gold + '"/>'; }
  s += '<rect x="40" y="150" width="200" height="40" rx="10" fill="#14281d" stroke="' + C.green + '" stroke-width="2"/>' + T(140, 140, 'سلك قصير وتخين: مقاومة أقل', { s: 14, c: C.green });
  for (var j = 0; j < 12; j++) { var v = ((j / 12 + g * 0.12) % 1); s += '<circle cx="' + (46 + v * 188).toFixed(1) + '" cy="' + (158 + (j % 3) * 12) + '" r="3.6" fill="' + C.gold + '"/>'; }
  var fac = [['الطول L', 'تزيد مع الطول'], ['المساحة A', 'تقل مع السُمك'], ['نوع المادة', 'مقاومة نوعية ρ'], ['درجة الحرارة', 'بتتغير بالحرارة']];
  fac.forEach(function (f, k) { var o = ease((t - 6 - k * 1.6) / 0.7), x = 520, y2 = 110 + k * 30; s += T(x, y2, f[0], { s: 15, c: C.gold, o: o, a: 'middle' }); });
  if (t > 4) s += T(250, 250, 'R = ρ · L ÷ A', { s: 34, o: ease((t - 4) / 0.8), ltr: 1 });
  if (t > 9) s += T(250, 286, 'الوحدة: أوم (Ω)', { s: 16, c: C.green, o: ease((t - 9) / 0.8) });
  return s; },
 function (t, g) { /* scene 5: Ohm graph */
  var s = '', gx = 330, gy = 40, gw = 250, gh = 200;
  s += T(130, 60, 'قانون أوم', { s: 22, c: C.gold }) + T(130, 118, 'V = I × R', { s: 44, ltr: 1 });
  s += T(130, 160, 'لو R ثابتة', { s: 16, c: C.mut }) + T(130, 188, 'V تزيد ← I تزيد بنفس النسبة', { s: 14, c: C.green });
  s += '<line x1="' + gx + '" y1="' + (gy + gh) + '" x2="' + (gx + gw) + '" y2="' + (gy + gh) + '" stroke="#5a678f" stroke-width="2"/><line x1="' + gx + '" y1="' + gy + '" x2="' + gx + '" y2="' + (gy + gh) + '" stroke="#5a678f" stroke-width="2"/>';
  s += T(gx + gw / 2, gy + gh + 28, 'I', { s: 15, c: C.mut, ltr: 1 }) + T(gx - 14, gy + 20, 'V', { s: 15, c: C.mut, ltr: 1 });
  var p = ease(t / 7), ex = gx + gw * 0.9 * p, ey = gy + gh - gh * 0.85 * p;
  s += '<line x1="' + gx + '" y1="' + (gy + gh) + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" stroke="' + C.gold + '" stroke-width="4" stroke-linecap="round"/><circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="7" fill="' + C.gold + '"/>';
  if (t > 8) s += T(gx + gw / 2 + 20, gy + 60, 'الميل = R', { s: 16, c: C.green, o: ease((t - 8) / 0.8) });
  if (t > 9) s += T(130, 240, 'خط مستقيم ✓', { s: 18, c: C.green, o: ease((t - 9) / 0.8) });
  return s; },
 function (t, g) { /* scene 6: example */
  var s = '';
  s += '<rect x="90" y="60" width="240" height="140" rx="10" fill="none" stroke="#3a4670" stroke-width="3"/>' + battery(90, 130, '12 V') + resistor(170, 60, 80, '4 Ω', C.red);
  s += dots(90, 60, 240, 140, 14, g, 0.06 * 1.5, C.gold, 4.4);
  s += T(210, 232, 'I = ?', { s: 18, c: C.gold, ltr: 1 });
  var L = [['I = V ÷ R', 1], ['I = 12 ÷ 4', 3.5], ['I = 3 A', 6]];
  L.forEach(function (l, i) { var o = ease((t - l[1]) / 0.7); s += T(500, 100 + i * 52, l[0], { s: i === 2 ? 34 : 26, c: i === 2 ? C.green : C.text, o: o, ltr: 1 }); });
  return s; },
 function (t, g) { /* scene 7: outro */
  var s = '', o = ease(t / 0.8);
  s += T(320, 140, 'جرّب بنفسك!', { s: 40, c: C.gold, o: o });
  s += T(320, 190, '▼  المحاكاة وأسئلة الدرس تحت', { s: 20, c: C.text, o: ease((t - 1.2) / 0.8) });
  return s; }
];

function fmt(x) { x = Math.max(0, x | 0); return (x / 60 | 0) + ':' + ('0' + (x % 60)).slice(-2); }
function sceneOf(t) { for (var i = SC.length - 1; i >= 0; i--) if (t >= BOUNDS[i]) return i; return 0; }

window.PXVIDEO1 = function (root, src) {
  root.innerHTML = '<div class="vid"><div class="vhd">🎬 فيديو الشرح (دقيقة ونص)</div><div class="vstage"><svg viewBox="0 0 640 360" xmlns="' + NS + '" font-family="Cairo,sans-serif"></svg><div class="vcap"></div><button class="vbig" type="button" aria-label="تشغيل">▶</button></div><div class="vbar"><button class="vpp" type="button">▶</button><input class="vrng" type="range" min="0" max="1000" value="0"><span class="vtm">0:00</span></div><div class="vchips"></div><audio preload="metadata" src="' + src + '"></audio></div>';
  var svg = root.querySelector('svg'), cap = root.querySelector('.vcap'), au = root.querySelector('audio'), rng = root.querySelector('.vrng'), tm = root.querySelector('.vtm'), pp = root.querySelector('.vpp'), big = root.querySelector('.vbig'), chips = root.querySelector('.vchips');
  var raf = 0, dur = BOUNDS[BOUNDS.length - 1];
  NAMES.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'vchip'; b.textContent = (i + 1) + '. ' + n; b.onclick = function () { au.currentTime = BOUNDS[i] + 0.01; draw(); if (au.paused) play(); }; chips.appendChild(b); });
  function draw() {
    var t = au.currentTime || 0, k = sceneOf(t), lt = t - BOUNDS[k], span = BOUNDS[k + 1] - BOUNDS[k];
    svg.innerHTML = '<rect width="640" height="360" fill="' + C.bg + '"/>' + SC[k](lt, t);
    var lines = CAPS[k], idx = Math.min(lines.length - 1, Math.floor(lt / span * lines.length));
    cap.textContent = lines[idx];
    rng.value = Math.round(t / (au.duration || dur) * 1000); tm.textContent = fmt(t) + ' / ' + fmt(au.duration || dur);
    [].forEach.call(chips.children, function (c, i) { c.classList.toggle('on', i === k); });
  }
  function loop() { draw(); if (!au.paused && !au.ended) raf = requestAnimationFrame(loop); }
  function play() { au.play().then(function () { root.classList.add('playing'); pp.textContent = '❚❚'; loop(); }).catch(function () { cap.textContent = 'اضغط تشغيل تاني'; }); }
  function pause() { au.pause(); root.classList.remove('playing'); pp.textContent = '▶'; cancelAnimationFrame(raf); draw(); }
  function toggle() { au.paused ? play() : pause(); }
  pp.onclick = toggle; big.onclick = toggle; svg.onclick = toggle;
  au.onended = function () { root.classList.remove('playing'); pp.textContent = '▶'; draw(); };
  rng.oninput = function () { au.currentTime = rng.value / 1000 * (au.duration || dur); draw(); };
  au.onloadedmetadata = draw;
  draw();
};
})();
