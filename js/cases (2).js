// ============================================================
// صفحة الحالات: بحث + فلتر + ترتيب
// ============================================================
const list = document.getElementById('list');
const count = document.getElementById('count');
const searchBox = document.getElementById('search');
const sortBox = document.getElementById('sort');
const checks = document.querySelectorAll('.cat');

let allCases = [];

function rowHTML(c) {
  return `
    <a class="row-card" href="case.html?id=${c.id}">
      <div class="avatar">${c.initials}<span class="badge">✓ موثّقة</span></div>
      <div>
        <h3>${c.title}</h3>
        <p><span class="badge badge-red">متبقي ${c.daysLeft} أيام</span> <span class="badge badge-green">${c.category}</span> SD-${c.id} · ${c.university}</p>
        <p>${c.story.slice(0, 90)}...</p>
      </div>
      <div class="money">
        <div class="money-row"><span>المجموع</span><strong>${money(c.raised)}</strong></div>
        <div class="bar"><span style="width:${percent(c)}%"></span></div>
        <div class="card-foot"><span>${c.donors} متبرعاً</span><span>${percent(c)}% من ${money(c.goal)}</span></div>
      </div>
    </a>`;
}

function show() {
  // 1) نجمع الفئات المختارة
  const chosen = [];
  checks.forEach(function (box) { if (box.checked) chosen.push(box.value); });

  // 2) نفلتر بالفئة وبكلمة البحث
  const word = searchBox.value.trim();
  let result = allCases.filter(function (c) {
    const okCat = chosen.length === 0 || chosen.includes(c.category);
    const okWord = word === '' || (c.title + c.university + c.id).includes(word);
    return okCat && okWord;
  });

  // 3) نرتب
  if (sortBox.value === 'urgent') result.sort(function (a, b) { return a.daysLeft - b.daysLeft; });
  if (sortBox.value === 'least') result.sort(function (a, b) { return percent(a) - percent(b); });

  // 4) نعرض
  count.textContent = result.length + ' حالة';
  if (result.length === 0) {
    list.innerHTML = '<div class="empty">لا توجد حالات مطابقة للبحث.</div>';
    return;
  }
  list.innerHTML = result.map(rowHTML).join('');
}

searchBox.oninput = show;
sortBox.onchange = show;
checks.forEach(function (box) { box.onchange = show; });

count.textContent = 'جاري التحميل...';
loadCases().then(function (list) {
  allCases = list;
  show();
});
