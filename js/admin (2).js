// ============================================================
// صفحة المسؤول: مراجعة طلبات الحالات
// بتقرأ نفس الطلبات المحفوظة في sanadSubmissions
// القبول: status = approved + رقم حالة (caseId) فبتظهر في تصفّح الحالات
// الرفض: status = rejected + سبب اختياري بيظهر للطالب في "حالتي"
// ============================================================
(function () {
  const wrap = document.getElementById('adminList');

  function badge(status) {
    if (status === 'approved') return '<span class="badge badge-green">مقبولة ومنشورة</span>';
    if (status === 'rejected') return '<span class="badge badge-red">مرفوضة</span>';
    return '<span class="badge badge-gold">قيد الفحص</span>';
  }

  function card(sub) {
    const docs = Array.isArray(sub.docs) ? sub.docs : [];
    const docsHTML = docs.length
      ? docs.map(function (f) { return '<div class="doc">' + docInner(f) + '</div>'; }).join('')
      : '<p>مفيش مستندات.</p>';

    let actions = '';
    if (sub.status === 'review') {
      actions =
        '<div class="review-actions">' +
          '<button class="btn" data-act="accept" data-id="' + sub.id + '">قبول ونشر الحالة</button>' +
          '<input type="text" id="reason-' + sub.id + '" placeholder="سبب الرفض (اختياري)">' +
          '<button class="btn btn-danger" data-act="reject" data-id="' + sub.id + '">رفض الطلب</button>' +
        '</div>';
    } else {
      actions =
        '<div class="review-actions">' +
          (sub.status === 'approved' && sub.caseId
            ? '<a class="btn btn-light" href="case.html?id=' + sub.caseId + '">صفحة الحالة SD-' + sub.caseId + '</a>'
            : '') +
          '<button class="btn btn-light" data-act="reopen" data-id="' + sub.id + '">إرجاع لقيد الفحص</button>' +
          '<span class="review-meta">اتقرر في ' + arabicDate(sub.decidedAt) + (sub.reason ? ' · السبب: ' + esc(sub.reason) : '') + '</span>' +
        '</div>';
    }

    return '<div class="review-item">' +
      '<div class="review-head">' +
        '<div>' +
          '<h3>' + esc(sub.title) + '</h3>' +
          '<div class="review-meta">' + esc(sub.name) + ' · ' + esc(sub.email) + ' · اتقدّم في ' + arabicDate(sub.submittedAt) + '</div>' +
        '</div>' + badge(sub.status) +
      '</div>' +
      '<div class="kv">' +
        '<div><span>الفئة</span><b>' + esc(sub.category) + '</b></div>' +
        '<div><span>المبلغ المطلوب</span><b>' + money(sub.amount) + '</b></div>' +
        '<div><span>الجامعة أو الجهة</span><b>' + esc(sub.org) + '</b></div>' +
        '<div><span>رقم الطلب</span><b>' + esc(sub.id) + '</b></div>' +
      '</div>' +
      '<p style="margin-top:12px">' + esc(sub.story) + '</p>' +
      '<div class="doc-list" style="margin-top:12px">' + docsHTML + '</div>' +
      actions +
    '</div>';
  }

  function render() {
    const list = getSubmissions();
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">مفيش طلبات مقدَّمة لحد الآن.</div>';
      return;
    }
    const pending = list.filter(function (x) { return x.status === 'review'; });
    const decided = list.filter(function (x) { return x.status !== 'review'; });
    wrap.innerHTML =
      '<p class="review-meta" style="margin-bottom:14px">' + list.length + ' طلب · ' + pending.length + ' قيد الفحص · ' + decided.length + ' اتقرر فيها</p>' +
      pending.concat(decided).map(card).join('');
  }

  wrap.addEventListener('click', function (e) {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.act;
    const list = getSubmissions();
    const sub = list.filter(function (x) { return x.id === id; })[0];
    if (!sub) return;

    if (act === 'accept') {
      sub.status = 'approved';
      sub.caseId = sub.caseId || nextCaseId();
      sub.decidedAt = new Date().toISOString();
      sub.reason = '';
    } else if (act === 'reject') {
      const box = document.getElementById('reason-' + id);
      sub.status = 'rejected';
      sub.decidedAt = new Date().toISOString();
      sub.reason = box ? box.value.trim() : '';
      sub.caseId = null;
    } else if (act === 'reopen') {
      sub.status = 'review';
      sub.decidedAt = null;
      sub.reason = '';
      sub.caseId = null;
    }
    saveSubmissions(list);
    render();
  });

  render();
})();
