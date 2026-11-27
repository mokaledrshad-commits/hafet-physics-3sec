(function () {
var NS = 'http://www.w3.org/2000/svg';
var C = { bg: '#0b1020', gold: '#f4c65a', green: '#1faf5f', blue: '#5aa9ff', red: '#ff6b6b', text: '#e8ecf6', mut: '#8e98b3' };
function T(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.s || 18) + '" fill="' + (o.c || C.text) + '" text-anchor="' + (o.a || 'middle') + '" font-weight="' + (o.w || 700) + '" opacity="' + (o.o == null ? 1 : o.o) + '"' + (o.ltr ? ' direction="ltr" style="unicode-bidi:isolate"' : '') + '>' + s + '</text>'; }
function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function loopPt(x0, y0, w, h, u) { u = ((u % 1) + 1) % 1; var p = 2 * (w + h), d = u * p;
  if (d < w) return [x0 + d, y0]; d -= w; if (d < h) return [x0 + w, y0 + d]; d -= h; if (d < w) return [x0 + w - d, y0 + h]; d -= w; return [x0, y0 + h - d]; }
function dots(x0, y0, w, h, n, t, speed, color, r) { var s = ''; for (var i = 0; i < n; i++) { var p = loopPt(x0, y0, w, h, i / n + t * speed); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (r || 4) + '" fill="' + color + '"/>'; } return s; }
function battery(x, y, label) { return '<g><rect x="' + (x - 14) + '" y="' + (y - 30) + '" width="28" height="60" rx="4" fill="#1a2240" stroke="' + C.gold + '" stroke-width="2"/><rect x="' + (x - 6) + '" y="' + (y - 36) + '" width="12" height="7" fill="' + C.gold + '"/>' + T(x, y + 6, '+', { c: C.gold, s: 22 }) + (label ? T(x - 34, y + 6, label, { s: 15, c: C.gold, ltr: 1 }) : '') + '</g>'; }
function resistor(x, y, w, label, col) { var pts = [], n = 6, a = 9; for (var i = 0; i <= n; i++) pts.push((x + w * i / n).toFixed(1) + ',' + (y + (i === 0 || i === n ? 0 : (i % 2 ? -a : a)))); return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + (col || C.red) + '" stroke-width="3.5" stroke-linejoin="round"/>' + (label ? T(x + w / 2, y - 22, label, { s: 15, c: col || C.red, ltr: 1 }) : ''); }


function fmt(x) { x = Math.max(0, x | 0); return (x / 60 | 0) + ":" + ("0" + (x % 60)).slice(-2); }
function sceneOf(BOUNDS, SC, t) { for (var i = SC.length - 1; i >= 0; i--) if (t >= BOUNDS[i]) return i; return 0; }
window.PXVID = function (root, cfg) { var src = cfg.src, BOUNDS = [0], NAMES = cfg.scenes.map(function (s) { return s.n; }), CAPS = cfg.scenes.map(function (s) { return s.lines; }), SC = [];
  var wt = cfg.scenes.map(function (s) { return s.lines.join(" ").length + 40; }), tot = wt.reduce(function (x, y) { return x + y; }, 0), acc = 0; wt.forEach(function (w) { acc += w; BOUNDS.push(cfg.dur * acc / tot); });
  cfg.scenes.forEach(function (s) { SC.push(function (t, g) { var o = "", span = 1; o += T(320, 44, s.n, { c: C.gold, s: 24 }); if (s.big) o += "<rect x=\"60\" y=\"70\" width=\"520\" height=\"64\" rx=\"14\" fill=\"#141c36\" stroke=\"#f4c65a\" stroke-width=\"2\"/>" + T(320, 114, s.big, { c: C.text, s: 28 }); var k = s.lines.length, y0 = s.big ? 168 : 100; s.lines.forEach(function (ln, i) { var op = ease((t - i * 2.2) / 0.8); if (op > 0) o += "<g opacity=\"" + op.toFixed(2) + "\">" + T(320, y0 + i * 40, ln, { c: i === 0 ? C.blue : C.text, s: 19 }) + "</g>"; }); return o; }); });
  var dur = cfg.dur;
  root.innerHTML = '<div class="vid"><div class="vhd">🎬 ' + (cfg.title || '') + '</div><div class="vstage"><svg viewBox="0 0 640 360" xmlns="' + NS + '" font-family="Cairo,sans-serif"></svg><div class="vcap"></div><button class="vbig" type="button" aria-label="تشغيل">▶</button></div><div class="vbar"><button class="vpp" type="button">▶</button><input class="vrng" type="range" min="0" max="1000" value="0"><span class="vtm">0:00</span></div><div class="vchips"></div><audio preload="metadata" src="' + src + '"></audio></div>';
  var svg = root.querySelector('svg'), cap = root.querySelector('.vcap'), au = root.querySelector('audio'), rng = root.querySelector('.vrng'), tm = root.querySelector('.vtm'), pp = root.querySelector('.vpp'), big = root.querySelector('.vbig'), chips = root.querySelector('.vchips');
  var raf = 0;
  NAMES.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'vchip'; b.textContent = (i + 1) + '. ' + n; b.onclick = function () { au.currentTime = BOUNDS[i] + 0.01; draw(); if (au.paused) play(); }; chips.appendChild(b); });
  function draw() {
    var t = au.currentTime || 0, k = sceneOf(BOUNDS, SC, t), lt = t - BOUNDS[k], span = BOUNDS[k + 1] - BOUNDS[k];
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