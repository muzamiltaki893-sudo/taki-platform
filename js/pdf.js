'use strict';
/* مولد PDF بدون مكتبات: يرسم التقرير على canvas (دعم كامل للعربية) ثم يضمّنه في ملف PDF */
const Report = {
  W: 1240, H: 1754,
  async download(u) {
    App.toast('جارٍ تجهيز التقرير...');
    await document.fonts?.ready;
    const logo = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'assets/logo-full.jpg'; });
    let pages = this.draw(u, logo), jpgs;
    try { jpgs = pages.map(c => c.toDataURL('image/jpeg', .92)); }
    catch { jpgs = this.draw(u, null).map(c => c.toDataURL('image/jpeg', .92)); } // عند فتح الملف محلياً قد يمنع المتصفح تضمين الصورة
    this.save(this.build(jpgs.map(d => atob(d.split(',')[1]))), `تقرير-${u.name}.pdf`);
  },
  draw(u, logo) {
    const { W, H } = this, s = App.stats(u), pages = []; let c, g, y;
    const text = (t, x, yy, size = 28, color = '#10244f', bold = false, align = 'right', max) => {
      g.font = `${bold?'bold ':''}${size}px Cairo, Tahoma, Arial`; g.fillStyle = color; g.textAlign = align; g.direction = 'rtl'; g.fillText(t, x, yy, max);
    };
    const box = (x, yy, w, h, col) => { g.fillStyle = col; g.fillRect(x, yy, w, h); };
    const page = () => {
      c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); pages.push(c);
      box(0,0,W,H,'#fff'); box(0,0,W,14,'#06358a'); box(0,14,W,6,'#1f9d55');
      text('كلية علوم الحاسوب وتقانة المعلومات - جامعة أم درمان الإسلامية', W/2, H-40, 20, '#6b7a99', false, 'center');
      text(String(pages.length), 70, H-40, 20, '#6b7a99', false, 'left'); y = 90;
    };
    const room = h => { if (y + h > H - 90) { page(); return true; } return false; };
    const title = t => { room(180); y += 55; box(W-76, y-28, 8, 36, '#1f9d55'); text(t, W-90, y, 32, '#06358a', true); y += 36; };
    const table = (head, rows, widths) => {
      const row = (cells, i, isHead) => {
        box(60, y, W-120, 48, isHead ? '#06358a' : i%2 ? '#eef3fd' : '#fff');
        let x = W - 60;
        cells.forEach((t, j) => { text(String(t), x - widths[j]/2, y+32, 22, isHead ? '#fff' : '#10244f', isHead, 'center', widths[j]-14); x -= widths[j]; });
        y += 48;
      };
      room(100); row(head, 0, true);
      rows.forEach((r, i) => { if (room(48)) row(head, 0, true); row(r, i); });
    };
    page();
    if (logo) g.drawImage(logo, 60, 50, 210, 210);
    text('التقرير الأكاديمي للطالب', W-60, 105, 46, '#06358a', true);
    text('كلية علوم الحاسوب وتقانة المعلومات', W-60, 160, 28);
    text('منصة الاختبارات الإلكترونية', W-60, 205, 26, '#6b7a99');
    y = 270; title('بيانات الطالب');
    table(['البيان','القيمة'], [['الاسم',u.name],['القسم',u.dept],['الفرقة',u.year],['تاريخ إنشاء الحساب',dateStr(u.created)],['تاريخ التقرير',dateStr(Date.now())]], [350,770]);
    title('الملخص العام');
    table(['المؤشر','القيمة'], [['النقاط',u.points],['عدد الاختبارات',s.count],['الاختبارات الناجحة (50% فأكثر)',s.passed],['متوسط النتائج',s.count?s.avg+'%':'—'],['أعلى نتيجة',s.count?s.best+'%':'—'],['الإجابات الصحيحة',`${s.correct} من ${s.total}`],['إجمالي وقت الاختبارات (دقيقة:ثانية)',timeStr(s.seconds)],['التقدير العام',s.count?grade(s.avg):'—']], [560,560]);
    title('الأداء حسب المادة');
    table(['المادة','المحاولات','المتوسط','الأفضل','التقدير'], s.bySubject.map(x => [x.name,x.n,x.avg+'%',x.best+'%',grade(x.avg)]), [440,160,160,160,200]);
    title('سجل الاختبارات الكامل');
    table(['التاريخ','المادة','النتيجة','النسبة','الزمن','النقاط'], u.history.map(x => [dateStr(x.date),subject(x.subject).name,`${x.correct} من ${x.total}`,x.percent+'%',timeStr(x.seconds),x.points]), [200,400,160,130,115,115]);
    if (!u.history.length) { y += 40; text('لا توجد اختبارات مسجلة بعد.', W-70, y, 24); }
    return pages;
  },
  build(images) {
    const objs = [], add = s => objs.push(s);
    add('<< /Type /Catalog /Pages 2 0 R >>'); add('');
    const kids = [];
    images.forEach(img => {
      const n = objs.length + 1, content = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
      add(`<< /Type /XObject /Subtype /Image /Width ${this.W} /Height ${this.H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n${img}\nendstream`);
      add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      kids.push(`${n} 0 R`);
    });
    objs[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    let out = '%PDF-1.4\n'; const off = [];
    objs.forEach((o, i) => { off.push(out.length); out += `${i+1} 0 obj\n${o}\nendobj\n`; });
    const x = out.length;
    out += `xref\n0 ${objs.length+1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10,'0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
  },
  save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
};
