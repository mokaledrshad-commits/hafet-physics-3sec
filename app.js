/* منصة فيزياء الثانوية العامة - حافة الفضول */
(function () {
'use strict';
var CFG = window.PX_CFG;
var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } });
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
var ar = function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };

/* ---------- helpers for simulations ---------- */
var PX = window.PX = {
  loop: function (root, fn) {
    var last = performance.now();
    function f(t) { if (!document.body.contains(root)) return; var dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt); requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
};

/* ---------- levels ---------- */
var LEVELS = [[0, 'مبتدئ'], [60, 'مستكشف'], [150, 'متمكن'], [280, 'محترف'], [450, 'خبير'], [650, 'أسطورة الفيزياء']];
function levelOf(xp) { var i = 0; for (var k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k][0]) i = k; var next = LEVELS[i + 1]; return { n: i + 1, name: LEVELS[i][1], base: LEVELS[i][0], next: next ? next[0] : null }; }

/* ---------- state ---------- */
var S = { user: null, profile: null, unlocks: {}, progress: {}, content: {}, admin: false };
var listeners = [];
function onState(fn) { listeners.push(fn); }
function emit() { listeners.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
function totalXP() { var x = 0; Object.keys(S.progress).forEach(function (k) { x += S.progress[k].xp || 0; }); return x; }

function localKey() { return 'px_progress_v1'; }
function loadLocal() { try { return JSON.parse(localStorage.getItem(localKey()) || '{}'); } catch (e) { return {}; } }
function saveLocal(p) { try { localStorage.setItem(localKey(), JSON.stringify(p)); } catch (e) {} }

async function refresh() {
  var r = await sb.auth.getSession();
  S.user = r.data.session ? r.data.session.user : null;
  S.profile = null; S.unlocks = {}; S.progress = {}; S.admin = false;
  if (S.user) {
    var p = await sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
    S.profile = p.data; S.admin = !!(p.data && p.data.is_admin);
    var u = await sb.from('unlocks').select('chapter').eq('user_id', S.user.id);
    (u.data || []).forEach(function (x) { S.unlocks[x.chapter] = true; });
    var g = await sb.from('progress').select('*').eq('user_id', S.user.id);
    (g.data || []).forEach(function (x) { S.progress[x.quiz_id] = x; });
    // sync local guest progress
    var loc = loadLocal(), ks = Object.keys(loc);
    for (var i = 0; i < ks.length; i++) { var q = loc[ks[i]]; if (!S.progress[q.quiz_id] || S.progress[q.quiz_id].best_score < q.best_score) { await saveProgressRemote(q); S.progress[q.quiz_id] = q; } }
    if (ks.length) saveLocal({});
  } else { S.progress = loadLocal(); }
  emit();
}
async function saveProgressRemote(q) {
  await sb.from('progress').upsert({ user_id: S.user.id, quiz_id: q.quiz_id, chapter: q.chapter, best_score: q.best_score, total: q.total, attempts: q.attempts, xp: q.xp, completed: q.completed, updated_at: new Date().toISOString() });
}
async function recordQuiz(quizId, chapter, score, total, isFinal) {
  var old = S.progress[quizId] || { attempts: 0, best_score: 0, xp: 0, completed: false };
  var best = Math.max(old.best_score, score);
  var pct = total ? best / total : 0;
  var xp = best * 10 + (pct >= 0.6 ? (isFinal ? 50 : 20) : 0);
  var q = { quiz_id: quizId, chapter: chapter, best_score: best, total: total, attempts: old.attempts + 1, xp: xp, completed: pct >= 0.6 };
  S.progress[quizId] = q;
  if (S.user) { try { await saveProgressRemote(q); } catch (e) { console.error(e); } } else { var l = loadLocal(); l[quizId] = q; saveLocal(l); }
  emit();
  return q;
}

/* ---------- auth UI ---------- */
function authModal(msg) {
  var m = el('<div class="modal" style="position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.7);display:grid;place-items:center;padding:16px"><div class="card" style="width:100%;max-width:420px;max-height:92vh;overflow:auto">' +
    '<div class="seg"><button id="tl" class="on">دخول</button><button id="ts">حساب جديد</button></div>' +
    (msg ? '<p class="note" style="margin:0 0 8px">' + esc(msg) + '</p>' : '') +
    '<div id="nf" style="display:none"><label>الاسم</label><input id="an" class="fld" placeholder="اسمك"><label>رقم موبايلك (اختياري، علشان نتواصل معاك)</label><input id="ap" class="fld" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"></div>' +
    '<label>الإيميل</label><input id="ae" class="fld" type="email" dir="ltr" placeholder="you@example.com">' +
    '<label>الباسورد (٦ حروف على الأقل)</label><input id="aw" class="fld" type="password" dir="ltr">' +
    '<div class="err" id="ar"></div><button class="btn btn-gold" id="ago">دخول</button><button class="btn btn-ghost" id="acl">إلغاء</button></div></div>');
  var signup = false;
  function setMode(s) { signup = s; $('#tl', m).className = s ? '' : 'on'; $('#ts', m).className = s ? 'on' : ''; $('#nf', m).style.display = s ? 'block' : 'none'; $('#ago', m).textContent = s ? 'إنشاء الحساب' : 'دخول'; }
  $('#tl', m).onclick = function () { setMode(false); }; $('#ts', m).onclick = function () { setMode(true); };
  $('#acl', m).onclick = function () { m.remove(); };
  $('#ago', m).onclick = async function () {
    var em = $('#ae', m).value.trim(), pw = $('#aw', m).value, er = $('#ar', m); er.textContent = '';
    if (!em || pw.length < 6) { er.textContent = 'اكتب إيميل صحيح وباسورد ٦ حروف على الأقل'; return; }
    var b = this; b.disabled = true;
    try {
      var res;
      if (signup) res = await sb.auth.signUp({ email: em, password: pw, options: { data: { name: $('#an', m).value.trim(), phone: $('#ap', m).value.trim() } } });
      else res = await sb.auth.signInWithPassword({ email: em, password: pw });
      if (res.error) { er.textContent = res.error.message.indexOf('Invalid login') >= 0 ? 'الإيميل أو الباسورد غلط' : (res.error.message.indexOf('already') >= 0 ? 'الإيميل ده متسجل قبل كده، جرّب تدخل' : 'حصل خطأ: ' + res.error.message); b.disabled = false; return; }
      if (signup && !res.data.session) { er.textContent = 'تم إنشاء الحساب. ادخل بالإيميل والباسورد.'; setMode(false); b.disabled = false; return; }
      m.remove(); await refresh();
    } catch (e) { er.textContent = 'مشكلة في الاتصال، جرّب تاني'; b.disabled = false; }
  };
  document.body.appendChild(m); setMode(false);
  return m;
}
function renderTopUser(box) {
  function draw() {
    var h;
    if (S.user) {
      var xp = totalXP(), L = levelOf(xp), pct = L.next ? Math.round((xp - L.base) / (L.next - L.base) * 100) : 100;
      h = '<div class="uchip"><span class="lv">مستوى ' + L.n + ' • ' + L.name + '</span><span class="xp">' + xp + ' نقطة</span><i style="width:' + pct + '%"></i></div>' +
        '<button class="btn sm btn-ghost" id="lo">خروج</button>' + (S.admin ? '<a class="btn sm btn-gold" href="admin.html">لوحة الإدارة</a>' : '');
    } else h = '<button class="btn sm btn-gold" id="li">دخول / حساب جديد</button>';
    h += '<button class="btn sm btn-primary" id="sub">اشترك • 30 جنيه</button>';
    box.innerHTML = h;
    var sb2 = $('#sub', box); if (sb2) sb2.onclick = function () { if (window.PX_OPEN_PAY) window.PX_OPEN_PAY(); else location.href = 'ch1.html#pay'; };
    var li = $('#li', box); if (li) li.onclick = function () { authModal(); };
    var lo = $('#lo', box); if (lo) lo.onclick = async function () { await sb.auth.signOut(); await refresh(); };
  }
  onState(draw); draw();
}

/* ---------- block rendering ---------- */
function shuffle(a, seed) { var r = a.map(function (x, i) { return { x: x, i: i }; }), s = seed || 7; r.sort(function (p, q) { s = (s * 9301 + 49297) % 233280; return (s / 233280) - 0.5; }); return r; }
function renderQuiz(b, chapter, lessonKey, done) {
  var root = el('<div class="quiz"><h3 style="margin-top:0">' + (b.final ? '🏆 اختبار نهاية الباب' : '📝 اختبر نفسك') + ' <small style="color:var(--muted);font-weight:500">(' + b.qs.length + ' سؤال)</small></h3><div class="qs"></div><div class="score" id="sc"></div><button class="btn btn-ghost" id="rs" style="display:none">حاول تاني</button></div>');
  var qs = $('.qs', root), answered = 0, correct = 0;
  function build() {
    qs.innerHTML = ''; answered = 0; correct = 0; $('#sc', root).textContent = ''; $('#rs', root).style.display = 'none';
    b.qs.forEach(function (q, qi) {
      var box = el('<div class="q"><div class="qt">' + (qi + 1) + ') ' + q.q + '</div></div>');
      var opts = shuffle(q.o, qi * 13 + Math.floor(Math.random() * 1000));
      var done1 = false;
      opts.forEach(function (o) {
        var btn = el('<button class="opt" type="button">' + o.x + '</button>');
        btn.onclick = function () {
          if (done1) return; done1 = true; answered++;
          var ok = o.i === q.a; if (ok) correct++;
          btn.className = 'opt ' + (ok ? 'ok' : 'bad');
          if (!ok) [].forEach.call(box.querySelectorAll('.opt'), function (x, idx) { if (opts[idx].i === q.a) x.className = 'opt ok'; });
          box.appendChild(el('<div class="expl">' + (ok ? '✅ صح. ' : '❌ مش دقيق. ') + q.e + '</div>'));
          if (answered === b.qs.length) finish();
        };
        box.appendChild(btn);
      });
      qs.appendChild(box);
    });
  }
  async function finish() {
    var rec = await recordQuiz(b.id, chapter, correct, b.qs.length, !!b.final);
    var pct = Math.round(correct / b.qs.length * 100);
    var msg = pct >= 90 ? 'ممتاز، أنت جامد! 🔥' : pct >= 60 ? 'كويس جدا، كمّل 👏' : 'محتاج مراجعة بسيطة للدرس وحاول تاني 💪';
    $('#sc', root).innerHTML = 'النتيجة: ' + correct + ' من ' + b.qs.length + ' (' + pct + '%)<br><small style="color:var(--muted);font-weight:500">' + msg + ' • أفضل نتيجة: ' + rec.best_score + ' • نقاطك من الاختبار: ' + rec.xp + (S.user ? '' : '<br>سجّل دخول علشان تقدمك يتحفظ.') + '</small>';
    $('#rs', root).style.display = 'block'; root.dispatchEvent(new CustomEvent('qdone')); if (done) done(rec);
  }
  $('#rs', root).onclick = function () { build(); root.scrollIntoView({ behavior: 'smooth' }); };
  build();
  return root;
}
function renderBlocks(blocks, sims, chapter, lessonKey, onQuizDone) {
  var wrap = document.createElement('div');
  blocks.forEach(function (b) {
    var n = null;
    switch (b.t) {
      case 'goal': n = el('<div class="block goal"><b>🎯 هتتعلم في الدرس ده:</b><ul>' + b.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul></div>'); break;
      case 'h': n = el('<h3>' + b.x + '</h3>'); break;
      case 'p': n = el('<p class="block">' + b.x + '</p>'); break;
      case 'def': n = el('<div class="block def">' + b.x + (b.src ? '<span class="src">' + b.src + '</span>' : '') + '</div>'); break;
      case 'formula': n = el('<div class="block formula">' + b.x + (b.n ? '<small>' + b.n + '</small>' : '') + '</div>'); break;
      case 'video': n = el('<div class="block vidwrap"></div>'); (function (nn, src) { setTimeout(function () { if (window.PXVIDEO1) window.PXVIDEO1(nn, src); }, 0); })(n, b.src); break;
      case 'vid2': n = el('<div class="block vidwrap"></div>'); (function (nn, bb) { setTimeout(function () { if (window.PXVID) window.PXVID(nn, window.PXVIDS[bb.id]); }, 0); })(n, b); break;
      case 'lab': n = el('<div class="block labwrap"></div>'); (function (nn, bb) { setTimeout(function () { if (window.PXLAB && PXLAB[bb.kind]) PXLAB[bb.kind](nn, bb); }, 0); })(n, b); break;
      case 'tip': n = el('<div class="block tip">💡 ' + b.x + '</div>'); break;
      case 'warn': n = el('<div class="block warn">⚠️ ' + b.x + '</div>'); break;
      case 'example': n = el('<div class="block example"><h4>' + b.title + '</h4>' + b.steps.map(function (s, i) { return '<div class="step">' + (i ? '' : '<b>') + s + (i ? '' : '</b>') + '</div>'; }).join('') + '<div class="ans">✔ الناتج: ' + b.ans + '</div></div>'); break;
      case 'table': n = el('<div class="block" style="overflow-x:auto"><table class="t"><tr>' + b.head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'); break;
      case 'recap': n = el('<div class="block recap"><b>📌 خلاصة الدرس:</b><ul>' + b.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul></div>'); break;
      case 'sim':
        n = el('<div class="block sim"></div>');
        (function (node, code) { setTimeout(function () { try { new Function('root', 'PX', code)(node, PX); } catch (e) { node.innerHTML = '<p class="err">تعذر تحميل المحاكاة</p>'; console.error(e); } }, 0); })(n, (sims || {})[b.js] || '');
        break;
      case 'quiz': n = renderQuiz(b, chapter, lessonKey, onQuizDone); n.classList.add('block'); break;
    }
    if (n) { if (b.t === 'quiz' && /^v\d+q$/.test(b.id)) n.setAttribute('data-gate', '1'); wrap.appendChild(n); }
  });
  (function () {
    var kids = [].slice.call(wrap.children), gates = [];
    kids.forEach(function (k, i) { if (k.getAttribute && k.getAttribute('data-gate')) gates.push(i); });
    gates.forEach(function (gi, gk) {
      var end = gk + 1 < gates.length ? gates[gk + 1] : kids.length - 1, grp = kids.slice(gi + 1, end + 1);
      if (!grp.length) return;
      var note = el('<div class="block gnote">🔒 خلّص أسئلة الفيديو ده عشان تفتح اللي بعده</div>');
      grp.forEach(function (g) { g.style.display = 'none'; });
      kids[gi].parentNode.insertBefore(note, kids[gi].nextSibling);
      kids[gi].addEventListener('qdone', function () { grp.forEach(function (g) { g.style.display = ''; }); note.style.display = 'none'; });
    });
  })();
  return wrap;
}
function textOf(blocks) {
  var out = [];
  blocks.forEach(function (b) {
    if (b.t === 'def' || b.t === 'p' || b.t === 'tip' || b.t === 'warn') out.push({ k: b.t, x: b.x.replace(/<[^>]+>/g, ' ') });
    if (b.t === 'formula') out.push({ k: 'formula', x: b.x.replace(/<br>/g, ' | ').replace(/<[^>]+>/g, '') + ' — ' + (b.n || '').replace(/<[^>]+>/g, '') });
    if (b.t === 'example') out.push({ k: 'example', x: b.title + ': ' + b.steps.join(' ← ').replace(/<[^>]+>/g, '') });
  });
  return out;
}

/* ---------- chapter page ---------- */
async function initChapter(chapterId, lessons) {
  var main = $('#lessonbox'), tabs = $('#tabs'), prog = $('#prog');
  var cur = 0;
  renderTopUser($('#topuser'));
  function lessonDone(l) { var q = S.progress[l.quizId]; return q && q.completed; }
  function drawTabs() {
    tabs.innerHTML = '';
    lessons.forEach(function (l, i) {
      var locked = !l.free && !S.unlocks[chapterId] && !S.admin;
      var b = el('<button class="tab' + (i === cur ? ' on' : '') + '">' + (lessonDone(l) ? '✅ ' : '') + (locked ? '<span class="lock">🔒</span> ' : '') + 'درس ' + (i + 1) + '</button>');
      b.onclick = function () { cur = i; show(); };
      tabs.appendChild(b);
    });
    var n = lessons.filter(lessonDone).length; $('i', prog).style.width = (n / lessons.length * 100) + '%';
    $('#pn').textContent = 'أنجزت ' + n + ' من ' + lessons.length + ' دروس';
  }
  async function loadPaid(l) {
    if (S.content[l.id]) return S.content[l.id];
    var r = await sb.from('lesson_content').select('payload').eq('id', l.id).maybeSingle();
    if (r.error || !r.data) return null;
    S.content[l.id] = r.data.payload; return r.data.payload;
  }
  function lockedView(l) {
    var v = el('<div class="card locked"><div style="font-size:42px">🔒</div><h3 style="margin:4px 0">' + l.title + '</h3><p class="note">الدرس ده جزء من الباب كامل (الدروس ٢ و٣ و٤ + اختبار نهاية الباب). الدرس الأول مجاني جرّبه الأول.</p>' +
      '<div class="price" style="margin:10px 0"><div class="box"><div class="num">' + CFG.price + ' جنيه</div><div class="lbl">الباب الأول كامل</div></div></div>' +
      '<div id="paybox"></div></div>');
    var pb = $('#paybox', v);
    function draw() {
      if (!S.user) { pb.innerHTML = '<p>سجّل حساب الأول علشان نقدر نفتحلك الباب بعد الدفع.</p><button class="btn btn-gold" id="lgn">سجّل دخول / حساب جديد</button>'; $('#lgn', pb).onclick = function () { authModal('سجّل علشان تقدر تفتح الباب وتتابع تقدمك'); }; return; }
      pb.innerHTML = '<ol class="steps" style="text-align:start"><li>حوّل <b>' + CFG.price + ' جنيه</b> فودافون كاش على الرقم:</li></ol>' +
        '<div class="number"><div><span class="lbl">فودافون كاش</span><span class="n">' + CFG.wallet + '</span></div><button class="copy" id="cp">انسخ الرقم</button></div>' +
        '<ol class="steps" start="2" style="text-align:start"><li>اضغط الزرار ده وابعت صورة الإيصال على واتساب (الإيميل بتاعك بيتبعت تلقائي في الرسالة):</li></ol>' +
        '<a class="btn btn-primary" id="wa" target="_blank" rel="noopener" href="' + waLink('حولت ' + CFG.price + ' جنيه ثمن الباب الأول فيزياء. الإيميل: ' + S.user.email) + '">حولت — ابعت الإيصال<small>بعد المراجعة بنفتحلك الباب على حسابك</small></a>' +
        '<button class="btn btn-ghost" id="rq">بعت الإيصال، سجّل طلبي</button><div class="err" id="re"></div>' +
        '<hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><p><b>عندك كود تفعيل؟</b></p><input class="fld" id="cd" dir="ltr" placeholder="XXXXX-XXXXX" style="text-align:center;letter-spacing:2px"><button class="btn btn-gold" id="rd">فعّل الكود</button><div class="err" id="rde"></div>';
      $('#cp', pb).onclick = function () { navigator.clipboard && navigator.clipboard.writeText(CFG.wallet); this.textContent = 'تم النسخ ✓'; };
      $('#rq', pb).onclick = async function () {
        var r = await sb.from('pay_requests').insert({ user_id: S.user.id, chapter: chapterId, note: 'طلب من الموقع' });
        $('#re', pb).style.color = r.error ? '' : 'var(--green)'; $('#re', pb).textContent = r.error ? 'حصل خطأ، جرّب تاني' : 'اتسجل طلبك ✓ هتتفتحلك الدروس بعد مراجعة الإيصال.';
      };
      $('#rd', pb).onclick = async function () {
        var c = $('#cd', pb).value; if (!c.trim()) return;
        var r = await sb.rpc('redeem_code', { p_code: c }); var e = $('#rde', pb);
        if (r.error) { e.textContent = 'حصل خطأ، جرّب تاني'; return; }
        if (r.data === 'invalid') e.textContent = 'الكود غلط، راجعه وجرب تاني'; else if (r.data === 'used') e.textContent = 'الكود ده اتستخدم قبل كده';
        else { e.style.color = 'var(--green)'; e.textContent = 'تم تفعيل الباب ✓'; await refresh(); show(); }
      };
    }
    draw(); return v;
  }
  window.PX_OPEN_PAY = function () {
    var l = lessons.filter(function (x) { return !x.free; })[0] || lessons[0];
    var m = el('<div style="position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.75);overflow:auto;padding:16px"><div style="max-width:460px;margin:0 auto"><button class="btn sm btn-ghost" id="pcl" style="margin-bottom:8px">إغلاق ✕</button></div></div>');
    m.firstChild.appendChild(lockedView(l)); document.body.appendChild(m);
    $('#pcl', m).onclick = function () { m.remove(); };
  };
  if (location.hash === '#pay') setTimeout(function () { window.PX_OPEN_PAY(); }, 1200);
  function waLink(t) { return 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(t); }
  async function show() {
    drawTabs(); main.innerHTML = '<p class="note" style="text-align:center">جاري التحميل...</p>';
    var l = lessons[cur], payload = null;
    var locked = !l.free && !S.unlocks[chapterId] && !S.admin;
    if (l.free) payload = { content: l.content, sims: l.sims, narration: l.narration };
    else if (!locked) { payload = await loadPaid(l); if (!payload) { main.innerHTML = '<div class="card"><p class="err">تعذر تحميل الدرس، جرّب تحديث الصفحة.</p></div>'; return; } }
    main.innerHTML = '';
    main.appendChild(el('<h2 style="margin-top:20px">' + l.title + '</h2>'));
    if (locked) { main.appendChild(lockedView(l)); window.PX_KB_UPDATE && window.PX_KB_UPDATE([]); }
    else {
      if (l.audio) main.appendChild(el('<div class="block card" style="padding:10px 14px"><b>🎧 اسمع شرح الدرس:</b><audio controls preload="none" style="width:100%;margin-top:6px" src="' + l.audio + '"></audio></div>'));
      main.appendChild(renderBlocks(payload.content, payload.sims || l.sims, chapterId, l.id, function () { drawTabs(); }));
      var nav = el('<div class="nav2"></div>');
      if (cur > 0) { var pb = el('<button class="btn btn-ghost">→ الدرس السابق</button>'); pb.onclick = function () { cur--; show(); window.scrollTo(0, 0); }; nav.appendChild(pb); }
      if (cur < lessons.length - 1) { var nb = el('<button class="btn btn-gold">الدرس التالي ←</button>'); nb.onclick = function () { cur++; show(); window.scrollTo(0, 0); }; nav.appendChild(nb); }
      main.appendChild(nav);
      window.PX_KB_UPDATE && window.PX_KB_UPDATE(textOf(payload.content));
    }
  }
  onState(function () { drawTabs(); });
  await refresh();
  show();
}

/* ---------- chat assistant ---------- */
function normAr(s) {
  return String(s).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/٫/g, '.').toLowerCase();
}
var KB = [
  { k: ['تيار', 'شده التيار', 'امبير', 'amper', 'ampere'], a: 'التيار الكهربي هو فيض من الشحنات الكهربية خلال موصل. شدة التيار I = Q ÷ t: كمية الكهربية المارة في مقطع من الموصل في ثانية واحدة. وحدتها الأمبير (كولوم/ثانية).' },
  { k: ['فرق الجهد', 'فولت', 'جهد'], a: 'فرق الجهد V = W ÷ Q: الشغل المبذول (بالجول) لنقل وحدة الشحنات من نقطة لأخرى. وحدته الفولت (جول/كولوم).' },
  { k: ['القوه الداففه', 'ق.د.ك', 'قدك', 'emf', 'القوه الدافعه'], a: 'القوة الدافعة الكهربية لمصدر (VB): الشغل الكلي اللازم لنقل وحدة الشحنات خلال الدائرة كلها (خارج وداخل المصدر). ولها نفس وحدة فرق الجهد (الفولت). وهي تساوي فرق الجهد بين قطبي المصدر لما مفيش تيار.' },
  { k: ['مقاومه نوعيه', 'مقاومة نوعية', 'rho', 'ρ'], a: 'المقاومة النوعية للمادة (ρe): مقاومة موصل طوله 1 متر ومساحة مقطعه 1 متر مربع عند ثبوت درجة الحرارة. بتعتمد على نوع المادة ودرجة الحرارة. وحدتها أوم·متر. التوصيلية σ = 1 ÷ ρe.' },
  { k: ['توصيليه', 'سيجما'], a: 'التوصيلية الكهربية σ هي مقلوب المقاومة النوعية (σ = 1 ÷ ρe)، وتعتمد على نوع المادة ودرجة الحرارة.' },
  { k: ['مقاومه', 'اوم'], a: 'المقاومة R هي ممانعة الموصل لمرور التيار. عند ثبوت درجة الحرارة بتعتمد على طول الموصل ومساحة مقطعه ونوع مادته: R = ρe × L ÷ A. وحدتها الأوم.' },
  { k: ['قانون اوم', 'ohm'], a: 'قانون أوم: عند ثبوت درجة الحرارة تتناسب شدة التيار طرديا مع فرق الجهد بين طرفي الموصل. V = I × R. وميل الخط (V مع I) = R.' },
  { k: ['دايره مغلقه', 'المغلقه', 'مقاومه داخليه'], a: 'قانون أوم للدائرة المغلقة: I = VB ÷ (R + r). وفرق الجهد بين القطبين V = VB − I·r. لما I = 0 يبقى V = VB. وفي رسم V مع I: التقاطع الرأسي = VB والميل = −r.' },
  { k: ['كيرتشوف', 'كيرشوف', 'kirchhoff', 'kvl', 'kcl', 'العقده'], a: 'قانونا كيرتشوف: الأول (العقدة): مجموع التيارات الداخلة = مجموع التيارات الخارجة (حفظ الشحنة). التاني (المسار المغلق): ΣVB = ΣI·R (حفظ الطاقة).' },
  { k: ['توالي'], a: 'التوالي: التيار ثابت، فروق الجهد بتتجمع، والمقاومة المكافئة R′ = R1 + R2 + ... (ولو N متساوية R′ = N·R).' },
  { k: ['توازي'], a: 'التوازي: فرق الجهد ثابت، التيارات بتتجمع، و 1/R′ = 1/R1 + 1/R2 + ... (ولو N متساوية R′ = R/N، ولمقاومتين R′ = R1·R2 ÷ (R1+R2)). والمكافئة دايما أصغر من أصغر مقاومة.' },
  { k: ['سعر', 'بكام', 'ثمن', 'كام جنيه', 'تمن'], a: 'الباب الأول كامل (٤ دروس + اختبار نهاية الباب) بـ ' + (CFG.price) + ' جنيه. الدرس الأول مجاني جرّبه الأول.' },
  { k: ['ادفع', 'دفع', 'فودافون', 'اشتري', 'اشترك', 'اشتراك'], a: 'الدفع فودافون كاش على الرقم ' + CFG.wallet + '، وبعدين ابعت صورة الإيصال على واتساب (نفس الرقم). بعد المراجعة بنفتحلك الباب على حسابك. أو لو معاك كود تفعيل اكتبه في صفحة الدرس المقفول.' },
  { k: ['كود', 'تفعيل'], a: 'لو معاك كود تفعيل: سجّل دخول، افتح درس مقفول، واكتب الكود في خانة «فعّل الكود». الكود بيشتغل مرة واحدة بس.' },
  { k: ['ازاي افتح', 'مقفول', 'مقفوله', 'فتح'], a: 'بعد الدفع ومراجعة الإيصال بنفتحلك الباب على حسابك، أو فعّل كود لو معاك. لازم تكون مسجل دخول بنفس الإيميل اللي بعته.' },
  { k: ['مستوي', 'نقاط', 'ليفل', 'level'], a: 'كل إجابة صح في الاختبارات بتديك ١٠ نقاط، وإنهاء اختبار بنسبة ٦٠٪ أو أكتر بيديك مكافأة. نقاطك بتحدد مستواك من «مبتدئ» لحد «أسطورة الفيزياء».' }
];
function solve(raw) {
  var t = normAr(raw), nums = [];
  var s = t.replace(/(\d+(?:\.\d+)?)\s*(?:e|x\s*10\^?)\s*(-?\d+)/g, function (_, a, b) { return String(parseFloat(a) * Math.pow(10, +b)); });
  function find(re) { var m = re.exec(s); return m ? parseFloat(m[1]) : null; }
  var V = find(/(\d+(?:\.\d+)?)\s*(?:فولت|v\b)/), I = find(/(\d+(?:\.\d+)?)\s*(?:امبير|a\b)/), r = find(/(?:مقاومه داخليه|r\s*=)\s*(?:=|ب|هي)?\s*(\d+(?:\.\d+)?)/);
  var Rs = []; var re = /(\d+(?:\.\d+)?)\s*(?:اوم|ohm|Ω|ω)/g, m;
  while ((m = re.exec(s))) Rs.push(parseFloat(m[1]));
  var f = function (x) { return String(Math.round(x * 1000) / 1000); };
  var par = /توازي/.test(s), ser = /توالي/.test(s);
  if (/دايره مغلقه|مقاومه داخليه|ق\.?د\.?ك|emf/.test(s) && V != null && Rs.length >= 1 && r != null) {
    var R = Rs.filter(function (x) { return x !== r; })[0]; if (R == null) R = Rs[0];
    var i = V / (R + r), vt = V - i * r;
    return 'قانون أوم للدائرة المغلقة:\nI = VB ÷ (R + r) = ' + f(V) + ' ÷ (' + f(R) + ' + ' + f(r) + ') = ' + f(i) + ' A\nفرق الجهد بين القطبين V = VB − I·r = ' + f(V) + ' − ' + f(i) + '×' + f(r) + ' = ' + f(vt) + ' V';
  }
  if ((par || ser) && Rs.length >= 2) {
    var out = '';
    if (ser) { var sum = Rs.reduce(function (a, b) { return a + b; }, 0); out = 'توالي: R′ = ' + Rs.map(f).join(' + ') + ' = ' + f(sum) + ' Ω'; if (V != null) out += '\nI = V ÷ R′ = ' + f(V) + ' ÷ ' + f(sum) + ' = ' + f(V / sum) + ' A (ثابت في كل المقاومات)'; }
    else { var inv = Rs.reduce(function (a, b) { return a + 1 / b; }, 0); out = 'توازي: 1/R′ = ' + Rs.map(function (x) { return '1/' + f(x); }).join(' + ') + ' = ' + f(inv) + '\nR′ = ' + f(1 / inv) + ' Ω (أصغر من أصغر مقاومة ✓)'; if (V != null) out += '\nالتيار الكلي I = V ÷ R′ = ' + f(V) + ' ÷ ' + f(1 / inv) + ' = ' + f(V * inv) + ' A'; }
    return out;
  }
  if (/قانون اوم|احسب|يساوي|كام|اوجد/.test(s) || (V != null || I != null || Rs.length)) {
    var R1 = Rs.length ? Rs[0] : null;
    if (V != null && R1 != null && I == null) return 'بقانون أوم: I = V ÷ R = ' + f(V) + ' ÷ ' + f(R1) + ' = ' + f(V / R1) + ' أمبير';
    if (I != null && R1 != null && V == null) return 'بقانون أوم: V = I × R = ' + f(I) + ' × ' + f(R1) + ' = ' + f(I * R1) + ' فولت';
    if (V != null && I != null && R1 == null) return 'بقانون أوم: R = V ÷ I = ' + f(V) + ' ÷ ' + f(I) + ' = ' + f(V / I) + ' أوم';
  }
  return null;
}
function initChat(chapterNote) {
  var lessonText = [];
  window.PX_KB_UPDATE = function (arr) { lessonText = arr || []; };
  var fab = el('<button id="chatfab">🤖 اسأل المساعد</button>');
  var box = el('<div id="chat"><div class="hd"><span>🤖 مساعد الفيزياء</span><button aria-label="إغلاق">×</button></div><div id="msgs"></div><div class="chips"></div><form><input placeholder="اكتب سؤالك أو مسألة..." autocomplete="off"><button>إرسال</button></form></div>');
  document.body.appendChild(fab); document.body.appendChild(box);
  var msgs = $('#msgs', box), inp = $('input', box);
  function add(t, me) { var d = el('<div class="m ' + (me ? 'me' : 'bot') + '"></div>'); d.textContent = t; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; }
  function reply(q) {
    var s = solve(q); if (s) { add(s); return; }
    var n = normAr(q), best = null, bs = 0;
    KB.forEach(function (e) { var sc = 0; e.k.forEach(function (k) { var kk = normAr(k); if (n.indexOf(kk) >= 0) sc += kk.length; }); if (sc > bs) { bs = sc; best = e; } });
    if (best) { add(best.a); return; }
    var words = n.split(/\s+/).filter(function (w) { return w.length > 2; }), bl = null, bsc = 0;
    lessonText.forEach(function (b) { var bn = normAr(b.x), sc = 0; words.forEach(function (w) { if (bn.indexOf(w) >= 0) sc++; }); if (sc > bsc) { bsc = sc; bl = b; } });
    if (bl && bsc >= 2) { add('من الدرس اللي مفتوح قدامك:\n' + bl.x.slice(0, 380)); return; }
    add('مش متأكد إني فهمت سؤالك. جرّب تسأل عن: التيار، فرق الجهد، المقاومة، قانون أوم، التوالي والتوازي، الدائرة المغلقة، كيرتشوف.\nأو اكتب مسألة بأرقام زي: «مقاومتين 6 اوم و 3 اوم توازي وفرق الجهد 12 فولت».\nولو محتاج مدرس، كلمنا على واتساب: https://wa.me/' + CFG.wa);
  }
  [['قانون أوم', 'قانون اوم'], ['توالي ولا توازي؟', 'توالي'], ['مثال: 12 فولت و 4 أوم', 'احسب التيار لو فرق الجهد 12 فولت والمقاومة 4 اوم'], ['مثال توازي', 'مقاومتين 6 اوم و 3 اوم على التوازي وفرق الجهد 12 فولت'], ['السعر والدفع', 'ادفع ازاي']].forEach(function (c) {
    var b = el('<button class="chip" type="button">' + c[0] + '</button>'); b.onclick = function () { add(c[1], true); reply(c[1]); }; $('.chips', box).appendChild(b);
  });
  $('form', box).onsubmit = function (e) { e.preventDefault(); var q = inp.value.trim(); if (!q) return; inp.value = ''; add(q, true); setTimeout(function () { reply(q); }, 250); };
  $('.hd button', box).onclick = function () { box.classList.remove('open'); fab.style.display = ''; };
  fab.onclick = function () { box.classList.add('open'); fab.style.display = 'none'; if (!msgs.children.length) add('أهلا يا بطل! 👋 أنا مساعد فيزياء الباب الأول. اسألني عن أي تعريف أو قانون، أو اكتب مسألة بأرقام وأنا أحلها بالخطوات. (أنا مساعد مبني على كتيب المفاهيم ومحتوى الدروس، مش ذكاء اصطناعي مفتوح.)'); inp.focus(); };
}

window.PXAPP = { sb: sb, S: S, refresh: refresh, initChapter: initChapter, initChat: initChat, renderTopUser: renderTopUser, authModal: authModal, esc: esc, el: el, $: $, levelOf: levelOf, totalXP: totalXP, onState: onState, LEVELS: LEVELS };
window.PX_TEST = { solve: solve, normAr: normAr };
})();
