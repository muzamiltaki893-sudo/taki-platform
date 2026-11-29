'use strict';
/* النواة: التخزين، الحسابات، التنقل، الرئيسية، الملف الشخصي */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = n => `<svg><use href="#i-${n}"/></svg>`;
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('fcsit.' + k); return v === null ? (mem[k] ?? d) : JSON.parse(v); } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('fcsit.' + k, JSON.stringify(v)); } catch { App.toast('تعذر الحفظ: مساحة المتصفح ممتلئة أو التخزين معطل'); } }
};
const DEPTS = ['علوم الحاسوب', 'تقانة المعلومات', 'نظم المعلومات', 'هندسة البرمجيات'];
const YEARS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'];
const dateStr = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; };
const timeStr = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const subject = id => SUBJECTS.find(s => s.id === id) || { id, name: id, icon: '📘' };

const App = {
  pages: {}, cleanup: null,
  users: () => store.get('users', []),
  user() { return this.users().find(u => u.id === store.get('current', null)); },
  saveUser(u) { store.set('users', this.users().map(x => x.id === u.id ? u : x)); },
  toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), 2600); },
  modal(html, buttons = []) {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="box">${html}<div class="row">${buttons.map((b,i) => `<button class="btn ${b.cls||''}" data-i="${i}">${b.text}</button>`).join('')}</div></div>`;
    $$('[data-i]', m).forEach(el => el.onclick = () => { m.hidden = true; buttons[el.dataset.i].run?.(); });
  },
  go(p) { if (location.hash === '#' + p) this.render(); else location.hash = p; },
  render() {
    let [page, arg] = (location.hash.slice(1) || 'home').split('/');
    if (!this.user()) page = 'login';
    if (!this.pages[page]) page = 'home';
    this.cleanup?.(); this.cleanup = null;
    $('#drawer').hidden = true; $('#modal').hidden = true; this.closeTools();
    document.body.dataset.page = page;
    const v = $('#view'); v.innerHTML = '';
    this.pages[page](v, arg); window.scrollTo(0, 0);
  },
  theme(t) { if (t) store.set('theme', t); document.documentElement.dataset.theme = store.get('theme', 'light'); },
  header(v, title) {
    v.innerHTML = `<header class="bar"><button class="ib" id="menuBtn" aria-label="القائمة">${icon('menu')}</button><h1>${title}</h1><a class="ib" href="#home" aria-label="الرئيسية">⌂</a></header><div class="page"></div>`;
    $('#menuBtn', v).onclick = () => this.drawer();
    return $('.page', v);
  },
  drawer() {
    const d = $('#drawer'), dark = store.get('theme','light') === 'dark';
    d.hidden = false;
    d.innerHTML = `<aside>
      <div class="d-head"><img src="assets/logo.png" alt=""><b>${esc(this.user().name)}</b></div>
      <a href="#home">🏠 الرئيسية</a><a href="#subjects">📚 المواد والاختبارات</a><a href="#profile">👤 ملفي الشخصي</a>
      <h4>الأدوات</h4><button data-t="calc">🧮 الآلة الحاسبة المتطورة</button><button data-t="word">📝 محرر النصوص</button>
      <h4>الترفيه</h4><a href="#games">🎮 الألعاب</a>
      <h4>المظهر</h4><div class="seg"><button data-th="light" class="${dark?'':'on'}">☀️ فاتح</button><button data-th="dark" class="${dark?'on':''}">🌙 داكن</button></div>
      <h4>التواصل مع الدعم الفني</h4>
      <a class="btn" href="mailto:muzamiltaki893@gmail.com?subject=${encodeURIComponent('دعم منصة الاختبارات')}">✉️ البريد الإلكتروني</a>
      <a class="btn green" href="https://wa.me/249905899265" target="_blank" rel="noopener">💬 واتساب</a>
      <a href="#info">ℹ️ دليل المنصة</a><button id="logout">🚪 تسجيل الخروج</button></aside>`;
    d.onclick = e => { if (e.target === d || e.target.closest('a')) d.hidden = true; };
    $$('[data-t]', d).forEach(b => b.onclick = () => { d.hidden = true; this.openTools(b.dataset.t); });
    $$('[data-th]', d).forEach(b => b.onclick = () => { this.theme(b.dataset.th); this.drawer(); });
    $('#logout').onclick = () => { store.set('current', null); this.go('login'); };
  },
  openTools(which) {
    $('#tools').hidden = false; document.body.classList.add('locked');
    Calc.mount($('#calcHost')); Word.mount($('#wordHost'));
    const show = w => { $('#calcHost').hidden = w !== 'calc'; $('#wordHost').hidden = w !== 'word'; $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === w)); };
    $$('[data-tool]').forEach(b => b.onclick = () => show(b.dataset.tool));
    $('#toolClose').onclick = () => this.closeTools(); show(which);
  },
  closeTools() { $('#tools').hidden = true; document.body.classList.remove('locked'); },
  stats(u) {
    const h = u.history, pct = h.map(x => x.percent);
    return {
      count: h.length, best: h.length ? Math.max(...pct) : null, last: h.length ? h[h.length-1] : null,
      avg: h.length ? Math.round(pct.reduce((a,b) => a+b, 0) / h.length) : 0,
      correct: h.reduce((a,x) => a+x.correct, 0), total: h.reduce((a,x) => a+x.total, 0),
      seconds: h.reduce((a,x) => a+x.seconds, 0), passed: h.filter(x => x.percent >= 50).length,
      bySubject: SUBJECTS.map(s => { const l = h.filter(x => x.subject === s.id); return l.length ? { ...s, n: l.length, avg: Math.round(l.reduce((a,x) => a+x.percent, 0)/l.length), best: Math.max(...l.map(x => x.percent)) } : null; }).filter(Boolean)
    };
  },
  start() {
    this.theme();
    window.addEventListener('hashchange', () => this.render());
    this.render();
  }
};
const grade = p => p >= 85 ? 'ممتاز' : p >= 75 ? 'جيد جداً' : p >= 65 ? 'جيد' : p >= 50 ? 'مقبول' : 'يحتاج مراجعة';

App.pages.login = v => {
  const users = App.users();
  const opt = a => a.map(x => `<option>${x}</option>`).join('');
  v.innerHTML = `<div class="login">
    <img src="assets/logo.png" alt="شعار الكلية" class="l-logo">
    <h1>كلية علوم الحاسوب وتقانة المعلومات</h1><p>جامعة أم درمان الإسلامية</p>
    <div class="card">
      ${users.length ? `<h3>الدخول بحساب محفوظ</h3><div class="accounts">${users.map(u => `<button data-u="${u.id}"><img src="assets/avatar.jpg" alt=""><span><b>${esc(u.name)}</b><small>${esc(u.dept)} - الفرقة ${esc(u.year)}</small></span></button>`).join('')}</div><hr>` : ''}
      <h3>إنشاء حساب طالب جديد</h3>
      <form>
        <label>اسم الطالب<input name="name" required minlength="3" maxlength="40" placeholder="اكتب اسمك الكامل"></label>
        <label>القسم<select name="dept" required><option value="">اختر القسم</option>${opt(DEPTS)}</select></label>
        <label>الفرقة<select name="year" required><option value="">اختر الفرقة</option>${opt(YEARS)}</select></label>
        <button class="btn big">إنشاء الحساب والدخول</button>
      </form>
      <small class="muted">الحساب محلي: تُحفظ بياناتك في هذا المتصفح فقط.</small>
    </div></div>`;
  $$('[data-u]', v).forEach(b => b.onclick = () => { store.set('current', b.dataset.u); App.go('home'); });
  $('form', v).onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target), name = f.get('name').trim();
    if (name.length < 3) return App.toast('اكتب اسماً من ثلاثة أحرف على الأقل');
    const u = { id: 'u' + Date.now(), name, dept: f.get('dept'), year: f.get('year'), points: 0, created: Date.now(), history: [] };
    store.set('users', [...App.users(), u]); store.set('current', u.id); App.go('home');
  };
};

App.pages.home = v => {
  const u = App.user(), s = App.stats(u);
  v.innerHTML = `<div class="home">
  <header class="hero">
    <svg class="waves" viewBox="0 0 941 285" preserveAspectRatio="none">
      <defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0757c4"/><stop offset=".55" stop-color="#042b78"/><stop offset="1" stop-color="#021c55"/></linearGradient>
      <linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#25b04a"/><stop offset="1" stop-color="#067a6a"/></linearGradient></defs>
      <path fill="#cfe0fb" d="M0 0H941V232C760 330 590 215 420 252S120 215 0 175Z" opacity=".75"/>
      <path fill="url(#gg)" d="M0 0H300L420 245C250 250 90 205 0 130Z"/>
      <path fill="url(#hg)" d="M0 0H941V215C790 300 620 245 470 237S150 245 0 140Z"/>
    </svg>
    <button class="menu-btn" id="menuBtn" aria-label="القائمة">${icon('menu')}</button>
    <div class="titles"><h1>كلية علوم الحاسوب<br>وتقانة المعلومات</h1><p><i></i>جامعة أم درمان الإسلامية<i></i></p></div>
    <span class="vline"></span><img class="logo" src="assets/logo.png" alt="شعار الكلية">
  </header>
  <div class="ticker"><span class="horn">${icon('horn')}</span><div class="t-wrap"><p>أهلاً بكم في منصة اختبارات كلية علوم الحاسوب .. نتمنى لكم التوفيق والنجاح</p></div><span class="chev">${icon('dleft')}</span></div>
  <section class="student">
    <div class="points">${icon('star')}<span>النقاط</span><b>${u.points}</b></div>
    <div class="who"><h2>${esc(u.name)}</h2><p>${icon('cap')}القسم: ${esc(u.dept)}</p></div>
    <a class="avatar" href="#profile" aria-label="الملف الشخصي"><img src="assets/avatar.jpg" alt=""></a>
    <div class="stats">
      <div>${icon('list')}<span>عدد الاختبارات</span><b>${s.count}</b></div>
      <div class="gold">${icon('cup')}<span>أعلى نتيجة</span><b dir="ltr">${s.best === null ? '—' : s.best + '%'}</b></div>
      <div>${icon('cal')}<span>آخر اختبار</span><b dir="ltr">${s.last ? dateStr(s.last.date) : '—'}</b></div>
    </div>
  </section>
  <section class="about">
    <div class="pill">${icon('info')}معلومات المنصة</div>
    <img src="assets/exam.jpg" alt="">
    <div class="txt"><h3>مرحباً بك في منصة الاختبارات</h3><p>منصة إلكترونية تساعدك على اختبار معلوماتك<br>في مختلف مواد الجامعة بسهولة واحترافية.</p></div>
    <a class="more" href="#info">${icon('book')}<span>قراءة المزيد</span><em>${icon('left')}</em></a>
  </section>
  <div class="explore-wrap"><span class="rays r"><i></i><i></i><i></i></span><a class="explore" href="#subjects">${icon('bookf')}<span>استكشاف المواد</span><em>›</em></a><span class="rays l"><i></i><i></i><i></i></span></div>
  <img class="campus" src="assets/campus.jpg" alt="">
  </div>`;
  $('#menuBtn', v).onclick = () => App.drawer();
};

App.pages.info = v => {
  const p = App.header(v, 'دليل المنصة');
  const sec = [
    ['🎓 ما هي المنصة؟', 'منصة اختبارات إلكترونية لطلاب كلية علوم الحاسوب وتقانة المعلومات للتدرب على أسئلة المواد وقياس المستوى.'],
    ['👤 حسابك', 'الحساب محلي ويحفظ داخل هذا المتصفح على هذا الجهاز فقط. مسح بيانات المتصفح يحذف الحساب وسجله، فاحتفظ بتقرير PDF من ملفك الشخصي. يمكن إنشاء أكثر من حساب على الجهاز.'],
    ['📚 بدء اختبار', 'اضغط «استكشاف المواد» ثم «ابدأ الاختبار»، وحدد عدد أسئلة الاختيار من متعدد وعدد أسئلة الصح والخطأ والمدة بالدقائق، ثم «ابدأ الآن».'],
    ['✅ أثناء الاختبار', 'اختر الإجابة ثم اضغط «تحقق» لترى النتيجة فوراً، ثم «متابعة». الأسئلة وترتيبها ومواضع الخيارات عشوائية في كل مرة. ينتهي الاختبار تلقائياً بانتهاء الوقت، والسؤال غير المجاب يُحسب خطأ. الخروج قبل النهاية لا يحفظ النتيجة.'],
    ['🧰 الأدوات المساعدة', 'زر «الأدوات» أعلى الاختبار يفتح الآلة الحاسبة ومحرر النصوص فوق الاختبار، وعند الإغلاق تعود للسؤال نفسه. انتبه: المؤقت لا يتوقف.'],
    ['⭐ النقاط', 'تحصل على 5 نقاط لكل إجابة صحيحة، ونقطتين إضافيتين لكل إجابة ضمن سلسلة من 3 إجابات صحيحة متتالية فأكثر، و10 نقاط عند الدرجة الكاملة.'],
    ['📈 التقدير', 'ممتاز من 85%، جيد جداً من 75%، جيد من 65%، مقبول من 50%، وأقل من ذلك يحتاج مراجعة.'],
    ['📄 ملفك الشخصي', 'اضغط صورتك في الرئيسية لترى بياناتك وسجل اختباراتك وأداءك في كل مادة، ونزّل التقرير بصيغة PDF.'],
    ['☰ القائمة', 'تجد فيها الأدوات والألعاب والوضع الداكن والفاتح والتواصل مع الدعم الفني بالبريد أو واتساب.']
  ];
  p.innerHTML = '<img class="hero-pic" src="assets/laptop.jpg" alt="">' + sec.map(([h,t]) => `<article class="card"><h3>${h}</h3><p>${t}</p></article>`).join('') + `<a class="btn big" href="#subjects">استكشاف المواد</a>`;
};

App.pages.subjects = v => {
  const p = App.header(v, 'المواد الدراسية'), u = App.user(), s = App.stats(u);
  p.innerHTML = `<input type="search" id="find" placeholder="🔎 ابحث عن مادة..."><div class="subjects">${SUBJECTS.map((x,i) => {
    const q = QUESTIONS[x.id], st = s.bySubject.find(b => b.id === x.id), last = s.last?.subject === x.id;
    return `<article class="sub c${i%4} ${last?'last':''}" data-n="${x.name}">
      ${last ? `<span class="badge">★ آخر مادة اختبرت فيها · ${s.last.percent}%</span>` : ''}
      <div class="s-top"><span class="s-ic">${x.icon}</span><div><h3>${x.name}</h3><small>${q.mcq.length + q.tf.length} سؤالاً · ${q.mcq.length} اختيارات · ${q.tf.length} صح وخطأ</small></div></div>
      <div class="prog"><i style="width:${st?st.best:0}%"></i></div><small class="muted">${st ? `أفضل نتيجة ${st.best}% من ${st.n} محاولة` : 'لم تختبر بعد'}</small>
      <a class="btn" href="#setup/${x.id}">ابدأ الاختبار ›</a></article>`; }).join('')}</div>`;
  $('#find').oninput = e => $$('.sub').forEach(c => c.hidden = !c.dataset.n.includes(e.target.value.trim()));
};

App.pages.profile = v => {
  const p = App.header(v, 'الملف الشخصي'), u = App.user(), s = App.stats(u);
  const h = [...u.history].reverse();
  const strong = s.bySubject.filter(x => x.avg >= 75), weak = s.bySubject.filter(x => x.avg < 65);
  p.innerHTML = `<div class="card center"><img class="p-av" src="assets/avatar.jpg" alt=""><h2>${esc(u.name)}</h2><p>${esc(u.dept)} · الفرقة ${esc(u.year)}</p><small class="muted">تاريخ إنشاء الحساب: ${dateStr(u.created)}</small>
    <div class="row"><button class="btn" id="pdf">⬇️ تنزيل التقرير PDF</button><button class="btn ghost" id="edit">✏️ تعديل البيانات</button></div></div>
    <div class="tiles">${[['النقاط',u.points],['الاختبارات',s.count],['المتوسط',s.avg+'%'],['أعلى نتيجة',(s.best??0)+'%'],['الاختبارات الناجحة',s.passed],['إجابات صحيحة',`${s.correct} / ${s.total}`],['وقت الاختبارات',timeStr(s.seconds)],['التقدير العام',s.count?grade(s.avg):'—']].map(([a,b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <div class="card"><h3>الأداء حسب المادة</h3>${s.bySubject.length ? s.bySubject.map(x => `<div class="perf"><span>${x.name}<small> (${x.n})</small></span><b>${x.avg}%</b><div class="prog"><i style="width:${x.avg}%"></i></div></div>`).join('') : '<p class="muted">لا توجد اختبارات بعد.</p>'}
    ${strong.length ? `<p>💪 <b>نقاط القوة:</b> ${strong.map(x => x.name).join('، ')}</p>` : ''}${weak.length ? `<p>📌 <b>تحتاج مراجعة:</b> ${weak.map(x => x.name).join('، ')}</p>` : ''}</div>
    <div class="card"><h3>سجل الاختبارات</h3>${h.length ? `<div class="scroll"><table><tr><th>التاريخ</th><th>المادة</th><th>النتيجة</th><th>النسبة</th><th>الزمن</th></tr>${h.map(x => `<tr><td dir="ltr">${dateStr(x.date)}</td><td>${subject(x.subject).name}</td><td>${x.correct}/${x.total}</td><td class="${x.percent>=50?'ok':'bad'}">${x.percent}%</td><td>${timeStr(x.seconds)}</td></tr>`).join('')}</table></div>` : '<p class="muted">سيظهر سجلك هنا بعد أول اختبار.</p>'}</div>
    <button class="btn danger" id="del">حذف هذا الحساب</button>`;
  $('#pdf').onclick = () => Report.download(u);
  $('#del').onclick = () => App.modal('<h3>حذف الحساب؟</h3><p>سيحذف الحساب وكل سجله نهائياً.</p>', [{text:'إلغاء',cls:'ghost'},{text:'حذف',cls:'danger',run(){ store.set('users', App.users().filter(x => x.id !== u.id)); store.set('current', null); App.go('login'); }}]);
  $('#edit').onclick = () => {
    const sel = (id, a, cur) => `<select id="${id}">${a.map(x => `<option ${x===cur?'selected':''}>${x}</option>`).join('')}</select>`;
    App.modal(`<h3>تعديل البيانات</h3><label>الاسم<input id="en" value="${esc(u.name)}" maxlength="40"></label><label>القسم${sel('ed',DEPTS,u.dept)}</label><label>الفرقة${sel('ey',YEARS,u.year)}</label>`,
      [{text:'إلغاء',cls:'ghost'},{text:'حفظ',run(){ const n = $('#en').value.trim(); if (n.length >= 3) u.name = n; u.dept = $('#ed').value; u.year = $('#ey').value; App.saveUser(u); App.render(); }}]);
  };
};
