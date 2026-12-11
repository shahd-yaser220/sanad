// ============================================================
// صفحة تقديم الحالة (حساب الحالة)
// التقديم والمستندات محاكاة في المتصفح (localStorage)
// بنحفظ بيانات الملفات بس (الاسم والحجم)، مش محتوى الملف نفسه
// بعد الإرسال بنحوّل الطالب على صفحة "حالتي" mycase.html
// ============================================================
(function () {
  const session = getSession();
  const isCase = session && session.type === 'case';

  // ---------- بيانات الحساب ----------
  const accName = document.getElementById('accName');
  const accEmail = document.getElementById('accEmail');
  const accInitials = document.getElementById('accInitials');
  const accAction = document.getElementById('accAction');

  if (isCase) {
    accName.textContent = session.name;
    accEmail.textContent = session.email + ' · حساب حالة';
    accInitials.textContent = initialsOf(session.name);
    accAction.textContent = 'تسجيل الخروج';
    accAction.href = '#';
    accAction.onclick = function (e) {
      e.preventDefault();
      logout();
      location.reload();
    };
  }

  // ---------- المستندات المرفوعة ----------
  const drop = document.getElementById('drop');
  const input = document.getElementById('docs');
  const docList = document.getElementById('docList');
  const form = document.getElementById('caseForm');
  const formError = document.getElementById('formError');
  const banner = document.getElementById('sentBanner');
  const sentText = document.getElementById('sentText');
  const submitBtn = document.getElementById('submitBtn');
  let docs = [];

  function renderDocs() {
    docList.innerHTML = docs.map(function (f, i) {
      return '<div class="doc">' + docInner(f) +
             '<button type="button" data-i="' + i + '">حذف</button></div>';
    }).join('');
    docList.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        docs.splice(Number(b.dataset.i), 1);
        renderDocs();
      };
    });
  }

  input.onchange = function () {
    Array.prototype.forEach.call(input.files, function (f) {
      const dup = docs.some(function (d) { return d.name === f.name && d.size === f.size; });
      if (!dup) docs.push({ name: f.name, size: f.size, type: f.type || '' });
    });
    input.value = '';
    renderDocs();
  };

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('drag'); });
  });
  drop.addEventListener('drop', function (e) {
    Array.prototype.forEach.call(e.dataTransfer.files, function (f) {
      docs.push({ name: f.name, size: f.size, type: f.type || '' });
    });
    renderDocs();
  });

  // ---------- خطوات التوثيق ----------
  function setSteps(submitted) {
    document.querySelectorAll('.vstep').forEach(function (s) {
      const n = Number(s.dataset.step);
      s.classList.toggle('done', submitted && n === 1);
      s.classList.toggle('now', submitted ? n === 2 : n === 1);
    });
  }

  function showSent(data) {
    banner.hidden = false;
    const line = data.status === 'approved'
      ? 'طلبك «' + data.title + '» اتقبل واتنشر. تقدر تتابع حالته من صفحة حالتي.'
      : 'طلبك «' + data.title + '» قيد فحص المستندات أونلاين. المراجعة أونلاين والنتيجة بتظهر في حسابك على المنصة.';
    banner.innerHTML =
      '<b>' + (data.status === 'approved' ? 'حالتك منشورة ✓' : 'تم استلام طلبك ✓') + '</b>' +
      '<p>' + esc(line) + '</p>' +
      '<p style="margin-top:10px"><a class="btn btn-light" href="mycase.html">افتح صفحة حالتي</a></p>';
    sentText.hidden = true;
    setSteps(true);
    submitBtn.textContent = 'تحديث الطلب وإعادة الإرسال';
  }

  // ---------- تحميل تقديم محفوظ ----------
  const saved = mySubmission();

  if (saved) {
    document.getElementById('caseTitle').value = saved.title || '';
    document.getElementById('caseOrg').value = saved.org || '';
    document.getElementById('caseCategory').value = saved.category || 'رسوم دراسية';
    document.getElementById('caseAmount').value = saved.amount || '';
    document.getElementById('caseStory').value = saved.story || '';
    docs = Array.isArray(saved.docs) ? saved.docs.slice() : [];
    renderDocs();
    showSent(saved);
    if (saved.status === 'approved') {
      form.hidden = true;
      setSteps(true);
    }
  } else {
    setSteps(false);
  }

  // ---------- الإرسال ----------
  form.onsubmit = function (e) {
    e.preventDefault();
    const title = document.getElementById('caseTitle').value.trim();
    const org = document.getElementById('caseOrg').value.trim();
    const category = document.getElementById('caseCategory').value;
    const amount = Number(document.getElementById('caseAmount').value);
    const story = document.getElementById('caseStory').value.trim();
    formError.textContent = '';

    if (title.length < 5) { formError.textContent = 'اكتب عنواناً واضحاً للحالة.'; return; }
    if (org.length < 3) { formError.textContent = 'اكتب اسم الجامعة أو الجهة.'; return; }
    if (!amount || amount < 500) { formError.textContent = 'اكتب المبلغ المطلوب (500 ج.م على الأقل).'; return; }
    if (story.length < 20) { formError.textContent = 'اكتب وصفاً للحالة (20 حرفاً على الأقل).'; return; }
    if (docs.length === 0) { formError.textContent = 'ارفع مستنداً واحداً على الأقل.'; return; }

    // بنحدّث نفس الطلب لو موجود، وبنرجّعه "قيد الفحص" لحد ما المسؤول يراجعه
    const list = getSubmissions();
    let sub = list.filter(function (x) { return x.email === session.email; }).pop();
    if (!sub) {
      sub = { id: 'sub-' + Date.now(), email: session.email, name: session.name, caseId: null };
      list.push(sub);
    }
    sub.title = title;
    sub.org = org;
    sub.category = category;
    sub.amount = amount;
    sub.story = story;
    sub.docs = docs;
    sub.submittedAt = new Date().toISOString();
    sub.status = 'review';
    sub.decidedAt = null;
    sub.reason = '';
    saveSubmissions(list);

    // بعد الإرسال: صفحة "حالتي" عشان يتابع خط الحالة والنتيجة
    location.href = 'mycase.html';
  };
})();
