const express = require('express');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/cases', function (req, res) {
  const rows = db.prepare('SELECT * FROM cases ORDER BY days_left').all();
  const getBudget = db.prepare('SELECT label, amount FROM budget_items WHERE case_id = ?');

  const result = rows.map(function (c) {
    return {
      id: c.id,
      initials: c.initials,
      title: c.title,
      category: c.category,
      place: c.place,
      university: c.university,
      college: c.college,
      raised: c.raised,
      goal: c.goal,
      donors: c.donors,
      daysLeft: c.days_left,
      story: c.story,
      budget: getBudget.all(c.id).map(function (b) { return [b.label, b.amount]; })
    };
  });

  res.json(result);
});

app.post('/api/donations', function (req, res) {
  const { caseId, title, name, email, fee } = req.body;
  const amount = Number(req.body.amount);

  if (!caseId) return res.status(400).json({ error: 'اختاري حالة' });
  if (!amount || amount < 20) return res.status(400).json({ error: 'الحد الأدنى للتبرع 20 ج.م' });
  if (!name || !email || !email.includes('@')) {
    return res.status(400).json({ error: 'من فضلك اكتب الاسم والبريد الإلكتروني بشكل صحيح' });
  }

  const receipt = 'SANAD-' + Math.random().toString(16).slice(2, 6).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900);
  const date = new Date().toISOString().slice(0, 10);
  const method = 'فيزا ···· 4402';

  db.prepare(`
    INSERT INTO donations (receipt, case_id, case_title, donor_name, donor_email, amount, fee, method, date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(receipt, caseId, title, name, email.toLowerCase(), amount, fee || 0, method, date);

  db.prepare('UPDATE cases SET raised = raised + ?, donors = donors + 1 WHERE id = ?').run(amount, caseId);

  res.status(201).json({ receipt, caseId, title, name, email, amount, fee: fee || 0, method, date });
});

app.get('/api/stats', function (req, res) {
  const email = String(req.query.email || 'nada.a@example.com').toLowerCase();

  const totals = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) AS totalAmount,
           COUNT(*)                 AS receiptsCount,
           COUNT(DISTINCT case_id)  AS casesCount
    FROM donations WHERE donor_email = ?`).get(email);

  const monthly = db.prepare(`
    SELECT substr(date, 1, 7) AS month, SUM(amount) AS total
    FROM donations WHERE donor_email = ?
    GROUP BY month ORDER BY month DESC LIMIT 6`).all(email).reverse();

  const supportedCases = db.prepare(`
    SELECT d.case_id AS caseId, d.case_title AS title, SUM(d.amount) AS total,
           c.raised, c.goal
    FROM donations d LEFT JOIN cases c ON c.id = d.case_id
    WHERE d.donor_email = ?
    GROUP BY d.case_id ORDER BY total DESC`).all(email);

  const donations = db.prepare(`
    SELECT receipt, date, case_id AS caseId, case_title AS title, method, amount
    FROM donations WHERE donor_email = ?
    ORDER BY date DESC, id DESC`).all(email);

  res.json({
    email,
    totalAmount: totals.totalAmount,
    receiptsCount: totals.receiptsCount,
    casesCount: totals.casesCount,
    monthly,
    supportedCases,
    donations
  });
});

app.listen(PORT, function () {
  console.log('السيرفر شغال على http://localhost:' + PORT);
});
