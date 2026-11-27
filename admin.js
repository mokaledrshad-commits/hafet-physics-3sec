(function () {
var A = window.PXAPP, sb = A.sb, S = A.S, $ = A.$, esc = A.esc, el = A.el;
var root = $('#root'), tabs = $('#atabs'), cur = 'pay';
var CH = { ch1: 'الباب الأول' };
function fmtD(s) { try { return new Date(s).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return s; } }
function loginView() {
  root.innerHTML = '<div class="card" style="margin-top:24px"><h3 style="margin-top:0">دخول الأدمن</h3><label>الإيميل</label><input class="fld" id="e" type="email" dir="ltr"><label>الباسورد</label><input class="fld" id="p" type="password" dir="ltr"><div class="err" id="er"></div><button class="btn btn-gold" id="go">دخول</button></div>';
  $('#go').onclick = async function () {
    var r = await sb.auth.signInWithPassword({ email: $('#e').value.trim(), password: $('#p').value });
    if (r.error) { $('#er').textContent = 'الإيميل أو الباسورد غلط'; return; }
    await A.refresh(); start();
  };
}
async function data() {
  var p = await sb.from('profiles').select('*').order('created_at', { ascending: false });
  var u = await sb.from('unlocks').select('*');
  var g = await sb.from('progress').select('*');
  var r = await sb.from('pay_requests').select('*').order('created_at', { ascending: false });
  var c = await sb.from('codes').select('*').order('created_at', { ascending: false });
  return { profiles: p.data || [], unlocks: u.data || [], progress: g.data || [], reqs: r.data || [], codes: c.data || [] };
}
function drawTabs() {
  tabs.style.display = 'flex'; tabs.innerHTML = '';
  [['pay', 'طلبات الدفع'], ['stu', 'الطلاب والمتابعة'], ['codes', 'أكواد التفعيل'], ['grant', 'فتح يدوي']].forEach(function (t) {
    var b = el('<button class="tab' + (cur === t[0] ? ' on' : '') + '">' + t[1] + '</button>'); b.onclick = function () { cur = t[0]; render(); }; tabs.appendChild(b);
  });
}
var D;
async function render() {
  drawTabs(); root.innerHTML = '<p class="note" style="text-align:center">جاري التحميل...</p>'; D = await data();
  var byId = {}; D.profiles.forEach(function (p) { byId[p.id] = p; });
  var unl = {}; D.unlocks.forEach(function (x) { (unl[x.user_id] = unl[x.user_id] || []).push(x.chapter); });
  var xpOf = {}, lastOf = {}; D.progress.forEach(function (x) { xpOf[x.user_id] = (xpOf[x.user_id] || 0) + (x.xp || 0); if (!lastOf[x.user_id] || x.updated_at > lastOf[x.user_id]) lastOf[x.user_id] = x.updated_at; });
  root.innerHTML = '';
  if (cur === 'pay') {
    var pend = D.reqs.filter(function (r) { return r.status === 'pending'; });
    root.appendChild(el('<h2 style="margin-top:20px">طلبات دفع منتظرة (' + pend.length + ')</h2>'));
    root.appendChild(el('<p class="note">راجع الإيصال على الواتساب الأول، وبعدها اضغط «اقبل» علشان تفتح الباب للطالب.</p>'));
    if (!pend.length) root.appendChild(el('<div class="card">مفيش طلبات منتظرة.</div>'));
    pend.forEach(function (r) {
      var p = byId[r.user_id] || {};
      var c = el('<div class="card" style="margin:10px 0"><b>' + esc(p.name || 'بدون اسم') + '</b> <span class="note">' + esc(p.email || '') + '</span><br><span class="note">' + esc(p.phone || '') + ' • ' + CH[r.chapter] + ' • ' + fmtD(r.created_at) + '</span><br><button class="btn sm btn-primary" data-a="ok">اقبل وافتح ' + CH[r.chapter] + '</button><button class="btn sm btn-ghost" data-a="no">ارفض</button></div>');
      c.querySelector('[data-a=ok]').onclick = async function () { await sb.rpc('admin_grant', { p_user: r.user_id, p_chapter: r.chapter }); render(); };
      c.querySelector('[data-a=no]').onclick = async function () { await sb.from('pay_requests').update({ status: 'rejected' }).eq('id', r.id); render(); };
      root.appendChild(c);
    });
  }
  if (cur === 'stu') {
    root.appendChild(el('<h2 style="margin-top:20px">الطلاب (' + D.profiles.length + ')</h2>'));
    var rows = D.profiles.map(function (p) {
      var xp = xpOf[p.id] || 0, L = A.levelOf(xp);
      var done = D.progress.filter(function (x) { return x.user_id === p.id && x.completed; }).length;
      return '<tr><td><b>' + esc(p.name || '-') + '</b><br><small>' + esc(p.email) + '<br>' + esc(p.phone || '') + '</small></td><td>' + ((unl[p.id] || []).length ? '<span class="pill">مفتوح</span>' : '<span class="pill no">مقفول</span>') + '</td><td>' + xp + '<br><small>مستوى ' + L.n + '</small></td><td>' + done + '<br><small>اختبار منجز</small></td><td><small>' + (lastOf[p.id] ? fmtD(lastOf[p.id]) : '-') + '</small></td></tr>';
    }).join('');
    root.appendChild(el('<div style="overflow-x:auto"><table><tr><th>الطالب</th><th>الباب ١</th><th>النقاط</th><th>الإنجاز</th><th>آخر نشاط</th></tr>' + rows + '</table></div>'));
  }
  if (cur === 'codes') {
    root.appendChild(el('<h2 style="margin-top:20px">أكواد التفعيل (استخدام مرة واحدة)</h2>'));
    var f = el('<div class="card"><label>عدد الأكواد</label><input class="fld" id="n" type="number" min="1" max="50" value="1"><label>ملاحظة (اسم الطالب مثلا)</label><input class="fld" id="nt"><button class="btn btn-gold" id="mk">اعمل أكواد للباب الأول</button><div id="new"></div></div>');
    f.querySelector('#mk').onclick = async function () {
      var r = await sb.rpc('admin_make_codes', { p_chapter: 'ch1', p_n: +f.querySelector('#n').value || 1, p_note: f.querySelector('#nt').value });
      if (r.error) { f.querySelector('#new').textContent = 'خطأ: ' + r.error.message; return; }
      f.querySelector('#new').innerHTML = '<p class="note">الأكواد (انسخها وابعتها للطالب):</p><div class="codebox">' + r.data.map(function (c) { return c.slice(0, 5) + '-' + c.slice(5); }).join('\n') + '</div>';
    };
    root.appendChild(f);
    var cr = D.codes.map(function (c) { var u = c.used_by ? (byId[c.used_by] || {}).email || 'مستخدم' : ''; return '<tr><td dir="ltr">' + c.code.slice(0, 5) + '-' + c.code.slice(5) + '</td><td>' + esc(c.note || '') + '</td><td>' + (c.used_by ? '<span class="pill no">اتستخدم</span><br><small>' + esc(u) + '</small>' : '<span class="pill">متاح</span>') + '</td></tr>'; }).join('');
    root.appendChild(el('<div style="overflow-x:auto;margin-top:12px"><table><tr><th>الكود</th><th>ملاحظة</th><th>الحالة</th></tr>' + cr + '</table></div>'));
  }
  if (cur === 'grant') {
    root.appendChild(el('<h2 style="margin-top:20px">فتح / قفل الباب لطالب</h2>'));
    var g = el('<div class="card"><label>ابحث بالإيميل أو الاسم أو الموبايل</label><input class="fld" id="q"><div id="res"></div></div>');
    function res() {
      var q = g.querySelector('#q').value.trim().toLowerCase(), box = g.querySelector('#res'); box.innerHTML = '';
      D.profiles.filter(function (p) { return !q || ((p.email || '') + (p.name || '') + (p.phone || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 15).forEach(function (p) {
        var open = (unl[p.id] || []).indexOf('ch1') >= 0;
        var r = el('<div style="border-top:1px solid var(--line);padding:8px 0"><b>' + esc(p.name || '-') + '</b> <small>' + esc(p.email) + '</small><br><button class="btn sm ' + (open ? 'btn-ghost' : 'btn-primary') + '">' + (open ? 'اقفل الباب الأول' : 'افتح الباب الأول') + '</button></div>');
        r.querySelector('button').onclick = async function () { await sb.rpc(open ? 'admin_revoke' : 'admin_grant', { p_user: p.id, p_chapter: 'ch1' }); render(); };
        box.appendChild(r);
      });
    }
    g.querySelector('#q').oninput = res; root.appendChild(g); res();
  }
}
async function start() {
  if (!S.user) { loginView(); return; }
  if (!S.admin) { root.innerHTML = '<div class="card" style="margin-top:24px"><p class="err">الحساب ده مش أدمن.</p><button class="btn btn-ghost" id="lo2">خروج</button></div>'; $('#lo2').onclick = async function () { await sb.auth.signOut(); await A.refresh(); start(); }; return; }
  var o = $('#out'); o.style.display = ''; o.onclick = async function () { await sb.auth.signOut(); location.reload(); };
  render();
}
A.refresh().then(start);
})();
