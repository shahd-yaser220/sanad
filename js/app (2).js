// ============================================================
// دوال مشتركة بين كل الصفحات + الصفحة الرئيسية
// ============================================================

// تكتب الرقم بالشكل: 19,500 ج.م
function money(n) {
  return n.toLocaleString('en-US') + ' ج.م';
}

// تحسب النسبة المئوية للتمويل
function percent(c) {
  return Math.round((c.raised / c.goal) * 100);
}

// تهرب النص قبل ما نحطه في HTML
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

// تبني كارت الحالة (HTML) من بيانات حالة واحدة
function cardHTML(c) {
  return `
    <a class="card" href="case.html?id=${c.id}">
      <div class="avatar">${c.initials}
        <span class="badge">✓ موثّقة</span>
        <small>${c.category}</small>
      </div>
      <div class="card-body">
        <h3>${c.title}</h3>
        <div class="meta">${c.place} · SD-${c.id}</div>
        <div class="money-row"><span>المجموع</span><strong>${money(c.raised)}</strong></div>
        <div class="bar"><span style="width:${percent(c)}%"></span></div>
        <div class="card-foot"><span>${c.donors} متبرعاً</span><span>متبقي ${c.daysLeft} أيام</span></div>
      </div>
    </a>`;
}

function loadCases() {
  return fetch('/api/cases')
    .then(function (res) { return res.json(); })
    .catch(function () {
      console.warn('السيرفر مش شغال — بنعرض البيانات الثابتة من data.js');
      return cases;
    })
    .then(function (list) { return publishedCases().concat(list); });
}

// ============================================================
// الحسابات (محاكاة في المتصفح — مفيش سيرفر)
// كل حساب: { name, email, type: 'donor' | 'case', createdAt }
// ============================================================
const ACCOUNTS_KEY = 'sanadAccounts';
const SESSION_KEY = 'sanadSession';

function getAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []; } catch (e) { return []; }
}
function saveAccounts(list) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
}
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch (e) { return null; }
}
function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email, type: user.type }));
}
function logout() {
  localStorage.removeItem(SESSION_KEY);
}
function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts[0].charAt(0) + '.' + parts[1].charAt(0) + '.';
}
// ============================================================
// طلبات الحالات المقدَّمة (محاكاة في المتصفح — مفيش سيرفر)
// كل طلب: { id, name, email, title, org, category, amount, story,
//           docs, submittedAt, status, caseId, decidedAt, reason }
// status: 'review' (قيد الفحص) | 'approved' (مقبول ومنشور) | 'rejected' (مرفوض)
// نفس البيانات دي بتقرأها صفحة الطالب "حالتي" وصفحة المسؤول admin-review.html
// ============================================================
const SUBMISSIONS_KEY = 'sanadSubmissions';

function getSubmissions() {
  try { return JSON.parse(localStorage.getItem(SUBMISSIONS_KEY)) || []; } catch (e) { return []; }
}
function saveSubmissions(list) {
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list));
}
// آخر طلب لحساب الحالة اللي مسجّل دخول دلوقتي
function mySubmission() {
  const s = getSession();
  if (!s || s.type !== 'case') return null;
  const mine = getSubmissions().filter(function (x) { return x.email === s.email; });
  return mine.length ? mine[mine.length - 1] : null;
}
// الطلبات المقبولة، بشكل يطابق شكل الحالة في التصفح
function publishedCases() {
  return getSubmissions().filter(function (x) { return x.status === 'approved' && x.caseId; }).map(function (sub) {
    return {
      id: sub.caseId,
      initials: initialsOf(sub.name),
      title: sub.title,
      category: sub.category,
      place: sub.org,
      university: sub.org,
      college: 'حالة مقدَّمة عبر المنصة',
      raised: 0,
      goal: sub.amount,
      donors: 0,
      daysLeft: 30,
      story: sub.story,
      budget: [['المبلغ المطلوب لصالح الحالة', sub.amount]]
    };
  });
}
function nextCaseId() {
  const used = getSubmissions().map(function (x) { return x.caseId; }).filter(Boolean);
  return used.length ? Math.max.apply(null, used) + 1 : 2001;
}
// صف المستند: أيقونة + اسم الملف + الحجم (مشترك بين التقديم و"حالتي" وصفحة المسؤول)
function sizeText(b) {
  if (!b) return '';
  if (b < 1024) return b + ' بايت';
  if (b < 1024 * 1024) return Math.round(b / 1024) + ' ك.ب';
  return (b / (1024 * 1024)).toFixed(1) + ' م.ب';
}
function docIcon() {
  return '<span class="doc-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
         'stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>' +
         '<path d="M14 3v5h5"/></svg></span>';
}
function docInner(f) {
  return docIcon() +
    '<span class="doc-name">' + esc(f.name) + '</span>' +
    '<span class="doc-size">' + sizeText(f.size) + '</span>';
}

function arabicDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) { return ''; }
}

function accountHome(type) {
  if (type === 'case') return mySubmission() ? 'mycase.html' : 'submit.html';
  return 'dashboard.html';
}
function typeLabel(type) {
  return type === 'case' ? 'حساب حالة' : 'حساب متبرع';
}

// ---------- الهيدر: بيتغير حسب مين مسجّل دخول ----------
function renderHeader() {
  const nav = document.getElementById('nav');
  const actions = document.getElementById('headerActions');
  if (!nav && !actions) return;
  const s = getSession();
  const isCase = !!(s && s.type === 'case');
  const page = location.pathname.split('/').pop() || 'index.html';

  if (nav) {
    const items = [['index.html', 'الرئيسية'], ['how.html', 'كيف يعمل']];
    if (s && !isCase) items.splice(1, 0, ['cases.html', 'تصفّح الحالات']);
    nav.innerHTML = items.map(function (it) {
      const active = it[0] === page ? ' class="active"' : '';
      return '<a href="' + it[0] + '"' + active + '>' + it[1] + '</a>';
    }).join('');
  }

  if (actions) {
    if (!s) {
      actions.innerHTML = '<a class="btn" href="auth.html">تسجيل الدخول</a>' +
        '<button class="menu-btn" id="menuBtn" type="button">☰</button>';
    } else {
      actions.innerHTML =
        '<span class="account-name">' + esc(s.name) + '</span>' +
        '<a class="btn btn-light" href="' + accountHome(s.type) + '">' + (isCase ? 'حالتي' : 'حسابي') + '</a>' +
        '<button class="link header-logout" id="logoutBtn" type="button">تسجيل الخروج</button>' +
        '<button class="menu-btn" id="menuBtn" type="button">☰</button>';
      actions.querySelector('#logoutBtn').onclick = function () {
        logout();
        location.href = 'index.html';
      };
    }
  }

  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn && nav) {
    menuBtn.onclick = function () { nav.classList.toggle('open'); };
  }
}

// ---------- الصفحة الرئيسية: الهيرو وقسم الحالات حسب الحساب ----------
function initHome() {
  const primary = document.getElementById('heroPrimary');
  if (!primary) return;
  const s = getSession();
  const section = document.getElementById('homeCasesSection');

  if (!s) {
    primary.textContent = 'تسجيل الدخول أو إنشاء حساب';
    primary.href = 'auth.html';
    if (section) section.hidden = true;
    return;
  }
  if (s.type === 'case') {
    const sub = mySubmission();
    primary.textContent = sub ? 'تابع حالة طلبي' : 'تقديم حالتي';
    primary.href = accountHome('case');
    if (section) section.hidden = true;
    return;
  }
  primary.textContent = 'تصفّح الحالات';
  primary.href = 'cases.html';
  if (section) section.hidden = false;
  const homeCards = document.getElementById('homeCards');
  if (homeCards && !homeCards.innerHTML.trim()) {
    loadCases().then(function (all) {
      let html = '';
      for (let i = 0; i < 3 && i < all.length; i++) html += cardHTML(all[i]);
      homeCards.innerHTML = html;
    });
  }
}

// ---------- صفحة "كيف يعمل": زر البداية حسب مين مسجّل دخول ----------
function initHow() {
  const cta = document.getElementById('howCta');
  if (!cta) return;
  const s = getSession();
  if (!s) return;
  if (s.type === 'case') {
    cta.textContent = 'تقديم حالتي';
    cta.href = 'submit.html';
  } else {
    cta.textContent = 'تصفّح الحالات';
    cta.href = 'cases.html';
  }
}

renderHeader();
initHome();
initHow();
