// ============================================================
// صفحة "حالتي" (حساب الحالة)
// بتقرأ الطلب المحفوظ في sanadSubmissions وبتعرض خط الحالة والنتيجة
// ============================================================
(function () {
  const session = getSession();
  const body = document.getElementById('mycaseBody');
  if (!session || !body) return;
  if (session.type !== 'case') { location.replace('index.html'); return; }

  const sub = mySubmission();

  // مفيش طلب لسه
  if (!sub) {
    body.innerHTML =
      '<div class="empty">لسه مفيش طلب مقدم على الحساب ده.<br><br>' +
      '<a class="btn" href="submit.html">قدّم حالتك للتوثيق</a></div>';
    return;
  }

  const status = sub.status || 'review';
  const info = {
    review: { cls: 'pending', title: 'طلبك قيد الفحص', text: 'المستندات وصلت والمراجعة أونلاين. النتيجة بتظهر هنا في حسابك أول ما المراجعة تخلص.' },
    approved: { cls: 'approved', title: 'تم قبول الحالة ونشرها ✓', text: 'حالتك بقت منشورة في تصفّح الحالات وظهرت للمتبرعين.' },
    rejected: { cls: 'rejected', title: 'الطلب مرفوض', text: 'راجع المستندات المطلوبة وابعت الطلب تاني من صفحة التقديم.' }
  }[status] || { cls: 'pending', title: 'طلبك قيد الفحص', text: '' };

  // خط الحالة: تم الاستلام ← قيد الفحص ← النتيجة
  function step(n, title, note, cls) {
    return '<div class="track-step ' + cls + '"><b>' + n + '</b><h4>' + title + '</h4><small>' + note + '</small></div>';
  }
  let track = '';
  track += step(1, 'تم الاستلام', arabicDate(sub.submittedAt), 'done');
  track += step(2, 'قيد الفحص', status === 'review' ? 'المراجعة أونلاين' : 'خلصت المراجعة', status === 'review' ? 'now' : 'done');

  const decided = (status === 'approved' || status === 'rejected');

  if (decided) {
    track += '<button type="button" class="track-step clickable ' + (status === 'approved' ? 'done' : 'bad') + '"' +
             ' id="resultStep" aria-expanded="false" aria-controls="resultBox">' +
               '<b>3</b><h4>النتيجة</h4>' +
               '<small>' + (status === 'approved' ? 'تم القبول · اضغط للتفاصيل' : 'مرفوض · اضغط للتفاصيل') + '</small>' +
               '<span class="step-caret" aria-hidden="true"></span>' +
             '</button>';
  } else {
    track += step(3, 'النتيجة', 'بتظهر هنا في حسابك', '');
  }

  // تفاصيل النتيجة (بتتفتح لما تدوس على خطوة النتيجة)
  let resultHTML = '';
  if (status === 'approved') {
    resultHTML =
      '<div class="result-box approved" id="resultBox" hidden>' +
        '<h4>تم قبول حالتك ✓</h4>' +
        '<p>حالتك بقت منشورة في تصفّح الحالات وظهرت للمتبرعين.</p>' +
        '<div class="kv">' +
          '<div><span>رقم الحالة</span><b>SD-' + sub.caseId + '</b></div>' +
          '<div><span>تاريخ النتيجة</span><b>' + (sub.decidedAt ? arabicDate(sub.decidedAt) : '—') + '</b></div>' +
        '</div>' +
        '<p style="margin-top:14px"><a class="btn" href="case.html?id=' + sub.caseId + '">افتح صفحة حالتي المنشورة</a></p>' +
      '</div>';
  } else if (status === 'rejected') {
    resultHTML =
      '<div class="result-box rejected" id="resultBox" hidden>' +
        '<h4>الطلب مرفوض</h4>' +
        (sub.reason
          ? '<p>سبب الرفض: ' + esc(sub.reason) + '</p>'
          : '<p>الطلب ما اتقبلش. راجع المستندات وابعت الطلب تاني.</p>') +
        '<div class="kv">' +
          '<div><span>تاريخ النتيجة</span><b>' + (sub.decidedAt ? arabicDate(sub.decidedAt) : '—') + '</b></div>' +
        '</div>' +
        '<p style="margin-top:14px"><a class="btn btn-light" href="submit.html">تعديل الطلب وإعادة الإرسال</a></p>' +
      '</div>';
  }

  // المستندات
  const docs = Array.isArray(sub.docs) ? sub.docs : [];
  const docsHTML = docs.length
    ? docs.map(function (f) { return '<div class="doc">' + docInner(f) + '</div>'; }).join('')
    : '<p>مفيش مستندات مرفوعة.</p>';

  body.innerHTML =
    '<div class="status-banner ' + info.cls + '"><b>' + info.title + '</b><p>' + info.text + '</p></div>' +

    '<div class="panel"><h3>خط الحالة</h3><div class="track">' + track + '</div>' + resultHTML + '</div>' +

    '<div class="panel"><h3>بيانات الطلب</h3>' +
      '<div class="kv">' +
        '<div><span>عنوان الحالة</span><b>' + esc(sub.title) + '</b></div>' +
        '<div><span>الفئة</span><b>' + esc(sub.category) + '</b></div>' +
        '<div><span>الجامعة أو الجهة</span><b>' + esc(sub.org) + '</b></div>' +
        '<div><span>المبلغ المطلوب</span><b>' + money(sub.amount) + '</b></div>' +
        '<div><span>تاريخ التقديم</span><b>' + arabicDate(sub.submittedAt) + '</b></div>' +
        '<div><span>مقدّم الطلب</span><b>' + esc(sub.name) + ' · ' + esc(sub.email) + '</b></div>' +
      '</div>' +
      '<p style="margin-top:14px">' + esc(sub.story) + '</p>' +
    '</div>' +

    '<div class="panel"><h3>المستندات المرفوعة</h3><div class="doc-list">' + docsHTML + '</div></div>';

  // الضغط على خطوة "النتيجة" بيفتح/يقفل تفاصيلها
  const stepBtn = document.getElementById('resultStep');
  const box = document.getElementById('resultBox');
  if (stepBtn && box) {
    stepBtn.addEventListener('click', function () {
      const willOpen = box.hasAttribute('hidden');
      if (willOpen) {
        box.removeAttribute('hidden');
        stepBtn.setAttribute('aria-expanded', 'true');
        stepBtn.classList.add('open');
      } else {
        box.setAttribute('hidden', '');
        stepBtn.setAttribute('aria-expanded', 'false');
        stepBtn.classList.remove('open');
      }
    });
  }
})();
