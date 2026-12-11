const Database = require('better-sqlite3');
const { cases, pastDonations } = require('./js/data.js');

const db = new Database('sanad.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS cases (
    id         INTEGER PRIMARY KEY,
    initials   TEXT,
    title      TEXT NOT NULL,
    category   TEXT,
    place      TEXT,
    university TEXT,
    college    TEXT,
    raised     INTEGER DEFAULT 0,
    goal       INTEGER NOT NULL,
    donors     INTEGER DEFAULT 0,
    days_left  INTEGER,
    story      TEXT
  );

  CREATE TABLE IF NOT EXISTS budget_items (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    label   TEXT NOT NULL,
    amount  INTEGER NOT NULL,
    FOREIGN KEY (case_id) REFERENCES cases(id)
  );

  CREATE TABLE IF NOT EXISTS donations (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt     TEXT UNIQUE NOT NULL,
    case_id     INTEGER NOT NULL,
    case_title  TEXT,
    donor_name  TEXT NOT NULL,
    donor_email TEXT NOT NULL,
    amount      INTEGER NOT NULL,
    fee         REAL DEFAULT 0,
    method      TEXT,
    date        TEXT NOT NULL
  );
`);

const count = db.prepare('SELECT COUNT(*) AS n FROM cases').get().n;

if (count === 0) {
  const addCase = db.prepare(`
    INSERT INTO cases (id, initials, title, category, place, university, college, raised, goal, donors, days_left, story)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const addBudget = db.prepare('INSERT INTO budget_items (case_id, label, amount) VALUES (?, ?, ?)');
  const addDonation = db.prepare(`
    INSERT INTO donations (receipt, case_id, case_title, donor_name, donor_email, amount, fee, method, date)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`);

  cases.forEach(function (c) {
    addCase.run(c.id, c.initials, c.title, c.category, c.place, c.university, c.college,
                c.raised, c.goal, c.donors, c.daysLeft, c.story);
    c.budget.forEach(function (item) {
      addBudget.run(c.id, item[0], item[1]);
    });
  });

  pastDonations.forEach(function (d) {
    const c = cases.find(function (x) { return x.id === d.caseId; });
    addDonation.run(d.receipt, d.caseId, c ? c.title : null,
                    'ندى عبد العزيز', 'nada.a@example.com', d.amount, d.method, d.date);
  });

  console.log('تم إنشاء قاعدة البيانات وملؤها بالبيانات الأولى');
}

module.exports = db;
