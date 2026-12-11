// ============================================================
// صفحة الدخول / إنشاء الحساب على خطوتين:
//   1) اختار نوع الحساب (متبرع أو حالة)
//   2) بيانات التسجيل أو الدخول (اسم وإيميل)
// الحسابات محاكاة في المتصفح (localStorage)
// ============================================================
(function () {
  const form = document.getElementById('authForm');
  if (!form) return;

  const typeStep = document.getElementById('typeStep');
  const typeButtons = document.querySelectorAll('.type-big');
  const stepsBar = document.getElementById('authSteps');
  const stepType = document.getElementById('stepType');
  const stepData = document.getElementById('stepData');
  const title = document.getElementById('authTitle');
  const chosenType = document.getElementById('chosenType');
  const changeType = document.getElementById('changeType');
  const tabs = document.querySelectorAll('.auth-tab');
  const nameField = document.getElementById('authNameField');
  const nameInput = document.getElementById('authName');
  const emailInput = document.getElementById('authEmail');
  const errBox = document.getElementById('authError');
  const hint = document.getElementById('authHint');
  const submitBtn = document.getElementById('authSubmit');
  const welcome = document.getElementById('authWelcome');

  let type = null;      // 'donor' | 'case'
  let mode = 'signup';  // 'signup' | 'login'

  // الصفحة اللي كان عايزها الزائر قبل ما نطلب منه يسجل (تصفح الحالات)
  const params = new URLSearchParams(location.search);
  const needLogin = params.get('need') === '1';
  const nextRaw = params.get('next') || '';
  const next = /^(cases|case)\.html(\?[^#]*)?$/.test(nextRaw) ? nextRaw : null;
  const notice = document.getElementById('authNotice');
  if (needLogin && notice) notice.hidden = false;

  // بعد التسجيل: المتبرع يرجع للصفحة اللي كان عايزها، والحالة تروح على طول لصفحة التقديم
  function afterAuth(userType) {
    if (next && userType !== 'case') return next;
    return accountHome(userType);
  }

  function setMode(next) {
    mode = next;
    tabs.forEach(function (t) { t.classList.toggle('on', t.dataset.tab === mode); });
    form.classList.toggle('login', mode === 'login');
    nameField.hidden = mode === 'login';
    submitBtn.textContent = mode === 'login' ? 'دخول' : 'إنشاء الحساب';
    errBox.textContent = '';
  }

  // الخطوة 1: اختيار النوع
  function showTypeStep() {
    type = null;
    typeStep.hidden = false;
    form.hidden = true;
    stepsBar.hidden = false;
    stepType.classList.add('on');
    stepData.classList.remove('on');
    title.textContent = 'تسجيل الدخول أو إنشاء حساب';
    errBox.textContent = '';
  }

  // الخطوة 2: بيانات الحساب المختار
  function chooseType(next) {
    type = next;
    typeStep.hidden = true;
    form.hidden = false;
    stepsBar.hidden = false;
    stepType.classList.remove('on');
    stepData.classList.add('on');
    title.textContent = 'بيانات الحساب';
    chosenType.textContent = typeLabel(next);
    hint.textContent = next === 'case'
      ? 'بعد التسجيل هتنتقل على طول لصفحة تقديم الحالة ورفع المستندات. البيانات تُحفظ على جهازك فقط في النسخة التجريبية.'
      : 'بعد التسجيل هتفتح لوحة حسابك: تبرعاتك والحالات اللي دعمتها. البيانات تُحفظ على جهازك فقط في النسخة التجريبية.';
    setMode(mode);
    (mode === 'login' ? emailInput : nameInput).focus();
  }

  typeButtons.forEach(function (b) {
    b.onclick = function () { chooseType(b.dataset.type); };
  });
  changeType.onclick = showTypeStep;

  tabs.forEach(function (t) {
    t.onclick = function () { setMode(t.dataset.tab); };
  });

  // لو فيه حساب مسجّل دخول: نعرض ترحيب بدل الخطوتين
  function renderWelcome() {
    const s = getSession();
    if (!s || !welcome) return false;
    if (needLogin && next) { location.replace(afterAuth(s.type)); return true; }
    typeStep.hidden = true;
    form.hidden = true;
    if (stepsBar) stepsBar.hidden = true;
    title.textContent = 'أهلاً بعودتك';
    welcome.hidden = false;
    document.getElementById('welcomeInitials').textContent = initialsOf(s.name);
    document.getElementById('welcomeName').textContent = s.name;
    document.getElementById('welcomeMeta').textContent = typeLabel(s.type) + ' · ' + s.email;
    const go = document.getElementById('welcomeGo');
    go.href = accountHome(s.type);
    go.textContent = s.type === 'case' ? 'افتح صفحة حالتي' : 'افتح حسابي';
    document.getElementById('welcomeOut').onclick = function () {
      logout();
      location.reload();
    };
    return true;
  }

  form.onsubmit = function (e) {
    e.preventDefault();
    if (!type) { showTypeStep(); return; }
    const email = emailInput.value.trim().toLowerCase();
    const name = nameInput.value.trim();
    const accounts = getAccounts();
    errBox.textContent = '';

    if (!email.includes('@') || email.length < 5) {
      errBox.textContent = 'اكتب بريداً إلكترونياً صحيحاً.';
      return;
    }

    if (mode === 'signup') {
      if (name.length < 3) {
        errBox.textContent = 'اكتب اسمك بالكامل.';
        return;
      }
      if (accounts.some(function (a) { return a.email === email; })) {
        errBox.textContent = 'يوجد حساب بهذا البريد بالفعل. اختر «دخول» من الزر بالأعلى.';
        return;
      }
      const user = { name: name, email: email, type: type, createdAt: new Date().toISOString() };
      accounts.push(user);
      saveAccounts(accounts);
      setSession(user);
      location.href = afterAuth(type);
      return;
    }

    const found = accounts.find(function (a) { return a.email === email && a.type === type; });
    if (!found) {
      const other = accounts.find(function (a) { return a.email === email; });
      errBox.textContent = other
        ? 'هذا البريد مسجّل كـ' + typeLabel(other.type) + '. اختر نوع الحساب الصح أو غيّره من «تغيير نوع الحساب».'
        : 'لا يوجد حساب بهذا البريد. أنشئ حساباً جديداً من زر «حساب جديد» بالأعلى.';
      return;
    }
    setSession(found);
    location.href = afterAuth(found.type);
  };

  if (!renderWelcome()) showTypeStep();
})();
