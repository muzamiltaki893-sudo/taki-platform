'use strict';
/* نظام الاختبارات */
const shuffle = a => { a = [...a]; for (let i = a.length-1; i > 0; i--) { const j = Math.random()*(i+1)|0; [a[i],a[j]] = [a[j],a[i]]; } return a; };
const Sound = {
  play(notes) { if (store.get('mute', false)) return; try { this.c ||= new AudioContext(); notes.forEach((f,i) => { const o = this.c.createOscillator(), g = this.c.createGain(), t = this.c.currentTime + i*.09; o.frequency.value = f; g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+.18); o.connect(g).connect(this.c.destination); o.start(t); o.stop(t+.2); }); } catch {} }
};
function buildQuiz(id, nm, nt) {
  const bank = QUESTIONS[id];
  const list = shuffle([
    ...shuffle(bank.mcq).slice(0, nm).map(([q, right, ...wrong]) => ({ type: 'mcq', q, right, wrong })),
    ...shuffle(bank.tf).slice(0, nt).map(([q, a]) => ({ type: 'tf', q, options: ['صح','خطأ'], answer: a ? 0 : 1 }))
  ]);
  let prev = -1;
  list.filter(x => x.type === 'mcq').forEach(x => {
    let pos; do pos = Math.random()*4|0; while (pos === prev); prev = pos; // لا تتكرر خانة الإجابة في سؤالين متتاليين
    x.options = shuffle(x.wrong); x.options.splice(pos, 0, x.right); x.answer = pos;
  });
  return list;
}

App.pages.setup = (v, id) => {
  if (!QUESTIONS[id]) return App.go('subjects');
  const p = App.header(v, 'إعداد الاختبار'), s = subject(id), b = QUESTIONS[id];
  const step = (k, label, min, max, val) => `<div class="card stepper"><div><b>${label}</b><small class="muted">من ${min} إلى ${max}</small></div><div class="ctl"><button data-k="${k}" data-d="1">+</button><input id="${k}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}"><button data-k="${k}" data-d="-1">−</button></div></div>`;
  p.innerHTML = `<div class="setup-hero"><span>${s.icon}</span><h2>${s.name}</h2></div>
    ${step('nm','أسئلة الاختيار من متعدد',0,b.mcq.length,10)}${step('nt','أسئلة الصح والخطأ',0,b.tf.length,5)}${step('mins','مدة الاختبار بالدقائق',1,180,10)}
    <p class="center" id="sum"></p><button class="btn big pulse" id="go">🚀 ابدأ الآن</button>`;
  const val = k => { const i = $('#'+k); return Math.min(+i.max, Math.max(+i.min, Math.round(+i.value) || 0)); };
  const upd = () => $('#sum').textContent = `إجمالي الأسئلة: ${val('nm')+val('nt')} · المدة: ${val('mins')} دقيقة`;
  $$('[data-k]').forEach(btn => btn.onclick = () => { const i = $('#'+btn.dataset.k); i.value = val(i.id) + +btn.dataset.d; i.value = val(i.id); upd(); });
  $$('input', p).forEach(i => { i.oninput = upd; i.onchange = () => { i.value = val(i.id); upd(); }; });
  upd();
  $('#go').onclick = () => { const nm = val('nm'), nt = val('nt'); if (!(nm+nt)) return App.toast('اختر سؤالاً واحداً على الأقل'); Quiz.begin(id, buildQuiz(id,nm,nt), val('mins')); };
};

