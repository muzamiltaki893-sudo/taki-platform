'use strict';
/* الألعاب الخمس */
const GAMES = {
  memory: ['🧠','مطابقة الصور'], snake: ['🐍','لعبة الثعبان'], words: ['🔤','ترتيب الجمل الإنجليزية'], soldiers: ['🪖','تدمير الجنود'], planes: ['✈️','تدمير الطائرات']
};
App.pages.games = (v, id) => {
  const p = App.header(v, id && GAMES[id] ? GAMES[id][1] : 'الألعاب');
  if (!GAMES[id]) { p.innerHTML = `<div class="game-list">${Object.entries(GAMES).map(([k,[i,n]]) => `<a href="#games/${k}"><span>${i}</span><b>${n}</b><small>أفضل نتيجة: ${best(k)}</small></a>`).join('')}</div>`; return; }
  p.innerHTML = `<a class="btn ghost" href="#games">‹ كل الألعاب</a><div class="g-info"><span id="gScore"></span><span>🏅 الأفضل: <b id="gBest">${best(id)}</b></span></div><div id="stage"></div>`;
  Games[id]($('#stage'));
};
const bestKey = k => `best.${App.user().id}.${k}`;
const best = k => store.get(bestKey(k), 0);
const record = (k, v) => { if (v > best(k)) { store.set(bestKey(k), v); $('#gBest').textContent = v; } };
const score = t => $('#gScore').textContent = t;

