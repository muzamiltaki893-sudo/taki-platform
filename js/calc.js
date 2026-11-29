'use strict';
/* الآلة الحاسبة العلمية: محلل تعابير خاص (دون eval) + أنظمة العد + مصفوفات + إحصاء + تحويل وحدات */
const MathX = {
  evaluate(src, deg = true, ans = 0) {
    const s = src.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt');
    const t = s.match(/\d+\.?\d*(?:E[+-]?\d+)?|\.\d+|log2|[a-zA-Z]+|\S/g) || []; let i = 0;
    const rad = x => deg ? x*Math.PI/180 : x, inv = x => deg ? x*180/Math.PI : x, clean = x => Math.abs(x) < 1e-12 ? 0 : x;
    const fact = n => { if (n < 0 || !Number.isInteger(n) || n > 170) throw Error('مضروب غير صالح'); let r = 1; while (n > 1) r *= n--; return r; };
    const F = { sin:x=>clean(Math.sin(rad(x))), cos:x=>clean(Math.cos(rad(x))), tan:x=>{ if (Math.abs(Math.cos(rad(x)))<1e-12) throw Error('غير معرف'); return clean(Math.tan(rad(x))); },
      asin:x=>inv(Math.asin(x)), acos:x=>inv(Math.acos(x)), atan:x=>inv(Math.atan(x)), sinh:Math.sinh, cosh:Math.cosh, tanh:Math.tanh,
      ln:Math.log, log:Math.log10, log2:Math.log2, sqrt:Math.sqrt, cbrt:Math.cbrt, abs:Math.abs, exp:Math.exp, floor:Math.floor, ceil:Math.ceil, round:Math.round };
    const expr = () => { let v = term(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + term() : v - term(); return v; };
    const starts = k => k !== undefined && (/^[\d.a-zA-Z(]/.test(k)) && k !== 'mod' && k !== 'C' && k !== 'P';
    const term = () => { let v = unary(); for (;;) { const k = t[i];
      if (k === '*') { i++; v *= unary(); } else if (k === '/') { i++; v /= unary(); } else if (k === 'mod') { i++; v %= unary(); }
      else if (k === 'C' || k === 'P') { i++; const r = unary(); if (r > v) throw Error('r أكبر من n'); v = Math.round(fact(v)/fact(v-r)/(k==='C'?fact(r):1)); }
      else if (starts(k)) v *= power(); else return v; } };
    const unary = () => t[i] === '-' ? (i++, -unary()) : t[i] === '+' ? (i++, unary()) : power();
    const power = () => { const b = post(); if (t[i] === '^') { i++; return b ** unary(); } return b; };
    const post = () => { let v = atom(); for (;;) { if (t[i] === '!') { i++; v = fact(v); } else if (t[i] === '%') { i++; v /= 100; } else return v; } };
    const atom = () => { const k = t[i++];
      if (k === undefined) throw Error('التعبير ناقص');
      if (/^[\d.]/.test(k)) return Number(k);
      if (k === '(') { const v = expr(); if (t[i] === ')') i++; else if (i < t.length) throw Error('قوس مفقود'); return v; }
      if (k === 'pi') return Math.PI; if (k === 'e') return Math.E; if (k === 'Ans') return ans;
      if (F[k]) return F[k](power());
      throw Error('رمز غير معروف: ' + k); };
    const v = expr(); if (i < t.length) throw Error('خطأ في الصياغة');
    if (!Number.isFinite(v)) throw Error('ناتج غير معرف');
    return v;
  },
  fmt: v => String(Number(v.toPrecision(12))).replace('e','E'),
  det(m) { const a = m.map(r => [...r]), n = a.length; let d = 1;
    for (let c = 0; c < n; c++) { let p = c; for (let r = c+1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (Math.abs(a[p][c]) < 1e-12) return 0; if (p !== c) { [a[p],a[c]] = [a[c],a[p]]; d = -d; } d *= a[c][c];
      for (let r = c+1; r < n; r++) { const f = a[r][c]/a[c][c]; for (let k = c; k < n; k++) a[r][k] -= f*a[c][k]; } } return d; },
  rref(m) { const a = m.map(r => [...r]); let lead = 0, rank = 0;
    for (let r = 0; r < a.length && lead < a[0].length; lead++) { let p = r; for (let k = r+1; k < a.length; k++) if (Math.abs(a[k][lead]) > Math.abs(a[p][lead])) p = k;
      if (Math.abs(a[p][lead]) < 1e-10) continue; [a[p],a[r]] = [a[r],a[p]]; const d = a[r][lead]; a[r] = a[r].map(x => x/d);
      a.forEach((row,k) => { if (k !== r) { const f = row[lead]; a[k] = row.map((x,j) => x - f*a[r][j]); } }); r++; rank++; } return { m: a, rank }; },
  inverse(m) { const n = m.length; if (m[0].length !== n) throw Error('المصفوفة ليست مربعة'); if (Math.abs(this.det(m)) < 1e-10) throw Error('المحدد صفر: لا يوجد معكوس');
    return this.rref(m.map((r,i) => [...r, ...r.map((_,j) => +(i===j))])).m.map(r => r.slice(n)); }
};

const Calc = {
  mount(host) {
    if (host.firstChild) return;
    const keys = ['sin','cos','tan','(',')','asin','acos','atan','^','√','ln','log','log2','!','%','π','e','C','P','mod','7','8','9','⌫','AC','4','5','6','×','÷','1','2','3','+','−','0','.','E','Ans','='];
    const labels = { C:'nCr', P:'nPr', E:'×10ˣ', '^':'xʸ' };
    host.innerHTML = `<div class="calc"><nav>${[['sci','علمية'],['base','أنظمة العد'],['mat','المصفوفات'],['stat','الإحصاء'],['unit','الوحدات']].map(([k,n]) => `<button data-tab="${k}">${n}</button>`).join('')}</nav>
    <section data-p="sci"><div class="screen" dir="ltr"><input class="cin" spellcheck="false" autocomplete="off" placeholder="0"><output></output></div>
      <div class="mem"><button class="deg">DEG</button>${['MC','MR','M+','M−'].map(m => `<button data-m="${m}">${m}</button>`).join('')}</div>
      <div class="keys" dir="ltr">${keys.map(k => `<button data-k="${k}" class="${/^[\d.]$/.test(k)?'num':k==='='?'eq':['AC','⌫'].includes(k)?'del':''}">${labels[k]||k}</button>`).join('')}</div><ul class="hist" dir="ltr"></ul></section>
    <section data-p="base"><label>عشري (10)<input data-b="10" dir="ltr"></label><label>ثنائي (2)<input data-b="2" dir="ltr"></label><label>ثماني (8)<input data-b="8" dir="ltr"></label><label>سادس عشر (16)<input data-b="16" dir="ltr"></label><small class="muted">أعداد صحيحة. اكتب في أي خانة وتتحول البقية.</small></section>
    <section data-p="mat"><p class="muted">كل صف في سطر، والقيم مفصولة بمسافة.</p><div class="two"><label>A<textarea class="ma" dir="ltr" rows="4">1 2\n3 4</textarea></label><label>B<textarea class="mb" dir="ltr" rows="4">5 6\n7 8</textarea></label></div>
      <div class="ops">${[['add','A+B'],['sub','A−B'],['mul','A×B'],['det','det(A)'],['inv','A⁻¹'],['tr','Aᵀ'],['rank','رتبة A'],['rref','الشكل المختزل']].map(([k,n]) => `<button class="btn" data-op="${k}">${n}</button>`).join('')}</div><pre class="mo" dir="ltr"></pre></section>
    <section data-p="stat"><label>البيانات (مفصولة بفواصل أو مسافات)<textarea class="sd" dir="ltr" rows="3" placeholder="4, 8, 15, 16, 23, 42"></textarea></label><div class="so"></div></section>
    <section data-p="unit"><label>النوع<select class="ut"></select></label><label>القيمة<input class="uv" type="number" value="1" dir="ltr"></label><div class="two"><label>من<select class="uf"></select></label><label>إلى<select class="uo"></select></label></div><div class="ur screen" dir="ltr"></div></section></div>`;
    const q = s => $(s, host);
    const tab = k => { $$('[data-p]',host).forEach(e => e.hidden = e.dataset.p !== k); $$('[data-tab]',host).forEach(e => e.classList.toggle('on', e.dataset.tab === k)); };
    $$('[data-tab]',host).forEach(b => b.onclick = () => tab(b.dataset.tab)); tab('sci');
    /* علمية */
    const input = q('.cin'), out = q('output'); let deg = true, ans = 0, M = 0, done = false;
    const run = () => { try { return MathX.evaluate(input.value, deg, ans); } catch (e) { return e; } };
    const preview = () => { const r = run(); out.textContent = input.value && typeof r === 'number' ? '= ' + MathX.fmt(r) : ''; };
    const equals = () => { if (!input.value) return; const r = run(); if (typeof r !== 'number') return out.textContent = r.message;
      const li = document.createElement('li'); li.textContent = `${input.value} = ${MathX.fmt(r)}`; const expr = input.value; li.onclick = () => { input.value = expr; preview(); }; q('.hist').prepend(li);
      ans = r; input.value = MathX.fmt(r); out.textContent = ''; done = true; };
    const press = k => {
      if (k === '=') return equals();
      if (k === 'AC') input.value = '';
      else if (k === '⌫') input.value = input.value.replace(/(a?(sin|cos|tan)\(|log2\(|log\(|ln\(|√\(|Ans|mod|.)$/,'');
      else { if (done && /^[\d.π(e]$|sin|cos|tan|log|ln|√/.test(k)) input.value = '';
        input.value += /^(a?(sin|cos|tan)|ln|log2?|√)$/.test(k) ? k + '(' : k; }
      done = false; preview();
    };
    $$('[data-k]',host).forEach(b => b.onclick = () => press(b.dataset.k));
    input.oninput = () => { done = false; preview(); }; input.onkeydown = e => { if (e.key === 'Enter') equals(); };
    q('.deg').onclick = e => { deg = !deg; e.target.textContent = deg ? 'DEG' : 'RAD'; preview(); };
    $$('[data-m]',host).forEach(b => b.onclick = () => { const k = b.dataset.m, r = run();
      if (k === 'MC') M = 0; else if (k === 'MR') { input.value += M < 0 ? `(${MathX.fmt(M)})` : MathX.fmt(M); preview(); } else if (typeof r === 'number' && input.value) M += k === 'M+' ? r : -r;
      App.toast('الذاكرة: ' + MathX.fmt(M)); });
    /* أنظمة العد */
    $$('[data-b]',host).forEach(i => i.oninput = () => { const b = +i.dataset.b, v = i.value.trim(), chars = '0123456789abcdef'.slice(0,b);
      const ok = new RegExp(`^[${chars}]+$`,'i').test(v); let n = 0n; if (ok) for (const c of v.toLowerCase()) n = n*BigInt(b) + BigInt(chars.indexOf(c));
      $$('[data-b]',host).forEach(o => { if (o !== i) o.value = ok ? n.toString(+o.dataset.b).toUpperCase() : (v ? 'غير صالح' : ''); }); });
    /* مصفوفات */
    const read = s => { const m = q(s).value.trim().split('\n').map(r => r.trim().split(/[\s,]+/).map(Number)); if (m.some(r => r.length !== m[0].length || r.some(x => !Number.isFinite(x)))) throw Error('تأكد من صحة المصفوفة'); return m; };
    const show = m => m.map(r => r.map(x => MathX.fmt(Math.abs(x) < 1e-10 ? 0 : x).padStart(9)).join(' ')).join('\n');
    $$('[data-op]',host).forEach(b => b.onclick = () => { try { const op = b.dataset.op, A = read('.ma'); let r;
      if (['add','sub','mul'].includes(op)) { const B = read('.mb');
        if (op === 'mul') { if (A[0].length !== B.length) throw Error('أعمدة A يجب أن تساوي صفوف B'); r = show(A.map(row => B[0].map((_,j) => row.reduce((s,x,k) => s + x*B[k][j], 0)))); }
        else { if (A.length !== B.length || A[0].length !== B[0].length) throw Error('الرتبتان غير متساويتين'); r = show(A.map((row,i) => row.map((x,j) => op === 'add' ? x+B[i][j] : x-B[i][j]))); } }
      else if (op === 'det') { if (A.length !== A[0].length) throw Error('المصفوفة ليست مربعة'); r = MathX.fmt(MathX.det(A)); }
      else if (op === 'inv') r = show(MathX.inverse(A)); else if (op === 'tr') r = show(A[0].map((_,j) => A.map(x => x[j])));
      else if (op === 'rank') r = String(MathX.rref(A).rank); else r = show(MathX.rref(A).m);
      q('.mo').textContent = r; } catch (e) { q('.mo').textContent = e.message; } });
    /* إحصاء */
    q('.sd').oninput = e => { const d = e.target.value.split(/[\s,،;]+/).filter(Boolean).map(Number); if (!d.length || d.some(x => !Number.isFinite(x))) return q('.so').innerHTML = '';
      const n = d.length, a = [...d].sort((x,y) => x-y), sum = d.reduce((x,y) => x+y, 0), mean = sum/n, med = n%2 ? a[n>>1] : (a[n/2-1]+a[n/2])/2;
      const c = new Map(); a.forEach(x => c.set(x,(c.get(x)||0)+1)); const mx = Math.max(...c.values()), mode = mx > 1 ? [...c].filter(x => x[1] === mx).map(x => x[0]).join('، ') : 'لا يوجد';
      const ss = d.reduce((s,x) => s + (x-mean)**2, 0), f = MathX.fmt;
      q('.so').innerHTML = [['العدد',n],['المجموع',f(sum)],['الوسط الحسابي',f(mean)],['الوسيط',f(med)],['المنوال',mode],['الأصغر',a[0]],['الأكبر',a[n-1]],['المدى',f(a[n-1]-a[0])],['تباين المجتمع',f(ss/n)],['انحراف المجتمع',f(Math.sqrt(ss/n))],['تباين العينة',n>1?f(ss/(n-1)):'—'],['انحراف العينة',n>1?f(Math.sqrt(ss/(n-1))):'—']].map(([k,v]) => `<p><span>${k}</span><b dir="ltr">${v}</b></p>`).join(''); };
    /* وحدات */
    const U = { 'الطول':{'متر':1,'كيلومتر':1000,'سنتيمتر':.01,'مليمتر':.001,'ميل':1609.344,'قدم':.3048,'بوصة':.0254}, 'الكتلة':{'كيلوجرام':1,'جرام':.001,'طن':1000,'رطل':.45359237},
      'تخزين البيانات':{'بايت':1,'بت':.125,'كيلوبايت':1024,'ميجابايت':1048576,'جيجابايت':1073741824,'تيرابايت':1099511627776}, 'الزمن':{'ثانية':1,'دقيقة':60,'ساعة':3600,'يوم':86400}, 'الحرارة':{'مئوية':0,'فهرنهايت':0,'كلفن':0} };
    const opts = a => a.map(x => `<option>${x}</option>`).join('');
    const conv = () => { const t = q('.ut').value, v = +q('.uv').value, a = q('.uf').value, b = q('.uo').value; let r;
      if (t === 'الحرارة') { const c = a === 'مئوية' ? v : a === 'كلفن' ? v-273.15 : (v-32)*5/9; r = b === 'مئوية' ? c : b === 'كلفن' ? c+273.15 : c*9/5+32; } else r = v*U[t][a]/U[t][b];
      q('.ur').textContent = MathX.fmt(r); };
    q('.ut').innerHTML = opts(Object.keys(U)); q('.ut').onchange = () => { const k = Object.keys(U[q('.ut').value]); q('.uf').innerHTML = q('.uo').innerHTML = opts(k); q('.uo').selectedIndex = 1; conv(); };
    $$('.uv,.uf,.uo',host).forEach(e => e.oninput = conv); q('.ut').onchange();
  }
};
