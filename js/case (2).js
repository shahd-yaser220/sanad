// ============================================================
// صفحة الحالة: نقرأ رقم الحالة من الرابط (case.html?id=1042)
// ============================================================
const params = new URLSearchParams(location.search);
const id = Number(params.get('id')) || 1042;
loadCases().then(function (all) {
  const c = all.find(function (x) { return x.id === id; }) || all[0];
  showCase(c);
});

function showCase(c) {

  document.title = c.title + ' — سند';
  document.getElementById('crumb').textContent = c.category + ' / SD-' + c.id;
  document.getElementById('title').textContent = c.title;
  document.getElementById('tags').innerHTML =
    '<span class="badge badge-green">✓ موثّقة</span>' +
    '<span class="badge badge-red">متبقي ' + c.daysLeft + ' أيام</span>' +
    '<span class="badge">' + c.category + '</span>' +
    '<span class="badge">الحالة SD-' + c.id + '</span>';
  document.getElementById('place').textContent = c.place + ' · ' + c.college + ' · الهوية مخفية بناءً على الطلب';
  document.getElementById('initials').textContent = c.initials;
  document.getElementById('story').textContent = c.story;
  document.getElementById('raised').textContent = money(c.raised);
  document.getElementById('goal').textContent = 'من ' + money(c.goal) + ' · ' + percent(c) + '%';
  document.getElementById('bar').style.width = percent(c) + '%';
  document.getElementById('donors').textContent = c.donors;
  document.getElementById('days').textContent = c.daysLeft;
  document.getElementById('left').textContent = money(c.goal - c.raised);

  // بنود الميزانية
  let rows = '';
  c.budget.forEach(function (item) {
    rows += '<div class="budget-row"><span>' + item[0] + '</span><b>' + money(item[1]) + '</b></div>';
  });
  document.getElementById('budget').innerHTML = rows;

  // أزرار المبالغ: كل ضغطة تغيّر المبلغ
  let amount = 1000;
  const buttons = document.querySelectorAll('.amount');
  const custom = document.getElementById('custom');
  const donateBtn = document.getElementById('donateBtn');

  // لو اللي فاتح الصفحة هو صاحب الحالة نفسها: مفيش تبرع
  const me = getSession();
  const mine = mySubmission();
  const isOwner = !!(me && me.type === 'case' && mine && mine.caseId && String(mine.caseId) === String(c.id));
  const amountsRow = document.getElementById('amountsRow');
  const customField = document.getElementById('customField');
  if (isOwner) {
    if (amountsRow) amountsRow.hidden = true;
    if (customField) customField.hidden = true;
    donateBtn.textContent = 'دي حالتك — تابعها من "حالتي"';
    donateBtn.href = 'mycase.html';
    donateBtn.classList.remove('btn-gold');
    donateBtn.classList.add('btn-light');
}

  function refresh() {
    if (isOwner) return;
    donateBtn.textContent = 'تبرّع ' + money(amount);
    donateBtn.href = 'donate.html?id=' + c.id + '&amount=' + amount;
}
  buttons.forEach(function (b) {
    b.onclick = function () {
      amount = Number(b.dataset.v);
      buttons.forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      custom.value = '';
      refresh();
    };
  });
  custom.oninput = function () {
    amount = Number(custom.value) || 20;
    if (amount < 20) amount = 20;
    buttons.forEach(function (x) { x.classList.remove('on'); });
    refresh();
  };
  refresh();
}