/* حلقة رسم وتحكم مشتركة لألعاب الحركة */
function arcade(stage, { w, h, pad, hint, init, step, draw }) {
  stage.innerHTML = `<div class="screen-wrap"><canvas width="${w}" height="${h}"></canvas><div class="over"><p>${hint}</p><button class="btn big">▶ ابدأ</button></div></div><div class="pad ${pad.length>3?'cross':''}" dir="ltr">${pad.map(([k,l]) => `<button data-p="${k}">${l}</button>`).join('')}</div>`;
  const cv = $('canvas',stage), g = cv.getContext('2d'), over = $('.over',stage), keys = {}, tap = [];
  const map = { ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', ' ':'fire' };
  const down = k => { if (!keys[k]) tap.push(k); keys[k] = true; }, up = k => keys[k] = false;
  const kd = e => { const k = map[e.key]; if (k && $('#tools').hidden) { e.preventDefault(); down(k); } }, ku = e => { const k = map[e.key]; if (k) up(k); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  $$('[data-p]',stage).forEach(b => { const k = b.dataset.p;
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); down(k); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => up(k); b.oncontextmenu = e => e.preventDefault(); });
  let sx, sy; cv.onpointerdown = e => { sx = e.clientX; sy = e.clientY; };
  cv.onpointerup = e => { const dx = e.clientX-sx, dy = e.clientY-sy; if (Math.max(Math.abs(dx),Math.abs(dy)) > 25) tap.push(Math.abs(dx) > Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up')); };
  let raf, st = init(), running = false, last = 0, acc = 0;
  const loop = t => { raf = requestAnimationFrame(loop); acc += Math.min(100, t - last); last = t;
    while (running && acc >= 1000/60) { acc -= 1000/60; const end = step(st, keys, tap); tap.length = 0;
      if (end) { running = false; over.hidden = false; $('p',over).textContent = end; $('button',over).textContent = '↻ العب مجدداً'; } }
    if (!running) acc = 0; draw(g, st); };
  $('button',over).onclick = e => { e.target.blur(); st = init(); tap.length = 0; over.hidden = true; running = true; };
  draw(g, st); raf = requestAnimationFrame(t => { last = t; loop(t); });
  App.cleanup = () => { cancelAnimationFrame(raf); removeEventListener('keydown',kd); removeEventListener('keyup',ku); };
}
const hit = (a, b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
const boom = (s, x, y, c = '#ffb020') => { for (let i = 0; i < 14; i++) s.fx.push({ x, y, vx: (Math.random()-.5)*7, vy: (Math.random()-.5)*7, t: 28, c }); };
const fxStep = s => { s.fx.forEach(p => { p.x += p.vx; p.y += p.vy; p.t--; }); s.fx = s.fx.filter(p => p.t > 0); };
const fxDraw = (g, s) => s.fx.forEach(p => { g.fillStyle = p.c; g.fillRect(p.x, p.y, 4, 4); });
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

const Games = {
  memory(stage) {
    let timer; const start = () => {
      const pics = shuffle(['🍎','🚀','⚽','🐱','🌙','🎸','🌴','🐠','🚗','🎁','🦁','🍉']).slice(0,8);
      let open = [], moves = 0, found = 0, lock = false;
      stage.innerHTML = `<div class="memory">${shuffle([...pics,...pics]).map(x => `<button data-v="${x}"><span></span></button>`).join('')}</div><button class="btn" id="again">↻ لعبة جديدة</button>`;
      score('المحاولات: 0'); $('#again').onclick = () => { clearTimeout(timer); start(); };
      $$('[data-v]',stage).forEach(c => c.onclick = () => {
        if (lock || c.classList.contains('open')) return;
        c.classList.add('open'); c.firstChild.textContent = c.dataset.v; open.push(c);
        if (open.length < 2) return;
        score(`المحاولات: ${++moves}`); const [a,b] = open; open = [];
        if (a.dataset.v === b.dataset.v) { a.classList.add('done'); b.classList.add('done'); Sound.play([600,800]); if (++found === 8) { const pts = Math.max(10, 1000-(moves-8)*50); record('memory',pts); score(`🎉 فزت في ${moves} محاولة · النتيجة ${pts}`); } }
        else { lock = true; timer = setTimeout(() => { [a,b].forEach(x => { x.classList.remove('open'); x.firstChild.textContent = ''; }); lock = false; }, 800); }
      });
    };
    start(); App.cleanup = () => clearTimeout(timer);
  },
  words(stage) {
    const S = ['I go to school every day','She is reading a book','The students are in the library','We study computer science','He can write good programs','They played football yesterday','My father works in a bank','Data is stored in the database','Do you like English language','The teacher explains the lesson','I have never seen the sea','This computer is very fast','She will visit her family tomorrow','Practice makes you better','The internet connects people around the world','We must protect our passwords','He was writing an email when I arrived','Knowledge is more valuable than money','Our college is in Omdurman','Algorithms solve problems step by step'];
    let set = shuffle(S).slice(0,10), n = 0, pts = 0;
    const show = () => {
      if (n >= set.length) { record('words',pts); stage.innerHTML = `<div class="card center"><div class="trophy">🎉</div><h2>نتيجتك ${pts} من ${set.length*10}</h2><button class="btn" id="again">العب مجدداً</button></div>`; $('#again').onclick = () => { set = shuffle(S).slice(0,10); n = pts = 0; show(); }; return; }
      const words = set[n].split(' '); let bank = shuffle(words.map((w,i) => ({w,i}))), pick = [], tried = false;
      if (bank.map(x => x.w).join(' ') === set[n]) bank.reverse();
      score(`الجملة ${n+1}/${set.length} · النقاط ${pts}`);
      const draw = (msg = '') => {
        const chip = (x, from) => `<button data-i="${x.i}" data-f="${from}">${x.w}</button>`;
        stage.innerHTML = `<p class="center">رتّب الكلمات لتكوين جملة صحيحة</p><div class="answer" dir="ltr">${pick.map(x => chip(x,'p')).join('')}</div><div class="bank" dir="ltr">${bank.map(x => chip(x,'b')).join('')}</div><p class="center">${msg}</p><div class="row"><button class="btn" id="chk" ${bank.length?'disabled':''}>تحقق</button><button class="btn ghost" id="skip">تخطي وإظهار الحل</button></div>`;
        $$('[data-i]',stage).forEach(b => b.onclick = () => { const [from,to] = b.dataset.f === 'b' ? [bank,pick] : [pick,bank]; to.push(...from.splice(from.findIndex(x => x.i === +b.dataset.i),1)); draw(); });
        const next = html => { stage.innerHTML = `<div class="card center">${html}<button class="btn" id="nx">التالي</button></div>`; $('#nx').onclick = () => { n++; show(); }; };
        $('#chk').onclick = () => { if (pick.map(x => x.w).join(' ') === set[n]) { pts += tried ? 5 : 10; record('words',pts); Sound.play([523,784]); next(`<h2>✅ صحيح!</h2><p dir="ltr">${set[n]}.</p>`); } else { tried = true; Sound.play([200]); draw('❌ حاول مرة أخرى'); } };
        $('#skip').onclick = () => next(`<h3>الحل:</h3><p dir="ltr">${set[n]}.</p>`);
      };
      draw();
    };
    show();
  },
  snake(stage) {
    const N = 20, C = 20;
    arcade(stage, { w: N*C, h: N*C, hint: 'استخدم الأزرار أو الأسهم أو السحب', pad: [['up','▲'],['left','◀'],['down','▼'],['right','▶']],
      init() { score('النقاط: 0'); return { body: [{x:8,y:10},{x:7,y:10},{x:6,y:10}], d: [1,0], q: [], food: {x:14,y:10}, n: 0, f: 0 }; },
      step(s, k, tap) {
        const D = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
        tap.forEach(t => { const d = D[t], l = s.q.at(-1) || s.d; if (d && d[0] !== -l[0] && d[1] !== -l[1] && s.q.length < 3) s.q.push(d); });
        if (++s.f < Math.max(5, 10 - (s.n/50|0))) return; s.f = 0; s.d = s.q.shift() || s.d;
        const h = { x: s.body[0].x + s.d[0], y: s.body[0].y + s.d[1] }, eat = h.x === s.food.x && h.y === s.food.y;
        if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || s.body.slice(0, eat ? undefined : -1).some(p => p.x === h.x && p.y === h.y)) { Sound.play([200,150]); return `انتهت اللعبة · نقاطك ${s.n}`; }
        s.body.unshift(h);
        if (eat) { s.n += 10; score('النقاط: ' + s.n); record('snake', s.n); Sound.play([700]);
          const free = []; for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!s.body.some(p => p.x === x && p.y === y)) free.push({x,y});
          if (!free.length) return 'فزت! ملأت الشاشة 🏆'; s.food = free[Math.random()*free.length|0]; } else s.body.pop();
      },
      draw(g, s) { for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) rect(g, (x+y)%2 ? '#0d2447' : '#102b55', x*C, y*C, C, C);
        g.fillStyle = '#ff4d5e'; g.beginPath(); g.arc(s.food.x*C+10, s.food.y*C+10, 8, 0, 7); g.fill();
        s.body.forEach((p,i) => rect(g, i ? '#2fbf62' : '#8dffab', p.x*C+1, p.y*C+1, C-2, C-2)); }
    });
  },
  soldiers(stage) {
    const W = 400, H = 300, G = 250;
    const man = (g, o, c, face) => { rect(g,c,o.x+5,o.y+14,14,18); g.fillStyle = '#e8b88a'; g.beginPath(); g.arc(o.x+12,o.y+9,7,0,7); g.fill(); rect(g,'#26361f',o.x+4,o.y,16,7); rect(g,'#222',face>0?o.x+14:o.x-6,o.y+19,16,4); rect(g,'#333',o.x+5,o.y+32,5,8); rect(g,'#333',o.x+14,o.y+32,5,8); };
    arcade(stage, { w: W, h: H, hint: 'تحرك، اقفز فوق الرصاص، وأطلق النار على الجنود', pad: [['left','◀'],['right','▶'],['up','⤒ قفز'],['fire','🔫 إطلاق']],
      init() { score('النقاط: 0 · ❤❤❤'); return { p: {x:188,y:G-40,w:24,h:40,vy:0,face:1,cd:0,safe:0}, e: [], b: [], eb: [], fx: [], n: 0, life: 3, t: 0 }; },
      step(s, k) {
        const p = s.p; s.t++;
        if (k.left) { p.x -= 3; p.face = -1; } if (k.right) { p.x += 3; p.face = 1; } p.x = Math.max(0, Math.min(W-p.w, p.x));
        if (k.up && p.y >= G-40) p.vy = -9; p.vy += .5; p.y = Math.min(G-40, p.y + p.vy); if (p.y >= G-40) p.vy = 0;
        if (p.cd) p.cd--; if (p.safe) p.safe--;
        if (k.fire && !p.cd) { p.cd = 14; s.b.push({ x: p.face>0 ? p.x+p.w : p.x-8, y: p.y+19, w: 8, h: 4, v: 8*p.face }); Sound.play([320]); }
        if (s.t % Math.max(40, 110 - s.n/5|0) === 1) { const left = Math.random() < .5; s.e.push({ x: left ? -24 : W, y: G-40, w: 24, h: 40, v: (left?1:-1)*(.7+Math.random()*.7), cd: 70 }); }
        s.e.forEach(e => { const d = p.x - e.x; e.face = Math.sign(d)||1; if (Math.abs(d) > 110 || e.x < 0 || e.x > W-24) e.x += e.v; if (--e.cd <= 0 && e.x > 0 && e.x < W-24) { e.cd = 100 + Math.random()*60; s.eb.push({ x: e.x+12, y: e.y+19, w: 7, h: 4, v: 3.5*e.face }); } });
        s.b.forEach(b => { b.x += b.v; const e = s.e.find(e => hit(b,e)); if (e) { s.e.splice(s.e.indexOf(e),1); b.x = -999; s.n += 10; boom(s, e.x+12, e.y+20); record('soldiers', s.n); Sound.play([150]); } });
        s.eb.forEach(b => b.x += b.v);
        if (!p.safe) { const b = s.eb.find(b => hit(b,p)), e = s.e.find(e => hit(e,p)); if (b || e) { s.life--; p.safe = 90; boom(s,p.x+12,p.y+20,'#ff4d5e'); if (b) s.eb.splice(s.eb.indexOf(b),1); if (e) s.e.splice(s.e.indexOf(e),1); } }
        s.b = s.b.filter(b => b.x > -10 && b.x < W); s.eb = s.eb.filter(b => b.x > -10 && b.x < W); fxStep(s);
        score(`النقاط: ${s.n} · ${'❤'.repeat(s.life) || '💔'}`);
        if (s.life <= 0) return `انتهت اللعبة · نقاطك ${s.n}`;
      },
      draw(g, s) { rect(g,'#8ccaf5',0,0,W,H); g.fillStyle = '#6f9a75'; g.beginPath(); g.moveTo(0,G); g.lineTo(90,140); g.lineTo(180,G); g.lineTo(290,120); g.lineTo(W,G); g.fill(); rect(g,'#b98a52',0,G,W,H-G); rect(g,'#3f9142',0,G,W,8);
        if (!(s.p.safe % 10 > 5)) man(g, s.p, '#1457c8', s.p.face); s.e.forEach(e => man(g, e, '#8a3030', e.face||1));
        s.b.forEach(b => rect(g,'#fff200',b.x,b.y,b.w,b.h)); s.eb.forEach(b => rect(g,'#d3101f',b.x,b.y,b.w,b.h)); fxDraw(g,s); }
    });
  },
  planes(stage) {
    const W = 360, H = 460;
    const jet = (g, o, c, dir) => { g.save(); g.translate(o.x+o.w/2, o.y+o.h/2); g.scale(1, dir); g.fillStyle = c; g.beginPath();
      [[0,-20],[5,-6],[20,6],[20,11],[5,7],[3,13],[10,18],[10,20],[0,17],[-10,20],[-10,18],[-3,13],[-5,7],[-20,11],[-20,6],[-5,-6]].forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y)); g.fill(); rect(g,'#bfe9ff',-2,-11,4,8); g.restore(); };
    arcade(stage, { w: W, h: H, hint: 'حرّك طائرتك وأسقط طائرات العدو قبل أن تصلك', pad: [['left','◀'],['fire','🚀 إطلاق'],['right','▶']],
      init() { score('النقاط: 0 · ❤❤❤'); return { p: {x:160,y:400,w:40,h:40,cd:0,safe:0}, e: [], b: [], eb: [], fx: [], stars: Array.from({length:45},() => [Math.random()*W, Math.random()*H, Math.random()*2+.5]), n: 0, life: 3, t: 0 }; },
      step(s, k) {
        const p = s.p; s.t++;
        if (k.left) p.x -= 5; if (k.right) p.x += 5; p.x = Math.max(0, Math.min(W-40, p.x));
        if (p.cd) p.cd--; if (p.safe) p.safe--;
        if (k.fire && !p.cd) { p.cd = 12; s.b.push({ x: p.x+18, y: p.y-8, w: 4, h: 12 }); Sound.play([520]); }
        s.stars.forEach(q => { q[1] = (q[1] + q[2]) % H; });
        if (s.t % Math.max(24, 70 - s.n/12|0) === 1) s.e.push({ x: Math.random()*(W-40), y: -40, w: 40, h: 40, v: 1.4+Math.random()+Math.min(2,s.n/400), dx: Math.random()-.5, cd: 50+Math.random()*80 });
        s.e.forEach(e => { e.y += e.v; e.x += e.dx; if (e.x < 0 || e.x > W-40) e.dx *= -1; if (--e.cd === 0 && e.y < 260) { s.eb.push({ x: e.x+18, y: e.y+34, w: 5, h: 10 }); e.cd = 120; } });
        s.b.forEach(b => { b.y -= 9; const e = s.e.find(e => hit(b,e)); if (e) { s.e.splice(s.e.indexOf(e),1); b.y = -99; s.n += 10; boom(s,e.x+20,e.y+20); record('planes', s.n); Sound.play([130]); } });
        s.eb.forEach(b => b.y += 5);
        if (!p.safe) { const box = {x:p.x+8,y:p.y+8,w:24,h:28}, b = s.eb.find(b => hit(b,box)), e = s.e.find(e => hit(e,box)); if (b || e) { s.life--; p.safe = 90; boom(s,p.x+20,p.y+20,'#ff4d5e'); if (b) s.eb.splice(s.eb.indexOf(b),1); if (e) s.e.splice(s.e.indexOf(e),1); } }
        s.b = s.b.filter(b => b.y > -20); s.eb = s.eb.filter(b => b.y < H); s.e = s.e.filter(e => e.y < H); fxStep(s);
        score(`النقاط: ${s.n} · ${'❤'.repeat(s.life) || '💔'}`);
        if (s.life <= 0) return `انتهت اللعبة · نقاطك ${s.n}`;
      },
      draw(g, s) { rect(g,'#07152f',0,0,W,H); s.stars.forEach(q => rect(g,'#9db8e8',q[0],q[1],q[2],q[2]));
        if (!(s.p.safe % 10 > 5)) jet(g, s.p, '#2fbf8f', 1); s.e.forEach(e => jet(g, e, '#e0525f', -1));
        s.b.forEach(b => rect(g,'#ffe45c',b.x,b.y,b.w,b.h)); s.eb.forEach(b => rect(g,'#ff7a45',b.x,b.y,b.w,b.h)); fxDraw(g,s); }
    });
  }
};
