// ---------- بيانات الحساب ----------
const user = getSession();
const display = user || { name: 'ندى عبد العزيز', email: 'nada.a@example.com', type: 'donor' };

document.getElementById('accName').textContent = display.name;
document.getElementById('accEmail').textContent = display.email;
document.getElementById('accInitials').textContent = initialsOf(display.name);
document.getElementById('greet').textContent = 'أهلاً بعودتك، ' + String(display.name).trim().split(/\s+/)[0];

const swap = document.querySelector('#account .btn-light');
if (swap && !user) swap.textContent = 'تسجيل الدخول';

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.onclick = function (e) {
    e.preventDefault();
    logout();
    location.href = 'index.html';
  };
}

function monthName(m) {
  const parts = m.split('-');
  return new Date(parts[0], parts[1] - 1, 1).toLocaleDateString('ar-EG', { month: 'long' });
}

fetch('/api/stats?email=' + encodeURIComponent(display.email))
  .then(function (res) { return res.json(); })
  .then(showStats)
  .catch(function () {
    document.getElementById('rows').innerHTML =
      '<tr><td colspan="6">السيرفر مش شغال — شغّلي npm start وافتحي http://localhost:3000</td></tr>';
  });

function showStats(stats) {
  document.getElementById('myCases').innerHTML = stats.supportedCases.map(function (c) {
    return '<a class="chip-case" href="case.html?id=' + c.caseId + '">' +
           '<span>SD-' + c.caseId + '</span><span>' + esc(c.title) + '</span><b>' + money(c.total) + '</b></a>';
  }).join('');

  // ---------- الأرقام العلوية ----------
  document.getElementById('total').textContent = money(stats.totalAmount);
  document.getElementById('casesCount').textContent = stats.casesCount;
  document.getElementById('receiptCount').textContent = stats.receiptsCount;
  document.getElementById('monthly').textContent = money(250);
  document.getElementById('sideCasesCount').textContent = stats.casesCount;
  document.getElementById('sideReceipts').textContent = stats.receiptsCount;

  const max = Math.max.apply(null, stats.monthly.map(function (m) { return m.total; }).concat(1));
  let bars = '', labels = '';
  stats.monthly.forEach(function (m, i) {
    const h = Math.round((m.total / max) * 100);
    const last = i === stats.monthly.length - 1 ? 'last' : '';
    bars += '<div class="' + last + '" style="height:' + h + '%" title="' + money(m.total) + '"></div>';
    labels += '<span>' + monthName(m.month) + '</span>';
  });
  document.getElementById('chart').innerHTML = bars;
  document.getElementById('labels').innerHTML = labels;

  let mini = '';
  stats.supportedCases.slice(0, 3).forEach(function (c) {
    const pct = c.goal ? percent(c) + '%' : '—';
    mini += '<div class="mini-case"><span>SD-' + c.caseId + ' · ' + esc(c.title) + '</span><b>' + pct + '</b></div>';
  });
  document.getElementById('mini').innerHTML = mini;

  let rows = '';
  stats.donations.forEach(function (d) {
    rows += '<tr><td>' + esc(arabicDate(d.date)) + '</td><td>SD-' + d.caseId + '<br><small>' + esc(d.title) + '</small></td>' +
            '<td>' + esc(d.method) + '</td><td>' + money(d.amount) + '</td><td>' + esc(d.receipt) + '</td>' +
            '<td><button class="link" onclick="window.print()">تنزيل</button></td></tr>';
  });
  document.getElementById('rows').innerHTML = rows;
}
