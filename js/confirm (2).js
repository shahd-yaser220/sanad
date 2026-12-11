// ============================================================
// صفحة التأكيد: نقرأ آخر تبرع محفوظ ونعرضه
// ============================================================
const saved = localStorage.getItem('lastDonation');
const d = saved ? JSON.parse(saved) : {
  receipt: 'SANAD-95C1-229', caseId: 1042, title: 'مصاريف السنة النهائية لطالبة تمريض',
  name: 'ندى', amount: 1000, fee: 25, date: '28 نوفمبر 2026', email: 'nada.a@example.com'
};

document.getElementById('thanks').textContent = 'شكراً لك، ' + d.name.split(' ')[0] + '.';
document.getElementById('receiptNo').textContent = d.receipt;
document.getElementById('date').textContent = d.date;
document.getElementById('caseName').textContent = 'SD-' + d.caseId + ' · ' + d.title;
document.getElementById('fee').textContent = money(d.fee);
document.getElementById('amount').textContent = money(d.amount);
document.getElementById('total').textContent = money(d.amount + d.fee);
document.getElementById('sentTo').textContent = 'تم إرسال نسخة من هذا الإيصال إلى ' + d.email;
document.getElementById('trackLink').href = 'case.html?id=' + d.caseId;
document.getElementById('printBtn').onclick = function () { window.print(); };
