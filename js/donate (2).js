// ============================================================
// صفحة التبرع: نحسب الملخص ونحفظ التبرع ثم نروح لصفحة التأكيد
// ============================================================
const p = new URLSearchParams(location.search);
const select = document.getElementById('caseSelect');
const amountInput = document.getElementById('amountInput');
const feeBox = document.getElementById('fee');
const sumDonation = document.getElementById('sumDonation');
const sumFee = document.getElementById('sumFee');
const sumTotal = document.getElementById('sumTotal');
const sumCase = document.getElementById('sumCase');
const sumInitials = document.getElementById('sumInitials');
const errorBox = document.getElementById('error');
const amountButtons = document.querySelectorAll('.amount');

// الحد الأدنى للتبرع (نفس الرقم المكتوب في input#amountInput)
const MIN_AMOUNT = 20;

// نعرض رسالة الخطأ، ونعلّم خانة المبلغ لو المشكلة فيها
function setError(msg, markAmount) {
  errorBox.textContent = msg || '';
  amountInput.classList.toggle('err', !!markAmount);
}

let allCases = [];

function fillCases() {
  allCases.forEach(function (c) {
    select.innerHTML += '<option value="' + c.id + '">SD-' + c.id + ' · ' + c.title + '</option>';
  });
  const wantedId = String(p.get('id') || '');
  if (allCases.some(function (c) { return String(c.id) === wantedId; })) {
    select.value = wantedId;
  } else if (allCases.length) {
    select.value = allCases[0].id;
  }
}

// رقم حالة الحساب الحالي لو مسجّل كحساب حالة ومقبول
function myOwnCaseId() {
  const s = getSession();
  if (!s || s.type !== 'case') return null;
  const sub = mySubmission();
  return sub && sub.status === 'approved' && sub.caseId ? sub.caseId : null;
}
const payBtn = document.getElementById('payBtn');

// المبلغ اللي جاي من صفحة الحالة: لو أقل من الحد الأدنى بنرفعه للحد الأدنى من الأول
let startAmount = Number(p.get('amount')) || 1000;
const wasClamped = startAmount > 0 && startAmount < MIN_AMOUNT;
if (startAmount < MIN_AMOUNT) startAmount = MIN_AMOUNT;
amountInput.value = startAmount;

// لو فيه حساب مسجّل دخول نملأ بياناته
const user = getSession();
if (user) {
  document.getElementById('name').value = user.name;
  document.getElementById('email').value = user.email;
}

function currentCase() {
  return allCases.find(function (c) { return String(c.id) === String(select.value); }) || allCases[0];
}

// نحسب الملخص: رسوم التحويل 2.5% لو الاختيار شغال
function update() {
  const c = currentCase();
  const amount = Number(amountInput.value) || 0;
  const fee = feeBox.checked ? Math.round(amount * 0.025 * 100) / 100 : 0;
  sumDonation.textContent = money(amount);
  sumFee.textContent = money(fee);
  sumTotal.textContent = money(amount + fee);
  sumCase.textContent = c.title;
  sumInitials.textContent = c.initials;
  amountButtons.forEach(function (b) {
    b.classList.toggle('on', Number(b.dataset.v) === amount);
  });

  // مينفعش حساب الحالة يتبرع لحالته هو
  const own = myOwnCaseId();
  const isOwn = own != null && String(c.id) === String(own);
  payBtn.disabled = isOwn;
  payBtn.classList.toggle('is-disabled', isOwn);
  if (isOwn) {
    setError('دي حالتك أنت — تابعها من صفحة "حالتي"', false);
    return;
  }

  // تنبيه فوري لو المبلغ أقل من الحد الأدنى
  if (amount > 0 && amount < MIN_AMOUNT) {
    setError('الحد الأدنى للتبرع ' + MIN_AMOUNT + ' ج.م', true);
  } else if (errorBox.textContent.indexOf('الحد الأدنى') === 0) {
    setError('', false);
  }
}

amountButtons.forEach(function (b) {
  b.onclick = function () { amountInput.value = b.dataset.v; update(); };
});
amountInput.oninput = update;
select.onchange = update;
feeBox.onchange = update;

// زر المتابعة للدفع
document.getElementById('payBtn').onclick = function () {
  const c = currentCase();
  const amount = Number(amountInput.value);
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();

  if (!amount || amount < MIN_AMOUNT) {
    setError('الحد الأدنى للتبرع ' + MIN_AMOUNT + ' ج.م', true);
    amountInput.focus();
    amountInput.scrollIntoView({ block: 'center' });
    return;
  }
  if (name === '' || !email.includes('@')) {
    setError('من فضلك اكتب الاسم والبريد الإلكتروني بشكل صحيح', false);
    return;
  }
  setError('', false);

  payBtn.disabled = true;
  fetch('/api/donations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caseId: c.id, title: c.title, name: name, email: email, amount: amount,
      fee: feeBox.checked ? Math.round(amount * 0.025 * 100) / 100 : 0
    })
  })
    .then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.error);
        return data;
      });
    })
    .then(function (donation) {
      donation.date = arabicDate(donation.date);
      localStorage.setItem('lastDonation', JSON.stringify(donation));
      location.href = 'confirm.html';
    })
    .catch(function (err) {
      payBtn.disabled = false;
      setError(err instanceof TypeError ? 'السيرفر مش شغال — شغّلي npm start' : err.message, false);
    });
};

loadCases().then(function (list) {
  allCases = list;
  fillCases();
  update();
  // لو المبلغ اللي جاي من صفحة الحالة كان أقل من الحد الأدنى، نقول للمستخدم إننا رفعناه
  if (wasClamped) setError('الحد الأدنى للتبرع ' + MIN_AMOUNT + ' ج.م', false);
});
