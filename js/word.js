'use strict';
/* محرر نصوص شبيه بـ Word */
const Word = {
  mount(host) {
    if (host.firstChild) return;
    const b = (cmd, label, title) => `<button data-c="${cmd}" title="${title}">${label}</button>`;
    host.innerHTML = `<div class="word">
    <div class="w-bar">
      <input class="w-name" placeholder="اسم المستند" maxlength="60">
      <button data-a="new" title="جديد">📄 جديد</button><button data-a="open" title="فتح">📂 فتح</button><button data-a="doc">💾 Word</button><button data-a="html">HTML</button><button data-a="txt">TXT</button><button data-a="print" title="طباعة أو حفظ PDF">🖨️ طباعة / PDF</button>
    </div>
    <div class="w-bar tools">
      ${b('undo','↶','تراجع')}${b('redo','↷','إعادة')}
      <select data-s="formatBlock" title="نمط"><option value="p">نص عادي</option><option value="h1">عنوان 1</option><option value="h2">عنوان 2</option><option value="h3">عنوان 3</option><option value="blockquote">اقتباس</option><option value="pre">شفرة</option></select>
      <select data-s="fontName" title="الخط">${['Cairo','Arial','Tahoma','Times New Roman','Courier New','Georgia','Verdana'].map(f => `<option>${f}</option>`).join('')}</select>
      <select data-s="fontSize" title="الحجم">${[[1,10],[2,13],[3,16],[4,18],[5,24],[6,32],[7,48]].map(([v,n]) => `<option value="${v}" ${v===3?'selected':''}>${n}</option>`).join('')}</select>
      ${b('bold','<b>B</b>','عريض')}${b('italic','<i>I</i>','مائل')}${b('underline','<u>U</u>','تسطير')}${b('strikeThrough','<s>S</s>','يتوسطه خط')}${b('subscript','x₂','منخفض')}${b('superscript','x²','مرتفع')}
      <label title="لون الخط">A<input type="color" data-s="foreColor" value="#d02020"></label><label title="تظليل">🖍<input type="color" data-s="hiliteColor" value="#fff27a"></label>
      ${b('justifyRight','⇥','محاذاة يمين')}${b('justifyCenter','↔','توسيط')}${b('justifyLeft','⇤','محاذاة يسار')}${b('justifyFull','☰','ضبط')}
      ${b('insertUnorderedList','• قائمة','قائمة نقطية')}${b('insertOrderedList','1. قائمة','قائمة مرقمة')}${b('indent','→|','زيادة المسافة')}${b('outdent','|←','إنقاص المسافة')}
      <button data-a="rtl">RTL</button><button data-a="ltr">LTR</button>
      <button data-a="table">▦ جدول</button><button data-a="image">🖼 صورة</button><button data-a="link">🔗 رابط</button>${b('insertHorizontalRule','―','خط أفقي')}<button data-a="date">📅</button><button data-a="find">🔍 بحث واستبدال</button>${b('removeFormat','⌫ تنسيق','مسح التنسيق')}${b('selectAll','تحديد الكل','تحديد الكل')}
    </div>
    <div class="w-find" hidden><input class="f1" placeholder="ابحث عن"><input class="f2" placeholder="استبدل بـ"><button data-a="next">التالي</button><button data-a="all">استبدال الكل</button></div>
    <div class="w-paper"><div class="w-doc" contenteditable="true" dir="rtl"></div></div>
    <div class="w-status"></div>
    <input type="file" class="w-file" accept=".html,.htm,.txt,.doc" hidden><input type="file" class="w-img" accept="image/*" hidden></div>`;
    const q = s => $(s, host), doc = q('.w-doc'), name = q('.w-name');
    const key = () => 'doc.' + (App.user()?.id || 'guest');
    /* تنقية المحتوى المستورد من أي شفرة تنفيذية */
    const safe = html => { const d = new DOMParser().parseFromString(html, 'text/html');
      d.querySelectorAll('script,style,iframe,object,embed,link,meta,base,form,svg,math').forEach(e => e.remove());
      d.body.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|action|formaction|xlink:href)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text)/i.test(a.value))) e.removeAttribute(a.name); }));
      return d.body.innerHTML; };
    let owner, timer, range;
    const status = () => { const t = doc.innerText.trim(); q('.w-status').textContent = `الكلمات: ${t ? t.split(/\s+/).length : 0} · الأحرف: ${t.replace(/\n/g,'').length} · يحفظ تلقائياً`; };
    const save = () => { store.set(owner, { name: name.value, html: doc.innerHTML }); };
    const changed = () => { status(); clearTimeout(timer); timer = setTimeout(save, 400); };
    this.load = () => { if (owner === key()) return; owner = key(); const d = store.get(owner, { name: 'مستند جديد', html: '' }); name.value = d.name; doc.innerHTML = safe(d.html); status(); };
    this.load();
    doc.oninput = changed; name.oninput = changed;
    document.addEventListener('selectionchange', () => { const s = getSelection(); if (s.rangeCount && doc.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); });
    const restore = () => { doc.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
    const exec = (c, v) => { restore(); document.execCommand(c, false, v); changed(); };
    $$('.tools button', host).forEach(x => x.onmousedown = e => e.preventDefault());
    $$('[data-c]', host).forEach(x => x.onclick = () => exec(x.dataset.c));
    $$('[data-s]', host).forEach(x => x.onchange = () => exec(x.dataset.s, x.value));
    const file = () => (name.value.trim() || 'مستند').replace(/[\\/:*?"<>|]/g,'-');
    const full = () => `<!doctype html><html dir="${doc.dir}"><head><meta charset="utf-8"><title>${esc(file())}</title><style>body{font-family:Cairo,Arial;line-height:1.8}table{border-collapse:collapse;width:100%}td{border:1px solid #888;padding:6px}img{max-width:100%}</style></head><body>${doc.innerHTML}</body></html>`;
    const ask = (title, fields, run) => App.modal(`<h3>${title}</h3>${fields.map(([id,l,v]) => `<label>${l}<input id="${id}" value="${v}"></label>`).join('')}`, [{text:'إلغاء',cls:'ghost'},{text:'موافق',run:() => run(fields.map(f => $('#'+f[0]).value.trim()))}]);
    const A = {
      new: () => App.modal('<h3>مستند جديد؟</h3><p>سيمسح المستند الحالي. احفظ نسخة منه أولاً إن احتجت.</p>', [{text:'إلغاء',cls:'ghost'},{text:'جديد',run:() => { doc.innerHTML = ''; name.value = 'مستند جديد'; changed(); }}]),
      open: () => q('.w-file').click(), image: () => q('.w-img').click(),
      doc: () => Report.save(new Blob(['﻿', full()], { type: 'application/msword' }), file() + '.doc'),
      html: () => Report.save(new Blob([full()], { type: 'text/html' }), file() + '.html'),
      txt: () => Report.save(new Blob(['﻿', doc.innerText], { type: 'text/plain;charset=utf-8' }), file() + '.txt'),
      print: () => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }; f.srcdoc = full(); document.body.append(f); },
      rtl: () => { doc.dir = 'rtl'; }, ltr: () => { doc.dir = 'ltr'; },
      table: () => ask('إدراج جدول', [['tr','عدد الصفوف',3],['tc','عدد الأعمدة',3]], ([r,c]) => { r = Math.min(50, +r || 1); c = Math.min(12, +c || 1); exec('insertHTML', `<table><tbody>${('<tr>' + '<td><br></td>'.repeat(c) + '</tr>').repeat(r)}</tbody></table><p><br></p>`); }),
      link: () => ask('إدراج رابط', [['lu','العنوان','https://']], ([u]) => { if (/^(https?:|mailto:)/i.test(u)) { restore(); if (getSelection().isCollapsed) exec('insertHTML', `<a href="${esc(u)}">${esc(u)}</a>`); else exec('createLink', u); } else App.toast('رابط غير صالح'); }),
      date: () => exec('insertText', new Date().toLocaleDateString('ar-EG', { dateStyle: 'full' })),
      find: () => q('.w-find').hidden = !q('.w-find').hidden,
      next: () => { const t = q('.f1').value; if (!t) return; if (!window.find?.(t, false, false, true) || !doc.contains(getSelection().anchorNode)) { getSelection().removeAllRanges(); App.toast('لا توجد نتائج أخرى'); } },
      all: () => { const a = q('.f1').value, z = q('.f2').value; if (!a) return; let n = 0; const w = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT); let node; while ((node = w.nextNode())) { const p = node.data.split(a); if (p.length > 1) { n += p.length-1; node.data = p.join(z); } } changed(); App.toast(`تم استبدال ${n}`); }
    };
    $$('[data-a]', host).forEach(x => x.onclick = () => A[x.dataset.a]());
    q('.w-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; const t = await f.text(); doc.innerHTML = /<\w+[^>]*>/.test(t) && !/\.txt$/i.test(f.name) ? safe(t) : esc(t).replace(/\n/g,'<br>'); name.value = f.name.replace(/\.\w+$/,''); changed(); e.target.value = ''; };
    q('.w-img').onchange = e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const k = Math.min(1, 900/img.width), c = document.createElement('canvas'); c.width = img.width*k; c.height = img.height*k; c.getContext('2d').drawImage(img,0,0,c.width,c.height); exec('insertImage', c.toDataURL('image/jpeg', .8)); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(f); e.target.value = ''; };
  }
};
const _open = App.openTools.bind(App);
App.openTools = w => { _open(w); Word.load(); };