const Quiz = {
  s: null, result: null,
  begin(id, list, mins) {
    const now = Date.now();
    this.s = { id, list, i: 0, sel: null, checked: false, streak: 0, points: 0, answers: [], start: now, end: now + mins*60000 };
    App.go('quiz');
  },
  left() { return Math.max(0, Math.ceil((this.s.end - Date.now())/1000)); },
  view(v) {
    const q = this.s;
    v.innerHTML = `<div class="quiz">
      <div class="q-top"><button class="ib" id="quit" aria-label="خروج">✕</button><div class="q-bar"><i id="bar"></i></div><span id="timer" class="chip"></span></div>
      <div class="q-sub"><span id="count"></span><span id="streak"></span><button class="chip" id="mute"></button><button class="chip tool" id="qtools">🧰 الأدوات</button></div>
      <div id="qbody"></div><div id="qfoot"></div></div>`;
    $('#quit').onclick = () => App.modal('<h3>إنهاء الاختبار؟</h3><p>لن تحفظ النتيجة إذا خرجت الآن.</p>', [{text:'أكمل الاختبار'},{text:'خروج',cls:'danger',run:() => { this.s = null; App.go('subjects'); }}]);
    $('#qtools').onclick = () => App.openTools('calc');
    const mute = () => $('#mute').textContent = store.get('mute',false) ? '🔇' : '🔊';
    $('#mute').onclick = () => { store.set('mute', !store.get('mute',false)); mute(); }; mute();
    const tick = () => {
      if (!this.s) return;
      const l = this.left(), t = timeStr(l);
      $('#timer').textContent = '⏱ ' + t; $('#timer').classList.toggle('low', l <= 30); $('#toolTimer').textContent = '⏱ ' + t;
      if (!l) { App.toast('انتهى الوقت!'); this.finish(); }
    };
    const iv = setInterval(tick, 500);
    const warn = e => { e.preventDefault(); e.returnValue = ''; }; addEventListener('beforeunload', warn);
    App.cleanup = () => { clearInterval(iv); removeEventListener('beforeunload', warn); $('#toolTimer').textContent = ''; };
    this.show(); tick();
  },
  show() {
    const s = this.s, x = s.list[s.i];
    $('#bar').style.width = (s.i / s.list.length * 100) + '%';
    $('#count').textContent = `السؤال ${s.i+1} من ${s.list.length}`;
    $('#streak').textContent = s.streak >= 2 ? `🔥 ${s.streak} متتالية` : `⭐ ${s.points}`;
    $('#qbody').innerHTML = `<div class="q-ask"><div class="mascot" id="mascot">🤓</div><div class="bubble"><small>${x.type==='mcq'?'اختر الإجابة الصحيحة':'صح أم خطأ؟'}</small><h2 dir="auto">${esc(x.q)}</h2></div></div>
      <div class="opts ${x.type}">${x.options.map((o,i) => `<button data-o="${i}"><kbd>${x.type==='tf'?(i?'✗':'✓'):i+1}</kbd><span dir="auto">${esc(o)}</span></button>`).join('')}</div>`;
    $('#qfoot').className = ''; $('#qfoot').innerHTML = `<button class="btn big" id="check" disabled>تحقق</button>`;
    $$('[data-o]').forEach(b => b.onclick = () => { if (s.checked) return; s.sel = +b.dataset.o; $$('[data-o]').forEach(o => o.classList.toggle('sel', o === b)); $('#check').disabled = false; Sound.play([440]); });
    $('#check').onclick = () => this.check();
  },
  check() {
    const s = this.s, x = s.list[s.i]; if (s.sel === null || s.checked) return;
    s.checked = true; const ok = s.sel === x.answer; s.answers[s.i] = s.sel;
    s.streak = ok ? s.streak+1 : 0; if (ok) s.points += 5 + (s.streak >= 3 ? 2 : 0);
    $$('[data-o]').forEach((b,i) => { b.disabled = true; if (i === x.answer) b.classList.add('right'); else if (i === s.sel) b.classList.add('wrong'); });
    $('#mascot').textContent = ok ? (s.streak >= 3 ? '🤩' : '😄') : '🤔'; $('#mascot').classList.add(ok ? 'jump' : 'shake');
    $('#bar').style.width = ((s.i+1) / s.list.length * 100) + '%';
    $('#streak').textContent = s.streak >= 2 ? `🔥 ${s.streak} متتالية` : `⭐ ${s.points}`;
    Sound.play(ok ? [523,659,784] : [220,160]);
    const praise = shuffle(['أحسنت!','رائع جداً!','ممتاز!','إجابة موفقة!'])[0];
    $('#qfoot').className = ok ? 'good' : 'miss';
    $('#qfoot').innerHTML = `<div><b>${ok ? '✅ '+praise : '❌ ليست صحيحة'}</b>${ok ? '' : `<p dir="auto">الإجابة الصحيحة: ${esc(x.options[x.answer])}</p>`}</div><button class="btn big" id="next">${s.i+1 < s.list.length ? 'متابعة' : 'عرض النتيجة'}</button>`;
    $('#next').onclick = () => { if (++s.i >= s.list.length) return this.finish(); s.sel = null; s.checked = false; this.show(); };
  },
  finish() {
    const s = this.s; if (!s) return;
    const correct = s.list.filter((x,i) => s.answers[i] === x.answer).length, total = s.list.length;
    if (correct === total) s.points += 10;
    const rec = { subject: s.id, date: Date.now(), correct, total, percent: Math.round(correct/total*100), seconds: Math.min(Math.round((Date.now()-s.start)/1000), Math.round((s.end-s.start)/1000)), points: s.points };
    const u = App.user(); u.history.push(rec); u.points += s.points; App.saveUser(u);
    this.result = { ...rec, list: s.list, answers: s.answers }; this.s = null; App.go('result');
  }
};
App.pages.quiz = v => Quiz.s ? Quiz.view(v) : App.go('subjects');
App.pages.result = v => {
  const r = Quiz.result; if (!r) return App.go('subjects');
  const p = App.header(v, 'نتيجة الاختبار'), win = r.percent >= 50;
  p.innerHTML = `${win ? `<div class="confetti">${Array.from({length:40},() => `<i style="left:${Math.random()*100}%;background:hsl(${Math.random()*360},85%,55%);animation-delay:${Math.random()*1.5}s"></i>`).join('')}</div>` : ''}
    <div class="card center"><div class="trophy">${r.percent>=85?'🏆':win?'🎉':'💪'}</div><h2>${grade(r.percent)}</h2><p>${subject(r.subject).name}</p>
    <div class="ring" style="--p:${r.percent}"><b>${r.percent}%</b></div></div>
    <div class="tiles"><div><span>صحيحة</span><b class="ok">${r.correct}</b></div><div><span>خاطئة أو متروكة</span><b class="bad">${r.total-r.correct}</b></div><div><span>الزمن</span><b>${timeStr(r.seconds)}</b></div><div><span>النقاط المكتسبة</span><b>+${r.points}</b></div></div>
    <div class="row"><a class="btn" href="#setup/${r.subject}">🔁 اختبار جديد</a><a class="btn ghost" href="#subjects">المواد</a></div>
    <h3>مراجعة الإجابات</h3>${r.list.map((x,i) => { const a = r.answers[i], ok = a === x.answer; return `<div class="card review ${ok?'ok':'bad'}"><b dir="auto">${i+1}. ${esc(x.q)}</b><p>إجابتك: <span dir="auto">${a === undefined ? 'لم تُجب' : esc(x.options[a])}</span> ${ok?'✅':'❌'}</p>${ok?'':`<p>الصحيحة: <span dir="auto">${esc(x.options[x.answer])}</span></p>`}</div>`; }).join('')}`;
  if (win) Sound.play([523,659,784,1047]);
};
