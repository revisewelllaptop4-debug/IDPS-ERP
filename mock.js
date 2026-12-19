/* ===== MOCK DATA: sample responses used while IDPS.USE_MOCK is true. Delete this file when the PHP backend is live.
   The 160 schools below are generated sample data (names and numbers are not real). ===== */
IDPS.mock = (function () {
  var CITIES = ['Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Chennai', 'Kolkata', 'Jaipur', 'Lucknow', 'Nagpur', 'Indore', 'Bhopal', 'Surat', 'Kochi', 'Mysuru', 'Vizag', 'Patna', 'Ranchi', 'Dehradun', 'Chandigarh', 'Guwahati'];
  var AREAS = ['North', 'South', 'East', 'West', 'Central', 'Extension', 'Heights', 'Gardens'];
  var FIRST = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Kabir', 'Meera', 'Vihaan', 'Ishita', 'Arjun', 'Saanvi', 'Aditya', 'Kavya', 'Reyansh', 'Navya', 'Dev', 'Pooja'];
  var LAST = ['Sharma', 'Patel', 'Gowda', 'Reddy', 'Singh', 'Nair', 'Rao', 'Jain', 'Das', 'Iyer', 'Khan', 'Menon'];
  var TEACH = ['Sunita Verma', 'Rajesh Kumar', 'Pooja Menon', 'Imran Khan', 'Anita Joshi', 'Ravi Shetty', 'Neha Kapoor', 'Suresh Pillai'];
  var STAGES = ['Approved', 'Approved', 'Under review', 'Pending', 'Rejected'], SECTIONS = ['A', 'B', 'C'];
  function rnd(i, k) { var x = Math.sin(i * 97.13 + k * 31.7) * 10000; return x - Math.floor(x); }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function stage(sid, k) { return STAGES[Math.floor(rnd(sid * 131 + k, 7) * STAGES.length)]; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  var SCHOOLS = [];
  for (var i = 0; i < 160; i++) {
    var s = { id: i + 1, district: CITIES[i % 20], name: 'IDPS ' + CITIES[i % 20] + ' ' + AREAS[Math.floor(i / 20) % 8] };
    s.students = Math.round(520 + rnd(i, 1) * 1500); s.staff = Math.round(s.students / 17);
    s.admissions = Math.round(30 + rnd(i, 2) * 140); s.admPending = 0;
    for (var k = 0; k < s.admissions; k++) if (stage(s.id, k) === 'Pending') s.admPending++;
    s.pct = r1(72 + rnd(i, 3) * 24); s.average = r1(88 + rnd(i, 4) * 9); s.pass = r1(86 + rnd(i, 5) * 13);
    var billed = s.students * (26000 + Math.round(rnd(i, 6) * 9000));
    s.collected = Math.round(billed * s.pct / 100); s.feePending = billed - s.collected;
    s.score = r1((s.average + s.pass) / 2);
    SCHOOLS.push(s);
  }
  var RANK = SCHOOLS.slice().sort(function (a, b) { return b.score - a.score; }); RANK.forEach(function (s, n) { s.rank = n + 1; });

  function scope(role) { return role === 'group_head' ? SCHOOLS : role === 'jcr' ? SCHOOLS.filter(function (s) { return s.district === 'Bengaluru'; }) : [SCHOOLS[0]]; }
  function pick(role, id) { var sc = scope(role); id = +id; return id ? sc.filter(function (s) { return s.id === id; })[0] : sc[0]; }
  function classes(s, role) {
    var out = []; for (var c = 1; c <= 12; c++) {
      if (role === 'teacher' && c !== 8 && c !== 9) continue;
      out.push({ c: c, n: Math.round(s.students / 12 * (0.8 + rnd(s.id, c + 10) * 0.4)) });
    } return out;
  }
  function person(sid, c, sec, k) { return FIRST[(c * 3 + k + sec.charCodeAt(0)) % 16] + ' ' + LAST[(c * 5 + k * 7 + sid) % 12]; }
  function students(s, role) {
    var list = [];
    classes(s, role).forEach(function (cc) { SECTIONS.forEach(function (sec, si) { for (var k = 0; k < 8; k++) {
      var nm = person(s.id, cc.c, sec, k), due = rnd(s.id * 7 + cc.c, k + si) < .3 ? Math.round(2000 + rnd(cc.c, k) * 16000) : 0;
      list.push({ id: s.id * 10000 + cc.c * 100 + si * 10 + k, name: nm, class_section: 'Class ' + cc.c + '-' + sec, c: cc.c, sec: sec,
        roll_no: k + 1, admission_no: 'ADM' + (20000 + s.id * 100 + cc.c * 10 + si * 3 + k), parent_name: (k % 2 ? 'Mrs. ' : 'Mr. ') + FIRST[(k * 5 + cc.c) % 16] + ' ' + nm.split(' ')[1],
        parent_contact: '+91 9' + (1000 + Math.floor(rnd(s.id + cc.c, k) * 8999)) + ' ' + (10000 + Math.floor(rnd(k, cc.c + s.id) * 89999)),
        fee_status: due ? (rnd(cc.c, k) > .5 ? 'Overdue' : 'Partial') : 'Paid', fee_due: due, attendance: r1(cl(s.average + (rnd(cc.c + k, s.id) - .5) * 14, 70, 100)), last_exam: r1(cl(s.pass - 14 + rnd(k, s.id + cc.c) * 26, 40, 99)) });
    } }); });
    return list;
  }
  function stats(list) { return list; }

  /* ----- Accountant sample state (kept in memory while the page is open) ----- */
  var ACC = { salEdit: {}, feeSetup: {}, concession: {}, rc: null, sal: null, paid: {}, added: [], promo: {} }, MODES = ['Cash', 'UPI', 'Card', 'Cheque'];
  function adj(r) { var p = ACC.paid[r.id] || 0; if (p) { r.fee_due = Math.max(0, r.fee_due - p); r.fee_status = r.fee_due ? 'Partial' : 'Paid'; } return r; }
  /* Payment details as they happen in real life: UPI (payer VPA + 12-digit UTR), card (last 4 only, never the full number) and cheque (number, bank, branch, date). */
  var UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Amazon Pay'], NETWORKS = ['Visa', 'Mastercard', 'RuPay'], CBANKS = [['State Bank of India', 'Koramangala'], ['HDFC Bank', 'Indiranagar'], ['ICICI Bank', 'Jayanagar'], ['Axis Bank', 'HSR Layout'], ['Canara Bank', 'Malleshwaram']], VPAS = ['okhdfcbank', 'oksbi', 'ybl', 'paytm', 'okicici', 'axl'];
  function digits(n, seed) { var o = ''; for (var i = 0; i < n; i++) o += Math.floor(rnd(seed, i + 3) * 10); return o; }
  function payRef(mode, d) { return mode === 'UPI' ? 'UTR ' + d.utr : mode === 'Card' ? d.network + ' ' + String.fromCharCode(8226).repeat(4) + d.last4 : mode === 'Cheque' ? 'Chq ' + d.cheque_no : ''; }
  function payDetails(mode, seed, payer, status) {
    var f = payer.split(' ')[0].toLowerCase();
    if (mode === 'UPI') return { upi_id: f + digits(2, seed) + '@' + VPAS[seed % 6], upi_app: UPI_APPS[seed % 5], utr: '4' + digits(11, seed) };
    if (mode === 'Card') return { holder: payer, card_type: seed % 3 ? 'Debit' : 'Credit', network: NETWORKS[seed % 3], last4: digits(4, seed + 9), auth_code: (digits(6, seed + 5)) };
    if (mode === 'Cheque') { var b = CBANKS[seed % 5]; return { cheque_no: '5' + digits(5, seed), cheque_date: '20 Nov 2026', bank: b[0], branch: b[1], holder: payer, status: status || 'Cleared' }; }
    return { received_from: payer };
  }
  function profileOf(r) {   // sample personal details for existing students (a real database stores these)
    var fem = ['Diya', 'Ananya', 'Meera', 'Ishita', 'Saanvi', 'Kavya', 'Navya', 'Pooja'].indexOf(r.name.split(' ')[0]) > -1;
    var sn = String(r.parent_name || '').split(' ').pop();
    return { admission_no: r.admission_no, parent_name: r.parent_name, father_name: r.father_name || 'Mr. ' + ['Aarav', 'Rohan', 'Kabir', 'Vihaan', 'Arjun', 'Aditya', 'Reyansh', 'Dev'][(r.id * 3) % 8] + ' ' + sn, mother_name: r.mother_name || 'Mrs. ' + ['Diya', 'Ananya', 'Meera', 'Ishita', 'Saanvi', 'Kavya', 'Navya', 'Pooja'][(r.id * 5 + 2) % 8] + ' ' + sn, father_contact: r.father_contact || r.parent_contact, mother_contact: r.mother_contact != null ? r.mother_contact : (r.id % 3 === 0 ? '' : '+91 9' + (1000 + (r.id * 37) % 9000) + ' ' + (10000 + (r.id * 53) % 90000)), gender: fem ? 'Female' : 'Male', dob: pad(1 + (r.id * 7) % 28) + ' ' + ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'][r.id % 6] + ' ' + (2020 - r.c), address: 'No. ' + (10 + r.id % 90) + ', ' + AREAS[r.id % 8] + ' Layout, ' + SCHOOLS[0].district };
  }
  function feeBilled(r) { return 18000 + r.c * 1500; }
  function discountOf(r) { return r.id % 4 === 0 ? Math.round(feeBilled(r) * (5 + (r.id % 3) * 5) / 10000) * 100 : 0; }   // concession already applied to the fee billed (sample: sibling / staff-ward / merit)   // yearly fee for the class (same basis as the class-wise fee totals)
  /* One student's fee details: totals, term-wise split and payment history (latest first). Totals always add up. */
  function stuDetail(id) {
    var base = students(SCHOOLS[0], 'accountant').concat(ACC.added).filter(function (r) { return r.id === id; })[0]; if (!base) return null;
    var cur = adj(JSON.parse(JSON.stringify(base))), billed = feeBilled(base), paid = billed - cur.fee_due, basePaid = billed - base.fee_due, sch = SCHOOLS[0].name;
    var mine = receipts().filter(function (r) { return r.student_id === id; }), seeded = mine.filter(function (r) { return r.seed; }), later = mine.filter(function (r) { return !r.seed; });
    var rem = basePaid - seeded.reduce(function (a, r) { return a + r.amount; }, 0), old = [], mk = function (i, amt, date) { return { receipt_no: 'RCP-' + (20000 + (id % 1500) * 2 + i), student_id: id, student: base.name, 'class': base.class_section, amount: amt, mode: MODES[(id + i) % 4], ref: payRef(MODES[(id + i) % 4], payDetails(MODES[(id + i) % 4], id % 89 + i, (base.parent_name || 'Parent').replace(/^(Mr|Mrs)\. /, ''))), details: payDetails(MODES[(id + i) % 4], id % 89 + i, (base.parent_name || 'Parent').replace(/^(Mr|Mrs)\. /, '')), date: date, balance: 0, collected_by: 'Accounts', school: sch }; };
    if (rem > 0) { if (rem >= 6000) { var p1 = Math.round(rem * .6 / 100) * 100; old = [mk(0, p1, '14 Apr 2026'), mk(1, rem - p1, '21 Jul 2026')]; } else old = [mk(0, rem, '14 Apr 2026')]; }
    var left = paid, t = Math.round(billed / 3), amts = [t, t, billed - 2 * t], terms = ['Term 1', 'Term 2', 'Term 3'].map(function (n, i) {
      var pd = Math.min(left, amts[i]); left -= pd; return { term: n, amount: amts[i], paid: pd, balance: amts[i] - pd, status: pd === amts[i] ? 'Paid' : pd ? 'Partial' : 'Due' }; });
    var pr = base.added ? base : profileOf(base);
    return { student: { id: id, name: base.name, class_section: base.class_section, parent_contact: base.parent_contact, admission_no: pr.admission_no, parent_name: pr.parent_name, father_name: pr.father_name, father_contact: pr.father_contact, mother_name: pr.mother_name, mother_contact: pr.mother_contact, gender: pr.gender, dob: pr.dob, address: pr.address, roll_no: base.roll_no, fee_status: cur.fee_due ? cur.fee_status : 'Paid', fee_due: cur.fee_due, attendance: base.attendance, last_exam: base.last_exam },
      fee: { billed: billed, paid: paid, due: cur.fee_due, discount: discountOf(base), status: cur.fee_due ? cur.fee_status : 'Paid' }, terms: terms,
      payments: later.concat(seeded.slice().reverse(), old.slice().reverse()).map(function (r) { var o = {}; for (var k in r) if (k !== 'seed') o[k] = r[k]; return o; }) };
  }
  function accStudents() { return students(SCHOOLS[0], 'accountant').map(adj).concat(ACC.added.map(function (r) { return adj(JSON.parse(JSON.stringify(r))); })); }
  function receipts() {
    if (ACC.rc) return ACC.rc;
    var s = SCHOOLS[0], L = students(s, 'accountant'), out = [];
    for (var k = 0; k < 10; k++) { var r = L[(k * 17) % L.length];
      out.push({ receipt_no: 'RCP-' + (24100 - k), student_id: r.id, seed: true, student: r.name, 'class': r.class_section, amount: Math.min(4000 + Math.round(rnd(k, 5) * 12) * 500, feeBilled(r) - r.fee_due), mode: MODES[k % 4], ref: payRef(MODES[k % 4], payDetails(MODES[k % 4], r.id % 97 + k, r.parent_name.replace(/^(Mr|Mrs)\. /, ''))), details: payDetails(MODES[k % 4], r.id % 97 + k, r.parent_name.replace(/^(Mr|Mrs)\. /, '')), date: pad(30 - Math.floor(k / 3)) + ' Nov 2026', balance: r.fee_due, collected_by: 'Accounts', school: s.name }); }
    return (ACC.rc = out);
  }
  function accSalary() {
    if (!ACC.sal) ACC.sal = staffList(SCHOOLS[0]).slice(0, 25).map(function (r, k) { return { id: k + 1, staff: r.name, month: r.month, net_pay: r.net_pay, status: r.pay_status, authorised: rnd(k, 90) < .6 }; });
    return ACC.sal.map(function (r) { return { id: r.id, staff: r.staff, month: r.month, net_pay: r.net_pay, status: r.status, row_action: r.status === 'Pending' ? (r.authorised ? 'process' : 'locked') : '' }; });
  }

  function salaryDetail(id) {   // bank name and last 4 digits only: the full account number is never sent
    accSalary(); var row = ACC.sal.filter(function (r) { return r.id === id; })[0], st = staffList(SCHOOLS[0])[id - 1]; if (!row || !st) return null;
    var net = row.net_pay, gross = Math.round(net / 0.85 / 100) * 100, basic = Math.round(gross * 0.6 / 100) * 100, hra = Math.round(gross * 0.25 / 100) * 100, allow = gross - basic - hra,
      pf = Math.round(basic * 0.12), pt = 200, ded = gross - net, other = Math.max(0, ded - pf - pt);
    var res = { id: row.id, staff: { name: st.name, role: st.role, department: st.department, phone: st.phone, joined: st.joined },
      pay: { month: row.month, status: row.status, basic: basic, hra: hra, allowances: allow, gross: gross, pf: pf, pt: pt, other: other, deductions: pf + pt + other, net: net },
      bank: { holder: st.name, bank: st.bank, account: st.account, mode: 'Bank transfer (NEFT)' },
      action: row.status === 'Pending' ? (row.authorised ? 'process' : 'locked') : '' };
    var ov = ACC.salEdit[id]; if (ov) { for (var k in ov.pay) res.pay[k] = ov.pay[k]; res.bank.holder = ov.holder; res.bank.bank = ov.bank; }
    res.editable = row.status !== 'Paid'; return res;
  }
  function reportDetail(id) {   // fee reports only
    var r = reportRows(SCHOOLS[0]).filter(function (x) { return x.id === id && x.cat === 'fee' && !/payroll/i.test(x.report); })[0]; if (!r) return null;
    var L = accStudents(), money = function (v) { return '₹' + Math.round(v).toLocaleString('en-IN'); }, billed = sumOf(L, feeBilled), due = sumOf(L, function (x) { return x.fee_due; }), wd = L.filter(function (x) { return x.fee_due > 0; }).length;
    return { report: { id: r.id, name: r.report, scope: r.scope, generated_by: r.generated_by, date: r.date, category: 'Fee report', format: 'CSV', description: 'Built from the fee ledger of ' + SCHOOLS[0].name + '. Every export of this report is written to the audit log.' },
      tiles: [{ label: 'Collected', value: money(billed - due) }, { label: 'Pending', value: money(due) }, { label: 'Collection rate', value: r1((billed - due) * 100 / billed) + '%' }, { label: 'Students with dues', value: String(wd) }],
      classes: byClass(L, function (x) { return x.c; }).map(function (g) { var d = sumOf(g.list, function (x) { return x.fee_due; }); return { 'class': 'Class ' + g.c, students: g.list.length, collected: sumOf(g.list, feeBilled) - d, pending: d, due_count: g.list.filter(function (x) { return x.fee_due > 0; }).length }; }) };
  }

  /* ----- Accountant: class-wise views (Fee Collection, Admissions, Promote Students) ----- */
  function apps(s) {   // admission applications of a school (stable ids)
    var out = []; for (var k = 0; k < s.admissions; k++) {
      var c = 1 + (k * 5 + s.id) % 12, nm = FIRST[(k * 7 + s.id) % 16] + ' ' + LAST[(k * 5 + s.id) % 12];
      out.push({ id: k + 1, app_no: 'APP-2026-' + (1001 + k), applicant: nm, c: c, class_applied: 'Class ' + c, parent_name: (k % 2 ? 'Mrs. ' : 'Mr. ') + FIRST[(k * 3 + s.id) % 16] + ' ' + nm.split(' ')[1],
        parent_contact: '+91 9' + (1000 + Math.floor(rnd(s.id, k) * 8999)) + ' ' + (10000 + Math.floor(rnd(k, s.id) * 89999)), date: pad(1 + k % 28) + ' Nov 2026', stage: stage(s.id, k) });
    } return out;
  }
  function byClass(list, get) { var g = {}; list.forEach(function (r) { (g[get(r)] = g[get(r)] || []).push(r); }); return Object.keys(g).map(Number).sort(function (a, b) { return a - b; }).map(function (c) { return { c: c, list: g[c] }; }); }
  function sumOf(list, f) { return list.reduce(function (a, r) { return a + f(r); }, 0); }
  function accClasses(mod) {
    var meta = { id: SCHOOLS[0].id, name: SCHOOLS[0].name, district: SCHOOLS[0].district };
    if (mod === 'admissions') {
      var A = apps(SCHOOLS[0]), n = function (l, st) { return l.filter(function (a) { return a.stage === st; }).length; };
      return { school: meta, stats: [{ label: 'Applications', value: A.length, fmt: 'num' }, { label: 'Approved', value: n(A, 'Approved'), fmt: 'num' }, { label: 'Under review', value: n(A, 'Under review'), fmt: 'num' }, { label: 'Pending', value: n(A, 'Pending'), fmt: 'num' }],
        classes: byClass(A, function (a) { return a.c; }).map(function (g) { return { c: g.c, name: 'Class ' + g.c, sub: g.list.length + ' applications', applications: g.list.length, approved: n(g.list, 'Approved'), review: n(g.list, 'Under review'), pending: n(g.list, 'Pending'), rejected: n(g.list, 'Rejected') }; }) };
    }
    if (mod === 'students') {   // Accountant, Students: one card per class
      var SL = accStudents();
      return { school: meta, stats: [{ label: 'Students', value: SL.length, fmt: 'num' }, { label: 'Classes', value: byClass(SL, function (r) { return r.c; }).length, fmt: 'num' }],
        classes: byClass(SL, function (r) { return r.c; }).map(function (g) { var sec = {}; g.list.forEach(function (r) { sec[r.sec] = 1; }); return { c: g.c, name: 'Class ' + g.c, sub: 'Sections ' + Object.keys(sec).sort().join(', '), students: g.list.length, due_count: g.list.filter(function (r) { return r.fee_due > 0; }).length }; }) };
    }
    var L = accStudents(), dues = L.filter(function (r) { return r.fee_due > 0; }), pc = function (l, v) { return l.filter(function (r) { return ACC.promo[r.id] === v; }).length; };   // promotion: decisions + fee clearance
    return { school: meta, stats: [{ label: 'Students', value: L.length, fmt: 'num' }, { label: 'Promoted', value: pc(L, 'Promoted'), fmt: 'num' }, { label: 'Detained', value: pc(L, 'Detained'), fmt: 'num' }, { label: 'With dues', value: dues.length, fmt: 'num' }],
      classes: byClass(L, function (r) { return r.c; }).map(function (g) { var d = g.list.filter(function (r) { return r.fee_due > 0; }); return { c: g.c, name: 'Class ' + g.c, sub: g.list.length + ' students', students: g.list.length, promoted: pc(g.list, 'Promoted'), detained: pc(g.list, 'Detained'), cleared: g.list.length - d.length, due_count: d.length, due_amount: sumOf(d, function (r) { return r.fee_due; }), pct: r1((g.list.length - d.length) * 100 / g.list.length) }; }) };
  }
  function accClass(mod, c) {
    var meta = { id: SCHOOLS[0].id, name: SCHOOLS[0].name, district: SCHOOLS[0].district }, cn = 'Class ' + c, N = function (l, v) { return { label: l, value: v, fmt: 'num' }; };
    if (mod === 'admissions') {
      var A = apps(SCHOOLS[0]).filter(function (a) { return a.c === c; }), n = function (st) { return A.filter(function (a) { return a.stage === st; }).length; };
      return { school: meta, 'class': cn, c: c, stats: [N('Applications', A.length), N('Approved', n('Approved')), N('Under review', n('Under review')), N('Pending', n('Pending'))],
        rows: A.map(function (a) { return { id: a.id, applicant: a.applicant, parent_name: a.parent_name, parent_contact: a.parent_contact, date: a.date, stage: a.stage }; }) };
    }
    var L = accStudents().filter(function (r) { return r.c === c; }), dues = L.filter(function (r) { return r.fee_due > 0; });
    if (mod === 'students') {   // Accountant, Students: the students of one class, shown as cards
      var SR = L.map(function (r) { var pr = r.added ? r : profileOf(r); return { id: r.id, name: r.name, section: r.sec, roll_no: r.roll_no, father_name: pr.father_name || '', father_contact: pr.father_contact || r.parent_contact, fee_status: r.fee_due ? r.fee_status : 'Paid' }; });
      SR.sort(function (a, b) { return a.section < b.section ? -1 : a.section > b.section ? 1 : a.name < b.name ? -1 : 1; });
      return { school: meta, 'class': cn, c: c, stats: [N('Students', L.length), N('Fully paid', L.length - dues.length), N('With dues', dues.length)], rows: SR };
    }
    var rows = L.map(function (r) { var b = feeBilled(r); return mod === 'fees' ? { id: r.id, name: r.name, section: r.sec, parent_contact: r.parent_contact, billed: b, discount: discountOf(r), paid_amount: b - r.fee_due, due: r.fee_due, fee_status: r.fee_status }
      : { id: r.id, name: r.name, 'class': cn, section: r.sec, exam_pct: r.added ? null : r.last_exam, att_pct: r.added ? null : r.attendance, status: ACC.promo[r.id] || 'Pending', fee_status: r.fee_due ? 'Due' : 'Cleared' }; });
    if (mod === 'promotion') {
      rows.sort(function (a, b) { return a.section < b.section ? -1 : a.section > b.section ? 1 : a.name < b.name ? -1 : 1; });
      var pn = function (v) { return rows.filter(function (r) { return r.status === v; }).length; };
      return { school: meta, 'class': cn, c: c, stats: [N('Students', L.length), N('Promoted', pn('Promoted')), N('Detained', pn('Detained')), N('With dues', dues.length)], rows: rows };
    }
    return { school: meta, 'class': cn, c: c, stats: [N('Students', L.length), N('Fully paid', L.length - dues.length), N('With dues', dues.length), { label: 'Amount due', value: sumOf(dues, function (r) { return r.fee_due; }), fmt: 'inr' }, { label: 'Discount given', value: sumOf(L, discountOf), fmt: 'inr' }], rows: rows };
  }
  function applicant(id) {
    var a = apps(SCHOOLS[0]).filter(function (x) { return x.id === id; })[0]; if (!a) return null;
    var tuition = 18000 + a.c * 1500, items = [{ item: 'Registration fee', amount: 1500 }, { item: 'Admission fee (one time)', amount: 5000 }, { item: 'Tuition fee, Term 1', amount: Math.round(tuition / 3) }, { item: 'Tuition fee, Term 2', amount: Math.round(tuition / 3) }, { item: 'Tuition fee, Term 3', amount: tuition - 2 * Math.round(tuition / 3) }];
    if (ACC.feeSetup[a.id]) items = ACC.feeSetup[a.id];
    return { applicant: { id: a.id, app_no: a.app_no, name: a.applicant, class_applied: a.class_applied, parent_name: a.parent_name, parent_contact: a.parent_contact, date: a.date, stage: a.stage },
      fee_setup: { items: items, total: sumOf(items, function (i) { return i.amount; }), concession: (ACC.concession[a.id] || {}).amount || 0, concession_note: (ACC.concession[a.id] || {}).note || '', note: a.stage === 'Approved' ? 'Approved. These fees are payable when the student joins.' : a.stage === 'Rejected' ? 'This application was rejected, so no fees apply.' : 'These fees apply only if the application is approved.' } };
  }

  function schoolsGrid(mod, role) {
    return scope(role).map(function (s) {
      var o = { id: s.id, name: s.name, district: s.district };
      if (mod === 'students') o.students = s.students;
      if (mod === 'admissions') { o.admissions = s.admissions; o.pending = s.admPending; }
      if (mod === 'fees') { o.collected = s.collected; o.pending = s.feePending; o.pct = s.pct; }
      if (mod === 'attendance') o.average = s.average;
      if (GH_ONLY.indexOf(mod) > -1) { var x = ghExtras(mod, s, role); for (var key in x) o[key] = x[key]; }
      return o;
    });
  }
  function schoolView(mod, role, id) {
    if (GH_ONLY.indexOf(mod) > -1) return ghView(mod, role, id);
    var s = pick(role, id); if (!s) return { school: {}, stats: [], rows: [] };
    var meta = { id: s.id, name: s.name, district: s.district }, cls = classes(s, role), rows = [], st = [];
    if (mod === 'fees' && role === 'accountant') {   // class totals built from the same students the class pages list
      var AL = accStudents(), fr = byClass(AL, function (r) { return r.c; }).map(function (g) { var b = sumOf(g.list, feeBilled), d = sumOf(g.list, function (r) { return r.fee_due; }); return { c: g.c, 'class': 'Class ' + g.c, students: g.list.length, collected: b - d, pending: d, discount: sumOf(g.list, discountOf), pct: r1((b - d) * 100 / b) }; });
      var tc = sumOf(fr, function (r) { return r.collected; }), tp = sumOf(fr, function (r) { return r.pending; });
      return { school: meta, stats: [{ label: 'Collected', value: tc, fmt: 'inr' }, { label: 'Pending', value: tp, fmt: 'inr' }, { label: 'Collection rate', value: r1(tc * 100 / (tc + tp)), fmt: 'pct' }, { label: 'Discount given', value: sumOf(fr, function (r) { return r.discount; }), fmt: 'inr' }], rows: fr };
    }
    if (mod === 'students' && role === 'accountant') {   // accountant: name, class, parent contact and dues only
      rows = accStudents().map(function (r) { return { id: r.id, name: r.name, 'class': r.class_section, parent_contact: r.parent_contact, fee_status: r.fee_status, due: r.fee_due }; });
      var wd = rows.filter(function (r) { return r.due > 0; });
      return { school: meta, stats: [{ label: 'Students', value: rows.length, fmt: 'num' }, { label: 'Students with dues', value: wd.length, fmt: 'num' }, { label: 'Total due', value: wd.reduce(function (a, r) { return a + r.due; }, 0), fmt: 'inr' }], rows: rows };
    }
    if (mod === 'students') {
      cls.forEach(function (cc) { SECTIONS.forEach(function (sec, si) { rows.push({ 'class': 'Class ' + cc.c, section: sec, students: Math.round(cc.n / 3) + (si === 0 ? cc.n % 3 : 0), teacher: TEACH[(cc.c + si + s.id) % 8] }); }); });
      var tot = rows.reduce(function (a, r) { return a + r.students; }, 0);
      st = [{ label: 'Students', value: tot, fmt: 'num' }, { label: 'Classes', value: cls.length, fmt: 'num' }, { label: 'Sections', value: rows.length, fmt: 'num' }];
    }
    if (mod === 'admissions') {
      var cnt = { Approved: 0, 'Under review': 0, Pending: 0, Rejected: 0 };
      for (var k = 0; k < s.admissions; k++) {
        var g = stage(s.id, k); cnt[g]++;
        rows.push({ applicant: FIRST[(k * 7 + s.id) % 16] + ' ' + LAST[(k * 5 + s.id) % 12], class_applied: 'Class ' + (1 + (k * 5 + s.id) % 12), parent_contact: '+91 9' + (1000 + Math.floor(rnd(s.id, k) * 8999)) + ' ' + (10000 + Math.floor(rnd(k, s.id) * 89999)), date: pad(1 + k % 28) + ' Nov 2026', stage: g });
      }
      st = [{ label: 'Applications', value: s.admissions, fmt: 'num' }, { label: 'Approved', value: cnt.Approved, fmt: 'num' }, { label: 'Pending', value: cnt.Pending, fmt: 'num' }, { label: 'Under review', value: cnt['Under review'], fmt: 'num' }];
    }
    if (mod === 'fees') {
      var col = 0, pen = 0;
      cls.forEach(function (cc) { var pct = r1(cl(s.pct + (rnd(s.id, cc.c) - .5) * 14, 55, 99)), billed = cc.n * (18000 + cc.c * 1500), c1 = Math.round(billed * pct / 100); col += c1; pen += billed - c1;
        rows.push({ 'class': 'Class ' + cc.c, students: cc.n, collected: c1, pending: billed - c1, pct: pct }); });
      st = [{ label: 'Collected', value: col, fmt: 'inr' }, { label: 'Pending', value: pen, fmt: 'inr' }, { label: 'Collection rate', value: r1(col * 100 / (col + pen)), fmt: 'pct' }];
    }
    if (mod === 'attendance') {
      var pr = 0, ab = 0;
      cls.forEach(function (cc) { var avg = r1(cl(s.average + (rnd(s.id, cc.c + 3) - .5) * 6, 80, 99)), a1 = Math.round(cc.n * (100 - avg) / 100); pr += cc.n - a1; ab += a1;
        rows.push({ 'class': 'Class ' + cc.c, students: cc.n, present: cc.n - a1, absent: a1, average: avg }); });
      st = [{ label: 'Average attendance', value: r1(pr * 100 / (pr + ab)), fmt: 'pct' }, { label: 'Present today', value: pr, fmt: 'num' }, { label: 'Absent today', value: ab, fmt: 'num' }];
    }
    return { school: meta, stats: st, rows: rows };
  }

  /* ----- Group Head school-wise modules: exams, promotion, staff, salary, reports, audit ----- */
  var SUBJ = ['English', 'Mathematics', 'Science', 'Hindi', 'Social Science'];
  var ROLE_DEPT = [['Teacher', 'Mathematics'], ['Teacher', 'Science'], ['Teacher', 'English'], ['Teacher', 'Hindi'], ['Teacher', 'Social Science'], ['Teacher', 'Computer Science'], ['Teacher', 'Primary'], ['Coordinator', 'Primary'], ['Coordinator', 'Senior'], ['Accountant', 'Accounts'], ['Librarian', 'Library'], ['Lab Assistant', 'Science'], ['Admin Officer', 'Administration'], ['Counsellor', 'Student Welfare'], ['Support Staff', 'Operations']];
  var BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Canara Bank'];
  var REPORTS = [['Fee collection summary', 'School', 'Accounts', 'fee'], ['Term 1 results', 'Class 10', 'Principal', 'acad'], ['Attendance by class', 'School', 'Admin', 'acad'], ['Defaulter list', 'School', 'Accounts', 'fee'], ['Admissions funnel', 'School', 'Admin', 'acad'], ['Staff headcount', 'School', 'Owner', 'admin'], ['Payroll register', 'School', 'Accounts', 'fee'], ['Class 8 progress card', 'Class 8', 'Principal', 'acad'], ['Concession register', 'School', 'Owner', 'fee'], ['Promotion list', 'Class 9', 'Principal', 'acad'], ['Subject-wise pass report', 'School', 'Principal', 'acad'], ['Fee receipts export', 'School', 'Accounts', 'fee']];
  var ACTIONS = [['Published results', 'Exam Marks', 'Principal'], ['Exported fee report', 'Fees', 'Accountant'], ['Approved concession', 'Fees', 'Owner'], ['Marked attendance', 'Attendance', 'Teacher'], ['Approved promotion list', 'Promote Students', 'Owner'], ['Processed salary', 'Salary and Bank', 'Accountant'], ['Updated staff record', 'Staff Records', 'Owner'], ['Entered exam marks', 'Exam Marks', 'Teacher'], ['Exported student list', 'Students', 'Principal'], ['Reviewed application', 'Admissions', 'Principal']];
  function mon(d) { return pad(d) + ' Nov 2026'; }
  function staffList(s) {
    if (s._staff) return s._staff;
    var out = [];
    for (var k = 0; k < s.staff; k++) {
      var rr = rnd(s.id * 53 + k, 11), rd = rr < .8 ? ROLE_DEPT[Math.floor(rr / .8 * 7)] : ROLE_DEPT[7 + Math.floor((rr - .8) / .2 * 8)], base = rd[0] === 'Teacher' ? 36000 : rd[0] === 'Coordinator' ? 58000 : rd[0] === 'Support Staff' ? 19000 : 32000;
      var u = rnd(s.id * 17 + k, 12), st = rnd(s.id * 29 + k, 13), pay = Math.round((base + rnd(s.id + k, 14) * 22000) / 100) * 100;
      out.push({ name: FIRST[(k * 3 + s.id) % 16] + ' ' + LAST[(k * 7 + s.id * 5) % 12], role: rd[0], department: rd[1],
        phone: '+91 9' + (1000 + Math.floor(rnd(s.id, k + 20) * 8999)) + ' ' + (10000 + Math.floor(rnd(k, s.id + 20) * 89999)),
        joined: pad(1 + (k * 3) % 28) + ' ' + ['Apr', 'Jun', 'Jul', 'Aug'][k % 4] + ' ' + (2012 + Math.floor(rnd(s.id, k + 30) * 14)),
        type: (rd[0] === 'Teacher' || rd[0] === 'Coordinator') ? 'Teaching' : 'Non-teaching', designation: rd[0], emp_id: 'EMP' + (s.id * 1000 + k), emp_type: rnd(s.id * 61 + k, 16) < .86 ? 'Permanent' : 'Contract',
        email: (FIRST[(k * 3 + s.id) % 16] + '.' + LAST[(k * 7 + s.id * 5) % 12]).toLowerCase() + '@idps.edu.in',
        status: u < .06 ? 'On leave' : 'Active', bank: BANKS[Math.floor(rnd(s.id + k, 15) * 5)], account: 'XXXX' + (1000 + Math.floor(rnd(k, s.id + 40) * 8999)),
        month: 'Oct 2026', net_pay: pay, pay_status: st < .72 ? 'Paid' : st < .88 ? 'Processing' : 'Pending' });
    }
    return (s._staff = out);
  }
  function examRows(s) {
    var rows = []; for (var c = 1; c <= 12; c++) SUBJ.forEach(function (sb, j) {
      var u = rnd(s.id * 3 + c, j + 50);
      rows.push({ 'class': 'Class ' + c, subject: sb, average: r1(cl(s.average - 14 + rnd(s.id + c, j + 51) * 22, 52, 98)), pass_rate: r1(cl(s.pass - 10 + rnd(c, s.id + j) * 16, 60, 100)), status: u < .62 ? 'Published' : u < .85 ? 'In review' : 'Draft' });
    }); return rows;
  }
  function promoRows(s, role) {
    return classes(s, role).map(function (cc) {
      var det = Math.round(cc.n * (0.01 + rnd(s.id, cc.c + 60) * 0.05)), u = rnd(s.id + cc.c, 61);
      return { 'class': 'Class ' + cc.c, students: cc.n, promoted: cc.n - det, detained: det, status: u < .6 ? 'Cleared' : u < .85 ? 'In review' : 'Pending' };
    });
  }
  function reportRows(s) {
    var n = 8 + Math.floor(rnd(s.id, 70) * 20), rows = [];
    for (var k = 0; k < n; k++) { var r = REPORTS[Math.floor(rnd(s.id * 11 + k, 71) * REPORTS.length)]; rows.push({ id: k + 1, report: r[0], scope: r[1], generated_by: r[2], date: mon(1 + (k * 5 + s.id) % 28), cat: r[3] }); }
    return rows;
  }
  function auditRows(s) {
    var rows = [], t = ACTIONS.length; for (var k = 0; k < 30; k++) {
      var a = ACTIONS[Math.floor(rnd(s.id * 13 + k, 80) * t)], day = 28 - Math.floor(k / 3);
      rows.push({ user: TEACH[(k + s.id) % 8] + ' (' + a[2] + ')', action: a[0], module: a[1], time: pad(day) + ' Nov, ' + pad(8 + (k * 7) % 11) + ':' + pad((k * 13 + s.id) % 60) });
    } return rows;
  }
  function ghExtras(mod, s, role) {
    var o = {};
    if (mod === 'exams') { var e = examRows(s); o.average = r1(e.reduce(function (a, r) { return a + r.average; }, 0) / e.length); o.pass = r1(e.reduce(function (a, r) { return a + r.pass_rate; }, 0) / e.length); }
    if (mod === 'promotion') { var p = promoRows(s, role); o.promoted = p.reduce(function (a, r) { return a + r.promoted; }, 0); o.detained = p.reduce(function (a, r) { return a + r.detained; }, 0); }
    if (mod === 'staff') o.leave = staffList(s).filter(function (r) { return r.status === 'On leave'; }).length;
    if (mod === 'salary') { var l = staffList(s), tot = 0, paid = 0; l.forEach(function (r) { tot += r.net_pay; if (r.pay_status === 'Paid') paid += r.net_pay; }); o.payroll = tot; o.salPending = tot - paid; o.paidPct = r1(paid * 100 / tot); }
    if (mod === 'reports') { var rp = reportRows(s); o.reports = rp.length; o.exports = Math.round(rp.length * 0.6); }
    if (mod === 'audit') { o.events = 120 + Math.floor(rnd(s.id, 81) * 400); o.last = auditRows(s)[0].time; }
    return o;
  }
  var GH_REPORTS = [['students', 'Student report', 'Class-wise and section-wise student records'], ['admissions', 'Admission report', 'New admissions and admission status'], ['fees', 'Fee collection report', 'Fee structure, paid and pending fees'], ['attendance', 'Attendance report', 'Present, absent and leave summaries'], ['exams', 'Examination report', 'Subject-wise marks and results'], ['staff', 'Staff report', 'Teaching and non-teaching staff details'], ['consolidated', 'School consolidated report', 'Students, admissions, fees, attendance, exams and staff in one report']];
  function ghView(mod, role, id) {
    var s = pick(role, id); if (!s) return { school: {}, stats: [], rows: [] };
    var meta = { id: s.id, name: s.name, district: s.district }, rows = [], st = [], n = function (l, v) { return { label: l, value: v, fmt: 'num' }; }, sum = function (f) { return rows.reduce(function (a, r) { return a + f(r); }, 0); };
    if (mod === 'exams') {
      rows = examRows(s);
      st = [{ label: 'Average score', value: r1(sum(function (r) { return r.average; }) / rows.length), fmt: 'pct' }, { label: 'Pass rate', value: r1(sum(function (r) { return r.pass_rate; }) / rows.length), fmt: 'pct' },
        n('Published', rows.filter(function (r) { return r.status === 'Published'; }).length), n('Awaiting approval', rows.filter(function (r) { return r.status !== 'Published'; }).length)];
    }
    if (mod === 'promotion') {
      rows = promoRows(s, role);
      st = [n('Students', sum(function (r) { return r.students; })), n('Promoted', sum(function (r) { return r.promoted; })), n('Detained', sum(function (r) { return r.detained; })), n('Classes cleared', rows.filter(function (r) { return r.status === 'Cleared'; }).length)];
    }
    if (mod === 'staff' && role === 'group_head') {   // Group Head: teaching and non-teaching staff with profile details (no salary or bank)
      rows = staffList(s).map(function (r, k) { return { id: k, emp_id: r.emp_id, name: r.name, type: r.type, designation: r.designation, department: r.department, emp_type: r.emp_type, phone: r.phone, email: r.email, joined: r.joined, status: r.status }; });
      var gt = rows.filter(function (r) { return r.type === 'Teaching'; }).length;
      st = [n('Total staff', rows.length), n('Teaching', gt), n('Non-teaching', rows.length - gt), n('On leave', rows.filter(function (r) { return r.status === 'On leave'; }).length)];
    } else if (mod === 'staff') {
      rows = staffList(s).map(function (r) { return { name: r.name, role: r.role, department: r.department, phone: r.phone, joined: r.joined, status: r.status }; });
      var teach = rows.filter(function (r) { return r.role === 'Teacher'; }).length;
      st = [n('Total staff', rows.length), n('Teaching', teach), n('Non-teaching', rows.length - teach), n('On leave', rows.filter(function (r) { return r.status === 'On leave'; }).length)];
    }
    if (mod === 'salary') {
      var l = staffList(s), tot = 0, paid = 0;
      rows = l.map(function (r) { tot += r.net_pay; if (r.pay_status === 'Paid') paid += r.net_pay; return { staff: r.name, bank: r.bank, account: r.account, month: r.month, net_pay: r.net_pay, status: r.pay_status }; });
      st = [{ label: 'Net payroll', value: tot, fmt: 'inr' }, { label: 'Paid', value: paid, fmt: 'inr' }, { label: 'Pending', value: tot - paid, fmt: 'inr' }, n('Staff on payroll', rows.length)];
    }
    if (mod === 'reports' && role === 'group_head') {   // Group Head: pick a report type, download as Excel or PDF
      rows = GH_REPORTS.map(function (r) { return { id: r[0], report: r[1], covers: r[2], format: 'Excel, PDF' }; });
      st = [n('Students', s.students), n('Staff', s.staff), n('Admissions this year', s.admissions), { label: 'Fee collection', value: s.pct, fmt: 'pct' }];
    } else if (mod === 'reports') {
      var rp = reportRows(s); rows = rp.map(function (r) { return { report: r.report, scope: r.scope, generated_by: r.generated_by, date: r.date }; });
      st = [n('Reports generated', rp.length), n('Exports logged', Math.round(rp.length * 0.6)), n('Academic reports', rp.filter(function (r) { return r.cat === 'acad'; }).length), n('Fee reports', rp.filter(function (r) { return r.cat === 'fee'; }).length)];
    }
    if (mod === 'audit') {
      rows = auditRows(s); var ev = 120 + Math.floor(rnd(s.id, 81) * 400);
      st = [n('Events logged', ev), n('Exports', Math.round(ev * 0.12)), n('Approvals', Math.round(ev * 0.18)), n('Active users', 6 + Math.floor(rnd(s.id, 82) * 14))];
    }
    return { school: meta, stats: st, rows: rows };
  }
  var GH_ONLY = ['exams', 'promotion', 'staff', 'salary', 'reports', 'audit'];

  /* ----- Group Head: school -> class containers -> each student (admissions, fees, attendance, exams, promotion) ----- */
  var CLASS_MODS = ['admissions', 'fees', 'attendance', 'exams', 'promotion'];
  var PSET = {};   // Principal: promote / detain choices, kept in memory while the page is open (key = student id)
  function classStudents(s, c, dseed) {
    var n = classes(s, 'group_head')[c - 1].n, out = [];
    for (var i = 0; i < n; i++) {
      var key = s.id * 10000 + c * 200 + i, r = function (k) { return rnd(key, k); };
      var paid = r(1) < s.pct / 100, att = r1(cl(s.average + (r(2) - .5) * 14, 70, 100)), marks = [], total = 0, fail = false;
      SUBJ.forEach(function (x, j) { var mk = cl(Math.round(s.average - 18 + r(10 + j) * 36), 20, 100); marks.push(mk); });
      if (r(20) > s.pass / 100) marks[Math.floor(r(21) * 5)] = 20 + Math.round(r(22) * 12);
      marks.forEach(function (mk) { total += mk; if (mk < 33) fail = true; });
      var pct = r1(total / 5), promo = (!fail && pct >= 40 && att >= 75) ? 'Promoted' : 'Detained';
      if (promo === 'Promoted' && !paid && r(30) < .25) promo = 'Pending';
      if (PSET[key]) promo = PSET[key];
      out.push({ id: key, name: FIRST[(i * 7 + c * 3 + s.id) % 16] + ' ' + LAST[(i * 5 + c + s.id) % 12], section: SECTIONS[i % 3], roll_no: Math.floor(i / 3) + 1,
        adm: 'ADM' + (20000 + s.id * 1000 + c * 100 + i), billed: 18000 + c * 1500, paid: paid, att: att, present: (dseed ? rnd(key, 3 + dseed * .37) : r(3)) < s.average / 100, leave: (dseed ? rnd(key, 4 + dseed * .41) : r(4)) < .35, marks: marks, total: total, pct: pct, fail: fail, promo: promo });
    }
    return out.sort(function (a, b) { return a.section < b.section ? -1 : a.section > b.section ? 1 : a.roll_no - b.roll_no; });
  }
  function admRows(s) {
    var rows = []; for (var k = 0; k < s.admissions; k++) rows.push({ applicant: FIRST[(k * 7 + s.id) % 16] + ' ' + LAST[(k * 5 + s.id) % 12], c: 1 + (k * 5 + s.id) % 12, section: SECTIONS[(Math.floor(k / 12) + s.id) % 3], father_name: 'Mr. ' + DADS[(k * 3 + s.id) % 8] + ' ' + LAST[(k * 5 + s.id) % 12],
      parent_contact: '+91 9' + (1000 + Math.floor(rnd(s.id, k) * 8999)) + ' ' + (10000 + Math.floor(rnd(k, s.id) * 89999)), date: pad(1 + k % 28) + ' Nov 2026', stage: stage(s.id, k) });
    return rows;
  }
  function cnt(list, f) { return list.filter(f).length; }
  function classList(mod, role, id) {
    var s = pick(role, id); if (!s) return { school: {}, stats: [], classes: [] };
    var meta = { id: s.id, name: s.name, district: s.district }, out = [], N = function (l, v) { return { label: l, value: v, fmt: 'num' }; }, st, adm = mod === 'admissions' ? admRows(s) : null, T = { stu: 0, a: 0, b: 0, c: 0, d: 0, col: 0, pen: 0, avg: 0, pass: 0 };
    for (var c = 1; c <= 12; c++) {
      var o = { c: c, name: 'Class ' + c }, L = adm ? adm.filter(function (r) { return r.c === c; }) : classStudents(s, c), n = L.length;
      if (mod === 'students') { o.sub = n + ' students'; o.students = n; o.sections = 3; if (role === 'group_head') o.section_list = 'A, B, C'; T.stu += n; }
      if (mod === 'admissions') { o.sub = 'Class applied'; o.admissions = n; o.pending = cnt(L, function (r) { return r.stage === 'Pending'; }); T.stu += n; T.a += cnt(L, function (r) { return r.stage === 'Approved'; }); T.b += o.pending; T.c += cnt(L, function (r) { return r.stage === 'Under review'; }); }
      if (mod === 'fees') { var bl = n * (18000 + c * 1500); o.sub = n + ' students'; o.collected = L.reduce(function (a, r) { return a + (r.paid ? r.billed : 0); }, 0); o.pending = bl - o.collected; o.pct = r1(o.collected * 100 / bl); T.col += o.collected; T.pen += o.pending; }
      if (mod === 'attendance') { o.sub = n + ' students'; o.present = cnt(L, function (r) { return r.present; }); o.leave = role === 'group_head' ? cnt(L, function (r) { return !r.present && r.leave; }) : 0; o.absent = n - o.present - o.leave; T.l = (T.l || 0) + o.leave; o.average = r1(L.reduce(function (a, r) { return a + r.att; }, 0) / n); T.stu += n; T.a += o.present; T.b += o.absent; T.avg += o.average * n; }
      if (mod === 'exams') { o.sub = n + ' students'; o.average = r1(L.reduce(function (a, r) { return a + r.pct; }, 0) / n); o.pass = r1(cnt(L, function (r) { return !r.fail; }) * 100 / n); T.stu += n; T.avg += o.average * n; T.pass += cnt(L, function (r) { return !r.fail; }); }
      if (mod === 'promotion') { o.sub = n + ' students'; o.promoted = cnt(L, function (r) { return r.promo === 'Promoted'; }); o.detained = cnt(L, function (r) { return r.promo === 'Detained'; }); T.stu += n; T.a += o.promoted; T.b += o.detained; T.c += n - o.promoted - o.detained; }
      out.push(o);
    }
    if (mod === 'students') st = [N('Students', T.stu), N('Classes', 12), N('Sections', 36)];
    if (mod === 'admissions') st = [N('Applications', T.stu), N('Approved', T.a), N('Pending', T.b), N('Under review', T.c)];
    if (mod === 'fees') st = [{ label: 'Collected', value: T.col, fmt: 'inr' }, { label: 'Pending', value: T.pen, fmt: 'inr' }, { label: 'Collection rate', value: r1(T.col * 100 / (T.col + T.pen)), fmt: 'pct' }];
    if (mod === 'attendance') st = [{ label: 'Average attendance', value: r1(T.avg / T.stu), fmt: 'pct' }, N('Present today', T.a), N('Absent today', T.b)].concat(role === 'group_head' ? [N('On leave today', T.l || 0)] : []);
    if (mod === 'exams') st = [N('Students', T.stu), { label: 'Average score', value: r1(T.avg / T.stu), fmt: 'pct' }, { label: 'Pass rate', value: r1(T.pass * 100 / T.stu), fmt: 'pct' }];
    if (mod === 'promotion') st = [N('Students', T.stu), N('Promoted', T.a), N('Detained', T.b), N('Pending', T.c)];
    return { school: meta, stats: st, classes: out };
  }
  var DADS = ['Rajesh', 'Suresh', 'Vikram', 'Anil', 'Manoj', 'Sanjay', 'Ramesh', 'Deepak'], MOMS = ['Sunita', 'Kavita', 'Anita', 'Meena', 'Rekha', 'Neha', 'Priya', 'Sudha'];
  function ph(a, b, k) { return '+91 9' + (1000 + Math.floor(rnd(a, b + k) * 8999)) + ' ' + (10000 + Math.floor(rnd(b, a + k) * 89999)); }
  function classDetail(mod, role, id, c, date) {
    var s = pick(role, id); if (!s || c < 1 || c > 12) return { school: {}, 'class': '', stats: [], rows: [] };
    var meta = { id: s.id, name: s.name, district: s.district }, N = function (l, v) { return { label: l, value: v, fmt: 'num' }; }, rows, st, L, structure = null, dateLabel = null;
    if (mod === 'admissions') {
      L = admRows(s).filter(function (r) { return r.c === c; }); rows = L.map(function (r) { return { applicant: r.applicant, section: r.section, father_name: r.father_name, parent_contact: r.parent_contact, date: r.date, stage: r.stage }; });
      st = [N('Applications', L.length), N('Approved', cnt(L, function (r) { return r.stage === 'Approved'; })), N('Pending', cnt(L, function (r) { return r.stage === 'Pending'; })), N('Under review', cnt(L, function (r) { return r.stage === 'Under review'; }))];
    } else {
      L = classStudents(s, c, date ? (parseInt(String(date).replace(/-/g, ''), 10) % 89) + 1 : 0);
      if (mod === 'students') {
        rows = L.map(function (r, k) { var pr = (k % 2 ? 'Mrs. ' : 'Mr. ') + FIRST[(k * 3 + c + s.id) % 16] + ' ' + r.name.split(' ')[1];
          return { id: s.id * 10000 + c * 200 + k, name: r.name, section: r.section, roll_no: r.roll_no, admission_no: r.adm, 'class': c, class_section: 'Class ' + c + '-' + r.section, father_name: 'Mr. ' + DADS[(k * 3 + c + s.id) % 8] + ' ' + r.name.split(' ')[1], father_phone: ph(s.id + c, k, 95), mother_name: 'Mrs. ' + MOMS[(k * 5 + c + s.id + 7) % 8] + ' ' + r.name.split(' ')[1], mother_phone: ph(s.id + c, k, 96), status: (function (u) { return u < .03 ? 'Inactive' : u < .05 ? 'Transferred' : u < .07 ? 'Passed out' : 'Active'; })(rnd(s.id + c, k + 97)), fee_status: r.paid ? 'Paid' : 'Overdue', fee_due: r.paid ? 0 : r.billed, attendance: r.att, last_exam: r.pct }; });
        st = [N('Students', L.length), N('Sections', 3), { label: 'Attendance', value: r1(L.reduce(function (a, r) { return a + r.att; }, 0) / L.length), fmt: 'pct' }];
      }
      if (mod === 'fees') { rows = L.map(function (r) { return { name: r.name, section: r.section, roll_no: r.roll_no, billed: r.billed, paid_amount: r.paid ? r.billed : 0, due: r.paid ? 0 : r.billed, status: r.paid ? 'Paid' : 'Not paid' }; });
        st = [N('Students', L.length), N('Paid', cnt(L, function (r) { return r.paid; })), N('Not paid', cnt(L, function (r) { return !r.paid; })), { label: 'Amount due', value: rows.reduce(function (a, r) { return a + r.due; }, 0), fmt: 'inr' }];
        if (role === 'group_head') { var tot = rows.reduce(function (a, r) { return a + r.billed; }, 0), colc = rows.reduce(function (a, r) { return a + r.paid_amount; }, 0);
          st = [{ label: 'Total collection', value: colc, fmt: 'inr' }, { label: 'Pending', value: tot - colc, fmt: 'inr' }, N('Students paid', cnt(L, function (r) { return r.paid; })), N('Students not paid', cnt(L, function (r) { return !r.paid; }))];
          structure = feeStructure(c); } }
      if (mod === 'attendance') { rows = L.map(function (r) { return { name: r.name, section: r.section, roll_no: r.roll_no, status: r.present ? 'Present' : (role === 'group_head' && r.leave ? 'Leave' : 'Absent'), average: r.att }; });
        st = [N('Students', L.length), N('Present today', cnt(L, function (r) { return r.present; })), N('Absent today', cnt(L, function (r) { return !r.present; })), { label: 'Term average', value: r1(L.reduce(function (a, r) { return a + r.att; }, 0) / L.length), fmt: 'pct' }];
        if (role === 'group_head') { var dl = date ? new Date(date + 'T00:00:00') : new Date(), nl = rows.filter(function (r) { return r.status === 'Leave'; }).length;
          dateLabel = dl.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
          st = [N('Present', cnt(L, function (r) { return r.present; })), N('Absent', L.length - cnt(L, function (r) { return r.present; }) - nl), N('On leave', nl), { label: 'Term average', value: r1(L.reduce(function (a, r) { return a + r.att; }, 0) / L.length), fmt: 'pct' }]; } }
      if (mod === 'exams') { rows = L.map(function (r) { return { name: r.name, section: r.section, roll_no: r.roll_no, english: r.marks[0], mathematics: r.marks[1], science: r.marks[2], hindi: r.marks[3], social_science: r.marks[4], total: r.total, admission_no: r.adm, attendance: r.att, status: r.fail ? 'Fail' : 'Pass' }; });
        st = [N('Students', L.length), { label: 'Class average', value: r1(L.reduce(function (a, r) { return a + r.pct; }, 0) / L.length), fmt: 'pct' }, { label: 'Pass rate', value: r1(cnt(L, function (r) { return !r.fail; }) * 100 / L.length), fmt: 'pct' }, N('Highest total', Math.max.apply(null, L.map(function (r) { return r.total; })))]; }
      if (mod === 'promotion') { rows = L.map(function (r) { return { name: r.name, section: r.section, roll_no: r.roll_no, pct: r.pct, average: r.att, fee_status: r.paid ? 'Cleared' : 'Due', status: r.promo }; });
        if (role === 'principal') rows = L.map(function (r, k) { return { id: r.id, name: r.name, section: r.section, roll_no: r.roll_no, father_name: DADS[(k * 3 + c + s.id) % 8] + ' ' + r.name.split(' ')[1], mobile: String(9000000000 + Math.floor(rnd(s.id + c, k + 55) * 999999999)), balance: r.paid ? 0 : r.billed, promote_to: c < 12 ? 'Class ' + (c + 1) : 'Passed out', status: r.promo }; });
        st = [N('Students', L.length), N('Promoted', cnt(L, function (r) { return r.promo === 'Promoted'; })), N('Detained', cnt(L, function (r) { return r.promo === 'Detained'; })), N('Pending', cnt(L, function (r) { return r.promo === 'Pending'; }))]; }
    }
    var out = { school: meta, 'class': 'Class ' + c, stats: st, rows: rows }; if (structure) out.structure = structure; if (dateLabel) out.date_label = dateLabel; return out;
  }
  function feeStructure(c) {   // Group Head: the class fee structure (components add up to the annual fee) and its three terms
    var tot = 18000 + c * 1500, P = [['Tuition fee', .6], ['Development fee', .15], ['Lab and activity fee', .1], ['Library and sports fee', .05], ['Examination fee', .1]], used = 0, items = P.map(function (x, i) { var a = i < P.length - 1 ? Math.round(tot * x[1] / 50) * 50 : tot - used; used += a; return { item: x[0], amount: a }; }), t = Math.round(tot / 3 / 50) * 50;
    return { total: tot, items: items, instalments: [{ name: 'Term 1', due: '15 Apr 2026', amount: t }, { name: 'Term 2', due: '15 Aug 2026', amount: t }, { name: 'Term 3', due: '15 Dec 2026', amount: tot - 2 * t }] };
  }
  function classOverview(role, c) {                          // Owner dashboard: everything about one class
    var s = pick(role, null), L = classStudents(s, c), n = L.length, N = function (l, v) { return { label: l, value: v, fmt: 'num' }; }, P = function (l, v) { return { label: l, value: v, fmt: 'pct' }; };
    var sum = function (f) { return L.reduce(function (a, r) { return a + f(r); }, 0); }, att = r1(sum(function (r) { return r.att; }) / n), avg = r1(sum(function (r) { return r.pct; }) / n), pass = r1(cnt(L, function (r) { return !r.fail; }) * 100 / n);
    var col = sum(function (r) { return r.paid ? r.billed : 0; }), bl = n * (18000 + c * 1500), pres = cnt(L, function (r) { return r.present; }), secs = [];
    ['A', 'B', 'C'].forEach(function (x, i) { secs.push({ section: x, students: cnt(L, function (r) { return r.section === x; }), teacher: TEACH[(c + i + s.id) % 8] }); });
    return { school: { id: s.id, name: s.name, district: s.district }, 'class': 'Class ' + c,
      tiles: [N('Students', n), P('Attendance', att), P('Fee collection', r1(col * 100 / bl)), P('Exam average', avg)],
      groups: [{ title: 'Attendance', items: [N('Present today', pres), N('Absent today', n - pres), P('Term average', att)] },
        { title: 'Fees', items: [{ label: 'Collected', value: col, fmt: 'inr' }, { label: 'Pending', value: bl - col, fmt: 'inr' }, N('Students not paid', cnt(L, function (r) { return !r.paid; }))] },
        { title: 'Exams', items: [P('Class average', avg), P('Pass rate', pass), N('Highest total (of 500)', Math.max.apply(null, L.map(function (r) { return r.total; })))] },
        { title: 'Promotion', items: [N('Promoted', cnt(L, function (r) { return r.promo === 'Promoted'; })), N('Detained', cnt(L, function (r) { return r.promo === 'Detained'; })), N('Pending', cnt(L, function (r) { return r.promo === 'Pending'; }))] }],
      sections: secs };
  }
  function dashboard(role) {
    var sc = scope(role), sum = function (f) { return sc.reduce(function (a, s) { return a + f(s); }, 0); };
    var stu = role === 'teacher' ? classes(sc[0], role).reduce(function (a, c) { return a + c.n; }, 0) : sum(function (s) { return s.students; });
    var col = sum(function (s) { return s.collected; }), pen = sum(function (s) { return s.feePending; }), att = r1(sum(function (s) { return s.average * s.students; }) / sum(function (s) { return s.students; }));
    if (role === 'accountant') { var AL = accStudents(); pen = sumOf(AL, function (r) { return r.fee_due; }); col = sumOf(AL, feeBilled) - pen; }
    var all = [['Schools', 'school', ['group_head', 'jcr'], sc.length, 'num'], ['Students', 'users', ['group_head', 'jcr', 'owner', 'principal', 'teacher'], stu, 'num'], ['Staff', 'briefcase', ['group_head'], sum(function (s) { return s.staff; }), 'num'],
      ['Fees collected', 'indian-rupee', ['group_head', 'jcr', 'owner', 'principal', 'accountant'], col, 'inr'], ['Fees pending', 'hourglass', ['group_head', 'jcr', 'owner', 'principal', 'accountant'], pen, 'inr'], ['Discount given', 'percent', ['accountant'], role === 'accountant' ? sumOf(accStudents(), discountOf) : 0, 'inr'],
      ['Average attendance', 'calendar-check', ['group_head', 'jcr', 'owner', 'principal', 'teacher'], att, 'pct'],
      ['Exam average', 'clipboard-list', ['group_head'], r1(sum(function (s) { return s.score * s.students; }) / sum(function (s) { return s.students; })), 'pct'], ['Pass rate', 'badge-check', ['group_head'], r1(sum(function (s) { return s.pass * s.students; }) / sum(function (s) { return s.students; })), 'pct'], ['Admissions', 'user-plus', ['group_head'], sum(function (s) { return s.admissions; }), 'num']];
    var titles = { group_head: 'School rankings across the network', jcr: 'Schools in your district', teacher: 'My classes', accountant: 'Recent fee receipts' };
    var tr = function (v) { return v > .66 ? 'Up' : v < .25 ? 'Down' : 'Steady'; }, list;
    if (role === 'group_head' || role === 'jcr') list = RANK.filter(function (s) { return sc.indexOf(s) > -1; }).map(function (s, n) { return { id: s.id, rank: n + 1, name: s.name, score: r1(s.score) + '%', trend: tr(rnd(s.id, 9)) }; });
    else if (role === 'accountant') list = receipts().slice(0, 25).map(function (r) { var o = {}; for (var k in r) if (k !== 'seed') o[k] = r[k]; return o; });   // fee widgets only: recent receipts, no academic data
    else { var own = role === 'owner' || role === 'principal'; list = classes(sc[0], role).slice(0, own ? 12 : 8).map(function (c, n) { return { id: own ? c.c : undefined, rank: n + 1, name: 'Class ' + c.c, score: r1(cl(sc[0].pass - 8 + rnd(c.c, 4) * 14, 60, 99)) + '%', trend: tr(rnd(c.c, 9)) }; }); }
    return { stats: all.filter(function (x) { return x[2].indexOf(role) > -1; }).map(function (x) { return { label: x[0], icon: x[1], value: x[3], fmt: x[4] }; }),
      trend: role === 'accountant' ? null : [['Mon', 92], ['Tue', 94], ['Wed', 93], ['Thu', 95], ['Fri', 91], ['Sat', 89]],
      fees: role === 'teacher' ? null : [['Collected', Math.round(col * 100 / (col + pen))], ['Pending', Math.round(pen * 100 / (col + pen))], ['Concessions', 6]],
      listTitle: titles[role] || 'Class overview', list: list };
  }
  function profile(role, id) {
    var s = pick(role, id); if (!s) return {};
    return { school: { id: s.id, name: s.name, district: s.district, principal: TEACH[s.id % 8], phone: '+91 80' + (100 + s.id) + ' 5' + (1000 + s.id), address: AREAS[Math.floor((s.id - 1) / 20) % 8] + ' campus, ' + s.district },
      stats: [{ label: 'Students', value: s.students, fmt: 'num' }, { label: 'Staff', value: s.staff, fmt: 'num' }, { label: 'Fees collected', value: s.collected, fmt: 'inr' }, { label: 'Fees pending', value: s.feePending, fmt: 'inr' },
        { label: 'Average attendance', value: s.average, fmt: 'pct' }, { label: 'Pass rate', value: s.pass, fmt: 'pct' }, { label: 'Admissions this year', value: s.admissions, fmt: 'num' }, { label: 'Network rank', value: s.rank, fmt: 'num' }] };
  }
  function search(role, id, P) {
    var s = pick(role, id); if (!s) return [];
    var nm = (P.name || '').toLowerCase(), out = (role === 'accountant' ? accStudents() : students(s, role)).filter(function (r) {
      return (!nm || r.name.toLowerCase().indexOf(nm) > -1) && (!P['class'] || String(r.c) === P['class']) && (!P.section || r.sec === P.section); }).slice(0, 12);
    return out.map(function (r) {
      if (role === 'accountant') return { id: r.id, name: r.name, class_section: r.class_section, parent_contact: r.parent_contact, fee_status: r.fee_status, fee_due: r.fee_due, fee_billed: feeBilled(r), fee_paid: feeBilled(r) - r.fee_due };   // accountant: name, class, parent contact + fee figures
      delete r.c; delete r.sec; return r;
    });
  }

  var STATIC = {
    'exams.php': [{"class": "8-A", "subject": "Mathematics", "average": "74%", "pass_rate": "96%"}, {"class": "8-A", "subject": "Science", "average": "71%", "pass_rate": "94%"}, {"class": "10-A", "subject": "English", "average": "78%", "pass_rate": "99%"}, {"class": "9-B", "subject": "Hindi", "average": "69%", "pass_rate": "91%"}],
    'promotion.php': [{"class": "Class 5", "promoted": "112", "detained": "3", "status": "Cleared"}, {"class": "Class 8", "promoted": "98", "detained": "5", "status": "In review"}, {"class": "Class 9", "promoted": "104", "detained": "7", "status": "Pending"}, {"class": "Class 10", "promoted": "96", "detained": "2", "status": "Cleared"}],
    'staff.php': [{"name": "Sunita Verma", "role": "Teacher", "department": "Mathematics", "status": "Active"}, {"name": "Rajesh Kumar", "role": "Teacher", "department": "Science", "status": "Active"}, {"name": "Pooja Menon", "role": "Coordinator", "department": "Primary", "status": "Active"}, {"name": "Imran Khan", "role": "Accountant", "department": "Accounts", "status": "On leave"}],
    'salary.php': [{"staff": "Sunita Verma", "month": "Oct 2026", "net_pay": "₹ 48,200", "status": "Paid"}, {"staff": "Rajesh Kumar", "month": "Oct 2026", "net_pay": "₹ 52,000", "status": "Paid"}, {"staff": "Pooja Menon", "month": "Oct 2026", "net_pay": "₹ 61,500", "status": "Processing"}, {"staff": "Imran Khan", "month": "Oct 2026", "net_pay": "₹ 39,800", "status": "Pending"}],
    'reports.php': [{"report": "Fee collection summary", "scope": "School", "generated_by": "Accounts", "date": "15 Nov 2026"}, {"report": "Term 1 results", "scope": "Class 10", "generated_by": "Principal", "date": "10 Nov 2026"}, {"report": "Attendance by class", "scope": "School", "generated_by": "Admin", "date": "08 Nov 2026"}],
    'audit.php': [{"user": "Principal", "action": "Published results", "module": "Exam Marks", "time": "18 Nov, 10:42"}, {"user": "Accountant", "action": "Exported fee report", "module": "Fees", "time": "18 Nov, 09:15"}, {"user": "Owner", "action": "Approved concession", "module": "Fees", "time": "17 Nov, 16:30"}, {"user": "Teacher", "action": "Marked attendance", "module": "Attendance", "time": "17 Nov, 08:05"}],
    'users.php': [{"name": "Anita Joshi", "role": "Principal", "school": "IDPS Campus A", "status": "Active"}, {"name": "Imran Khan", "role": "Accountant", "school": "IDPS Campus A", "status": "Active"}, {"name": "Sunita Verma", "role": "Teacher", "school": "IDPS Campus A", "status": "Active"}, {"name": "Ravi Shetty", "role": "Teacher", "school": "IDPS Campus A", "status": "Inactive"}],
  };
  /* POST calls the accountant can make (Accountant login) */
  function accPost(url, data, role) {
    var ep = url.split('?')[0]; data = data || {};
    if (role === 'accountant' && ep === 'admissions.php' && data.action === 'fee_setup') {
      var its = (data.items || []).map(function (i) { return { item: String(i.item), amount: Math.round(+i.amount) }; });
      if (!its.length || its.some(function (i) { return !(i.amount >= 0); })) return { ok: false };
      var cn = Math.round(+data.concession || 0); if (!(cn >= 0) || cn > its.reduce(function (t, i) { return t + i.amount; }, 0)) return { ok: false };
      ACC.feeSetup[+data.id] = its; ACC.concession[+data.id] = { amount: cn, note: String(data.concession_note || '').slice(0, 80) }; return { ok: true };
    }
    if (role === 'accountant' && ep === 'fees.php' && data.action === 'collect') {
      var st = accStudents().filter(function (r) { return r.id === +data.student_id; })[0], amt = +data.amount;
      if (!st || !(amt > 0) || amt > st.fee_due) return { ok: false };
      ACC.paid[st.id] = (ACC.paid[st.id] || 0) + amt;
      var rc = receipts(), no = 'RCP-' + (parseInt(rc[0].receipt_no.slice(4), 10) + 1);
      var det = data.details || {}; if (data.mode === 'Cheque') det.status = 'Pending clearance';
      var rec = { receipt_no: no, student_id: st.id, student: st.name, 'class': st.class_section, amount: amt, mode: data.mode, ref: payRef(data.mode, det), details: det, date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), balance: st.fee_due - amt, collected_by: (IDPS.S || {}).user ? IDPS.S.user.name : 'Accounts', school: SCHOOLS[0].name };
      rc.unshift(rec); return { ok: true, receipt: rec };
    }
    if (role === 'accountant' && ep === 'students.php' && data.action === 'add') {   // new student: full fee is due until a payment is collected
      var c = +data['class'], sec = data.section, n = ACC.added.length + 1, nm = $.trim(data.first_name) + ' ' + $.trim(data.last_name);
      if (!nm.trim() || !(c >= 1 && c <= 12)) return { ok: false };
      var ns = { id: 90000 + n, name: nm, class_section: 'Class ' + c + '-' + sec, c: c, sec: sec, roll_no: 41 + n, admission_no: 'ADM' + (30000 + n), parent_name: data.parent_name, father_name: data.father_name, mother_name: data.mother_name, mother_contact: data.mother_contact || '', parent_contact: data.parent_contact, fee_status: 'Pending', fee_due: 18000 + c * 1500,
        attendance: 0, last_exam: 0, gender: data.gender, dob: data.dob_label || data.dob, address: data.address, email: data.email || '', added: true };
      ACC.added.push(ns); return { ok: true, student: { id: ns.id, name: ns.name, admission_no: ns.admission_no } };
    }
    if (role === 'accountant' && ep === 'promotion.php' && data.action === 'decide') {
      var sid = +data.student_id, dec = data.decision;
      if (!accStudents().some(function (r) { return r.id === sid; }) || ['Promoted', 'Detained', ''].indexOf(dec) < 0) return { ok: false };
      if (dec) ACC.promo[sid] = dec; else delete ACC.promo[sid];
      return { ok: true };
    }
    if (role === 'accountant' && ep === 'salary.php' && data.action === 'edit') {
      accSalary(); var er = ACC.sal.filter(function (r) { return r.id === +data.id; })[0], f = {};
      ['basic', 'hra', 'allowances', 'pf', 'pt', 'other'].forEach(function (k) { f[k] = Math.round(+data[k]); });
      var bad = !er || er.status === 'Paid' || !data.holder || !data.bank; for (var k in f) if (!(f[k] >= 0)) bad = true;
      f.gross = f.basic + f.hra + f.allowances; f.deductions = f.pf + f.pt + f.other; f.net = f.gross - f.deductions;
      if (bad || f.net < 0) return { ok: false };
      ACC.salEdit[+data.id] = { pay: f, holder: String(data.holder), bank: String(data.bank) }; er.net_pay = f.net; return { ok: true };
    }
    if (role === 'accountant' && ep === 'salary.php' && data.action === 'process') {
      accSalary(); var row = ACC.sal.filter(function (r) { return r.id === +data.id; })[0];
      if (row && row.status === 'Pending' && row.authorised) { row.status = 'Processing'; return { ok: true }; }
      return { ok: false };
    }
    return { ok: true };
  }
  IDPS.mockPost = function (url, data, role) {   // POSTs in demo mode: Accountant actions via accPost; Principal promote / detain is remembered
    if (role === 'accountant') return accPost(url, data, role);
    if (url.indexOf('promotion.php') === 0 && data && data.action === 'promotion_set') [].concat(data.ids || []).forEach(function (id) { PSET[id] = data.result; });
    return { ok: true };
  };
  return function (url, role) {
    var q = url.split('?'), ep = q[0], P = {};
    (q[1] || '').split('&').forEach(function (p) { if (p) { var kv = p.split('='); P[kv[0]] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } });
    var mod = ep.replace('api/', '').replace('.php', '');
    if (mod === 'dashboard' && P['class'] && (role === 'owner' || role === 'principal')) return classOverview(role, +P['class']);
    if (mod === 'dashboard') return dashboard(role);
    if (mod === 'school_detail') return profile(role, P.school_id);
    if (role === 'accountant') {   // Accountant-only shapes
      if (mod === 'fees' && P.view === 'class') return accClass('fees', +P['class']);
      if (mod === 'promotion') return P['class'] ? accClass('promotion', +P['class']) : accClasses('promotion');
      if (mod === 'admissions' && P.view === 'applicant') return applicant(+P.id);
      if (mod === 'admissions' && (P.view === 'classes' || P['class'])) return P['class'] ? accClass('admissions', +P['class']) : accClasses('admissions');
      if (mod === 'fees' && P.view === 'receipts') return receipts().map(function (r) { var o = {}; for (var k in r) if (k !== 'seed') o[k] = r[k]; return o; });
      if (mod === 'students' && P.view === 'detail') return stuDetail(+P.id);
      if (mod === 'students' && P.view === 'classes') return accClasses('students');
      if (mod === 'students' && P.view === 'class') return accClass('students', +P['class']);
      if (mod === 'salary' && P.view === 'detail') return salaryDetail(+P.id);
      if (mod === 'salary') return accSalary();
      if (mod === 'reports' && P.view === 'detail') return reportDetail(+P.id);
      if (mod === 'reports') return reportRows(SCHOOLS[0]).filter(function (r) { return r.cat === 'fee' && !/payroll/i.test(r.report); }).map(function (r) { return { id: r.id, report: r.report, scope: r.scope, generated_by: r.generated_by, date: r.date }; });   // fee reports only
    }
    if (mod === 'school') return { school_name: IDPS.SCHOOL, principal_name: '', phone: '', address: '', affiliation_no: '', academic_year: IDPS.AY };
    if (mod === 'fees' && P.view === 'concessions') {          // Owner: concession requests waiting for approval
      var cs = pick(role, null), why = ['Sibling discount', 'Staff ward', 'Merit scholarship', 'Financial hardship', 'RTE quota', 'Sports scholarship'], out = [];
      for (var q = 0; q < 6; q++) out.push({ id: q + 1, student: FIRST[(q * 5 + cs.id) % 16] + ' ' + LAST[(q * 7 + cs.id) % 12], 'class': 'Class ' + (2 + q * 2 - (q > 4 ? 1 : 0)), reason: why[q], amount: 3000 + Math.round(rnd(cs.id, q + 90) * 9) * 1000, status: 'Pending' });
      return { rows: out };
    }
    if (mod === 'promotion' && P.view === 'final') {           // Owner: final promotion list waiting for approval
      var ps = pick(role, null), pr = promoRows(ps, role), tot = function (f) { return pr.reduce(function (a, r) { return a + f(r); }, 0); };
      return { status: 'Awaiting approval', students: tot(function (r) { return r.students; }), promoted: tot(function (r) { return r.promoted; }), detained: tot(function (r) { return r.detained; }), pending: pr.filter(function (r) { return r.status !== 'Cleared'; }).length };
    }
    if (((role === 'group_head' || role === 'jcr') && CLASS_MODS.indexOf(mod) > -1 && P.school_id) || (role === 'group_head' && mod === 'students' && P.school_id) || ((role === 'owner' || (role === 'principal' && ['students', 'admissions', 'fees', 'attendance', 'exams', 'promotion'].indexOf(mod) > -1)) && (CLASS_MODS.indexOf(mod) > -1 || mod === 'students'))) if (P.view === 'classes' || P['class']) return P['class'] ? classDetail(mod, role, P.school_id, +P['class'], P.date) : classList(mod, role, P.school_id);
    if (mod === 'students' && P.view === 'search') return search(role, P.school_id, P);
    if (IDPS.DRILL[mod] && !(IDPS.DRILL[mod].only && IDPS.DRILL[mod].grid.indexOf(role) < 0 && role !== 'owner' && !(role === 'principal' && ['exams', 'staff', 'reports', 'promotion'].indexOf(mod) > -1))) return P.view === 'schools' ? schoolsGrid(mod, role) : schoolView(mod, role, P.school_id);
    return STATIC[mod + '.php'] || [];
  };
})();
