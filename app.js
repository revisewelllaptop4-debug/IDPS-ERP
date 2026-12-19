$(function () {
  var C = window.IDPS;
  C.auth.session().done(start).fail(function () { location.replace('index.html'); });   // PHP: session.php

  function start(S) {
  C.S = S;
  var rid = 0, TONE = { green: 'b-green', amber: 'b-amber', red: 'b-red', gray: 'b-gray' };

  /* ---------- helpers ---------- */
  function icons() { lucide.createIcons(); }
  function find(id) { return C.MODULES.filter(function (m) { return m.id === id; })[0]; }
  function tone(v) {
    v = String(v).toLowerCase();
    if (/not paid|absent|^fail|overdue/.test(v)) return TONE.red;
    if (/inactive|transferred|passed out/.test(v)) return TONE.gray;
    if (/active|paid|approved|cleared|published|present|promoted|^pass|up$/.test(v)) return TONE.green;
    if (/pending|review|partial|processing|leave|due|draft/.test(v)) return TONE.amber;
    if (/overdue|detained|inactive|rejected|down$/.test(v)) return TONE.red;
    return TONE.gray;
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bar(p, small) { return '<div class="flex items-center gap-3 ' + (small ? 'min-w-[96px]' : 'min-w-[140px]') + '"><div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="prog h-full rounded-full bg-forest-600" style="width:0" data-w="' + p + '%"></div></div><span class="text-xs font-semibold w-12 text-right">' + (+p).toFixed(1) + '%</span></div>'; }
  function cell(k, v, first, r) {
    if (k === 'row_action') return v === 'process' ? '<button type="button" class="btn btn-line h-9 act-process" data-id="' + esc(r.id) + '">Process</button>' : v === 'locked' ? '<span class="text-xs text-slate-400">Awaiting owner approval</span>' : '';
    if (k === 'promo_action') return '<div class="flex gap-2"><button type="button" class="pd-btn pd-promote act-promo' + (r.status === 'Promoted' ? ' on' : '') + '" data-id="' + esc(r.id) + '" data-d="Promoted">Promote</button><button type="button" class="pd-btn pd-detain act-promo' + (r.status === 'Detained' ? ' on' : '') + '" data-id="' + esc(r.id) + '" data-d="Detained">Detain</button></div>';
    if (k === 'rp_actions') return '<div class="flex gap-2 justify-end"><button type="button" class="btn btn-line h-9 act-rp" data-r="' + esc(r.id) + '" data-f="xlsx"><i data-lucide="file-spreadsheet" class="w-4 h-4"></i>Excel</button><button type="button" class="btn btn-dark h-9 act-rp" data-r="' + esc(r.id) + '" data-f="pdf"><i data-lucide="file-text" class="w-4 h-4"></i>PDF</button></div>';
    if (/^(exam_pct|att_pct)$/.test(k) && typeof v !== 'number') return '<span class="text-slate-400">&mdash;</span>';
    if (k === 'rc_actions') return '<div class="flex gap-2 justify-end"><button type="button" class="btn btn-line h-9 act-rc-view" data-no="' + esc(r.receipt_no) + '"><i data-lucide="eye" class="w-4 h-4"></i>View</button><button type="button" class="btn btn-dark h-9 act-rc-print" data-no="' + esc(r.receipt_no) + '"><i data-lucide="printer" class="w-4 h-4"></i>Print</button></div>';
    if (k === 'receipt_view') return '<button type="button" class="btn btn-line h-9 act-receipt" data-no="' + esc(r.receipt_no) + '">View / Print</button>';
    if (typeof v === 'number') {
      if (k === 'discount') return v ? '₹' + inr(v) : '<span class="text-slate-400">&mdash;</span>';
      if (/^(collected|pending|due|net_pay|gross_pay|deductions|billed|paid_amount|amount)$/.test(k)) return '₹' + inr(v);
      if (/^(pct|average|pass_rate|exam_pct|att_pct)$/.test(k)) return bar(v, /_pct$/.test(k));
      return v.toLocaleString('en-IN');
    }
    if (/status|stage|trend/.test(k)) return '<span class="badge ' + tone(v) + '">' + esc(v) + '</span>';
    return first ? '<span class="font-semibold">' + esc(v) + '</span>' : esc(v);
  }
  function inr(n) { return n >= 1e7 ? (n / 1e7).toFixed(2) + ' Cr' : n >= 1e5 ? (n / 1e5).toFixed(2) + ' L' : Math.round(n).toLocaleString('en-IN'); }
  function fmt(v, f) { return f === 'inr' ? '₹' + inr(v) : f === 'pct' ? v.toFixed(1) + '%' : Math.round(v).toLocaleString('en-IN'); }
  function toast(t) { $('#toastTxt').text(t); $('#toast').removeClass('translate-y-24 opacity-0'); clearTimeout(toast.t); toast.t = setTimeout(function () { $('#toast').addClass('translate-y-24 opacity-0'); }, 2600); }
  function closeAll() { $('#drawer').addClass('translate-x-full'); $('#veil').addClass('opacity-0 pointer-events-none'); }
  function openVeil() { $('#veil').removeClass('opacity-0 pointer-events-none'); }
  function allowed() { return C.MODULES.filter(function (m) { return C.access(m, S.role).level !== 'n'; }); }

  /* ---------- chrome ---------- */
  function renderNav() {
    var g = {}, h = '<span id="pill"></span>';
    allowed().forEach(function (m) { (g[m.group] = g[m.group] || []).push(m); });
    ['Operations', 'Setup'].forEach(function (n) {
      if (!g[n]) return;
      h += '<p class="px-4 pt-5 pb-2 text-xs font-semibold text-forest-200/60">' + n + '</p>';
      g[n].forEach(function (m) { h += '<a href="#' + m.id + '" data-page="' + m.id + '" class="nav-link"><i data-lucide="' + m.icon + '" class="w-[18px] h-[18px]"></i>' + m.label + '</a>'; });
    });
    $('#nav').html(h); icons();
  }
  function movePill() {
    var a = $('.nav-link.on'), p = $('#pill'), nav = $('#nav')[0];
    if (!a.length) return p.css('opacity', 0);
    var el = a[0];                                   // offsetTop is relative to the nav content, so it stays correct after scrolling
    p.css({ top: el.offsetTop, height: el.offsetHeight, opacity: 1 });
    if (el.offsetTop < nav.scrollTop + 8) $(nav).stop().animate({ scrollTop: el.offsetTop - 16 }, 400);                                   // keep the active item visible
    else if (el.offsetTop + el.offsetHeight > nav.scrollTop + nav.clientHeight - 8) $(nav).stop().animate({ scrollTop: el.offsetTop + el.offsetHeight - nav.clientHeight + 16 }, 400);
    if (!p.hasClass('ready')) setTimeout(function () { p.addClass('ready'); }, 50);
  }
  
  /* ---------- page parts ---------- */
  var DEFAULT_SUB = { students: 'Select a school, then a class and section to see its students', admissions: 'Select a school to see its applications', fees: 'Select a school to see class-wise fee details', attendance: 'Select a school to see class-wise attendance',
    exams: 'Select a school to see its exam marks', promotion: 'Select a school to see its promotion status', staff: 'Select a school to see its staff records', salary: 'Select a school to see its salary and bank details', reports: 'Select a school to see its reports and exports', audit: 'Select a school to see its audit log' };
  function head(m, sub) {
    return '<div class="mb-8"><h1 class="font-display text-3xl font-semibold tracking-tight">' + m.label + '</h1><p id="sub" class="mt-2 text-slate-500">' + sub + '</p></div>';
  }
  function hero(a) {
    var hr = new Date().getHours(), g = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var links = (S.role === 'accountant' ? [] : allowed().filter(function (m) { return m.id !== 'dashboard'; }).slice(0, 4)).map(function (m) {
      return '<a href="#' + m.id + '" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-sm font-semibold transition"><i data-lucide="' + m.icon + '" class="w-4 h-4 text-gold-400"></i>' + m.label + '</a>'; }).join('');
    return '<section class="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-forest-800 to-forest-950 text-white p-10 mb-6">' +
      '<span class="absolute -right-16 -top-20 w-80 h-80 rounded-full bg-forest-600/30 blur-3xl pointer-events-none"></span><span class="absolute right-24 -bottom-28 w-60 h-60 rounded-full bg-gold-500/15 blur-3xl pointer-events-none"></span>' +
      '<p class="text-sm text-forest-200">' + g + '</p><h1 class="font-display text-3xl font-semibold mt-1">' + S.user.name + '</h1>' +
      '<p class="mt-3 text-forest-100/80 max-w-xl">' + C.SCHOOL + '</p><div class="mt-6 flex flex-wrap gap-2">' + links + '</div></section>';
  }
  function skeleton(m, mode) {
    if (m.id === 'dashboard') return '<div class="grid grid-cols-3 gap-5">' + [1, 2, 3].map(function () { return '<div class="card p-6"><div class="skel h-4 w-24"></div><div class="skel h-10 w-36 mt-5"></div></div>'; }).join('') + '</div>';
    if (mode === 'grid') return '<div class="grid grid-cols-3 gap-5">' + [1, 2, 3, 4, 5, 6].map(function () { return '<div class="card p-5"><div class="skel h-5 w-40"></div><div class="skel h-3 w-24 mt-2"></div><div class="skel h-9 w-28 mt-6"></div></div>'; }).join('') + '</div>';
    return '<div class="card p-6 space-y-4">' + [1, 2, 3, 4, 5].map(function () { return '<div class="skel h-6 w-full"></div>'; }).join('') + '</div>';
  }
  function wide(mid) { return S.role === 'group_head' || S.role === 'jcr' || S.role === 'owner' || ownView(mid); }   // Group Head (all schools), Zone Head (own district) and Owner (own school) get the class -> student views
  /* Principal sees Dashboard, Students, Admissions, Fee Collection, Attendance, Exam Marks, Staff Records and Reports exactly as the School Owner does (class -> student cards, class overview). Edit and approve rights still come from C.EDIT and C.APPROVE. */
  function ownView(mid) { return S.role === 'owner' || (S.role === 'principal' && ['dashboard', 'students', 'admissions', 'fees', 'attendance', 'exams', 'staff', 'reports', 'promotion'].indexOf(mid) > -1); }
  var edt = { cols: [], rows: [] };   // rows of the table that has edit buttons (Owner)
  function tableHtml(title, cols, rows, o) {
    o = o || {};
    if (o.edit) edt = { cols: cols, rows: rows, card: null };
    var flt = (o.filters || []).map(function (f) {
      var ci = 0; cols.forEach(function (c, i) { if (c.key === f.key) ci = i; });
      var opts = f.opts || rows.map(function (r) { return r[f.key]; }).filter(function (v, i, a) { return v != null && a.indexOf(v) === i; }).sort();
      return '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="list-filter" class="w-4 h-4 text-slate-400"></i><select class="tf outline-none bg-transparent cursor-pointer" style="max-width:130px" data-col="' + ci + '"><option value="">' + f.label + '</option>' +
        opts.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('') + '</select></label>';
    }).join('');
    var nav = !!(o.rowId || o.sid || o.cls || o.aid || o.det);
    var th = cols.map(function (c) { return '<th class="text-left font-semibold px-6 py-4">' + c.label + '</th>'; }).join('') + (nav ? '<th class="w-10"></th>' : '') + (o.edit ? '<th class="w-10"></th>' : '');
    var tr = rows.map(function (r, ri) {
      var click = o.rowId && r[o.rowId] != null, sclick = o.sid && r[o.sid] != null, cclick = o.cls && r[o.cls] != null, aclick = o.aid && r[o.aid] != null, dclick = o.det && r[o.det] != null;
      return '<tr' + (click ? ' data-id="' + esc(r[o.rowId]) + '" data-name="' + esc(r.name) + '"' : '') + (sclick ? ' data-sid="' + esc(r[o.sid]) + '" data-rc="' + esc(r.receipt_no || '') + '"' : '') + (cclick ? ' data-c="' + esc(r[o.cls]) + '"' : '') + (aclick ? ' data-aid="' + esc(r[o.aid]) + '"' : '') + (dclick ? ' data-det="' + esc(r[o.det]) + '"' : '') + (o.secKey && r[o.secKey] != null ? ' data-sec="' + esc(r[o.secKey]) + '"' : '') + ' class="' + (click ? (o.rowClass || 'school-row') + ' cursor-pointer ' : '') + (sclick ? 'stu-row cursor-pointer ' : '') + (cclick ? 'cls-row cursor-pointer ' : '') + (aclick ? 'aid-row cursor-pointer ' : '') + (dclick ? 'det-row cursor-pointer ' : '') + 'border-t border-slate-100 hover:bg-forest-50/70 transition-colors">' +
        cols.map(function (c, i) { return '<td class="px-6 py-4 whitespace-nowrap">' + ((sclick && (c.key === 'name' || c.key === 'student')) || (aclick && c.key === 'applicant') || (cclick && i === 0) || (dclick && i === 0) ? '<span class="stu-name">' + esc(r[c.key]) + '</span>' : cell(c.key, r[c.key], i === 0, r)) + '</td>'; }).join('') +
        (nav ? '<td class="pr-4 text-slate-300">' + ((click || sclick || cclick || aclick || dclick) ? '<i data-lucide="chevron-right" class="w-4 h-4"></i>' : '') + '</td>' : '') +
        (o.edit ? '<td class="pr-4"><button type="button" class="act-edit p-2 rounded-lg text-slate-400 hover:bg-forest-100 transition" data-i="' + ri + '" aria-label="Edit"><i data-lucide="pencil" class="w-4 h-4"></i></button></td>' : '') + '</tr>'; }).join('');
    return '<div class="card overflow-hidden"><div class="flex flex-wrap items-center gap-3 px-6 py-5"><div class="mr-auto"><h2 class="font-display text-lg font-semibold">' + title + '</h2>' + (o.hint ? '<p class="text-xs text-slate-500 mt-0.5">' + o.hint + '</p>' : '') + (o.count ? '<p id="cnt" class="text-xs font-semibold text-slate-500 mt-0.5" data-n="' + rows.length + '" data-one="' + o.count[0] + '" data-many="' + o.count[1] + '">' + rows.length + ' ' + (rows.length === 1 ? o.count[0] : o.count[1]) + '</p>' : '') + '</div>' +
      (o.chips && o.dropdown ? '<select id="rfSel" class="input h-10 w-44" aria-label="Filter by stage">' + o.chips.map(function (v) { return '<option value="' + v + '">' + (v === 'All' ? 'All stages' : v) + '</option>'; }).join('') + '</select>' : '') +
      (o.chips && !o.dropdown ? '<div class="flex gap-1.5">' + o.chips.map(function (v, i) { return '<button type="button" class="chip rf' + (i ? '' : ' on') + '" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div>' : '') +
      ((o.tools || o.search) ? '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="q" class="outline-none w-44 bg-transparent"' + (flt ? ' style="width:120px"' : '') + ' placeholder="Search"></label>' : '') + flt +
      ((o.tools && !o.noExport) ? '<button class="btn btn-line h-10 act-export"><i data-lucide="download" class="w-4 h-4"></i>Export</button>' : '') +
      (o.addStu ? '<button class="btn btn-dark h-10 act-addstu"><i data-lucide="user-plus" class="w-4 h-4"></i>Add student</button>' : '') +
      (o.find ? '<button class="btn ' + (S.role === 'accountant' ? 'btn-line' : 'btn-dark') + ' h-10 act-find"><i data-lucide="user-search" class="w-4 h-4"></i>Find a student</button>' : '') +
      (o.collect ? '<button class="btn btn-dark h-10 act-collect"><i data-lucide="indian-rupee" class="w-4 h-4"></i>Collect fee</button>' : '') +
      (o.actions || '') +
      (o.add ? '<button class="btn btn-dark h-10 act-add"><i data-lucide="plus" class="w-4 h-4"></i>Add new</button>' : '') +
      '</div><div class="overflow-x-auto ' + (o.scroll ? 'max-h-[480px] overflow-y-auto' : '') + '"><table class="w-full text-sm"><thead class="bg-forest-50 text-forest-700 sticky top-0 z-10"><tr>' + th + '</tr></thead><tbody id="tb">' + tr + '</tbody></table>' +
      '<p id="empty" class="hidden px-6 py-10 text-center text-slate-500">No results match your search.</p></div></div>';
  }
  var DASH_RC = [];   // accountant dashboard: the receipts shown, so View and Print open the right one
  function buildDash(d) {
    var canProfile = C.PROFILE_ROLES.indexOf(S.role) > -1 && d.list.length && d.list[0].id != null, canClass = ownView('dashboard') && d.list.length && d.list[0].id != null;
    var SPAN = { 2: 'col-span-2', 3: 'col-span-3', 6: 'col-span-6' }, W = { 5: [2, 2, 2, 3, 3], 4: [3, 3, 3, 3], 3: [2, 2, 2], 2: [3, 3], 1: [6] }[d.stats.length] || [2];
    var cards = d.stats.map(function (s, i) {
      var odd = '';
      return '<div class="kpi card lift p-6 ' + SPAN[W[i] || 2] + odd + '"><div class="flex items-center justify-between"><span class="text-base font-semibold text-slate-500">' + s.label + '</span><span class="w-12 h-12 rounded-full bg-forest-50 grid place-items-center"><i data-lucide="' + s.icon + '" class="w-6 h-6 text-forest-600"></i></span></div><p class="count font-display text-5xl font-semibold mt-4" data-v="' + s.value + '" data-f="' + s.fmt + '">0</p></div>'; }).join('');
    var trend = d.trend ? '<div class="card p-6 ' + (d.fees ? 'col-span-3' : 'col-span-5') + '"><h2 class="font-display text-lg font-semibold">Attendance this week</h2><div class="mt-6 flex items-end gap-3 h-44">' +
      d.trend.map(function (t) { return '<div class="flex-1 flex flex-col items-center justify-end gap-2 h-full"><span class="text-xs font-semibold text-slate-500">' + t[1] + '%</span><div class="bar w-full rounded-t-lg bg-gradient-to-t from-forest-700 to-forest-600" style="height:0" data-h="' + Math.max(8, (t[1] - 80) * 5) + '%"></div><span class="text-xs text-slate-500">' + t[0] + '</span></div>'; }).join('') + '</div></div>' : '';
    var fees = d.fees ? '<div class="card p-6 ' + (d.trend ? 'col-span-2' : 'col-span-5') + '"><h2 class="font-display text-lg font-semibold">Fee collection</h2><div class="mt-6 space-y-5">' +
      d.fees.map(function (f, i) { return '<div><div class="flex justify-between text-sm font-semibold mb-2"><span>' + f[0] + '</span><span>' + f[1] + '%</span></div><div class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="prog h-full rounded-full ' + (i === 0 ? 'bg-forest-600' : i === 1 ? 'bg-gold-400' : 'bg-slate-400') + '" style="width:0" data-w="' + f[1] + '%"></div></div></div>'; }).join('') + '</div></div>' : '';
    var cols = (C.RCOLS[S.role] || {}).dashboard || [{ label: 'Rank', key: 'rank' }, { label: 'Name', key: 'name' }, { label: 'Score', key: 'score' }, { label: 'Trend', key: 'trend' }];
    if (S.role === 'accountant') {   // accountant: three cards (fees collected, fees pending, discount), then recent paid with search
      var one = cards.replace(/col-span-\d/g, '');
      DASH_RC = d.list;
      return '<div class="grid grid-cols-3 gap-5">' + one + '</div><div class="mt-5">' + tableHtml('Recent paid', cols.concat([{ label: '', key: 'rc_actions' }]), d.list, { search: true, scroll: d.list.length > 8, hint: 'Use View or Print to see the student details and receipt' }) + '</div>';   // no sid: the name and row are not clickable and there is no arrow column
    }
    return '<div class="grid grid-cols-6 gap-5">' + cards + '</div>' +
      ((trend || fees) ? '<div class="grid grid-cols-5 gap-5 mt-5">' + trend + fees + '</div>' : '') +
      '<div class="mt-5">' + tableHtml(d.listTitle, cols, d.list, canProfile ? { rowId: 'id', search: true, scroll: d.list.length > 8, hint: 'Click a school to see all of its details' } : canClass ? { rowId: 'id', rowClass: 'class-row', search: true, scroll: d.list.length > 8, hint: 'Click a class to see all of its details' } : {}) + '</div>';
  }
  function field(label, name, val, ph) {
    return '<div><label class="text-sm font-semibold">' + label + '</label><input name="' + name + '" value="' + (val || '') + '" placeholder="' + (ph || label) + '" class="input mt-2"></div>';
  }
  function selectField(label, name, opts, val) {
    return '<div><label class="text-sm font-semibold">' + label + '</label><select name="' + name + '" class="input mt-2">' + opts.map(function (o) { return '<option' + (String(o) === String(val) ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
  }
  var STU_STATUS = ['Active', 'Inactive', 'Transferred', 'Passed out'];
  function studentForm(r) {                                 // Add student / edit details: section, father and mother with phone numbers, status dropdown
    r = r || {}; var nums = []; for (var i = 1; i <= 12; i++) nums.push(i);
    return field('Student name', 'name', esc(r.name || ''), 'Full name') +
      '<div class="grid grid-cols-2 gap-4">' + selectField('Class', 'class', nums, r.class_section ? (String(r.class_section).match(/\d+/) || [''])[0] : '') + selectField('Section', 'section', ['A', 'B', 'C', 'D'], r.section || (r.class_section ? String(r.class_section).slice(-1) : '')) + '</div>' +
      '<div class="grid grid-cols-2 gap-4">' + field('Father name', 'father_name', esc(r.father_name || ''), 'Father name') + field('Father phone number', 'father_phone', esc(r.father_phone || ''), '+91 ') + '</div>' +
      '<div class="grid grid-cols-2 gap-4">' + field('Mother name', 'mother_name', esc(r.mother_name || ''), 'Mother name') + field('Mother phone number', 'mother_phone', esc(r.mother_phone || ''), '+91 ') + '</div>' +
      selectField('Status', 'status', STU_STATUS, r.status || 'Active');
  }
  function buildSettings(d) {
    var T = [['school', 'School details', 'school'], ['fees', 'Fee structure', 'indian-rupee'], ['users', 'Users', 'users'], ['whatsapp', 'WhatsApp', 'message-circle']];
    var tabs = T.map(function (t, i) { return '<button type="button" data-tab="' + t[0] + '" class="tab ' + (i ? '' : 'on') + '"><i data-lucide="' + t[2] + '" class="w-4 h-4"></i>' + t[1] + '</button>'; }).join('');
    var soon = function (k, ep, t) { return '<div data-panel="' + k + '" class="panel hidden p-8 text-slate-500">' + t + ' Load it from <code class="bg-slate-100 px-1.5 py-0.5 rounded text-xs">' + ep + '</code>.</div>'; };
    return '<div class="flex gap-1 p-1.5 rounded-2xl bg-slate-200/60 mb-6 overflow-x-auto">' + tabs + '</div>' +
      '<form id="settingsForm" class="card overflow-hidden"><div class="px-8 py-6 border-b border-slate-100 flex items-center gap-4"><img src="IDPS_logo.png" class="w-14 h-14 object-contain" alt=""><div><p class="font-display text-lg font-semibold">School identity</p><p class="text-sm text-slate-500">Shown on receipts, certificates and reports</p></div></div>' +
      '<div data-panel="school" class="panel p-8 grid grid-cols-2 gap-5"><div class="col-span-2">' + field('School name', 'school_name', d.school_name) + '</div>' + field('Principal', 'principal_name', d.principal_name) + field('Phone number', 'phone', d.phone) +
      '<div class="col-span-2">' + field('Address', 'address', d.address) + '</div>' + field('Affiliation number', 'affiliation_no', d.affiliation_no) + field('Academic year', 'academic_year', d.academic_year) + '</div>' +
      soon('fees', '/api/fee-structure', 'The fee structure editor goes here.') + soon('users', '/api/users', 'The school users list goes here.') + soon('whatsapp', '/api/whatsapp', 'WhatsApp settings go here.') +
      '<div class="px-8 py-5 border-t border-slate-100 text-right"><button class="btn btn-dark h-12 px-7">Save changes</button></div></form>';
  }
  function afterRender() {
    $('.count').each(function () {
      var $e = $(this), v = +$e.data('v'), f = $e.data('f');
      $({ n: 0 }).animate({ n: v }, { duration: 1000, step: function (n) { $e.text(fmt(n, f)); }, complete: function () { $e.text(fmt(v, f)); } });
    });
    setTimeout(function () { $('.bar').each(function () { $(this).css('height', $(this).data('h')); }); $('.prog').each(function () { $(this).css('width', $(this).data('w')); }); }, 80);
  }

  function renderChrome() {
    $('#uName').text(S.user.name); $('#uEmail').text(S.user.email); $('#avatar').text(S.user.name.charAt(0).toUpperCase());
    $('#roleBadge').text(C.ROLES[S.role]); $('#ay').text('AY ' + C.AY);
    $('#today').text(new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
  }

  /* ---------- school drill-down ---------- */
  var CLASS_COLS = {
    students: [{ label: 'Class', key: 'class' }, { label: 'Section', key: 'section' }, { label: 'Students', key: 'students' }, { label: 'Class teacher', key: 'teacher' }],
    admissions: [{ label: 'Applicant', key: 'applicant' }, { label: 'Class applied', key: 'class_applied' }, { label: 'Parent contact', key: 'parent_contact' }, { label: 'Date', key: 'date' }, { label: 'Stage', key: 'stage' }],
    fees: [{ label: 'Class', key: 'class' }, { label: 'Students', key: 'students' }, { label: 'Collected', key: 'collected' }, { label: 'Pending', key: 'pending' }, { label: 'Collection', key: 'pct' }],
    attendance: [{ label: 'Class', key: 'class' }, { label: 'Students', key: 'students' }, { label: 'Present', key: 'present' }, { label: 'Absent', key: 'absent' }, { label: 'Average', key: 'average' }],
    exams: [{ label: 'Class', key: 'class' }, { label: 'Subject', key: 'subject' }, { label: 'Average', key: 'average' }, { label: 'Pass rate', key: 'pass_rate' }, { label: 'Status', key: 'status' }],
    promotion: [{ label: 'Class', key: 'class' }, { label: 'Students', key: 'students' }, { label: 'Promoted', key: 'promoted' }, { label: 'Detained', key: 'detained' }, { label: 'Status', key: 'status' }],
    staff: [{ label: 'Name', key: 'name' }, { label: 'Role', key: 'role' }, { label: 'Department', key: 'department' }, { label: 'Phone', key: 'phone' }, { label: 'Joined', key: 'joined' }, { label: 'Status', key: 'status' }],
    salary: [{ label: 'Staff', key: 'staff' }, { label: 'Bank', key: 'bank' }, { label: 'Account', key: 'account' }, { label: 'Month', key: 'month' }, { label: 'Net pay', key: 'net_pay' }, { label: 'Status', key: 'status' }],
    reports: [{ label: 'Report', key: 'report' }, { label: 'Scope', key: 'scope' }, { label: 'Generated by', key: 'generated_by' }, { label: 'Date', key: 'date' }],
    audit: [{ label: 'User', key: 'user' }, { label: 'Action', key: 'action' }, { label: 'Module', key: 'module' }, { label: 'Time', key: 'time' }]
  };
  var VIEW_TITLE = { students: 'Classes and sections', admissions: 'Applications', fees: 'Class-wise fee collection', attendance: 'Class-wise attendance',
    exams: 'Class and subject-wise marks', promotion: 'Class-wise promotion', staff: 'Staff directory', salary: 'Payroll and bank details', reports: 'Reports and exports', audit: 'Activity log' };
  function big(v, l) { return '<p class="font-display text-3xl font-semibold">' + v + '</p><p class="text-sm text-slate-500 mt-1">' + l + '</p>'; }
  function mini(bg, p) { return '<div class="h-2 rounded-full bg-slate-100 overflow-hidden mt-3"><div class="prog h-full rounded-full ' + bg + '" style="width:0" data-w="' + p + '%"></div></div>'; }
  var CARD = {
    students: function (s) { return big(fmt(s.students, 'num'), 'students'); },
    admissions: function (s) { return big(fmt(s.admissions, 'num'), 'admissions') + '<p class="text-xs font-semibold text-amber-700 mt-2">' + s.pending + ' pending</p>'; },
    fees: function (s) { return '<div class="flex justify-between text-sm"><span class="text-slate-500">Collected</span><b>₹' + inr(s.collected) + '</b></div><div class="flex justify-between text-sm mt-1.5"><span class="text-slate-500">Pending</span><b class="text-amber-700">₹' + inr(s.pending) + '</b></div>' + mini('bg-forest-600', s.pct); },
    attendance: function (s) { return big(s.average.toFixed(1) + '%', 'average attendance') + mini('bg-forest-600', s.average); },
    exams: function (s) { return big(s.average.toFixed(1) + '%', 'average score') + mini('bg-forest-600', s.average) + '<p class="text-xs font-semibold text-slate-500 mt-2">' + s.pass.toFixed(1) + '% pass rate</p>'; },
    promotion: function (s) { return big(fmt(s.promoted, 'num'), 'students promoted') + '<p class="text-xs font-semibold text-amber-700 mt-2">' + fmt(s.detained, 'num') + ' detained</p>'; },
    staff: function (s) { return big(fmt(s.staff, 'num'), 'staff members') + '<p class="text-xs font-semibold text-amber-700 mt-2">' + s.leave + ' on leave</p>'; },
    salary: function (s) { return '<div class="flex justify-between text-sm"><span class="text-slate-500">Net payroll</span><b>₹' + inr(s.payroll) + '</b></div><div class="flex justify-between text-sm mt-1.5"><span class="text-slate-500">Pending</span><b class="text-amber-700">₹' + inr(s.salPending) + '</b></div>' + mini('bg-forest-600', s.paidPct); },
    reports: function (s) { return big(fmt(s.reports, 'num'), 'reports generated') + '<p class="text-xs font-semibold text-slate-500 mt-2">' + s.exports + ' exports logged</p>'; },
    audit: function (s) { return big(fmt(s.events, 'num'), 'events logged') + '<p class="text-xs font-semibold text-slate-500 mt-2">Last activity ' + esc(s.last) + '</p>'; }
  };
  function gridHtml(m, rows, open) {
    var cards = rows.map(function (s) {
      var t = open ? 'button' : 'div';
      return '<' + t + ' data-id="' + esc(s.id) + '" data-name="' + esc(s.name) + '" class="school-card card text-left p-5 ' + (open ? 'school-open lift cursor-pointer' : '') + '">' +
        '<div class="flex items-start justify-between gap-3"><div><p class="font-semibold leading-snug">' + esc(s.name) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(s.district) + '</p></div>' + (open ? '<i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i>' : '') + '</div>' +
        '<div class="mt-5">' + CARD[m.id](s) + '</div></' + t + '>'; }).join('');
    return '<div class="flex items-center justify-between mb-5"><p class="text-sm text-slate-500"><b id="cnt" class="text-forest-950">' + rows.length + '</b> schools</p>' +
      '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 bg-white text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="sq" class="outline-none w-56 bg-transparent" placeholder="Search schools"></label></div>' +
      '<div class="grid grid-cols-3 gap-5">' + cards + '</div><p id="gempty" class="hidden py-16 text-center text-slate-500">No school matches your search.</p>';
  }
  function statCards(stats) {
    var cols = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' }[Math.min(stats.length, S.role === 'accountant' ? 5 : 4)] || 'grid-cols-3';
    return '<div class="grid ' + cols + ' gap-5">' + stats.map(function (t) { return '<div class="kpi card p-5"><p class="text-base font-semibold text-slate-500">' + t.label + '</p><p class="count font-display text-4xl font-semibold mt-2" data-v="' + t.value + '" data-f="' + t.fmt + '">0</p></div>'; }).join('') + '</div>';
  }
  /* filters shown beside the search bar (Group Head) */
  var TFILT = {
    admissions: [{ key: 'stage', label: 'All stages', opts: ['Approved', 'Under review', 'Pending', 'Rejected'] }],
    fees: [{ key: 'status', label: 'Paid or not paid', opts: ['Paid', 'Not paid'] }],
    attendance: [{ key: 'status', label: 'Present or absent', opts: ['Present', 'Absent'] }],
    promotion: [{ key: 'fee_status', label: 'Fee clearance', opts: ['Cleared', 'Due'] }, { key: 'status', label: 'Promotion', opts: ['Promoted', 'Detained', 'Pending'] }],
    staff: [{ key: 'role', label: 'All roles' }, { key: 'status', label: 'All statuses', opts: ['Active', 'On leave'] }],
    salary: [{ key: 'status', label: 'All statuses', opts: ['Paid', 'Processing', 'Pending'] }, { key: 'bank', label: 'All banks' }]
  };
  var NOUN = { exams: ['student', 'students'], admissions: ['application', 'applications'], fees: ['student', 'students'], attendance: ['student', 'students'], promotion: ['student', 'students'], students: ['student', 'students'], staff: ['staff member', 'staff members'], salary: ['staff member', 'staff members'] };
  function canExport(m) { var x = C.EXPORT_ONLY[S.role]; return !x || x.indexOf(m.id) > -1; }   // Accountant: exports only fee data (fees, reports)
  var FEE_BOXES = [];   // class totals of the Fee Collection page, reused by the Collect fee window
  function feeBox(r, cls) {   // one class card: collected in green, pending in red
    var line = function (l, v, c) { return '<div class="flex items-center justify-between gap-4"><span class="text-sm font-semibold"' + (c ? ' style="color:' + c + '"' : '') + '>' + l + '</span><span class="text-sm font-semibold"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</span></div>'; };
    return '<button type="button" data-c="' + esc(r.c) + '" data-due="' + (r.pending > 0 ? 1 : 0) + '" class="' + cls + ' school-card card text-left p-5 lift cursor-pointer"><div class="flex items-start justify-between gap-3"><div><p class="font-semibold leading-snug">' + esc(r['class']) + '</p><p class="text-xs text-slate-500 mt-0.5">' + r.students + ' students</p></div><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i></div>' +
      '<div class="mt-5" style="display:grid;row-gap:.45rem">' + line('Collected', '₹' + inr(r.collected), '#008040') + line('Pending', '₹' + inr(r.pending), '#dc2626') + line('Discount', r.discount ? '₹' + inr(r.discount) : '&mdash;', '') + '</div>' + mini('bg-forest-600', r.pct) + '</button>';
  }
  function accFeeBoxes(d) {   // Accountant, Fee Collection: one box per class
    FEE_BOXES = d.rows;
    var boxes = d.rows.map(function (r) { return feeBox(r, 'class-open fee-box'); }).join('');
    return '<div class="flex flex-wrap items-center gap-3 mt-8 mb-4"><p class="text-sm font-semibold mr-auto">Classes</p>' +
      '<select id="boxSel" class="input h-10 w-44" aria-label="Filter classes"><option value="all">All classes</option><option value="due">With pending dues</option><option value="clear">All fees cleared</option></select>' +
      '<button class="btn btn-dark h-10 act-collect"><i data-lucide="indian-rupee" class="w-4 h-4"></i>Collect fee</button></div>' +
      '<div class="grid grid-cols-3 gap-5">' + boxes + '</div><p id="boxEmpty" class="hidden px-2 py-10 text-center text-slate-500">No classes match this filter.</p>';
  }
  /* student cards of one class (fees): used on the class page and inside the Collect fee window */
  function feeStuWrap(rows, cardCls) {
    var cards = rows.map(function (r) {
      var st = r.due > 0 ? (r.fee_status || 'Overdue') : 'Paid', line = function (l, v, c) { return '<div class="flex items-center justify-between gap-3"><span class="text-sm text-slate-500">' + l + '</span><span class="text-sm font-semibold"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</span></div>'; };
      return '<button type="button" data-sid="' + esc(r.id) + '" data-status="' + esc(st) + '" class="' + cardCls + ' card text-left p-5 lift cursor-pointer"><div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><span class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.name.charAt(0)) + '</span><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.name) + '</p><p class="text-xs text-slate-500 mt-0.5">Section ' + esc(r.section) + '</p></div></div><span class="badge ' + tone(st) + '">' + esc(st) + '</span></div>' +
        '<div class="mt-4" style="display:grid;row-gap:.35rem">' + line('Total fee', '₹' + inr(r.billed), '') + line('Paid', '₹' + inr(r.paid_amount), '#008040') + line('Due', r.due > 0 ? '₹' + inr(r.due) : 'No dues', r.due > 0 ? '#dc2626' : '#008040') + '</div></button>'; }).join('');
    return '<div class="fee-wrap"><div class="flex flex-wrap items-center gap-3 mb-4"><p class="text-sm font-semibold mr-auto">Students</p><select class="fc-sel input h-10 w-44" aria-label="Filter by fee status"><option value="All">All students</option><option value="Paid">Paid</option><option value="Partial">Partial</option><option value="Overdue">Pending (overdue)</option></select><label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input class="fc-q outline-none w-44 bg-transparent" placeholder="Search"></label></div>' +
      '<div class="grid grid-cols-3 gap-5">' + cards + '</div><p class="fc-empty hidden px-2 py-10 text-center text-slate-500">No students match your search.</p></div>';
  }
  /* Accountant, Salary and Bank: one card per staff member (same style as the student cards). Click a card for the full salary and bank details. */
  function salaryCards(rows) {
    var line = function (l, v, c) { return '<div class="flex items-center justify-between gap-3"><span class="text-sm text-slate-500">' + l + '</span><span class="text-sm font-semibold"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</span></div>'; };
    var cards = rows.map(function (r) {
      var act = r.row_action === 'process' ? line('Action', 'Ready to process', '#008040') : r.row_action === 'locked' ? line('Action', 'Awaiting owner approval', '#b45309') : line('Action', '&mdash;', '');
      return '<div role="button" tabindex="0" data-det="' + esc(r.id) + '" data-status="' + esc(r.status) + '" class="det-row sal-card card text-left p-5 lift cursor-pointer"><div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><span class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(String(r.staff).charAt(0)) + '</span><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.staff) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(r.month) + '</p></div></div><span class="badge ' + tone(r.status) + '">' + esc(r.status) + '</span></div>' +
        '<div class="mt-4" style="display:grid;row-gap:.35rem">' + line('Net pay', '₹' + inr(r.net_pay), '') + act + '</div></div>'; }).join('');
    return '<div class="sal-wrap"><div class="flex flex-wrap items-center gap-3 mb-4"><p class="text-sm font-semibold mr-auto">Staff <span class="font-normal text-slate-500">(' + rows.length + ')</span></p><select class="sal-sel input h-10 w-44" aria-label="Filter by status"><option value="All">All staff</option><option value="Paid">Paid</option><option value="Processing">Processing</option><option value="Pending">Pending</option></select><label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input class="sal-q outline-none w-44 bg-transparent" placeholder="Search"></label></div>' +
      '<p class="text-xs text-slate-500 mb-4">Click a card to see all of the salary and bank details</p>' +
      '<div class="grid grid-cols-3 gap-5">' + cards + '</div><p class="sal-empty hidden px-2 py-10 text-center text-slate-500">No staff match your search.</p></div>';
  }
  /* ----- Group Head: columns, filters and the class > section bar (per the design document) ----- */
  var GH_COLS = {
    staff: [{ label: 'Employee ID', key: 'emp_id' }, { label: 'Name', key: 'name' }, { label: 'Type', key: 'type' }, { label: 'Designation', key: 'designation' }, { label: 'Department', key: 'department' }, { label: 'Employment', key: 'emp_type' }, { label: 'Joined', key: 'joined' }, { label: 'Status', key: 'status' }],
    reports: [{ label: 'Report', key: 'report' }, { label: 'Covers', key: 'covers' }, { label: 'Format', key: 'format' }, { label: '', key: 'rp_actions' }]
  };
  var GH_FILT = { staff: [{ key: 'type', label: 'Teaching or non-teaching', opts: ['Teaching', 'Non-teaching'] }, { key: 'designation', label: 'All designations' }, { key: 'status', label: 'All statuses', opts: ['Active', 'On leave'] }] };
  var GH_STU_COLS = { admissions: [{ label: 'Applicant', key: 'applicant' }, { label: 'Father name', key: 'father_name' }, { label: 'Section', key: 'section' }, { label: 'Parent contact', key: 'parent_contact' }, { label: 'Date', key: 'date' }, { label: 'Stage', key: 'stage' }] };
  var SEC_ROWS = null, attDate = '';
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function sec() {   // Group Head, inside a class: choose a section (All, A, B, C). Attendance also gets a date picker.
    if (!SEC_ROWS) return '';
    var list = []; SEC_ROWS.forEach(function (r) { if (r.section && list.indexOf(r.section) < 0) list.push(r.section); }); list.sort();
    return '<div class="flex flex-wrap items-center gap-3 mt-8"><span class="text-sm font-semibold">Section</span><div class="flex gap-1.5"><button type="button" class="chip sec-chip on" data-v="">All</button>' + list.map(function (v) { return '<button type="button" class="chip sec-chip" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>' +
      (faMod === 'attendance' ? '<label class="ml-auto flex items-center gap-2 text-sm font-semibold">Date<input type="date" id="attDate" class="input h-10 w-44" max="' + todayIso() + '" value="' + (attDate || todayIso()) + '"></label>' : '') + '</div>';
  }
  function feeStructHtml(st, cn) {   // Group Head, Fee Collection > class: the fee structure and its instalments
    if (!st) return '';
    var line = function (l, v, b) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm ' + (b ? 'font-semibold' : 'text-slate-500') + '">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
    return '<div class="grid grid-cols-2 gap-5 mt-8"><div class="card px-5 py-4"><p class="font-display text-lg font-semibold">Fee structure &middot; ' + esc(cn) + '</p><dl class="mt-2">' + st.items.map(function (i) { return line(esc(i.item), '₹' + rs(i.amount)); }).join('') + line('Total annual fee', '₹' + rs(st.total), true) + '</dl></div>' +
      '<div class="card px-5 py-4"><p class="font-display text-lg font-semibold">Instalments</p><dl class="mt-2">' + st.instalments.map(function (i) { return line(esc(i.name) + ' <span class="text-xs text-slate-400">due ' + esc(i.due) + '</span>', '₹' + rs(i.amount)); }).join('') + '</dl></div></div>';
  }
  var ghStaff = [];
  function openStaffProfile(i) {
    var r = ghStaff[i]; if (!r) return;
    var line = function (l, v) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
    $('#modalBox').html('<div class="p-7"><div class="flex items-start justify-between gap-4"><div class="flex items-center gap-4"><div class="w-12 h-12 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(r.name.charAt(0)) + '</div><div><h3 class="font-display text-xl font-semibold">' + esc(r.name) + '</h3><p class="text-sm text-slate-500 mt-0.5">' + esc(r.designation) + ' &middot; ' + esc(r.department) + '</p></div></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<p class="text-sm font-semibold mt-6">Staff profile</p><dl class="card px-5 py-2 mt-3">' + line('Employee ID', esc(r.emp_id)) + line('Staff type', esc(r.type)) + line('Designation', esc(r.designation)) + line('Department', esc(r.department)) + line('Phone', esc(r.phone)) + line('Email', esc(r.email)) + '</dl>' +
      '<p class="text-sm font-semibold mt-6">Employment details</p><dl class="card px-5 py-2 mt-3">' + line('Employment type', esc(r.emp_type)) + line('Date of joining', esc(r.joined)) + line('Status', '<span class="badge ' + tone(r.status) + '">' + esc(r.status) + '</span>') + '</dl></div>');
    showModal();
  }
  function schoolViewHtml(m, a, d) {
    if (S.role === 'group_head' && m.id === 'staff') { ghStaff = d.rows; return statCards(d.stats) + '<div class="mt-5">' + tableHtml('Staff details', GH_COLS.staff, d.rows, { tools: true, scroll: d.rows.length > 12, filters: GH_FILT.staff, count: NOUN.staff, rowId: 'id', rowClass: 'staff-row', hint: 'Click a staff member to see the profile' }) + '</div>'; }
    if (S.role === 'group_head' && m.id === 'reports') return statCards(d.stats) + '<div class="mt-5">' + tableHtml('Select a report', GH_COLS.reports, d.rows, { search: true, hint: 'Download any report as Excel or PDF. Every export is logged.' }) + '</div>';
    if (S.role === 'accountant') {
      var acc = true, title = m.id === 'students' ? 'All students' : VIEW_TITLE[m.id];
      if (m.id === 'fees') return statCards(d.stats) + accFeeBoxes(d) + '<div id="rcpt" class="mt-8"></div>';
      return statCards(d.stats) + '<div class="mt-5">' + tableHtml(title, (C.RCOLS[S.role] || {})[m.id] || CLASS_COLS[m.id], d.rows, { tools: true, noExport: !canExport(m), find: m.id === 'students', add: a.level === 'f' && m.id !== 'audit', scroll: d.rows.length > 12, sid: m.id === 'students' ? 'id' : null, addStu: m.id === 'students', hint: m.id === 'students' ? 'Click a student name to open their details' : '' }) + '</div>';
    }
    return statCards(d.stats) + '<div class="mt-5">' + tableHtml(VIEW_TITLE[m.id], CLASS_COLS[m.id], d.rows, { tools: true, find: m.id === 'students', add: a.level === 'f' && m.id !== 'audit' && S.role !== 'group_head', scroll: d.rows.length > 12, filters: wide(m.id) ? TFILT[m.id] : null, count: wide(m.id) ? NOUN[m.id] : null, edit: C.canEdit(m.id, S.role) && m.id !== 'students', actions: approveBtn(m) }) + '</div>';
  }
  function crumb(m, d, arg) { return arg ? '<a href="#' + m.id + '" class="inline-flex items-center gap-1 text-forest-600 font-semibold hover:underline"><i data-lucide="arrow-left" class="w-4 h-4"></i>All schools</a><span class="mx-2 text-slate-300">/</span>' + esc(d.school.name) : esc(d.school.name); }


  /* ----- Group Head: school -> class containers -> each student (admissions, fees, attendance, exams, promotion) ----- */
  var CLASS_DRILL = ['admissions', 'fees', 'attendance', 'exams', 'promotion'];
  var STU_COLS = {
    admissions: [{ label: 'Applicant', key: 'applicant' }, { label: 'Parent contact', key: 'parent_contact' }, { label: 'Date', key: 'date' }, { label: 'Stage', key: 'stage' }],
    fees: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Roll no', key: 'roll_no' }, { label: 'Fee billed', key: 'billed' }, { label: 'Amount paid', key: 'paid_amount' }, { label: 'Due', key: 'due' }, { label: 'Paid or not', key: 'status' }],
    attendance: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Roll no', key: 'roll_no' }, { label: 'Today (P / A)', key: 'status' }, { label: 'Term attendance', key: 'average' }],
    exams: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Roll', key: 'roll_no' }, { label: 'English', key: 'english' }, { label: 'Maths', key: 'mathematics' }, { label: 'Science', key: 'science' }, { label: 'Hindi', key: 'hindi' }, { label: 'Social Sci.', key: 'social_science' }, { label: 'Total /500', key: 'total' }, { label: 'Result', key: 'status' }],
    promotion: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Roll no', key: 'roll_no' }, { label: 'Exam %', key: 'pct' }, { label: 'Attendance', key: 'average' }, { label: 'Fee clearance', key: 'fee_status' }, { label: 'Promotion', key: 'status' }],
    students: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Roll no', key: 'roll_no' }, { label: 'Admission no', key: 'admission_no' }, { label: 'Father phone', key: 'father_phone' }, { label: 'Status', key: 'status' }]
  };
  var STU_TITLE = { admissions: 'Applications', fees: 'Fee status of each student', attendance: 'Attendance of each student', exams: 'Marks of each student', promotion: 'Promotion of each student', students: 'Students' };
  var CCARD = {
    admissions: function (c) { return CARD.admissions({ admissions: c.admissions, pending: c.pending }); },
    fees: function (c) { return CARD.fees(c); },
    attendance: function (c) { return CARD.attendance(c) + '<p class="text-xs font-semibold text-slate-500 mt-2">' + c.present + ' present &middot; ' + c.absent + ' absent' + (c.leave ? ' &middot; ' + c.leave + ' on leave' : '') + ' today</p>'; },
    exams: function (c) { return CARD.exams(c); },
    promotion: function (c) { return CARD.promotion(c); },
    students: function (c) { return big(fmt(c.students, 'num'), 'students') + '<p class="text-xs font-semibold text-slate-500 mt-2">' + (c.section_list ? 'Sections ' + c.section_list : c.sections + ' sections') + '</p>'; }
  };
  function classGridHtml(m, d) {
    var cards = d.classes.map(function (c) {
      return '<button type="button" data-c="' + esc(c.c) + '" class="class-open school-card card text-left p-5 lift cursor-pointer"><div class="flex items-start justify-between gap-3"><div><p class="font-semibold leading-snug">' + esc(c.name) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(c.sub) + '</p></div><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i></div><div class="mt-5">' + CCARD[m.id](c) + '</div></button>'; }).join('');
    return statCards(d.stats) + '<div class="flex items-center justify-between gap-3 mt-8 mb-5"><p class="text-xl font-semibold">Classes</p><div class="flex gap-3">' + classActions(m) + '</div></div><div class="grid grid-cols-3 gap-5">' + cards + '</div>';
  }
  var exm = { rows: [], cls: '' };
  function examCardsHtml(d) {
    exm = { rows: d.rows, cls: d['class'] };
    var gh = S.role === 'group_head';
    var cards = d.rows.map(function (r, i) {
      return '<button type="button" data-i="' + i + '"' + (gh ? ' data-sec="' + esc(r.section) + '" data-status="' + esc(r.status) + '"' : '') + ' class="' + (gh ? 'pcard ' : '') + 'exam-card card text-left p-5 lift cursor-pointer"><div class="flex items-start justify-between gap-3"><div><p class="font-semibold leading-snug">' + esc(r.name) + '</p><p class="text-xs text-slate-500 mt-0.5">Section ' + esc(r.section) + ' &middot; Roll ' + esc(r.roll_no) + '</p></div><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i></div>' +
        '<p class="font-display text-3xl font-semibold mt-5">' + r.total + '<span class="text-base font-normal text-slate-400"> / 500</span></p><p class="text-sm text-slate-500 mt-1">total marks</p></button>'; }).join('');
    if (gh) return statCards(d.stats) + sec() + cardBar('Students', d.rows.length, { count: NOUN.exams, filters: [{ key: 'status', label: 'Pass or fail', opts: ['Pass', 'Fail'] }] }) + '<div class="grid grid-cols-3 gap-5">' + cards + '</div><p id="empty" class="hidden card p-10 text-center text-slate-500">No results match your search.</p>';
    return statCards(d.stats) + '<p class="text-sm font-semibold mt-8 mb-5">Students <span class="font-normal text-slate-500">&middot; ' + d.rows.length + '</span></p><div class="grid grid-cols-3 gap-5">' + cards + '</div>';
  }
  var SUBJ_COLS = [['english', 'English'], ['mathematics', 'Mathematics'], ['science', 'Science'], ['hindi', 'Hindi'], ['social_science', 'Social Science']];
  function openExamModal(i) {
    var r = exm.rows[i], rank = 1 + exm.rows.filter(function (x) { return x.total > r.total; }).length, pct = r.total / 5;
    var subs = SUBJ_COLS.map(function (k) {
      var v = r[k[0]], low = v < 33;
      return '<div class="py-3 border-t border-slate-100 first:border-0"><div class="flex justify-between text-sm"><span class="text-slate-500">' + k[1] + '</span><b class="' + (low ? 'text-red-600' : '') + '">' + v + ' / 100</b></div>' + mini(low ? 'bg-gold-400' : 'bg-forest-600', v) + '</div>'; }).join('');
    var line = function (l, v) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
    $('#modalBox').html('<div class="p-7"><div class="flex items-start justify-between gap-4"><div class="flex items-center gap-4"><div class="w-12 h-12 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(r.name.charAt(0)) + '</div><div><h3 class="font-display text-xl font-semibold">' + esc(r.name) + '</h3><p class="text-sm text-slate-500 mt-0.5">' + esc(exm.cls) + '-' + esc(r.section) + '</p></div></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<dl class="card p-5 mt-6">' + line('Roll number', esc(r.roll_no)) + (r.admission_no ? line('Admission number', esc(r.admission_no)) : '') + line('Marks percentage', pct.toFixed(1) + '%') + '</dl>' +
      '<p class="text-sm font-semibold mt-6">Subject-wise marks</p><div class="card px-5 py-2 mt-3">' + subs + '</div>' +
      '<dl class="card p-5 mt-4">' + line('Total marks', r.total + ' / 500') + (r.attendance != null ? line('Attendance percentage', (+r.attendance).toFixed(1) + '%') : '') + line('Result', '<span class="badge ' + tone(r.status) + '">' + esc(r.status) + '</span>') + line('Class rank', rank + ' of ' + exm.rows.length) + '</dl></div>');
    showModal(); setTimeout(function () { $('#modalBox .prog').each(function () { $(this).css('width', $(this).data('w')); }); }, 120);
  }
  /* ----- Fee collection and Attendance: one card for each student, click a card for the full details ----- */
  var faList = [], faMod = '', faCls = '', faDate = '', faStruct = null;
  function feeState(r) {
    var paid = +r.paid_amount || 0, due = r.due != null ? +r.due : Math.max((+r.billed || 0) - paid, 0);
    return due <= 0 ? 'Paid' : paid > 0 ? 'Partially paid' : 'Not paid';
  }
  function faTone(v) { return v === 'Partially paid' ? TONE.amber : tone(v); }
  function faStatus(r) { return faMod === 'fees' ? feeState(r) : r.status; }
  function faCard(r, i) {
    var st = faStatus(r), isFee = faMod === 'fees', body;
    if (isFee) {
      var pct = r.billed > 0 ? Math.min(100, (+r.paid_amount || 0) * 100 / r.billed) : 0;
      body = '<dl class="mt-4 space-y-2 text-sm">' + cardLine('Fee billed', '₹' + inr(r.billed)) + cardLine('Amount paid', '₹' + inr(r.paid_amount || 0)) + cardLine('Due', '<span class="' + (+r.due > 0 ? 'text-amber-700' : '') + '">₹' + inr(r.due || 0) + '</span>') + '</dl>' + mini(st === 'Paid' ? 'bg-forest-600' : 'bg-gold-400', pct);
    } else {
      var av = +r.average || 0;
      body = '<div class="mt-4 flex items-end justify-between gap-3"><div><p class="font-display text-3xl font-semibold">' + av.toFixed(1) + '%</p><p class="text-sm text-slate-500 mt-1">term attendance</p></div></div>' + mini(av >= 75 ? 'bg-forest-600' : 'bg-gold-400', av);
    }
    return '<div class="pcard fa-card card p-5 lift cursor-pointer" data-i="' + i + '" data-sec="' + esc(r.section) + '" data-status="' + esc(st) + '"><div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><div class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.name.charAt(0)) + '</div><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.name) + '</p><p class="text-xs text-slate-500 mt-0.5">Section ' + esc(r.section) + ' &middot; Roll ' + esc(r.roll_no) + '</p></div></div><span class="badge ' + faTone(st) + ' shrink-0">' + esc(isFee ? st : (st === 'Present' ? 'Present' : st)) + '</span></div>' + body + '</div>';
  }
  function faCardsHtml(m, d) {
    faList = d.rows; faMod = m.id; faCls = d['class']; faDate = d.date_label || ''; faStruct = d.structure || null;
    var isFee = m.id === 'fees', gh = S.role === 'group_head';
    return statCards(d.stats) + (gh && isFee ? feeStructHtml(d.structure, d['class']) : '') + sec() + cardBar(STU_TITLE[m.id], d.rows.length, { count: NOUN[m.id], filters: [isFee ? { key: 'status', label: 'All fee statuses', opts: ['Paid', 'Partially paid', 'Not paid'] } : gh ? { key: 'status', label: 'Present, absent or leave', opts: ['Present', 'Absent', 'Leave'] } : { key: 'status', label: 'Present or absent', opts: ['Present', 'Absent'] }] }) +
      '<div class="grid grid-cols-3 gap-5">' + d.rows.map(faCard).join('') + '</div><p id="empty" class="hidden card p-10 text-center text-slate-500">No results match your search.</p>';
  }
  function openFaModal(i) {
    var r = faList[i], st = faStatus(r), isFee = faMod === 'fees';
    var line = function (l, v) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
    var head = '<div class="flex items-start justify-between gap-4"><div class="flex items-center gap-4"><div class="w-12 h-12 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(r.name.charAt(0)) + '</div><div><h3 class="font-display text-xl font-semibold">' + esc(r.name) + '</h3><p class="text-sm text-slate-500 mt-0.5">' + esc(faCls) + '-' + esc(r.section) + '</p></div></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>';
    var info = '<dl class="card p-5 mt-6">' + line('Roll number', esc(r.roll_no)) + line('Class and section', esc(faCls) + '-' + esc(r.section)) + '</dl>', body;
    if (isFee) {
      var pct = r.billed > 0 ? Math.min(100, (+r.paid_amount || 0) * 100 / r.billed) : 0;
      body = '<p class="text-sm font-semibold mt-6">Fee details</p><dl class="card p-5 mt-3">' + line('Fee billed', '₹' + inr(r.billed)) + line('Amount paid', '₹' + inr(r.paid_amount || 0)) + line('Due', '₹' + inr(r.due || 0)) + line('Paid so far', pct.toFixed(1) + '%') + line('Status', '<span class="badge ' + faTone(st) + '">' + esc(st) + '</span>') + '</dl>' + mini(st === 'Paid' ? 'bg-forest-600' : 'bg-gold-400', pct);
      if (S.role === 'group_head' && faStruct) body += '<p class="text-sm font-semibold mt-6">Fee structure and instalments</p><dl class="card px-5 py-2 mt-3">' + faStruct.items.map(function (x) { return line(esc(x.item), '₹' + inr(x.amount)); }).join('') + faStruct.instalments.map(function (x) { return line(esc(x.name) + ' <span class="text-xs text-slate-400">due ' + esc(x.due) + '</span>', '₹' + inr(x.amount) + ' &middot; ' + (st === 'Paid' ? 'Paid' : 'Pending')); }).join('') + '</dl>';
    } else {
      var av = +r.average || 0;
      body = '<p class="text-sm font-semibold mt-6">Attendance details</p><dl class="card p-5 mt-3">' + line(faDate || 'Today', '<span class="badge ' + faTone(st) + '">' + esc(st) + '</span>') + line('Term attendance', av.toFixed(1) + '%') + '</dl>' + mini(av >= 75 ? 'bg-forest-600' : 'bg-gold-400', av);
    }
    $('#modalBox').html('<div class="p-7">' + head + info + body + '</div>');
    showModal(); setTimeout(function () { $('#modalBox .prog').each(function () { $(this).css('width', $(this).data('w')); }); }, 120);
  }
  function classRowsHtml(m, d) {
    if (m.id === 'promotion' && S.role === 'principal') return promoteHtml(d);
    if (m.id === 'exams') return examCardsHtml(d);
    if (m.id === 'fees' || m.id === 'attendance') return faCardsHtml(m, d);
    var ow = ownView(m.id), gh = S.role === 'group_head';
    if ((ow || gh) && m.id === 'students') return studentCardsHtml(d);
    if (ow && m.id === 'admissions') return admissionCardsHtml(d, m);
    return statCards(d.stats) + sec() + '<div class="mt-5">' + tableHtml(STU_TITLE[m.id], (gh && GH_STU_COLS[m.id]) || STU_COLS[m.id], d.rows, { tools: true, secKey: gh ? 'section' : null, scroll: d.rows.length > 12, filters: TFILT[m.id], count: NOUN[m.id],
      edit: ow && m.id === 'admissions' && C.canEdit('admissions', S.role), add: ow && m.id === 'admissions' && C.access(m, S.role).level === 'f' }) + '</div>';
  }
  /* ----- Principal > Promote Students > class: student table with balances, "Promote to" and Promote / Detain ----- */
  var pm = { rows: [], cls: 0 };
  function pmMoney(v) { return '₹' + inr(v); }
  function pmRow(r, i) {
    var bal = r.balance > 0, det = r.status === 'Detained', pill = 'inline-flex text-xs font-bold whitespace-nowrap" style="padding:4px 10px;border-radius:999px;';
    return '<tr class="border-t border-slate-100 hover:bg-forest-50/40 transition" data-id="' + esc(r.id) + '" data-status="' + esc(r.status) + '">' +
      '<td class="py-3" style="padding-left:12px;padding-right:4px"><input type="checkbox" class="pm-chk w-4 h-4 cursor-pointer" data-id="' + esc(r.id) + '" aria-label="Select ' + esc(r.name) + '"></td>' +
      '<td class="px-2 py-3 text-slate-400 text-xs">' + (i + 1) + '</td>' +
      '<td class="px-2 py-3"><b class="block leading-snug">' + esc(r.name) + '</b><span class="text-[11px] text-slate-400 whitespace-nowrap">Sec ' + esc(r.section) + ' &middot; Roll ' + esc(r.roll_no) + '</span></td>' +
      '<td class="px-2 py-3 text-slate-500 leading-snug">' + esc(r.father_name) + '</td>' +
      '<td class="px-2 py-3 text-slate-500 whitespace-nowrap">' + esc(r.mobile) + '</td>' +
      '<td class="px-2 py-3 whitespace-nowrap">' + (bal ? '<span class="text-xs font-semibold" style="color:#0369a1">School: ' + pmMoney(r.balance) + '</span>' : '<span class="badge b-green">Fully Paid</span>') + '</td>' +
      '<td class="px-2 py-3 whitespace-nowrap">' + (bal ? '<b style="color:#dc2626">' + pmMoney(r.balance) + '</b>' : '<span class="text-slate-400">₹0</span>') + '</td>' +
      '<td class="px-2 py-3">' + (det ? '<span class="' + pill + 'background:#fef3c7;color:#92400e">Class ' + pm.cls + '</span>' : '<span class="' + pill + 'background:#dbeafe;color:#1d4ed8">' + esc(r.promote_to) + '</span>') + '</td>' +
      '<td class="px-2 py-3"><span class="badge ' + tone(r.status) + '">' + esc(r.status) + '</span></td>' +
      '<td class="py-3 whitespace-nowrap" style="padding-left:4px;padding-right:12px"><div style="display:flex;flex-wrap:nowrap;align-items:center;gap:10px">' + (r.status !== 'Promoted' ? '<button type="button" class="btn btn-dark h-8 text-xs pm-one" style="padding:0 10px" data-act="Promoted" data-id="' + esc(r.id) + '">Promote</button>' : '') + (r.status !== 'Detained' ? '<button type="button" class="btn btn-line h-8 text-xs pm-one" style="padding:0 10px" data-act="Detained" data-id="' + esc(r.id) + '">Detain</button>' : '') + '</div></td></tr>';
  }
  function pmStats() {
    var n = pm.rows.length, c = function (x) { return pm.rows.filter(function (r) { return r.status === x; }).length; };
    return statCards([{ label: 'Students', value: n, fmt: 'num' }, { label: 'Promoted', value: c('Promoted'), fmt: 'num' }, { label: 'Detained', value: c('Detained'), fmt: 'num' }, { label: 'Pending', value: c('Pending'), fmt: 'num' }]);
  }
  function promoteHtml(d) {
    pm.rows = d.rows; pm.cls = parseInt(String(d['class']).replace(/\D/g, ''), 10) || 0;
    var th = ['#', 'Student name', 'Father name', 'Mobile', 'Current balance', 'Old balance carry', 'Promote to', 'Status', 'Action'].map(function (h) { return '<th class="text-left px-2 py-3 text-[11px] font-bold uppercase tracking-wide">' + h + '</th>'; }).join('');
    return '<div id="pmStats">' + pmStats() + '</div>' +
      '<div class="card mt-5 overflow-hidden"><div class="flex flex-wrap items-center gap-3 p-4">' +
      '<div class="mr-auto"><h3 class="font-display text-lg font-semibold">Promote students</h3><p id="pmSel" class="text-xs font-semibold text-slate-500 mt-0.5">0 selected</p></div>' +
      '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="pmq" class="outline-none bg-transparent" style="width:130px" placeholder="Search"></label>' +
      '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="list-filter" class="w-4 h-4 text-slate-400"></i><select id="pmf" class="outline-none bg-transparent cursor-pointer"><option value="">All statuses</option><option>Promoted</option><option>Detained</option><option>Pending</option></select></label>' +
      '<button type="button" class="btn btn-line h-10 pm-bulk" data-act="Detained"><i data-lucide="user-x" class="w-4 h-4"></i>Detain selected</button>' +
      '<button type="button" class="btn btn-dark h-10 pm-bulk" data-act="Promoted"><i data-lucide="graduation-cap" class="w-4 h-4"></i>Promote selected</button></div>' +
      '<div class="overflow-x-auto max-h-[560px] overflow-y-auto"><style>.pm-tbl td,.pm-tbl th{padding-left:4px;padding-right:4px}</style><table class="pm-tbl w-full text-sm"><thead class="bg-forest-50 text-forest-700 sticky top-0 z-10"><tr><th class="py-3" style="padding-left:12px;padding-right:4px"><input type="checkbox" id="pmAll" class="w-4 h-4 cursor-pointer" aria-label="Select all"></th>' + th + '</tr></thead><tbody id="pmTb">' + pm.rows.map(pmRow).join('') + '</tbody></table>' +
      '<p id="pmEmpty" class="hidden px-6 py-10 text-center text-slate-500">No students match your search.</p></div></div>';
  }
  function pmSync() {
    $('#pmSel').text($('.pm-chk:checked').length + ' selected');
    var vis = $('#pmTb tr:visible .pm-chk'); $('#pmAll').prop('checked', vis.length > 0 && vis.filter(':checked').length === vis.length);
  }
  function pmFilter() {
    var q = ($('#pmq').val() || '').toLowerCase(), f = $('#pmf').val(), n = 0;
    $('#pmTb tr').each(function () { var ok = $(this).text().toLowerCase().indexOf(q) > -1 && (!f || $(this).attr('data-status') === f); $(this).toggle(ok); if (ok) n++; });
    $('#pmEmpty').toggleClass('hidden', n > 0); pmSync();
  }
  function pmIds() { return $('.pm-chk:checked').map(function () { return String($(this).data('id')); }).get(); }
  function pmRefresh() {
    var keep = pmIds(), q = $('#pmq').val(), f = $('#pmf').val();
    $('#pmStats').html(pmStats()); $('#pmTb').html(pm.rows.map(pmRow).join(''));
    $('.pm-chk').each(function () { $(this).prop('checked', keep.indexOf(String($(this).data('id'))) > -1); });
    $('#pmq').val(q); $('#pmf').val(f); icons(); afterRender(); pmFilter();
  }
  function pmApply(ids, result) {
    if (!ids.length) return toast('Select at least one student');
    $('.pm-bulk, .pm-one').prop('disabled', true);
    C.api.post('promotion.php', { action: 'promotion_set', 'class': $('#body').data('class'), ids: ids, result: result }).done(function (r) {
      if (r && r.ok === false) { toast('Could not save. Try again.'); return pmRefresh(); }
      pm.rows.forEach(function (x) { if (ids.indexOf(String(x.id)) > -1) x.status = result; });
      toast(ids.length + (ids.length === 1 ? ' student ' : ' students ') + (result === 'Promoted' ? 'promoted' + (pm.cls < 12 ? ' to Class ' + (pm.cls + 1) : '') : 'detained in Class ' + pm.cls));
      pmRefresh(); $('.pm-bulk').prop('disabled', false);
    }).fail(function () { toast('Could not save. Try again.'); pmRefresh(); $('.pm-bulk').prop('disabled', false); });
  }
  $('#view').on('change', '.pm-chk', pmSync);
  $('#view').on('change', '#pmAll', function () { $('#pmTb tr:visible .pm-chk').prop('checked', this.checked); pmSync(); });
  $('#view').on('input', '#pmq', pmFilter); $('#view').on('change', '#pmf', pmFilter);
  $('#view').on('click', '.pm-one', function () { pmApply([String($(this).data('id'))], $(this).data('act')); });
  $('#view').on('click', '.pm-bulk', function () { pmApply(pmIds(), $(this).data('act')); });
  var stuList = [];
  var ADM_STAGES = ['Approved', 'Pending', 'Under review', 'Rejected'];
  var ADM_COLS = [{ label: 'Applicant name', key: 'applicant' }, { label: 'Father name', key: 'father_name' }, { label: 'Father phone number', key: 'parent_contact' }, { label: 'Date', key: 'date' }, { label: 'Stage (approved or rejected)', key: 'stage', opts: ADM_STAGES }];
  function cardBar(title, n, o) {                          // heading, live count, search, filters and buttons above a group of cards
    var flt = (o.filters || []).map(function (f) {
      return '<label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="list-filter" class="w-4 h-4 text-slate-400"></i><select class="tf outline-none bg-transparent cursor-pointer" style="max-width:130px" data-attr="' + f.key + '"><option value="">' + f.label + '</option>' +
        f.opts.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('') + '</select></label>'; }).join('');
    return '<div class="flex flex-wrap items-center justify-between gap-3 mt-8 mb-5"><div><h3 class="font-display text-lg font-semibold">' + title + '</h3><p id="cnt" class="text-xs font-semibold text-slate-500 mt-0.5" data-n="' + n + '" data-one="' + o.count[0] + '" data-many="' + o.count[1] + '">' + n + ' ' + (n === 1 ? o.count[0] : o.count[1]) + '</p></div>' +
      '<div class="flex flex-wrap items-center gap-3"><label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="q" class="outline-none bg-transparent" style="width:120px" placeholder="Search"></label>' + flt +
      '<button class="btn btn-line h-10 act-export"><i data-lucide="download" class="w-4 h-4"></i>Export</button>' + (o.add ? '<button class="btn btn-dark h-10 act-add"><i data-lucide="plus" class="w-4 h-4"></i>Add new</button>' : '') + '</div></div>';
  }
  function cardLine(l, v) { return '<div class="flex justify-between gap-4"><dt class="text-slate-500">' + l + '</dt><dd class="font-semibold text-right">' + v + '</dd></div>'; }
  function stuCard(r, i) {
    return '<div class="pcard stu-card card p-5 lift cursor-pointer" data-i="' + i + '" data-sec="' + esc(r.section) + '" data-status="' + esc(r.status) + '"><div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><div class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.name.charAt(0)) + '</div><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.name) + '</p><p class="text-xs text-slate-500 mt-0.5">Section ' + esc(r.section) + ' &middot; Roll ' + esc(r.roll_no) + '</p></div></div><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i></div>' +
      '<dl class="mt-4 space-y-2 text-sm">' + cardLine('Father name', esc(r.father_name)) + cardLine('Father phone', esc(r.father_phone)) + '</dl><div class="mt-4"><span class="badge ' + tone(r.status) + '">' + esc(r.status) + '</span></div></div>';
  }
  function studentCardsHtml(d) {
    stuList = d.rows;
    return statCards(d.stats) + sec() + cardBar('Students', d.rows.length, { count: NOUN.students, filters: [{ key: 'status', label: 'All statuses', opts: STU_STATUS }] }) + '<div class="grid grid-cols-3 gap-5">' + d.rows.map(stuCard).join('') + '</div><p id="empty" class="hidden card p-10 text-center text-slate-500">No results match your search.</p>';
  }
  function admCard(r, i) {
    var ed = C.canEdit('admissions', S.role);
    return '<div class="pcard card p-5" data-i="' + i + '" data-stage="' + esc(r.stage) + '"><div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><div class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.applicant.charAt(0)) + '</div><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.applicant) + '</p><p class="text-xs text-slate-500 mt-0.5">Applied ' + esc(r.date) + '</p></div></div>' +
      (ed ? '<button type="button" class="act-edit p-2 -mr-2 -mt-1 rounded-lg text-slate-400 hover:bg-forest-100 transition shrink-0" data-i="' + i + '" aria-label="Edit"><i data-lucide="pencil" class="w-4 h-4"></i></button>' : '') + '</div>' +
      '<dl class="mt-4 space-y-2 text-sm">' + cardLine('Father name', esc(r.father_name)) + cardLine('Father phone', esc(r.parent_contact)) + '</dl><div class="mt-4"><span class="badge ' + tone(r.stage) + '">' + esc(r.stage) + '</span></div></div>';
  }
  function admissionCardsHtml(d, m) {
    edt = { cols: ADM_COLS, rows: d.rows, card: admCard };
    return statCards(d.stats) + cardBar('Applications', d.rows.length, { count: NOUN.admissions, filters: TFILT.admissions, add: C.access(m, S.role).level === 'f' }) + '<div class="grid grid-cols-3 gap-5">' + d.rows.map(admCard).join('') + '</div><p id="empty" class="hidden card p-10 text-center text-slate-500">No results match your search.</p>';
  }
  function classActions(m) {                                // buttons above the class containers (Owner)
    if (!ownView(m.id)) return '';
    var lv = C.access(m, S.role).level === 'f', h = '';
    if (m.id === 'students') h += '<button class="btn btn-dark h-10 act-find"><i data-lucide="user-search" class="w-4 h-4"></i>Find a student</button>';
    if (lv && (m.id === 'students' || m.id === 'admissions')) h += '<button class="btn btn-dark h-10 act-add"><i data-lucide="plus" class="w-4 h-4"></i>Add new</button>';
    return h + approveBtn(m);
  }
  function crumb2(m, d, arg, cls) {
    if (ownView(m.id)) return cls ? '<a href="#' + m.id + '" class="text-forest-600 font-semibold hover:underline">' + esc(d.school.name) + '</a><span class="mx-2 text-slate-300">/</span>' + esc(d['class']) : esc(d.school.name);
    var back = '<a href="#' + m.id + '" class="inline-flex items-center gap-1 text-forest-600 font-semibold hover:underline"><i data-lucide="arrow-left" class="w-4 h-4"></i>All schools</a><span class="mx-2 text-slate-300">/</span>';
    return cls ? back + '<a href="#' + m.id + '/' + esc(arg) + '" class="text-forest-600 font-semibold hover:underline">' + esc(d.school.name) + '</a><span class="mx-2 text-slate-300">/</span>' + esc(d['class']) : back + esc(d.school.name);
  }

  /* ----- Owner: approve fee concessions and the final promotion list ----- */
  var appr = { con: {}, fin: false };
  function approveBtn(m) {
    if (!C.canApprove(m.id, S.role)) return '';
    return '<button class="btn btn-dark h-10 act-approve" data-kind="' + m.id + '"><i data-lucide="badge-check" class="w-4 h-4"></i>' + (m.id === 'fees' ? 'Approve concessions' : 'Approve final list') + '</button>';
  }
  function modalShell(title, sub, body) {
    $('#modalBox').html('<div class="p-7"><div class="flex items-start justify-between gap-4"><div><h3 class="font-display text-xl font-semibold">' + title + '</h3><p class="text-sm text-slate-500 mt-1">' + sub + '</p></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div><div id="apprBody" class="mt-6">' + body + '</div></div>');
    showModal();
  }
  var conRows = [];
  function conHtml() {
    var open = conRows.filter(function (r) { return !appr.con[r.id]; }).length;
    return '<p class="text-sm text-slate-500 mb-3"><b class="text-slate-800">' + open + '</b> waiting for your approval</p><div class="space-y-2">' + conRows.map(function (r) {
      var done = appr.con[r.id];
      return '<div class="card flex items-center gap-4 p-3.5"><span class="flex-1 min-w-0"><b class="block text-sm">' + esc(r.student) + '</b><span class="block text-xs text-slate-500">' + esc(r.class) + ' &middot; ' + esc(r.reason) + ' &middot; ₹' + inr(r.amount) + '</span></span>' +
        (done ? '<span class="badge ' + tone('Approved') + '">Approved</span>' : '<button type="button" class="btn btn-dark h-9 px-4 con-approve" data-id="' + esc(r.id) + '">Approve</button>') + '</div>'; }).join('') + '</div>';
  }
  function finHtml(d) {
    var st = appr.fin ? 'Approved' : d.status, line = function (l, v) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
    return '<dl class="card p-5">' + line('Students', fmt(d.students, 'num')) + line('Promoted', fmt(d.promoted, 'num')) + line('Detained', fmt(d.detained, 'num')) + line('Classes still in review', fmt(d.pending, 'num')) + line('Status', '<span class="badge ' + tone(st) + '">' + esc(st) + '</span>') + '</dl>' +
      (appr.fin ? '' : '<button type="button" class="btn btn-dark w-full h-12 mt-5 fin-approve">Approve final promotion list</button>');
  }
  var finData = null;

  /* ----- Owner dashboard: click a class in Class overview for all of its details ----- */
  function openClassOverview(c) {
    C.api.get('dashboard.php?class=' + encodeURIComponent(c)).done(function (d) {
      var line = function (l, v) { return '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + l + '</dt><dd class="text-sm font-semibold text-right">' + v + '</dd></div>'; };
      var body = '<div class="grid grid-cols-2 gap-3">' + d.tiles.map(function (t) { return '<div class="card p-4"><p class="text-xs font-semibold text-slate-500">' + esc(t.label) + '</p><p class="font-display text-2xl font-semibold mt-1">' + fmt(t.value, t.fmt) + '</p></div>'; }).join('') + '</div>' +
        d.groups.map(function (g) { return '<p class="text-sm font-semibold mt-6">' + esc(g.title) + '</p><dl class="card px-5 py-2 mt-3">' + g.items.map(function (i) { return line(esc(i.label), fmt(i.value, i.fmt)); }).join('') + '</dl>'; }).join('') +
        '<p class="text-sm font-semibold mt-6">Sections</p><dl class="card px-5 py-2 mt-3">' + d.sections.map(function (x) { return line('Section ' + esc(x.section), x.students + ' students &middot; ' + esc(x.teacher)); }).join('') + '</dl>' +
        '<p class="text-sm font-semibold mt-6">Open this class in</p><div class="flex flex-wrap gap-2 mt-3">' + [['students', 'Students'], ['fees', 'Fee Collection'], ['attendance', 'Attendance'], ['exams', 'Exam Marks'], ['promotion', 'Promote Students']].filter(function (g) { return ownView(g[0]); }).map(function (g) { return '<button type="button" class="btn btn-line h-10 px-4 go-class" data-m="' + g[0] + '" data-c="' + esc(c) + '">' + g[1] + '</button>'; }).join('') + '</div>';
      modalShell(esc(d['class']), esc(d.school.name), body);
    });
  }
  $('#view').on('click', '.class-row', function () { openClassOverview($(this).data('id')); });
  $('#modal').on('click', '.go-class', function () { var m = $(this).data('m'), c = $(this).data('c'); closeModal(); location.hash = '#' + m + '//' + c; });

  /* popup window opened when a school is chosen on Students (and by "Find a student") */
  var stu = { school: null, sel: { 'class': '', section: '' }, rows: [] };
  var SF = [['roll_no', 'Roll number'], ['admission_no', 'Admission number'], ['parent_name', 'Parent or guardian'], ['parent_contact', 'Parent contact'], ['father_name', 'Father name'], ['father_phone', 'Father phone'], ['mother_name', 'Mother name'], ['mother_phone', 'Mother phone'], ['status', 'Status'], ['fee_status', 'Fee status'], ['fee_due', 'Fee due'], ['attendance', 'Attendance'], ['last_exam', 'Last exam result']];
  var SF_CARD = [['roll_no', 'Roll number'], ['admission_no', 'Admission number'], ['father_name', 'Father name'], ['father_contact', 'Father contact number'], ['mother_name', 'Mother name'], ['mother_contact', 'Mother contact number'], ['fee_status', 'Fee status'], ['fee_due', 'Fee due'], ['attendance', 'Attendance'], ['last_exam', 'Last exam result']];   // mother contact is optional: shown only when it was entered
  var SF_ACC = [['roll_no', 'Roll number'], ['admission_no', 'Admission number'], ['gender', 'Gender'], ['dob', 'Date of birth'], ['father_name', 'Father name'], ['mother_name', 'Mother name'], ['parent_contact', 'Parent contact'], ['address', 'Address'], ['fee_status', 'Fee status'], ['fee_due', 'Fee due'], ['attendance', 'Attendance'], ['last_exam', 'Last exam result']];
  function showModal(wide, small) { $('#modalBox').toggleClass('modal-wide', !!wide && wide !== 'md').toggleClass('modal-md', wide === 'md').toggleClass('modal-sm', !!small).toggleClass('modal-xl', wide === 'xl'); $('#modal').addClass('show'); setTimeout(function () { $('#modal').addClass('open'); }, 20); icons(); }
  function closeModal() { $('#modal').removeClass('open'); setTimeout(function () { $('#modal').removeClass('show'); }, 450); }
  function openStudentModal(school) {
    stu = { school: school, sel: { 'class': '', section: '' }, rows: [] };
    var chips = function (k, list) { return list.map(function (v) { return '<button type="button" class="chip" data-k="' + k + '" data-v="' + v + '">' + v + '</button>'; }).join(''); };
    var nums = []; for (var i = 1; i <= 12; i++) nums.push(i);
    $('#modalBox').html('<div class="p-7"><div class="flex items-start justify-between gap-4"><div><h3 class="font-display text-xl font-semibold">Find a student</h3><p class="text-sm text-slate-500 mt-1">' + esc(school.name) + '</p></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<form id="stuForm" class="mt-6 space-y-5" autocomplete="off"><div><label for="stuName" class="text-sm font-semibold">Student name</label><input id="stuName" class="input mt-2" placeholder="First or last name"></div>' +
      '<div><p class="text-sm font-semibold">Class</p><div class="mt-2 flex flex-wrap gap-2">' + chips('class', nums) + '</div></div>' +
      '<div><p class="text-sm font-semibold">Section</p><div class="mt-2 flex gap-2">' + chips('section', ['A', 'B', 'C', 'D']) + '</div></div>' +
      '<p id="stuErr" class="hidden text-sm font-medium text-red-600">Type a name, or pick a class or section.</p>' +
      '<div class="flex gap-3"><button class="btn btn-dark flex-1 h-12">Find student</button><button type="button" id="stuClear" class="btn btn-line h-12 px-6">Clear</button></div></form><div id="stuResult" class="mt-6"></div></div>');
    showModal(); setTimeout(function () { $('#stuName').trigger('focus'); }, 400);
  }
  function detailHtml(r, back, list, backCls) {
    stu.cur = r; stu.back = !!back;
    var acc = S.role === 'accountant';
    var rows = (list || SF).filter(function (k) { return r[k[0]] != null; }).map(function (k) {
      var v = r[k[0]], t = (k[0] === 'fee_status' || k[0] === 'status') ? '<span class="badge ' + tone(v) + '">' + esc(v) + '</span>' : k[0] === 'fee_due' ? (v ? '₹' + inr(v) : 'No dues') : (k[0] === 'attendance' || k[0] === 'last_exam') && typeof v === 'number' ? v.toFixed(1) + '%' : esc(v);
      return acc ? '<div class="border-t border-slate-100 first:border-0" style="display:grid;grid-template-columns:9.5rem 1fr;column-gap:.75rem;align-items:center;padding:.45rem 0"><dt class="text-sm text-slate-500">' + k[1] + '</dt><dd class="text-sm font-semibold">' + t + '</dd></div>'
        : '<div class="flex justify-between gap-6 py-3 border-t border-slate-100 first:border-0"><dt class="text-sm text-slate-500">' + k[1] + '</dt><dd class="text-sm font-semibold text-right">' + t + '</dd></div>'; }).join('');
    return (back ? '<button type="button" class="' + (backCls || 'stu-back') + ' inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:underline mb-3"><i data-lucide="arrow-left" class="w-4 h-4"></i>Back to results</button>' : '') +
      '<div class="card p-5 panel-in"><div class="flex items-center gap-4 ' + (acc ? 'pb-2' : 'pb-4') + '"><div class="w-12 h-12 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(r.name.charAt(0)) + '</div><div><p class="font-display text-lg font-semibold">' + esc(r.name) + '</p><p class="text-sm text-slate-500">' + esc(r.class_section) + '</p></div>' + (C.canEdit('students', S.role) ? '<button type="button" class="btn btn-line h-9 px-4 ml-auto stu-edit"><i data-lucide="pencil" class="w-4 h-4"></i>Edit details</button>' : '') + '</div><dl>' + rows + '</dl></div>';
  }
  function toResult() { var box = $('#modalBox'), el = $('#stuResult')[0]; if (el) box.stop().animate({ scrollTop: el.offsetTop - 16 }, 450); }
  function renderResults() {
    if (S.role === 'accountant' && r.length === 1) return openStudentFees(r[0].id, '', true, 'card');
    var r = stu.rows; setTimeout(toResult, 60);
    if (!r.length) return $('#stuResult').html('<div class="card p-8 text-center panel-in"><p class="font-semibold">No student found</p><p class="text-sm text-slate-500 mt-1">Check the spelling, or try fewer filters.</p></div>');
    if (r.length === 1) { $('#stuResult').html(detailHtml(r[0], false)); return icons(); }
    $('#stuResult').html('<p class="text-sm text-slate-500 mb-3">' + r.length + ' students found. Pick one to see the details.</p><div class="space-y-2 panel-in">' + r.map(function (x, i) {
      return '<button type="button" data-i="' + i + '" class="stu-pick card w-full flex items-center gap-4 p-3.5 text-left hover:border-forest-600 transition"><span class="w-10 h-10 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(x.name.charAt(0)) + '</span><span class="flex-1"><b class="block text-sm">' + esc(x.name) + '</b><span class="text-xs text-slate-500">' + esc(x.class_section) + (x.admission_no ? ' &middot; ' + esc(x.admission_no) : '') + '</span></span><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i></button>'; }).join('') + '</div>');
    icons();
  }

  /* school profile slide-over opened from the dashboard ranking */
  function openPanel(title, html, o) {
    o = o || {};
    $('#drawerTitle').text(title); $('#drawerForm').html(html); $('#drawerFoot').toggleClass('hidden', !!o.noFoot);
    $('#drawer').toggleClass('wide', !!o.wide).removeClass('translate-x-full'); openVeil(); icons();
  }
  function openProfile(id, name) {
    openPanel(name, '<div class="space-y-4"><div class="skel h-32 w-full"></div><div class="grid grid-cols-2 gap-3">' + [1, 2, 3, 4].map(function () { return '<div class="skel h-20"></div>'; }).join('') + '</div></div>', { noFoot: true, wide: true });
    C.api.get('school_detail.php?school_id=' + encodeURIComponent(id)).done(function (d) {
      var sc = d.school, links = ['students', 'admissions', 'fees', 'attendance'].filter(function (k) { return C.DRILL[k].open.indexOf(S.role) > -1 && C.access(find(k), S.role).level !== 'n'; }).map(function (k) {
        var m = find(k); return k === 'students' ? '<button type="button" class="chip profile-stu !h-11 px-4" data-id="' + esc(sc.id) + '" data-name="' + esc(sc.name) + '">' + m.label + '</button>' : '<a href="#' + k + '/' + esc(sc.id) + '" class="chip !h-11 px-4 inline-flex items-center">' + m.label + '</a>'; }).join('');
      $('#drawerForm').html('<div class="rounded-2xl bg-gradient-to-br from-forest-800 to-forest-950 text-white p-6"><p class="text-sm text-forest-200">' + esc(sc.district) + '</p><p class="font-display text-xl font-semibold mt-1">' + esc(sc.name) + '</p>' +
        '<div class="mt-4 space-y-1.5 text-sm text-forest-100/85"><p class="flex items-center gap-2"><i data-lucide="graduation-cap" class="w-4 h-4 text-gold-400"></i>Principal: ' + esc(sc.principal) + '</p><p class="flex items-center gap-2"><i data-lucide="phone" class="w-4 h-4 text-gold-400"></i>' + esc(sc.phone) + '</p><p class="flex items-center gap-2"><i data-lucide="map-pin" class="w-4 h-4 text-gold-400"></i>' + esc(sc.address) + '</p></div></div>' +
        '<div class="grid grid-cols-2 gap-3 mt-4">' + d.stats.map(function (t) { return '<div class="card p-4"><p class="text-xs font-semibold text-slate-500">' + t.label + '</p><p class="count font-display text-2xl font-semibold mt-1.5" data-v="' + t.value + '" data-f="' + t.fmt + '">0</p></div>'; }).join('') + '</div>' +
        (links ? '<p class="text-sm font-semibold mt-6">Open details for this school</p><div class="mt-3 flex flex-wrap gap-2">' + links + '</div>' : ''));
      icons(); afterRender();
    });
  }

  /* ---------- Accountant: collect fee + receipt, and process authorised salaries ---------- */
  var col = { rows: [], pick: null, mode: 'Cash' }, RC = [], curRc = null;
  var RCPT_COLS = [{ label: 'Receipt no', key: 'receipt_no' }, { label: 'Student', key: 'student' }, { label: 'Class', key: 'class' }, { label: 'Amount', key: 'amount' }, { label: 'Mode', key: 'mode' }, { label: 'Date', key: 'date' }, { label: '', key: 'receipt_view' }];
  function rs(n) { return Math.round(n).toLocaleString('en-IN'); }
  function loadReceipts() {   // PHP: GET fees.php?view=receipts
    C.api.get('fees.php?view=receipts').done(function (rows) {
      RC = rows; $('#rcpt').html(tableHtml('Recent receipts', RCPT_COLS, rows, { sid: 'student_id', hint: 'Click a student name to see the fees paid. Use View / Print for the receipt' })); $('#rcpt #tb').removeAttr('id'); $('#rcpt #empty').remove(); icons();
    });
  }
  function receiptRows(r) { return [['Receipt no', r.receipt_no], ['Date', r.date], ['Student', r.student], ['Class', r['class']], ['Payment mode', r.mode]].concat(detailRows(r), [['Amount paid', '₹' + rs(r.amount)], ['Balance due', r.balance ? '₹' + rs(r.balance) : 'No dues'], ['Collected by', r.collected_by]]); }
  function detailRows(r) {   // the payment details that match how the money actually moved
    var d = r.details || {}, o = [];
    if (r.mode === 'UPI') o = [['Payer UPI ID', d.upi_id], ['UPI app', d.upi_app], ['Transaction ID (UTR)', d.utr]];
    else if (r.mode === 'Card') o = [['Card', [d.network, d.card_type, d.last4 ? 'ending ' + d.last4 : ''].join(' ').replace(/\s+/g, ' ').trim()], ['Cardholder', d.holder], ['POS approval code', d.auth_code]];
    else if (r.mode === 'Cheque') o = [['Cheque number', d.cheque_no], ['Cheque date', d.cheque_date], ['Bank and branch', [d.bank, d.branch].filter(Boolean).join(', ')], ['Account holder', d.holder], ['Cheque status', d.status]];
    else if (r.mode === 'Cash') o = [['Received from', d.received_from]];
    o = o.filter(function (x) { return x[1]; });
    return o.length ? o : (r.ref ? [['Reference', r.ref]] : []);
  }
  function showReceipt(r, fresh, back) {
    curRc = r;
    var dl = receiptRows(r).map(function (k) { return '<div class="border-t border-slate-100 first:border-0" style="display:grid;grid-template-columns:9.5rem 1fr;column-gap:.75rem;align-items:center;padding:.45rem 0"><dt class="text-sm text-slate-500">' + k[0] + '</dt><dd class="text-sm font-semibold">' + esc(k[1]) + '</dd></div>'; }).join('');
    $('#modalBox').html('<div class="p-7">' + (back ? '<button type="button" class="sf-back inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:underline mb-3"><i data-lucide="arrow-left" class="w-4 h-4"></i>Back to student</button>' : '') + '<div class="flex items-start justify-between gap-4"><div><h3 class="font-display text-xl font-semibold">' + (fresh ? 'Payment received' : 'Fee receipt') + '</h3><p class="text-sm text-slate-500 mt-1">' + esc(r.school) + '</p></div>' +
      '<div class="flex items-center gap-1 -mr-2 -mt-2"><button type="button" class="act-print p-2 rounded-lg hover:bg-forest-100 transition" aria-label="Print receipt" title="Print"><i data-lucide="printer" class="w-5 h-5"></i></button><button type="button" class="modal-close p-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div></div>' +
      '<div class="card p-5 mt-6 panel-in"><dl>' + dl + '</dl></div><div class="flex gap-3 mt-6"><button type="button" class="btn btn-dark flex-1 h-12 act-print"><i data-lucide="printer" class="w-4 h-4"></i>Print receipt</button><button type="button" class="btn btn-line h-12 px-6 modal-close">Close</button></div></div>');
    showModal();
  }
  function printReceipt(r) {
    var w = window.open('', '_blank', 'width=560,height=720'); if (!w) return toast('Allow pop-ups to print the receipt');
    var tr = receiptRows(r).map(function (k) { return '<tr><td>' + esc(k[0]) + '</td><td>' + esc(k[1]) + '</td></tr>'; }).join('');
    w.document.write('<!DOCTYPE html><html><head><title>Receipt ' + esc(r.receipt_no) + '</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#061e3a}h1{font-size:20px;margin:0}p{margin:4px 0;color:#555}table{width:100%;border-collapse:collapse;margin-top:20px}td{padding:10px 0;border-top:1px solid #ddd;font-size:14px}td:last-child{text-align:right;font-weight:bold}</style></head><body><h1>' + esc(r.school) + '</h1><p>Fee receipt</p><table>' + tr + '</table><p style="margin-top:24px;font-size:12px">This is a computer-generated receipt.</p></body></html>');
    w.document.close(); w.focus(); w.print();
  }
  /* Collect fee: a large two-pane window. Left = find the student, right = results, fee summary and payment form.
     Pass a student (from the details window) to open straight on the payment form. */
  function openCollectModal(pre) {
    col = { rows: [], pick: null, mode: 'Cash', from: pre ? 'detail' : '' };
    var nums = []; for (var i = 1; i <= 12; i++) nums.push(i);
    $('#modalBox').html('<div class="p-8"><div class="flex items-start justify-between gap-4"><div><h3 class="font-display text-2xl font-semibold">Collect fee</h3><p class="text-sm text-slate-500 mt-1">Find the student, then record the payment</p></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<form id="colSearch" class="mt-6 space-y-5" autocomplete="off"><div><label for="colName" class="text-sm font-semibold">Student name</label><input id="colName" class="input mt-2" placeholder="First or last name"></div>' +
      '<div><p class="text-sm font-semibold">Class</p><div class="mt-2 flex gap-2" style="flex-wrap:nowrap">' + nums.map(function (v) { return '<button type="button" class="chip" data-k="class" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div></div>' +
      '<div><p class="text-sm font-semibold">Section</p><div class="mt-2 flex gap-2">' + ['A', 'B', 'C', 'D'].map(function (v) { return '<button type="button" class="chip" data-k="section" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div></div>' +
      '<p id="colErr" class="hidden text-sm font-medium text-red-600">Type a name, or pick a class or section.</p>' +
      '<div class="flex gap-3"><button class="btn btn-dark flex-1 h-12">Find student</button><button type="button" id="colClear" class="btn btn-line h-12 px-6">Clear</button></div></form>' +
      '<div id="colBody" class="min-w-0 mt-7"><div class="card p-10 text-center text-slate-500 text-sm">Search for a student to see the fee details and record a payment here.</div></div></div>');
    showModal('md'); icons();
    if (pre) colForm(pre); else setTimeout(function () { $('#colName').trigger('focus'); }, 400);
  }
  function colScroll() {   // bring the search result / payment form into view without the user scrolling
    setTimeout(function () { var el = document.getElementById('colBody'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
  }
  function colResults() {
    var r = col.rows; colScroll();
    if (!r.length) return $('#colBody').html('<div class="card p-8 text-center panel-in"><p class="font-semibold">No student found</p><p class="text-sm text-slate-500 mt-1">Check the spelling, or try fewer filters.</p></div>');
    $('#colBody').html('<p class="text-sm text-slate-500 mb-3">' + r.length + ' students found. Pick one to collect the fee.</p><div class="space-y-2 panel-in">' + r.map(function (x, i) {
      return '<button type="button" data-i="' + i + '" class="col-pick card w-full flex items-center gap-4 p-3.5 text-left hover:border-forest-600 transition"><span class="w-10 h-10 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(x.name.charAt(0)) + '</span><span class="flex-1"><b class="block text-sm">' + esc(x.name) + '</b><span class="text-xs text-slate-500">' + esc(x.class_section) + '</span></span><span class="text-sm font-semibold">' + (x.fee_due ? '₹' + rs(x.fee_due) + ' due' : 'No dues') + '</span></button>'; }).join('') + '</div>');
    icons();
  }
  function tile(label, val, cls) { return '<div class="card p-4"><p class="text-xs font-semibold text-slate-500">' + label + '</p><p class="font-display text-2xl font-semibold mt-1.5 ' + (cls || '') + '">' + val + '</p></div>'; }
  function mf(name, label, ph, o) { o = o || {}; return '<div' + (o.span ? ' class="col-span-2"' : '') + '><label class="text-sm font-semibold">' + label + '</label><input data-f="' + name + '" class="input mt-2" placeholder="' + ph + '"' + (o.opt ? '' : ' aria-required="true"') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.type ? ' type="' + o.type + '"' : '') + ' autocomplete="off"></div>'; }
  function ms(name, label, opts) { return '<div><label class="text-sm font-semibold">' + label + '</label><select data-f="' + name + '" class="input mt-2"><option value="">Select</option>' + opts.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div>'; }
  function modePanel(m) {
    var note = function (t) { return '<p class="col-span-2 text-xs text-slate-500">' + t + '</p>'; }, head = function (t) { return '<p class="col-span-2 font-display text-base font-semibold">' + t + '</p>'; }, today = new Date().toISOString().slice(0, 10);
    var h = { Cash: head('Cash payment') + mf('received_from', 'Received from', 'Parent or guardian name (optional)', { span: 1 }) + note('Count the cash in front of the parent before you generate the receipt.'),
      UPI: head('UPI payment details') + mf('upi_id', 'Payer UPI ID', 'e.g. parent@okhdfcbank', { span: 1 }) + ms('upi_app', 'UPI app used', ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Amazon Pay', 'Other']) +
        mf('utr', 'UPI transaction ID (UTR)', '12-digit number on the success screen', { max: 12, mode: 'numeric' }) + note('Check that the payment shows as successful on the parent\'s phone or in the school bank app before you continue.'),
      Card: head('Card payment details') + mf('holder', 'Cardholder name', 'Name printed on the card') + ms('card_type', 'Card type', ['Debit', 'Credit']) + ms('network', 'Card network', ['Visa', 'Mastercard', 'RuPay', 'Amex']) +
        mf('last4', 'Last 4 digits of the card', '4 digits', { max: 4, mode: 'numeric' }) + mf('auth_code', 'POS approval code', '6 characters from the POS slip', { max: 6 }) + note('Swipe or tap on the school POS machine. Never type the full card number or CVV here. Only the last 4 digits are kept.'),
      Cheque: head('Cheque details') + mf('cheque_no', 'Cheque number', '6-digit number', { max: 6, mode: 'numeric' }) + mf('cheque_date', 'Cheque date', '', { type: 'date' }).replace('<input', '<input max="' + today + '" value="' + today + '"') +
        mf('bank', 'Bank name', 'e.g. State Bank of India') + mf('branch', 'Branch', 'e.g. Koramangala') + mf('holder', 'Account holder name', 'Name on the cheque', { span: 1 }) + note('A cheque receipt is provisional. It is marked "Pending clearance" until the bank clears the cheque.') };
    return '<div class="grid grid-cols-2 gap-4">' + h[m] + '</div>';
  }
  function payCheck(m, d) {   // returns an error message, or '' when the details look right
    var need = function (k, l) { return d[k] ? '' : 'Enter the ' + l + '.'; };
    if (m === 'UPI') return need('upi_id', 'payer UPI ID') || (/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(d.upi_id) ? '' : 'The UPI ID should look like name@bank.') || (/^\d{12}$/.test(d.utr || '') ? '' : 'The UPI transaction ID (UTR) is 12 digits.');
    if (m === 'Card') return need('holder', 'cardholder name') || need('card_type', 'card type') || need('network', 'card network') || (/^\d{4}$/.test(d.last4 || '') ? '' : 'Enter exactly the last 4 digits of the card.') || (/^[A-Za-z0-9]{6}$/.test(d.auth_code || '') ? '' : 'The POS approval code has 6 characters.');
    if (m === 'Cheque') return (/^\d{6}$/.test(d.cheque_no || '') ? '' : 'The cheque number has 6 digits.') || need('cheque_date', 'cheque date') || need('bank', 'bank name') || need('branch', 'branch') || need('holder', 'account holder name');
    return '';
  }
  function colForm(r) {
    col.pick = r; col.mode = 'Cash';
    var back = col.from === 'detail' ? '<button type="button" class="col-detail inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:underline mb-3"><i data-lucide="arrow-left" class="w-4 h-4"></i>Back to student details</button>'
      : '<button type="button" class="col-back inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:underline mb-3"><i data-lucide="arrow-left" class="w-4 h-4"></i>Back to results</button>';
    var tiles = r.fee_billed != null ? '<div class="grid grid-cols-3 gap-3 mt-4">' + tile('Total fee', '₹' + rs(r.fee_billed)) + tile('Paid so far', '₹' + rs(r.fee_paid), 'text-forest-700') + tile('Fee due', r.fee_due ? '₹' + rs(r.fee_due) : 'No dues', r.fee_due ? 'text-amber-700' : 'text-forest-700') + '</div>'
      : '<div class="flex justify-between gap-6 py-3 mt-4 border-t border-slate-100"><span class="text-sm text-slate-500">Fee due</span><b class="text-sm">' + (r.fee_due ? '₹' + rs(r.fee_due) : 'No dues') + '</b></div>';
    var head = back + '<div class="card p-5 panel-in"><div class="flex items-start justify-between gap-4"><div><p class="font-display text-lg font-semibold">' + esc(r.name) + '</p><p class="text-sm text-slate-500">' + esc(r.class_section) + ' &middot; ' + esc(r.parent_contact) + '</p></div><button type="button" class="col-view text-sm font-semibold text-forest-600 hover:underline">View student details</button></div>' + tiles + '</div>';
    if (!r.fee_due) { $('#colBody').html(head + '<p class="mt-5 text-sm text-slate-500">There is nothing to collect for this student.</p>'); icons(); return colScroll(); }
    var modes = ['Cash', 'UPI', 'Card', 'Cheque'].map(function (v) { return '<button type="button" class="chip pm' + (v === 'Cash' ? ' on' : '') + '" data-v="' + v + '">' + v + '</button>'; }).join('');
    $('#colBody').html(head + '<form id="colPay" class="mt-5 grid grid-cols-2 gap-5" autocomplete="off"><div><label for="colAmt" class="text-sm font-semibold">Amount received (₹)</label><input id="colAmt" type="number" min="1" max="' + r.fee_due + '" step="1" class="input mt-2" value="' + r.fee_due + '"></div>' +
      '<div class="flex items-end"><p class="text-sm text-slate-500">Choose how the parent is paying. The details below are printed on the receipt.</p></div>' +
      '<div class="col-span-2"><p class="text-sm font-semibold">Payment mode</p><div class="mt-2 flex flex-wrap gap-2">' + modes + '</div></div>' +
      '<div id="modeFields" class="col-span-2 rounded-2xl border border-slate-200 bg-white p-5">' + modePanel('Cash') + '</div>' +
      '<p id="colPayErr" class="hidden col-span-2 text-sm font-medium text-red-600"></p><button class="btn btn-dark col-span-2 h-12">Collect and generate receipt</button></form>');
    icons(); colScroll();
  }

  /* Student fee details (Accountant): who the student is, what they owe, term-wise split and every payment made.
     PHP: GET students.php?view=detail&id=ID  ->  { student, fee, terms, payments } */
  var sf = { d: null, hl: '' };
  function openStudentFees(id, hl, fromSearch, dash, fromClass) {
    $('#modalBox').html('<div class="p-8 space-y-4"><div class="skel h-10 w-64"></div><div class="skel h-24 w-full"></div><div class="skel h-40 w-full"></div></div>'); showModal(true);
    C.api.get('students.php?view=detail&id=' + encodeURIComponent(id)).done(function (d) {
      if (!d || !d.student) return $('#modalBox').html('<div class="p-8 text-center"><p class="font-semibold">Student not found.</p><button type="button" class="btn btn-line h-11 mt-5 modal-close">Close</button></div>');
      sf = { d: d, hl: hl || '', fromSearch: !!fromSearch, dash: dash === 'card' || dash === 'fee' ? false : !!dash, card: dash === 'card', fee: dash === 'fee', fromClass: fromClass || 0 }; renderStudentFees();
    }).fail(function () { $('#modalBox').html('<div class="p-8 text-center"><p class="font-semibold">Could not load the fee details.</p><p class="text-sm text-slate-500 mt-1">Try again in a moment.</p><button type="button" class="btn btn-line h-11 mt-5 modal-close">Close</button></div>'); });
  }
  function renderFeeDetails() {   // Fee Collection: student fee details in the card format, with every recent payment
    var d = sf.d, s = d.student, f = d.fee, row = function (k, v) { return '<div class="border-t border-slate-100 first:border-0" style="display:grid;grid-template-columns:9.5rem 1fr;column-gap:.75rem;align-items:center;padding:.45rem 0"><dt class="text-sm text-slate-500">' + k + '</dt><dd class="text-sm font-semibold">' + v + '</dd></div>'; };
    var rows = [['Admission number', esc(s.admission_no)], ['Father name', esc(s.father_name)], ['Father contact number', esc(s.father_contact || s.parent_contact)], ['Total fee', '₹' + rs(f.billed)]];
    if (f.discount) rows.push(['Discount given', '₹' + rs(f.discount)]);
    rows.push(['Amount paid', '<span style="color:#008040">₹' + rs(f.paid) + '</span>'], ['Fee due', f.due ? '<span style="color:#dc2626">₹' + rs(f.due) + '</span>' : '<span style="color:#008040">No dues</span>'], ['Fee status', '<span class="badge ' + tone(f.status) + '">' + esc(f.status) + '</span>']);
    (d.terms || []).forEach(function (t) { rows.push([esc(t.term), '₹' + rs(t.amount) + ' <span class="badge ' + tone(t.status) + '">' + esc(t.status) + '</span>']); });
    var card = '<div class="card p-5"><div class="flex items-center gap-4 pb-2"><div class="w-12 h-12 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold">' + esc(s.name.charAt(0)) + '</div><div><p class="font-display text-lg font-semibold">' + esc(s.name) + '</p><p class="text-sm text-slate-500">' + esc(s.class_section) + '</p></div></div><dl>' + rows.map(function (r) { return row(r[0], r[1]); }).join('') + '</dl></div>';
    var pays = (d.payments || []).map(function (p, i) {
      return '<div class="flex items-center justify-between gap-3 px-3 py-3 border-t border-slate-100 first:border-0' + (sf.hl && sf.hl === p.receipt_no ? ' bg-forest-50 rounded-xl' : '') + '"><div class="min-w-0"><p class="text-sm font-semibold">' + esc(p.receipt_no) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(p.date) + ' &middot; ' + esc(p.mode) + (p.ref ? ' (' + esc(p.ref) + ')' : '') + ' &middot; ' + esc(p.collected_by) + '</p></div>' +
        '<div class="flex items-center gap-2 shrink-0"><span class="text-sm font-semibold mr-1">₹' + rs(p.amount) + '</span><button type="button" class="btn btn-line h-9 sf-receipt" data-i="' + i + '">View</button><button type="button" class="btn btn-dark h-9 sf-print" data-i="' + i + '"><i data-lucide="printer" class="w-4 h-4"></i>Print</button></div></div>'; }).join('');
    var recent = '<div class="card overflow-hidden"><p class="px-5 pt-5 pb-3 font-display text-lg font-semibold">Recent paid fees</p>' + (pays ? '<div class="max-h-[420px] overflow-y-auto pb-2">' + pays + '</div>' : '<p class="px-5 pb-6 text-sm text-slate-500">No payments recorded yet.</p>') + '</div>';
    $('#modalBox').html('<div class="p-7"><div class="flex items-center justify-between gap-4 mb-4"><div></div><button type="button" class="modal-close p-2 -mr-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<div class="grid grid-cols-2 gap-5" style="align-items:start">' + card + '<div>' + recent + (f.due > 0 ? '<button type="button" class="btn btn-dark h-12 w-full mt-4 sf-collect"><i data-lucide="indian-rupee" class="w-4 h-4"></i>Collect fee</button>' : '') + '</div></div>' +
      '<div class="flex justify-end gap-3 mt-6"><button type="button" class="btn btn-line h-12 px-7 modal-close">Close</button></div></div>');
    showModal(true);
  }
  function renderStudentFees() {
    if (sf.fee) return renderFeeDetails();
    if (sf.card) {   // Students module: student details as a compact card, no recent paid
      var st = $.extend({}, sf.d.student); if (!st.father_contact) st.father_contact = st.parent_contact; Object.keys(st).forEach(function (k) { if (st[k] === '') st[k] = null; });
      var cd = detailHtml(st, false, SF_CARD).replace('<div class="card p-5 panel-in">', '<div class="card p-5">');
      $('#modalBox').html('<div class="p-6"><div class="flex justify-end"><button type="button" class="modal-close p-2 -mr-2 -mt-2 mb-1 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' + cd + '</div>');
      return showModal(false, true);
    }
    var d = sf.d, s = d.student, f = d.fee, th = function (l, right) { return '<th class="font-semibold px-4 py-3 ' + (right ? 'text-right' : 'text-left') + '">' + l + '</th>'; }, td = function (v, right, b) { return '<td class="px-4 py-3 whitespace-nowrap ' + (right ? 'text-right ' : '') + (b ? 'font-semibold' : '') + '">' + v + '</td>'; };
    var terms = (d.terms || []).map(function (t) { return '<div class="card p-4"><div class="flex items-center justify-between gap-3"><p class="font-semibold">' + esc(t.term) + '</p><span class="badge ' + tone(t.status) + '">' + esc(t.status) + '</span></div>' +
      '<p class="font-display text-xl font-semibold mt-2">₹' + rs(t.amount) + '</p><p class="text-xs text-slate-500 mt-1">Paid ₹' + rs(t.paid) + (t.balance ? ' &middot; Balance ₹' + rs(t.balance) : '') + '</p></div>'; }).join('');
    var pays = (sf.dash ? (d.payments || []).slice(0, 1) : (d.payments || [])).map(function (p, i) {   // dashboard click: only the one most recent payment
     return '<tr class="border-t border-slate-100' + (sf.hl && sf.hl === p.receipt_no ? ' bg-forest-50' : '') + '">' + td(esc(p.receipt_no), 0, 1) + td(esc(p.date)) + td(esc(p.mode) + (p.ref ? ' (' + esc(p.ref) + ')' : '')) + td('₹' + rs(p.amount), 1, 1) + td(esc(p.collected_by)) +
      td('<button type="button" class="btn btn-line h-9 sf-receipt" data-i="' + i + '">View / Print</button>', 1) + '</tr>'; }).join('');
    var rp = (d.payments || [])[0], recent = '<div class="card p-4 mt-4"><p class="font-display text-base font-semibold">Recent paid</p>' + (rp ? '<div class="mt-3 flex items-center justify-between gap-3"><div class="min-w-0"><p class="text-sm font-semibold">' + esc(rp.receipt_no) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(rp.date) + ' &middot; ' + esc(rp.mode) + (rp.ref ? ' (' + esc(rp.ref) + ')' : '') + ' &middot; ' + esc(rp.collected_by) + '</p></div><div class="flex items-center gap-3 shrink-0"><span class="text-sm font-semibold">₹' + rs(rp.amount) + '</span><button type="button" class="btn btn-dark h-9 sf-print" data-i="0"><i data-lucide="printer" class="w-4 h-4"></i>Print</button></div></div>' : '<p class="mt-2 text-sm text-slate-500">No payments recorded yet.</p>') + '</div>';   // dashboard click: one compact line
    var prof = detailHtml(s, true, sf.dash ? SF : SF_ACC, 'sf-back').replace('<div class="card p-5 panel-in">', '<div class="card p-5">');
    $('#modalBox').html('<div class="p-7"><div class="flex items-start justify-between gap-4"><div class="min-w-0 flex-1">' + prof.slice(0, prof.indexOf('</button>') + 9) + '</div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' + prof.slice(prof.indexOf('</button>') + 9) +
      (sf.dash ? recent : (      '<div class="card overflow-hidden mt-5"><p class="px-4 pt-4 pb-2 font-display text-lg font-semibold">Recent paid</p>' + (pays ? '<div class="max-h-[240px] overflow-y-auto"><table class="w-full text-sm"><thead class="bg-forest-50 text-forest-700 sticky top-0"><tr>' + th('Receipt') + th('Date') + th('Mode') + th('Amount', 1) + th('Collected by') + th('', 1) + '</tr></thead><tbody>' + pays + '</tbody></table></div>' : '<p class="px-4 pb-6 text-sm text-slate-500">No payments recorded yet.</p>') + '</div>')) + '</div>');
    showModal(!sf.dash);   // dashboard click: normal 580px window (like Find a student), other screens keep the wide one
  }

  /* ---------- Accountant: add a student ---------- PHP: POST students.php { action:'add', ...fields } -> { ok, student:{id,name,admission_no} } */
  function openAddStudent() {
    var nums = []; for (var i = 1; i <= 12; i++) nums.push(i);
    var f = function (name, label, ph, o) { o = o || {}; return '<div' + (o.span ? ' class="col-span-' + o.span + '"' : '') + '><label for="as_' + name + '" class="text-sm font-semibold">' + label + (o.opt ? ' <span class="font-normal text-slate-400">(optional)</span>' : '<span class="text-red-600" aria-hidden="true"> *</span>') + '</label><input id="as_' + name + '" name="' + name + '" class="input mt-2" placeholder="' + ph + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + ' autocomplete="off"></div>'; };
    var sel = function (name, label, opts) { return '<div><label for="as_' + name + '" class="text-sm font-semibold">' + label + '<span class="text-red-600" aria-hidden="true"> *</span></label><select id="as_' + name + '" name="' + name + '" class="input mt-2" aria-required="true"><option value="">Select</option>' + opts.map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></div>'; };
    var today = new Date().toISOString().slice(0, 10);
    $('#modalBox').html('<div class="p-8"><div class="flex items-start justify-between gap-4"><div><h3 class="font-display text-2xl font-semibold">Add student</h3><p class="text-sm text-slate-500 mt-1">Enter the student and parent details. Fields marked <span class="text-red-600 font-semibold">*</span> are mandatory. The admission number is created when you save.</p></div>' +
      '<button type="button" class="modal-close p-2 -mr-2 -mt-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div>' +
      '<form id="addStuForm" class="mt-6" autocomplete="off" novalidate><p class="font-display text-lg font-semibold">Student details</p><div class="grid grid-cols-3 gap-4 mt-3">' +
      f('first_name', 'First name', 'First name') + f('last_name', 'Last name', 'Last name') + sel('gender', 'Gender', ['Male', 'Female', 'Other']) +
      f('dob', 'Date of birth', '', { type: 'date' }).replace('<input', '<input max="' + today + '"') + sel('class', 'Class', nums.map(function (n) { return n; })) + sel('section', 'Section', ['A', 'B', 'C', 'D']) + '</div>' +
      '<p class="font-display text-lg font-semibold mt-7">Parent details</p><div class="grid grid-cols-3 gap-4 mt-3">' +
      f('father_name', 'Father name', 'Father full name') + f('mother_name', 'Mother name', 'Mother full name') + f('parent_contact', 'Father mobile number', '10-digit mobile', { max: 10 }) +
      f('mother_contact', 'Mother mobile number', '10-digit mobile', { max: 10, opt: true }) + f('email', 'Email', 'name@example.com', { opt: true, span: 1 }) + f('address', 'Address', 'House no, street, area, city', { span: 3 }) + '</div>' +
      '<div id="asFee" class="mt-7 rounded-2xl bg-forest-50 px-5 py-4 text-sm text-forest-900">Pick a class to see the fee that will be due for this student.</div>' +
      '<p id="asErr" class="hidden mt-4 text-sm font-medium text-red-600"></p>' +
      '<div class="flex gap-3 mt-6 justify-end"><button type="button" class="btn btn-line h-12 px-7 modal-close">Cancel</button><button class="btn btn-dark h-12 px-8"><i data-lucide="user-plus" class="w-4 h-4"></i>Add student</button></div></form></div>');
    showModal(true); setTimeout(function () { $('#as_first_name').trigger('focus'); }, 400);
  }

  /* ----- Accountant: Fee Collection, Admissions and Promote Students open class by class, then student by student ----- */
  var ACC_DRILL = ['fees', 'admissions', 'promotion', 'students'];   // Accountant: module -> class card -> student card -> details
  var ACC_CLS = {
    fees: { title: 'Fee status of each student', chips: ['All', 'Paid', 'Partial', 'Overdue'], cols: [{ label: 'Student', key: 'name' }, { label: 'Section', key: 'section' }, { label: 'Parent contact', key: 'parent_contact' }, { label: 'Fee billed', key: 'billed' }, { label: 'Discount', key: 'discount' }, { label: 'Amount paid', key: 'paid_amount' }, { label: 'Due', key: 'due' }, { label: 'Status', key: 'fee_status' }], opt: { sid: 'id', dropdown: true, hint: 'Filter by fee status. Click a student name to see the fees paid' } },
    promotion: { title: 'Promote or detain each student', chips: ['All', 'Promoted', 'Detained', 'Pending'], cols: [{ label: 'Student', key: 'name' }, { label: 'Class', key: 'class' }, { label: 'Section', key: 'section' }, { label: 'Exam %', key: 'exam_pct' }, { label: 'Attendance %', key: 'att_pct' }, { label: 'Status', key: 'status' }, { label: 'Fee clearance', key: 'fee_status' }, { label: 'Decision', key: 'promo_action' }], opt: { sid: 'id', hint: 'Choose Promote or Detain for each student. Click a name to see the fees. Click the same button again to undo' } },
    admissions: { title: 'Applications', chips: ['All', 'Approved', 'Under review', 'Pending', 'Rejected'], cols: [{ label: 'Applicant', key: 'applicant' }, { label: 'Parent contact', key: 'parent_contact' }, { label: 'Applied on', key: 'date' }, { label: 'Stage', key: 'stage' }], opt: { aid: 'id', dropdown: true, hint: 'Filter by stage. Click an applicant to see the application and fee structure' } }
  };
  function accCardsHtml(m, d) {
    var cards = d.classes.map(function (c) {
      var body = m.id === 'students' ? big(fmt(c.students, 'num'), 'students') : m.id === 'admissions' ? '<div class="flex items-center justify-between gap-4"><div>' + big(fmt(c.applications, 'num'), 'applications') + '</div><div style="display:grid;row-gap:.35rem">' + [['#008040', c.approved, 'Approved'], ['#ea580c', c.review, 'Under review'], ['#dc2626', c.pending, 'Pending']].map(function (x) { return '<p class="text-xs font-semibold" style="color:' + x[0] + '">' + x[1] + ' ' + x[2] + '</p>'; }).join('') + '</div></div>'
        : big(c.cleared + ' / ' + c.students, 'fees cleared') + mini('bg-forest-600', c.pct) + (c.promoted != null ? '<p class="text-xs font-semibold text-slate-500 mt-2">' + c.promoted + ' promoted &middot; ' + c.detained + ' detained &middot; ' + (c.students - c.promoted - c.detained) + ' pending</p>' : '') + (c.due_count ? '<p class="text-xs font-semibold text-amber-700 mt-2">' + c.due_count + ' with dues &middot; ₹' + inr(c.due_amount) + '</p>' : '<p class="text-xs font-semibold text-forest-700 mt-2">All fees cleared</p>');
      return '<button type="button" data-c="' + esc(c.c) + '" class="class-open school-card card text-left p-5 lift cursor-pointer"><div class="flex items-start justify-between gap-3"><div><p class="font-semibold leading-snug">' + esc(c.name) + '</p><p class="text-xs text-slate-500 mt-0.5">' + esc(c.sub) + '</p></div><i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i></div><div class="mt-5">' + body + '</div></button>'; }).join('');
    return (m.id === 'students' ? '<div class="flex justify-end gap-3 mb-5"><button class="btn btn-line h-10 act-find"><i data-lucide="user-search" class="w-4 h-4"></i>Find a student</button><button class="btn btn-dark h-10 act-addstu"><i data-lucide="user-plus" class="w-4 h-4"></i>Add student</button></div>' : '') + statCards(d.stats) + '<p class="text-xl font-semibold mt-8 mb-4">Classes</p><div class="grid grid-cols-3 gap-5">' + cards + '</div>';
  }
  function accClassPage(m, d) {
    if (m.id === 'students') {   // student cards of one class; click a card for that student's details
      var sc = d.rows.map(function (r) {
        return '<button type="button" data-sid="' + esc(r.id) + '" data-status="' + esc(r.fee_status || '') + '" class="stu-card card text-left p-5 lift cursor-pointer"><div class="flex items-center gap-3"><span class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.name.charAt(0)) + '</span><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.name) + '</p><p class="text-xs text-slate-500 mt-0.5">Section ' + esc(r.section) + (r.roll_no != null ? ' &middot; Roll ' + esc(r.roll_no) : '') + '</p></div></div>' +
          (r.father_name ? '<p class="mt-4 text-sm"><span class="text-slate-500">Father name</span> <span class="font-semibold">' + esc(r.father_name) + '</span></p>' : '') +
          '<div class="' + (r.father_name ? 'mt-1.5' : 'mt-4') + ' flex items-center justify-between gap-3"><p class="text-sm"><span class="text-slate-500">Father phone</span> <span class="font-semibold">' + esc(r.father_contact || r.parent_contact || '') + '</span></p>' + (r.fee_status ? '<span class="badge ' + tone(r.fee_status) + '">' + esc(r.fee_status) + '</span>' : '') + '</div></button>'; }).join('');
      return statCards(d.stats) + '<div class="flex flex-wrap items-center gap-3 mt-8 mb-4"><p class="text-sm font-semibold mr-auto">Students</p><select id="sfSel" class="input h-10 w-44" aria-label="Filter by fee status"><option value="All">All students</option><option value="Paid">Paid</option><option value="Partial">Partial</option><option value="Overdue">Pending (overdue)</option></select><label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="sq" class="outline-none w-44 bg-transparent" placeholder="Search"></label></div>' +
        '<div class="grid grid-cols-3 gap-5">' + sc + '</div><p id="sempty" class="hidden px-2 py-10 text-center text-slate-500">No students match your search.</p>';
    }
    if (m.id === 'fees') return statCards(d.stats) + '<div class="mt-8">' + feeStuWrap(d.rows, 'fee-stu') + '</div>';   // student cards; click one for the fee details
    if (m.id === 'admissions') {   // applicant cards of one class; click a card for the application details
      var ac = d.rows.map(function (r) {
        return '<button type="button" data-aid="' + esc(r.id) + '" data-status="' + esc(r.stage) + '" class="app-card card text-left p-5 lift cursor-pointer"><div class="flex items-center gap-3"><span class="w-11 h-11 rounded-full bg-forest-100 text-forest-700 grid place-items-center font-bold shrink-0">' + esc(r.applicant.charAt(0)) + '</span><div class="min-w-0"><p class="font-semibold leading-snug truncate">' + esc(r.applicant) + '</p><p class="text-xs text-slate-500 mt-0.5">Applied on ' + esc(r.date) + '</p></div></div>' +
          (r.parent_name ? '<p class="mt-4 text-sm"><span class="text-slate-500">Parent</span> <span class="font-semibold">' + esc(r.parent_name) + '</span></p>' : '') +
          '<div class="' + (r.parent_name ? 'mt-2' : 'mt-4') + ' flex items-center justify-between gap-3"><span class="text-xs text-slate-500">' + esc(r.parent_contact) + '</span><span class="badge ' + tone(r.stage) + '">' + esc(r.stage) + '</span></div></button>'; }).join('');
      return statCards(d.stats) + '<div class="flex flex-wrap items-center gap-3 mt-8 mb-4"><p class="text-sm font-semibold mr-auto">Applicants</p><select id="apSel" class="input h-10 w-44" aria-label="Filter by stage"><option value="All">All stages</option><option value="Approved">Approved</option><option value="Under review">Under review</option><option value="Pending">Pending</option><option value="Rejected">Rejected</option></select><label class="flex items-center gap-2 px-3 h-10 rounded-xl border border-slate-200 text-sm focus-within:border-forest-600 transition"><i data-lucide="search" class="w-4 h-4 text-slate-400"></i><input id="aq" class="outline-none w-44 bg-transparent" placeholder="Search"></label></div>' +
        '<div class="grid grid-cols-3 gap-5">' + ac + '</div><p id="aempty" class="hidden px-2 py-10 text-center text-slate-500">No applicants match your search.</p>';
    }
    var c = ACC_CLS[m.id];
    return statCards(d.stats) + '<div class="mt-5">' + tableHtml(c.title, c.cols, d.rows, $.extend({ tools: true, noExport: !canExport(m), scroll: d.rows.length > 12, chips: c.chips }, c.opt)) + '</div>';
  }
  function accCrumb(m, d) { return '<a href="#' + m.id + '" class="inline-flex items-center gap-1 text-forest-600 font-semibold hover:underline"><i data-lucide="arrow-left" class="w-4 h-4"></i>' + m.label + '</a><span class="mx-2 text-slate-300">/</span>' + esc(d['class']); }

  /* Applicant window (view only). PHP: GET admissions.php?view=applicant&id=ID -> { applicant, fee_setup:{items:[{item,amount}], total, note} } */
  var fsApp = null;
  function openApplicant(id) {
    $('#modalBox').html('<div class="p-8 space-y-4"><div class="skel h-10 w-64"></div><div class="skel h-24 w-full"></div><div class="skel h-40 w-full"></div></div>'); showModal('xl');
    C.api.get('admissions.php?view=applicant&id=' + encodeURIComponent(id)).done(function (d) {
      if (!d || !d.applicant) return $('#modalBox').html('<div class="p-8 text-center"><p class="font-semibold">Application not found.</p><button type="button" class="btn btn-line h-11 mt-5 modal-close">Close</button></div>');
      var a = d.applicant, fs = d.fee_setup; fsApp = { id: a.id, items: fs.items };
      var rowsH = fs.items.map(function (i, n) { return '<tr class="border-t border-slate-100"><td class="px-4 py-2.5">' + esc(i.item) + '</td><td class="px-4 py-2.5 text-right"><span class="font-semibold">₹</span><input type="number" min="0" step="1" class="input h-9 w-28 text-right font-semibold fs-amt" data-i="' + n + '" value="' + (+i.amount || 0) + '" disabled style="display:inline-block;border-color:transparent;background:transparent"></td></tr>'; }).join('');
      var kv = [['Application number', a.app_no], ['Applicant name', a.name], ['Class applied', a.class_applied], ['Applied on', a.date], ['Parent / guardian', a.parent_name], ['Parent contact', a.parent_contact]].map(function (x) { return '<div><dt class="text-sm font-semibold text-slate-500">' + x[0] + '</dt><dd class="text-lg font-semibold mt-1">' + esc(x[1]) + '</dd></div>'; }).join('');
      $('#modalBox').html('<div class="p-8"><div class="flex items-start justify-between gap-4"><div class="flex items-center gap-4"><span class="w-14 h-14 rounded-full bg-forest-100 text-forest-700 grid place-items-center text-xl font-bold">' + esc(a.name.charAt(0)) + '</span><div><h3 class="font-display text-2xl font-semibold">' + esc(a.name) + '</h3><p class="text-sm text-slate-500 mt-0.5">Applying for ' + esc(a.class_applied) + '</p></div></div>' +
        '<div class="flex items-center gap-3"><span class="badge ' + tone(a.stage) + '">' + esc(a.stage) + '</span><button type="button" class="modal-close p-2 -mr-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div></div>' +
        '<div class="grid grid-cols-2 gap-5 mt-7"><div class="card p-6" style="display:flex;flex-direction:column"><p class="font-display text-xl font-semibold">Application details</p><dl class="mt-3" style="flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;column-gap:1.5rem;align-items:center">' + kv + '</dl></div>' +
        '<div class="card overflow-hidden"><div class="flex items-center justify-between gap-3 px-5 pt-5 pb-2"><p class="font-display text-lg font-semibold">Fee structure</p><button type="button" class="btn btn-line h-9 fs-edit"><i data-lucide="pencil" class="w-4 h-4"></i>Edit</button></div><table class="w-full text-sm"><tbody>' + rowsH + '<tr class="border-t border-slate-100"><td class="px-4 py-2.5"><span class="font-semibold">Concession</span></td><td class="px-4 py-2.5 text-right"><span class="font-semibold">− ₹</span><input type="number" min="0" step="1" class="input h-9 w-28 text-right font-semibold fs-conc" value="' + (+fs.concession || 0) + '" disabled style="display:inline-block;border-color:transparent;background:transparent"></td></tr>' +
          '<tr class="border-t border-slate-200 bg-forest-50"><td class="px-4 py-3 font-semibold">Total fee</td><td class="px-4 py-3 text-right font-semibold" id="fsTotal">₹' + rs(fs.total - (+fs.concession || 0)) + '</td></tr></tbody></table><p id="fsErr" class="hidden px-5 pt-3 text-sm font-medium text-red-600"></p><p class="px-5 py-3 text-xs text-slate-500">' + esc(fs.note) + '</p></div></div>' +
        '<div class="flex items-center justify-between gap-3 mt-7"><p class="text-xs text-slate-500">Only the fee structure can be edited here. Click Edit, change the amounts or add a concession, then Submit.</p><div class="flex gap-3"><button type="button" class="btn btn-dark h-12 px-7 fs-submit" disabled style="opacity:.5"><i data-lucide="check" class="w-4 h-4"></i>Submit</button><button type="button" class="btn btn-line h-12 px-7 modal-close">Close</button></div></div></div>');
      showModal('xl'); icons();
    }).fail(function () { $('#modalBox').html('<div class="p-8 text-center"><p class="font-semibold">Could not load the application.</p><button type="button" class="btn btn-line h-11 mt-5 modal-close">Close</button></div>'); });
  }

  /* ----- Accountant: click a row in Salary and Bank or Reports and Exports to open all of its details ----- */
  var DET_MODS = ['salary', 'reports'];
  function dl(pairs, cols) {
    return '<dl class="grid grid-cols-' + (cols || 3) + ' gap-x-6 mt-3" style="row-gap:.75rem">' + pairs.filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x) {
      return '<div><dt class="text-xs font-semibold text-slate-500">' + x[0] + '</dt><dd class="text-sm font-semibold mt-1">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  function detLoading() { $('#modalBox').html('<div class="p-8 space-y-4"><div class="skel h-10 w-64"></div><div class="skel h-24 w-full"></div><div class="skel h-40 w-full"></div></div>'); showModal(true); }
  function detFail(what) { $('#modalBox').html('<div class="p-8 text-center"><p class="font-semibold">Could not load ' + what + '.</p><p class="text-sm text-slate-500 mt-1">Try again in a moment.</p><button type="button" class="btn btn-line h-11 mt-5 modal-close">Close</button></div>'); }
  function detHead(title, sub, badge, extra) {   // extra: optional buttons shown at the top right, before the close button
    return '<div class="flex items-start justify-between gap-4"><div class="flex items-center gap-4"><span class="w-14 h-14 rounded-full bg-forest-100 text-forest-700 grid place-items-center text-xl font-bold">' + esc(title.charAt(0)) + '</span><div><h3 class="font-display text-2xl font-semibold">' + esc(title) + '</h3><p class="text-sm text-slate-500 mt-0.5">' + esc(sub) + '</p></div></div>' +
      '<div class="flex items-center gap-3">' + (badge ? '<span class="badge ' + tone(badge) + '">' + esc(badge) + '</span>' : '') + (extra || '') + '<button type="button" class="modal-close p-2 -mr-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div></div>';
  }
  function amtTable(title, rows, total, totalLabel) {
    return '<div class="card overflow-hidden"><p class="px-5 pt-5 pb-2 font-display text-lg font-semibold">' + title + '</p><table class="w-full text-sm"><tbody>' + rows.map(function (r) { return '<tr class="border-t border-slate-100"><td class="px-5 py-3">' + esc(r[0]) + '</td><td class="px-5 py-3 text-right font-semibold">₹' + rs(r[1]) + '</td></tr>'; }).join('') +
      '<tr class="border-t border-slate-200 bg-forest-50"><td class="px-5 py-3 font-semibold">' + totalLabel + '</td><td class="px-5 py-3 text-right font-semibold">₹' + rs(total) + '</td></tr></tbody></table></div>';
  }
  /* PHP: GET salary.php?view=detail&id=ID -> { id, staff:{name,role,department,phone,joined}, pay:{month,status,basic,hra,allowances,gross,pf,pt,other,deductions,net}, bank:{bank,account (masked, last 4 only),holder,mode}, action:'process'|'locked'|'' } */
  function openSalaryDetail(id) {
    detLoading();
    C.api.get('salary.php?view=detail&id=' + encodeURIComponent(id)).done(function (d) {
      if (!d || !d.staff) return detFail('this salary record');
      var st = d.staff, p = d.pay, b = d.bank || {}; sdCur = d;
      $('#modalBox').html('<div class="p-8">' + detHead(st.name, [st.role, st.department].filter(Boolean).join(' · ') + ' · ' + p.month, p.status, d.editable !== false && p.status !== 'Paid' ? '<button type="button" class="btn btn-line h-9 px-4 sd-edit"><i data-lucide="pencil" class="w-4 h-4"></i>Edit</button>' : '') +
        '<div class="grid grid-cols-3 gap-4 mt-6">' + tile('Gross pay', '₹' + rs(p.gross)) + tile('Deductions', '₹' + rs(p.deductions), 'text-amber-700') + tile('Net pay', '₹' + rs(p.net), 'text-forest-700') + '</div>' +
        '<div class="grid grid-cols-2 gap-5 mt-6">' +
          amtTable('Earnings', [['Basic pay', p.basic], ['House rent allowance', p.hra], ['Other allowances', p.allowances]], p.gross, 'Gross pay') +
          amtTable('Deductions', [['Provident fund', p.pf], ['Professional tax', p.pt], ['Income tax and others', p.other]], p.deductions, 'Total deductions') + '</div>' +
        '<div class="grid grid-cols-2 gap-5 mt-5"><div class="card p-5"><p class="font-display text-lg font-semibold">Bank details</p>' + dl([['Account holder', b.holder], ['Bank', b.bank], ['Account number', b.account], ['Payment mode', b.mode]], 2) + '</div>' +
        '<div class="card p-5"><p class="font-display text-lg font-semibold">Staff details</p>' + dl([['Phone', st.phone], ['Joined', st.joined], ['Pay month', p.month], ['Status', p.status]], 2) + '</div></div>' +
        '<div class="flex items-center justify-between gap-3 mt-7"><p class="text-xs text-slate-500">' + (d.action === 'locked' ? 'Waiting for the school owner to authorise this salary. It cannot be processed yet.' : p.status === 'Paid' ? 'This salary is paid, so it can no longer be edited.' : 'The full account number is never shown. Only the last 4 digits are visible.') + '</p>' +
        '<div class="flex gap-3">' + (d.action === 'process' ? '<button type="button" class="btn btn-dark h-12 px-7 sd-process" data-id="' + esc(d.id) + '">Process salary</button>' : '') + '<button type="button" class="btn btn-line h-12 px-7 modal-close">Close</button></div></div></div>');
      showModal(true); icons();
    }).fail(function () { detFail('the salary details'); });
  }
  /* Edit salary and bank details. PHP: POST salary.php { action:'edit', id, basic, hra, allowances, pf, pt, other, holder, bank }. Not allowed once the salary is Paid. The account number is not editable here. */
  var sdCur = null;
  function sdRow(label, name, val) { return '<tr class="border-t border-slate-100"><td class="px-5 py-2.5">' + label + '</td><td class="px-5 py-2.5 text-right whitespace-nowrap">₹ <input type="number" min="0" step="1" name="' + name + '" value="' + (+val || 0) + '" class="input h-10 w-28 text-right sd-n" style="display:inline-block"></td></tr>'; }
  function sdSum(label, id) { return '<tr class="border-t border-slate-200 bg-forest-50"><td class="px-5 py-3 font-semibold">' + label + '</td><td class="px-5 py-3 text-right font-semibold" id="' + id + '"></td></tr>'; }
  function openSalaryEdit(d) {
    var st = d.staff, p = d.pay, b = d.bank || {};
    $('#modalBox').html('<div class="p-8">' + detHead(st.name, 'Edit salary and bank details · ' + p.month, p.status) +
      '<form id="sdForm" novalidate><div class="grid grid-cols-2 gap-5 mt-6">' +
        '<div class="card overflow-hidden"><p class="px-5 pt-5 pb-2 font-display text-lg font-semibold">Earnings</p><table class="w-full text-sm"><tbody>' + sdRow('Basic pay', 'basic', p.basic) + sdRow('House rent allowance', 'hra', p.hra) + sdRow('Other allowances', 'allowances', p.allowances) + sdSum('Gross pay', 'sdGross') + '</tbody></table></div>' +
        '<div class="card overflow-hidden"><p class="px-5 pt-5 pb-2 font-display text-lg font-semibold">Deductions</p><table class="w-full text-sm"><tbody>' + sdRow('Provident fund', 'pf', p.pf) + sdRow('Professional tax', 'pt', p.pt) + sdRow('Income tax and others', 'other', p.other) + sdSum('Total deductions', 'sdDed') + '</tbody></table></div></div>' +
      '<div class="grid grid-cols-2 gap-5 mt-5"><div class="card p-5"><p class="font-display text-lg font-semibold">Bank details</p>' +
        '<label class="text-sm font-semibold block mt-3" for="sd_holder">Account holder</label><input id="sd_holder" name="holder" class="input mt-2" value="' + esc(b.holder) + '" autocomplete="off">' +
        '<label class="text-sm font-semibold block mt-3" for="sd_bank">Bank</label><input id="sd_bank" name="bank" class="input mt-2" value="' + esc(b.bank) + '" autocomplete="off">' +
        '<p class="text-xs text-slate-500 mt-3">Account number ' + esc(b.account) + ' cannot be changed here.</p></div>' +
        '<div class="card p-5"><p class="text-sm font-semibold text-slate-500">Net pay</p><p class="font-display text-3xl font-semibold mt-2 text-forest-700" id="sdNet"></p><p id="sdErr" class="hidden mt-3 text-sm font-medium text-red-600"></p></div></div>' +
      '<div class="flex justify-end gap-3 mt-7"><button type="button" class="btn btn-line h-12 px-7 sd-cancel">Cancel</button><button class="btn btn-dark h-12 px-7"><i data-lucide="check" class="w-4 h-4"></i>Save changes</button></div></form></div>');
    showModal(true); icons(); sdCalc();
  }
  function sdCalc() {
    var v = function (n) { return +$('#sdForm [name="' + n + '"]').val() || 0; }, g = v('basic') + v('hra') + v('allowances'), x = v('pf') + v('pt') + v('other');
    $('#sdGross').text('₹' + rs(g)); $('#sdDed').text('₹' + rs(x)); $('#sdNet').text('₹' + rs(g - x)); return g - x;
  }
  $('#modal').on('click', '.sd-edit', function () { if (sdCur) openSalaryEdit(sdCur); });
  $('#modal').on('click', '.sd-cancel', function () { if (sdCur) openSalaryDetail(sdCur.id); });
  $('#modal').on('input', '.sd-n', function () { $('#sdErr').addClass('hidden'); sdCalc(); });
  $('#modal').on('submit', '#sdForm', function (e) {
    e.preventDefault();
    var v = { action: 'edit', id: sdCur.id }, bad = function (t) { $('#sdErr').text(t).removeClass('hidden'); return false; };
    $(this).serializeArray().forEach(function (x) { v[x.name] = $.trim(x.value); });
    var nums = ['basic', 'hra', 'allowances', 'pf', 'pt', 'other'], ok = nums.every(function (k) { return v[k] !== '' && +v[k] >= 0; });
    if (!ok) return bad('Enter an amount (0 or more) for every pay item.');
    if (!v.holder || !v.bank) return bad('Enter the account holder and the bank name.');
    if (sdCalc() < 0) return bad('Deductions cannot be more than the gross pay.');
    var $b = $(this).find('button.btn-dark').prop('disabled', true);
    C.api.post('salary.php', v).done(function (r) {
      if (!r || !r.ok) { $b.prop('disabled', false); return bad('Could not save the changes. Try again.'); }
      toast('Salary details updated'); route(); openSalaryDetail(sdCur.id);
    }).fail(function () { $b.prop('disabled', false); bad('Could not save the changes. Try again.'); });
  });
  /* PHP: GET reports.php?view=detail&id=ID -> { report:{id,name,scope,generated_by,date,category,format,description}, tiles:[{label,value}], classes:[{class,students,collected,pending,due_count}] }. Fee reports only */
  function openReportDetail(id) {
    detLoading();
    C.api.get('reports.php?view=detail&id=' + encodeURIComponent(id)).done(function (d) {
      if (!d || !d.report) return detFail('this report');
      var r = d.report, th = function (l, right) { return '<th class="font-semibold px-4 py-3 ' + (right ? 'text-right' : 'text-left') + '">' + l + '</th>'; }, td = function (v, right, b) { return '<td class="px-4 py-3 whitespace-nowrap ' + (right ? 'text-right ' : '') + (b ? 'font-semibold' : '') + '">' + v + '</td>'; };
      var rows = (d.classes || []).map(function (c) { return '<tr class="border-t border-slate-100">' + td(esc(c['class']), 0, 1) + td(rs(c.students), 1) + td('₹' + rs(c.collected), 1) + td('₹' + rs(c.pending), 1) + td(rs(c.due_count), 1) + '</tr>'; }).join('');
      $('#modalBox').html('<div class="p-8">' + detHead(r.name, r.scope + ' · generated ' + r.date, r.category) +
        '<div class="card p-5 mt-6"><p class="font-display text-lg font-semibold">Report details</p>' + dl([['Report', r.name], ['Scope', r.scope], ['Generated by', r.generated_by], ['Date', r.date], ['Category', r.category], ['Export format', r.format]]) + (r.description ? '<p class="text-sm text-slate-500 mt-4">' + esc(r.description) + '</p>' : '') + '</div>' +
        '<div class="grid grid-cols-' + Math.min((d.tiles || []).length || 1, 4) + ' gap-4 mt-6">' + (d.tiles || []).map(function (t) { return tile(t.label, t.value); }).join('') + '</div>' +
        '<div class="card overflow-hidden mt-6"><p class="px-4 pt-4 pb-2 font-display text-lg font-semibold">Class-wise figures</p><div class="max-h-[240px] overflow-y-auto"><table class="w-full text-sm"><thead class="bg-forest-50 text-forest-700 sticky top-0"><tr>' + th('Class') + th('Students', 1) + th('Collected', 1) + th('Pending', 1) + th('With dues', 1) + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="flex items-center justify-between gap-3 mt-7"><p class="text-xs text-slate-500">Every export is logged.</p><div class="flex gap-3"><button type="button" class="btn btn-dark h-12 px-7 rd-export" data-id="' + esc(r.id) + '"><i data-lucide="download" class="w-4 h-4"></i>Export</button><button type="button" class="btn btn-line h-12 px-7 modal-close">Close</button></div></div></div>');
      showModal(true);
    }).fail(function () { detFail('the report details'); });
  }

  /* ---------- router ---------- */
  function route() {
    var parts = (location.hash || '#dashboard').slice(1).split('/'), id = parts[0], arg = parts[1] || '', cls = parts[2] || '', m = find(id);
    if (!m || C.access(m, S.role).level === 'n') { if (id !== 'dashboard') { location.hash = '#dashboard'; return; } m = find('dashboard'); }
    var accD = S.role === 'accountant' && ACC_DRILL.indexOf(m.id) > -1 ? { cls: arg === 'class' && /^\d+$/.test(cls) ? +cls : 0 } : null;   // Accountant: #module  or  #module/class/8
    if (accD) { arg = ''; cls = ''; }
    if (m.id !== 'attendance') attDate = '';
    var a = C.access(m, S.role), n = ++rid, dr = C.DRILL[m.id], mode = 'table', open = false;
    if (ownView(m.id)) arg = '';                                                        // Owner has one school: no school picking
    if (dr && dr.only && dr.grid.indexOf(S.role) < 0 && !ownView(m.id)) dr = null;      // drill-down roles only: other roles keep their normal list
    if (dr) {
      open = dr.open.indexOf(S.role) > -1;
      if (dr.grid.indexOf(S.role) > -1) {
        if (arg && (!open || (m.id === 'students' && S.role !== 'group_head'))) { location.hash = '#' + m.id; return; }   // not allowed to open a school, or students opens a popup instead
        mode = arg ? 'school' : 'grid';
      } else mode = 'school';                                                                // scoped to the user's own school
    }
    var cd = mode === 'school' && ((arg && (S.role === 'group_head' || S.role === 'jcr') && (CLASS_DRILL.indexOf(m.id) > -1 || (S.role === 'group_head' && m.id === 'students'))) || (ownView(m.id) && (CLASS_DRILL.indexOf(m.id) > -1 || m.id === 'students')));   // Group Head / Zone Head: school -> classes -> students. Owner: classes -> students
    $('.nav-link').removeClass('on').filter('[data-page="' + m.id + '"]').addClass('on');
    movePill(); closeAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
    var sub = accD && m.id === 'students' ? 'Open a class to see its students. Click a student for their details.' : accD && m.id === 'admissions' ? 'Applications by class. Click a class to see its applicants.' : accD && m.id === 'promotion' ? 'Open a class to promote or detain each student, with exam % and attendance %.' : mode === 'grid' ? (open ? DEFAULT_SUB[m.id] : 'Summary for each school. Open the Dashboard for the full picture.') : mode === 'school' ? '&nbsp;' : (m.id === 'settings' ? 'School configuration, fee structure and users' : 'Manage ' + m.label.toLowerCase() + ' for your school');
    $('#view').html('<div class="rise">' + (m.id === 'dashboard' ? hero(a) : head(m, sub)) + '<div id="body">' + skeleton(m, mode) + '</div></div>'); icons();
    var url = m.ep + (mode === 'grid' ? '?view=schools' : (mode === 'school' && cd && ownView(m.id)) ? (cls ? '?class=' + encodeURIComponent(cls) : '?view=classes') : (mode === 'school' && arg) ? '?school_id=' + encodeURIComponent(arg) + (cd ? (cls ? '&class=' + encodeURIComponent(cls) + (S.role === 'group_head' && m.id === 'attendance' && attDate && attDate !== todayIso() ? '&date=' + attDate : '') : '&view=classes') : '') : '');
    if (accD) url = m.ep + (m.id === 'students' ? (accD.cls ? '?view=class&class=' + accD.cls : '?view=classes') : m.id === 'fees' ? (accD.cls ? '?view=class&class=' + accD.cls : '') : accD.cls ? '?class=' + accD.cls : '?view=classes');
    C.api.get(url).done(function (d) {
      if (n !== rid) return;
      var html;
      if (m.id === 'dashboard') html = buildDash(d);
      else if (m.id === 'settings') html = buildSettings(d);
      else if (accD && accD.cls) { html = accClassPage(m, d); $('#sub').html(accCrumb(m, d)); }
      else if (accD && m.id !== 'fees') html = accCardsHtml(m, d);
      else if (mode === 'grid') html = gridHtml(m, d, open && true);
      else if (cd) { SEC_ROWS = (cls && S.role === 'group_head') ? d.rows : null; html = cls ? classRowsHtml(m, d) : classGridHtml(m, d); SEC_ROWS = null; $('#sub').html(crumb2(m, d, arg, cls)); }
      else if (mode === 'school') { html = schoolViewHtml(m, a, d); $('#sub').html(crumb(m, d, arg)); }
      else if (S.role === 'accountant') {
        var detOn = DET_MODS.indexOf(m.id) > -1;
        if (m.id === 'salary') html = salaryCards(d);
        else html = tableHtml(d.length + ' records', (C.RCOLS[S.role] || {})[m.id] || m.cols, d, { tools: true, noExport: !canExport(m), add: a.level === 'f', scroll: d.length > 12, det: detOn ? 'id' : null, hint: detOn ? 'Click a row to see all of its details' : '' });
      }
      else html = tableHtml(d.length + ' records', m.cols, d, { tools: true, add: a.level === 'f', edit: C.canEdit(m.id, S.role), actions: approveBtn(m) });
      $('#body').html(html).addClass('stagger').data('mod', m.id).data('school', mode === 'school' ? (arg || (d.school && d.school.id) || '') : '').data('schoolName', mode === 'school' ? d.school.name : '').data('class', cd ? cls : (accD && accD.cls) || '');
      icons(); afterRender();
      if (S.role === 'accountant' && m.id === 'fees' && !(accD && accD.cls)) loadReceipts();
    }).fail(function () {
      if (n === rid) $('#body').html('<div class="card p-10 text-center"><p class="font-semibold">We could not load this page.</p><p class="text-sm text-slate-500 mt-1">Check your connection and try again.</p><button class="btn btn-dark mt-5" onclick="location.reload()">Retry</button></div>');
    });
  }

  /* ---------- events ---------- */
  $('#logout').on('click', function () { C.auth.logout().always(function () { location.href = 'index.html'; }); });
  $('#veil, #drawerClose, #drawerCancel').on('click', closeAll);
  $(document).on('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeModal(); } });
  $(window).on('hashchange', route);

  function filterRows() {                                   // search box + dropdown filters work together
    var q = ($('#q').val() || '').toLowerCase(), sc = String($('.sec-chip.on').data('v') || ''), rf = $('.rf.on').data('v') || $('#rfSel').val() || 'All', shown = 0, f = $('.tf').map(function () { return { c: +$(this).data('col'), a: $(this).data('attr'), v: this.value }; }).get();
    $('#tb tr').each(function () {
      var $r = $(this), ok = $r.text().toLowerCase().indexOf(q) > -1 && (rf === 'All' || $.trim($r.find('.badge').first().text()) === rf);
      f.forEach(function (x) { if (ok && x.v && $.trim($r.children().eq(x.c).text()) !== x.v) ok = false; });
      if (ok && sc && $r.attr('data-sec') && $r.attr('data-sec') !== sc) ok = false;
      $r.toggle(ok); if (ok) shown++;
    });
    $('.pcard').each(function () {
      var $k = $(this), ok = $k.text().toLowerCase().indexOf(q) > -1;
      f.forEach(function (x) { if (ok && x.v && x.a && String($k.attr('data-' + x.a)) !== x.v) ok = false; });
      if (ok && sc && String($k.attr('data-sec')) !== sc) ok = false;
      $k.toggle(ok); if (ok) shown++;
    });
    $('#empty').toggleClass('hidden', shown > 0);
    var $c = $('#cnt'); if ($c.length) { var n = +$c.data('n'); $c.text((shown === n ? n : shown + ' of ' + n) + ' ' + (shown === 1 ? $c.data('one') : $c.data('many'))); }
  }
  $('#view').on('input', '#q', filterRows);
  $('#view').on('change', '.tf, #rfSel', filterRows);
  $('#view').on('change', '#boxSel', function () {   // Fee Collection class boxes: all / with dues / cleared
    var v = this.value, n = 0; $('.fee-box').each(function () { var due = $(this).data('due') == 1, ok = v === 'all' || (v === 'due' ? due : !due); $(this).toggle(ok); if (ok) n++; });
    $('#boxEmpty').toggleClass('hidden', n > 0);
  });
  $('#view').on('click', '.tab', function () {
    var t = $(this).data('tab'); $('.tab').removeClass('on'); $(this).addClass('on');
    $('.panel').addClass('hidden').filter('[data-panel="' + t + '"]').removeClass('hidden').addClass('panel-in');
  });
  $('#view').on('submit', '#settingsForm', function (e) {
    e.preventDefault(); var $b = $(this).find('button.btn'); $b.prop('disabled', true);
    C.api.post('school.php', $(this).serialize()).done(function () { toast('Settings saved'); }).always(function () { $b.prop('disabled', false); });
  });
  $('#view').on('click', '.act-export', function () { if (!C.USE_MOCK) location.href = C.API_BASE + 'export.php?module=' + $('#body').data('mod') + '&school_id=' + ($('#body').data('school') || '') + ($('#body').data('class') ? '&class=' + $('#body').data('class') : '');   // PHP: export.php logs and streams the CSV
    toast('Export started and logged'); });
  $('#view').on('click', '.act-add', function () {
    var m = find($('#body').data('mod'));
    $('#drawerForm').data('ep', m.ep).data('edit', null);
    var nums = []; for (var i = 1; i <= 12; i++) nums.push(i);
    var admForm = field('Applicant name', 'applicant', '', 'Full name') + selectField('Class applied for', 'class_applied', nums, '') + '<div class="grid grid-cols-2 gap-4">' + field('Father name', 'father_name', '', 'Father name') + field('Father phone number', 'parent_contact', '', '+91 ') + '</div>' + selectField('Stage (approved or rejected)', 'stage', ADM_STAGES, 'Pending');
    openPanel(m.id === 'students' ? 'Add student' : m.id === 'admissions' ? 'Add application' : 'Add ' + m.label.toLowerCase(), m.id === 'students' ? studentForm() : m.id === 'admissions' ? admForm : m.cols.map(function (c) { return field(c.label, c.key, '', ''); }).join(''));
  });
  $('#drawerSave').on('click', function () {
    var $b = $(this).prop('disabled', true), ed = $('#drawerForm').data('edit'), arr = $('#drawerForm').serializeArray();
    C.api.post($('#drawerForm').data('ep'), $('#drawerForm').serialize()).done(function () {
      closeAll();
      if (ed != null && edt.rows[ed]) {                       // edited an existing row: show the new values straight away
        arr.forEach(function (x) { if (x.name !== 'action' && x.name !== 'id') edt.rows[ed][x.name] = /^-?\d+(\.\d+)?$/.test(x.value) ? +x.value : x.value; });
        if (edt.card) { $('.pcard[data-i="' + ed + '"]').replaceWith(edt.card(edt.rows[ed], ed)); icons(); }
        else $('#tb tr').eq(ed).children().slice(0, edt.cols.length).each(function (i) { $(this).html(cell(edt.cols[i].key, edt.rows[ed][edt.cols[i].key], i === 0)); });
        toast('Changes saved');
      } else toast('Saved');
    }).always(function () { $b.prop('disabled', false); });
  });
  $('#view').on('click', '.act-edit', function () {            // Owner: edit an existing row
    var i = +$(this).data('i'), r = edt.rows[i], m = find($('#body').data('mod'));
    $('#drawerForm').data('ep', m.ep).data('edit', i);
    openPanel(m.id === 'admissions' ? 'Edit application' : 'Edit ' + m.label.toLowerCase(), '<input type="hidden" name="action" value="update"><input type="hidden" name="id" value="' + esc(r.id != null ? r.id : i) + '">' +
      edt.cols.map(function (c) { return c.opts ? selectField(c.label, c.key, c.opts, r[c.key]) : field(c.label, c.key, esc(r[c.key] == null ? '' : r[c.key]), ''); }).join(''));
  });
  $('#view').on('click', '.act-approve', function () {         // Owner: approve concessions / final promotion list
    var kind = $(this).data('kind');
    if (kind === 'fees') C.api.get('fees.php?view=concessions').done(function (d) { conRows = d.rows; modalShell('Fee concessions', 'Requests waiting for your approval', conHtml()); });
    else C.api.get('promotion.php?view=final').done(function (d) { finData = d; modalShell('Final promotion list', 'Review the totals, then approve', finHtml(d)); });
  });
  $('#modal').on('click', '.con-approve', function () {
    var $b = $(this).prop('disabled', true), id = $(this).data('id');
    C.api.post('fees.php', { action: 'approve_concession', id: id }).done(function () { appr.con[id] = true; $('#apprBody').html(conHtml()); icons(); toast('Concession approved'); }).fail(function () { $b.prop('disabled', false); });
  });
  $('#modal').on('click', '.fin-approve', function () {
    var $b = $(this).prop('disabled', true);
    C.api.post('promotion.php', { action: 'approve_final' }).done(function () { appr.fin = true; $('#apprBody').html(finHtml(finData)); icons(); toast('Final promotion list approved'); }).fail(function () { $b.prop('disabled', false); });
  });
  $('#modal').on('click', '.stu-edit', function () {           // Owner: edit student personal details
    var r = stu.cur, F = [['Name', 'name'], ['Class and section', 'class_section'], ['Roll number', 'roll_no'], ['Parent or guardian', 'parent_name'], ['Parent contact', 'parent_contact']], full = r.father_name != null;
    $('#stuResult').html('<form id="stuEdit" class="card p-5 panel-in space-y-4" autocomplete="off"><input type="hidden" name="action" value="update"><input type="hidden" name="id" value="' + esc(r.id) + '"><p class="font-display text-lg font-semibold">Edit personal details</p>' +
      (full ? studentForm(r) + field('Roll number', 'roll_no', esc(r.roll_no == null ? '' : r.roll_no), '') : F.map(function (f) { return field(f[0], f[1], esc(r[f[1]] == null ? '' : r[f[1]]), ''); }).join('')) +
      '<div class="flex gap-3"><button class="btn btn-dark flex-1 h-11">Save changes</button><button type="button" class="btn btn-line h-11 px-6 stu-edit-cancel">Cancel</button></div></form>'); icons();
  });
  $('#modal').on('click', '.stu-edit-cancel', function () { $('#stuResult').html(detailHtml(stu.cur, stu.back)); icons(); });
  $('#modal').on('submit', '#stuEdit', function (e) {
    e.preventDefault(); var $f = $(this), $b = $f.find('.btn-dark').prop('disabled', true), arr = $f.serializeArray();
    C.api.post('students.php', $f.serialize()).done(function () {
      arr.forEach(function (x) { if (x.name !== 'action' && x.name !== 'id') stu.cur[x.name] = x.name === 'roll_no' && /^\d+$/.test(x.value) ? +x.value : x.value; });
      if (stu.cur['class'] != null && stu.cur.section != null) stu.cur.class_section = 'Class ' + stu.cur['class'] + '-' + stu.cur.section;
      if (stu.idx != null) { $('.stu-card[data-i="' + stu.idx + '"]').replaceWith(stuCard(stu.cur, stu.idx)); icons(); }   // keep the class cards in step
      $('#stuResult').html(detailHtml(stu.cur, stu.back)); icons(); toast('Student details saved');
    }).fail(function () { $b.prop('disabled', false); });
  });

  /* ---------- school drill-down events ---------- */
  $('#view').on('click', '.school-open', function () {
    var mod = $('#body').data('mod'), id = $(this).data('id');
    if (mod === 'students' && S.role !== 'group_head') openStudentModal({ id: id, name: $(this).data('name') }); else location.hash = '#' + mod + '/' + id;
  });
  $('#view').on('input', '#sq', function () {
    var q = this.value.toLowerCase(), n = 0;
    $('.school-card').each(function () { var ok = $(this).text().toLowerCase().indexOf(q) > -1; $(this).toggle(ok); if (ok) n++; });
    $('#cnt').text(n); $('#gempty').toggleClass('hidden', n > 0);
  });
  $('#view').on('click', '.class-open, .cls-row', function () { var mod = $('#body').data('mod'); location.hash = S.role === 'accountant' ? '#' + mod + '/class/' + $(this).data('c') : '#' + mod + '/' + $('#body').data('school') + '/' + $(this).data('c'); });
  $('#view').on('click', '.stu-card', function () {            // Owner > Students > class: open the student's full details (Accountant: fee details)
    if (S.role === 'accountant') return openStudentFees($(this).data('sid'), '', false, 'card');
    var i = +$(this).data('i'); if (!stuList[i]) return;
    stu = { school: { id: $('#body').data('school'), name: $('#body').data('schoolName') }, sel: { 'class': '', section: '' }, rows: stuList, idx: i };
    $('#modalBox').html('<div class="p-7"><div class="flex justify-end -mt-2 -mr-2 mb-1"><button type="button" class="modal-close p-2 rounded-lg hover:bg-forest-100 transition" aria-label="Close"><i data-lucide="x" class="w-5 h-5"></i></button></div><div id="stuResult">' + detailHtml(stuList[i], false) + '</div></div>');
    showModal();
  });
  function stuCardFilter() { var q = $.trim($('#sq').val() || '').toLowerCase(), f = $('#sfSel').val() || 'All', n = 0; $('.stu-card').each(function () { var ok = (!q || $(this).text().toLowerCase().indexOf(q) > -1) && (f === 'All' || $(this).data('status') === f); $(this).toggle(ok); if (ok) n++; }); $('#sempty').toggleClass('hidden', n > 0); }
  $('#view').on('input', '#sq', stuCardFilter); $('#view').on('change', '#sfSel', stuCardFilter);   // search + fee status work together
  function fsTotal() { var t = 0; $('.fs-amt').each(function () { t += +this.value || 0; }); var c = Math.max(0, +$('.fs-conc').val() || 0); $('#fsTotal').text('₹' + rs(Math.max(0, t - c))); return t; }
  $('#modal').on('click', '.fs-edit', function () {   // Edit: unlock the amounts. Cancel: reload the saved structure
    if ($(this).data('on')) return openApplicant(fsApp.id);
    $(this).data('on', true).html('<i data-lucide="x" class="w-4 h-4"></i>Cancel'); icons();
    $('.fs-amt, .fs-conc').prop('disabled', false).css({ 'border-color': '', background: '' }); $('.fs-submit').prop('disabled', false).removeAttr('style'); $('.fs-amt').first().trigger('focus');
  });
  $('#modal').on('input', '.fs-amt, .fs-conc', function () { $('#fsErr').addClass('hidden'); fsTotal(); });
  $('#modal').on('click', '.fs-submit', function () {   // PHP: POST admissions.php {action:'fee_setup', id, items:[{item, amount}]}
    var $b = $(this), items = [], bad = false;
    $('.fs-amt').each(function () { var v = this.value === '' ? NaN : +this.value; if (!(v >= 0)) bad = true; items.push({ item: fsApp.items[$(this).data('i')].item, amount: v }); });
    if (bad) return $('#fsErr').text('Enter a valid amount (0 or more) for every fee item.').removeClass('hidden');
    var conc = $('.fs-conc').val() === '' ? 0 : +$('.fs-conc').val(), gross = fsTotal();
    if (!(conc >= 0)) return $('#fsErr').text('Enter a valid concession amount (0 or more).').removeClass('hidden');
    if (conc > gross) return $('#fsErr').text('The concession cannot be more than the total fee.').removeClass('hidden');
    $b.prop('disabled', true);
    C.api.post('admissions.php', { action: 'fee_setup', id: fsApp.id, items: items, concession: conc }).done(function (r) {
      if (!r || !r.ok) { $b.prop('disabled', false); return $('#fsErr').text('Could not save the fee structure. Try again.').removeClass('hidden'); }
      toast('Fee structure saved'); openApplicant(fsApp.id);
    }).fail(function () { $b.prop('disabled', false); $('#fsErr').text('Could not save the fee structure. Try again.').removeClass('hidden'); });
  });
  $('#view').on('click', '.app-card', function () { openApplicant($(this).data('aid')); });   // applicant card -> application details
  function appCardFilter() { var q = $.trim($('#aq').val() || '').toLowerCase(), f = $('#apSel').val() || 'All', n = 0; $('.app-card').each(function () { var ok = (!q || $(this).text().toLowerCase().indexOf(q) > -1) && (f === 'All' || $(this).data('status') === f); $(this).toggle(ok); if (ok) n++; }); $('#aempty').toggleClass('hidden', n > 0); }
  $('#view').on('input', '#aq', appCardFilter); $('#view').on('change', '#apSel', appCardFilter);
  $('#view').on('click', '.aid-row', function (e) { if ($(e.target).closest('button, a').length) return; openApplicant($(this).data('aid')); });
  $('#view').on('click', '.rf', function () { $('.rf').removeClass('on'); $(this).addClass('on'); filterRows(); });
  $('#view').on('click', '.exam-card', function () { openExamModal($(this).data('i')); });
  $('#view').on('click', '.sec-chip', function () { $('.sec-chip').removeClass('on'); $(this).addClass('on'); filterRows(); });   // Group Head: section filter inside a class
  $('#view').on('change', '#attDate', function () { attDate = this.value; route(); });                                      // Group Head: attendance for another date
  $('#view').on('click', '.staff-row', function () { openStaffProfile($(this).data('id')); });                               // Group Head: staff profile
  $('#view').on('click', '.act-rp', function () {                                                                           // Group Head: download a report as Excel or PDF
    var f = $(this).data('f'), r = $(this).data('r');
    if (!C.USE_MOCK) location.href = C.API_BASE + 'export.php?module=reports&report=' + encodeURIComponent(r) + '&format=' + f + '&school_id=' + ($('#body').data('school') || '');   // PHP: export.php logs and streams the file
    toast((f === 'xlsx' ? 'Excel' : 'PDF') + ' export started and logged');
  });
  $('#view').on('click', '.fa-card', function () { openFaModal($(this).data('i')); });
  $('#view').on('click', '.school-row', function () { openProfile($(this).data('id'), $(this).data('name')); });
  $('#view').on('click', '.act-find', function () { var b = $('#body'); openStudentModal({ id: b.data('school'), name: b.data('schoolName') }); });
  $('#drawer').on('click', '.profile-stu', function () { var el = $(this); closeAll(); openStudentModal({ id: el.data('id'), name: el.data('name') }); });
  $('#modal').on('click', function (e) { if (e.target === this) closeModal(); });
  $('#modal').on('click', '.modal-close', closeModal);
  $('#modal').on('click', '.chip:not(.pm)', function () {
    var k = $(this).data('k'), v = String($(this).data('v')), on = !$(this).hasClass('on');
    $('#modal .chip[data-k="' + k + '"]').removeClass('on'); $(this).toggleClass('on', on); stu.sel[k] = on ? v : '';
  });
  $('#modal').on('click', '#stuClear', function () { $('#stuName').val('').trigger('focus'); $('#modal .chip').removeClass('on'); stu.sel = { 'class': '', section: '' }; $('#stuResult').empty(); $('#stuErr').addClass('hidden'); });
  $('#modal').on('submit', '#stuForm', function (e) {
    e.preventDefault();
    var name = $.trim($('#stuName').val());
    if (!name && !stu.sel['class'] && !stu.sel.section) return $('#stuErr').removeClass('hidden');
    $('#stuErr').addClass('hidden'); $('#stuResult').html('<div class="space-y-2"><div class="skel h-14 w-full"></div><div class="skel h-14 w-full"></div></div>');
    C.api.get('students.php?view=search&school_id=' + encodeURIComponent(stu.school.id || '') + '&name=' + encodeURIComponent(name) + '&class=' + stu.sel['class'] + '&section=' + stu.sel.section)
      .done(function (rows) { stu.rows = rows; renderResults(); })
      .fail(function () { $('#stuResult').html('<p class="text-sm text-red-600">Could not search right now. Try again.</p>'); });
  });
  $('#modal').on('click', '.stu-pick', function () { if (S.role === 'accountant') return openStudentFees(stu.rows[$(this).data('i')].id, '', true, 'card'); $('#stuResult').html(detailHtml(stu.rows[$(this).data('i')], true)); icons(); toResult(); });
  $('#modal').on('click', '.stu-back', renderResults);
  $('#modal').on('click', '.sf-back', function () {   // Back to results: the search list if the student came from Find a student, otherwise just close
    if (!sf.fromSearch) return closeModal();
    var prev = stu; openStudentModal(prev.school); stu = prev; renderResults();
  });

  /* ---------- Accountant events ---------- */
  $('#view').on('click', '.act-collect', function () { openCollectModal(); });
  $('#view').on('click', '.stu-row', function (e) { if ($(e.target).closest('button, a').length) return; var mod = $('#body').data('mod'); openStudentFees($(this).data('sid'), String($(this).data('rc') || ''), false, mod === 'dashboard' ? true : mod === 'students' ? 'card' : mod === 'fees' ? 'fee' : false); });   // student row -> details and fees paid
  $('#view').on('click', '.act-receipt', function () { var no = String($(this).data('no')); showReceipt(RC.filter(function (x) { return x.receipt_no === no; })[0], false); });
  $('#view').on('click', '.act-process', function () {   // PHP: POST salary.php { action:'process', id }. The server refuses unless the owner has authorised it
    var $b = $(this).prop('disabled', true);
    C.api.post('salary.php', { action: 'process', id: $(this).data('id') })
      .done(function (r) { if (r && r.ok === false) { toast('Not authorised by the owner yet'); $b.prop('disabled', false); return; } toast('Salary sent for processing'); route(); })
      .fail(function (x) { toast((x.responseJSON && x.responseJSON.error) || 'Could not process this salary'); $b.prop('disabled', false); });
  });
  $('#view').on('click', '.det-row', function (e) {   // Salary and Bank / Reports and Exports: row -> details
    if ($(e.target).closest('button, a').length) return;
    var id = $(this).data('det'); if ($('#body').data('mod') === 'salary') openSalaryDetail(id); else openReportDetail(id);
  });
  $('#modal').on('click', '.sd-process', function () {   // same call as the row button: PHP refuses unless the owner has authorised it
    var $b = $(this).prop('disabled', true);
    C.api.post('salary.php', { action: 'process', id: $(this).data('id') })
      .done(function (r) { if (r && r.ok === false) { toast('Not authorised by the owner yet'); $b.prop('disabled', false); return; } closeModal(); toast('Salary sent for processing'); route(); })
      .fail(function (x) { toast((x.responseJSON && x.responseJSON.error) || 'Could not process this salary'); $b.prop('disabled', false); });
  });
  $('#modal').on('click', '.rd-export', function () {   // PHP: export.php?module=reports&id=ID logs and streams the CSV
    if (!C.USE_MOCK) location.href = C.API_BASE + 'export.php?module=reports&id=' + encodeURIComponent($(this).data('id'));
    toast('Export started and logged');
  });
  /* Promote Students: Promote / Detain for each student. PHP: POST promotion.php { action:'decide', student_id, decision:'Promoted'|'Detained'|'' } -> { ok } */
  function refreshPromoStats() {
    var n = { Promoted: 0, Detained: 0 }; $('#tb tr').each(function () { var t = $.trim($(this).find('.badge').first().text()); if (n[t] != null) n[t]++; });
    $('#body .count').each(function () { var l = $.trim($(this).prev().text()); if (n[l] != null) { $(this).data('v', n[l]).text(n[l]); } });
  }
  $('#view').on('click', '.act-promo', function (e) {
    e.stopPropagation();
    var $b = $(this), $tr = $b.closest('tr'), d = String($b.data('d')), next = $b.hasClass('on') ? '' : d, $all = $tr.find('.act-promo').prop('disabled', true);
    C.api.post('promotion.php', { action: 'decide', student_id: $b.data('id'), decision: next })
      .done(function (r) {
        if (r && r.ok === false) return toast('Could not save this decision');
        var label = next || 'Pending';
        $all.each(function () { $(this).toggleClass('on', String($(this).data('d')) === next); });
        $tr.find('.badge').first().text(label).attr('class', 'badge ' + tone(label));
        refreshPromoStats(); filterRows();
      })
      .fail(function (x) { toast((x.responseJSON && x.responseJSON.error) || 'Could not save this decision'); })
      .always(function () { $all.prop('disabled', false); });
  });
  $('#modal').on('click', '.pm', function () { $('#modal .pm').removeClass('on'); $(this).addClass('on'); col.mode = String($(this).data('v')); $('#modeFields').html(modePanel(col.mode)); $('#colPayErr').addClass('hidden'); });
  $('#modal').on('submit', '#colSearch', function (e) {
    e.preventDefault();
    var name = $.trim($('#colName').val()), cl = String($('#colSearch .chip.on[data-k="class"]').data('v') || ''), sec = String($('#colSearch .chip.on[data-k="section"]').data('v') || '');
    if (!name && !cl && !sec) return $('#colErr').removeClass('hidden');
    $('#colErr').addClass('hidden'); $('#colBody').html('<div class="space-y-2"><div class="skel h-14 w-full"></div><div class="skel h-14 w-full"></div></div>');
    C.api.get('students.php?view=search&name=' + encodeURIComponent(name) + '&class=' + cl + '&section=' + sec)
      .done(function (rows) { col.rows = rows; colResults(); })
      .fail(function () { $('#colBody').html('<p class="text-sm text-red-600">Could not search right now. Try again.</p>'); });
  });
  $('#modal').on('click', '#colClear', function () { $('#colName').val('').trigger('focus'); $('#colSearch .chip').removeClass('on'); $('#colErr').addClass('hidden'); $('#colBody').html('<div class="card p-10 text-center text-slate-500 text-sm">Search for a student to see the fee details and record a payment here.</div>'); });
  $('#modal').on('click', '.col-pick', function () { colForm(col.rows[$(this).data('i')]); });
  $('#modal').on('click', '.col-back', colResults);
  $('#view').on('click', '.act-addstu', openAddStudent);
  $('#modal').on('input change', '#addStuForm, #colPay', function () { $('#asErr, #colPayErr').addClass('hidden'); });
  $('#modal').on('change', '#as_class', function () { var c = +this.value; $('#asFee').html(c ? 'Annual fee for Class ' + c + ': <b>₹' + rs(18000 + c * 1500) + '</b> in 3 terms of ₹' + rs((18000 + c * 1500) / 3) + '. The full amount shows as due until a payment is collected.' : 'Pick a class to see the fee that will be due for this student.'); });
  $('#modal').on('submit', '#addStuForm', function (e) {
    e.preventDefault();
    var v = {}; $(this).serializeArray().forEach(function (x) { v[x.name] = $.trim(x.value); });
    var $err = $('#asErr'), bad = function (t) { $err.text(t).removeClass('hidden'); return false; }, ph = v.parent_contact.replace(/[\s+\-]|^91(?=\d{10}$)/g, '');
    if (!v.first_name || !v.last_name) return bad('Enter the student\'s first and last name.');
    if (!v.gender) return bad('Select the gender.');
    if (!v.dob) return bad('Enter the date of birth.');
    var age = (Date.now() - new Date(v.dob).getTime()) / 31557600000; if (!(age >= 2 && age <= 21)) return bad('Check the date of birth. The student should be between 2 and 21 years old.');
    if (!v['class'] || !v.section) return bad('Select the class and section.');
    if (!v.father_name) return bad('Enter the father\'s name.');
    if (!v.mother_name) return bad('Enter the mother\'s name.');
    if (!/^[6-9]\d{9}$/.test(ph)) return bad('Enter a valid 10-digit mobile number.');
    var mph = (v.mother_contact || '').replace(/[\s+\-]|^91(?=\d{10}$)/g, ''); if (mph && !/^[6-9]\d{9}$/.test(mph)) return bad('Enter a valid 10-digit mother mobile number, or leave it empty.');
    if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return bad('Check the email address.');
    if (!v.address) return bad('Enter the address.');
    $err.addClass('hidden'); v.parent_contact = '+91 ' + ph.slice(0, 5) + ' ' + ph.slice(5); v.mother_contact = mph ? '+91 ' + mph.slice(0, 5) + ' ' + mph.slice(5) : ''; v.parent_name = v.father_name; v.action = 'add';
    v.dob_label = new Date(v.dob + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    var $b = $(this).find('button.btn-dark').prop('disabled', true);
    C.api.post('students.php', v).done(function (r) {
      if (!r || !r.ok) { $b.prop('disabled', false); return bad('Could not add the student. Try again.'); }
      toast('Student added'); route(); openStudentFees(r.student.id);
    }).fail(function (x) { $b.prop('disabled', false); bad((x.responseJSON && x.responseJSON.error) || 'Could not add the student. Try again.'); });
  });
  $('#modal').on('click', '.col-view', function () { openStudentFees(col.pick.id, '', false, 'fee'); });
  $('#modal').on('click', '.col-detail', function () { openStudentFees(col.pick.id, '', false, 'fee'); });
  function dashReceipt(el) { var no = String($(el).data('no')); return DASH_RC.filter(function (x) { return x.receipt_no === no; })[0]; }
  $('#view').on('click', '.act-rc-view', function (e) { e.stopPropagation(); var r = dashReceipt(this); if (r) openStudentFees(r.student_id, r.receipt_no, false, true); });   // View -> student details and fees paid
  $('#view').on('click', '.act-rc-print', function (e) { e.stopPropagation(); var r = dashReceipt(this); if (r) printReceipt(r); });
  $('#modal').on('click', '.sf-print', function () { var p = sf.d.payments[$(this).data('i')]; if (p) printReceipt(p); });   // student details (from dashboard): Print the receipt directly
  $('#modal').on('click', '.sf-receipt', function () { showReceipt(sf.d.payments[$(this).data('i')], false, true); });
  $('#modal').on('click', '.sf-back', renderStudentFees);
  $('#modal').on('click', '.sf-collect', function () { var d = sf.d; openCollectModal({ id: d.student.id, name: d.student.name, class_section: d.student.class_section, parent_contact: d.student.parent_contact, fee_billed: d.fee.billed, fee_paid: d.fee.paid, fee_due: d.fee.due }); });
  $('#view').on('click', '.fee-stu', function () { openStudentFees($(this).data('sid'), '', false, 'fee'); });   // student card on the class page -> fee details
  function salFilter($w) { var q = $.trim($w.find('.sal-q').val() || '').toLowerCase(), f = $w.find('.sal-sel').val() || 'All', n = 0; $w.find('[data-det]').each(function () { var ok = (!q || $(this).text().toLowerCase().indexOf(q) > -1) && (f === 'All' || $(this).data('status') === f); $(this).toggle(ok); if (ok) n++; }); $w.find('.sal-empty').toggleClass('hidden', n > 0); }
  $(document).on('input', '.sal-q', function () { salFilter($(this).closest('.sal-wrap')); }); $(document).on('change', '.sal-sel', function () { salFilter($(this).closest('.sal-wrap')); });
  $('#view').on('keydown', '.sal-card', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $(this).trigger('click'); } });
  function feeFilter($w) { var q = $.trim($w.find('.fc-q').val() || '').toLowerCase(), f = $w.find('.fc-sel').val() || 'All', n = 0; $w.find('[data-sid]').each(function () { var ok = (!q || $(this).text().toLowerCase().indexOf(q) > -1) && (f === 'All' || $(this).data('status') === f); $(this).toggle(ok); if (ok) n++; }); $w.find('.fc-empty').toggleClass('hidden', n > 0); }
  $(document).on('input', '.fc-q', function () { feeFilter($(this).closest('.fee-wrap')); }); $(document).on('change', '.fc-sel', function () { feeFilter($(this).closest('.fee-wrap')); });
  $('#modal').on('submit', '#colPay', function (e) {   // PHP: POST fees.php { action:'collect', student_id, amount, mode, ref } -> { ok, receipt }
    e.preventDefault();
    var p = col.pick, amt = +$('#colAmt').val(), $b = $(this).find('button.btn').prop('disabled', true), $err = $('#colPayErr');
    if (!(amt > 0) || amt > p.fee_due) { $b.prop('disabled', false); return $err.text('Enter an amount from ₹1 to ₹' + rs(p.fee_due) + '.').removeClass('hidden'); }
    var det = {}; $('#modeFields [data-f]').each(function () { det[$(this).data('f')] = $.trim($(this).val()); });
    if (col.mode === 'Cheque' && det.cheque_date) det.cheque_date = new Date(det.cheque_date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    var perr = payCheck(col.mode, det); if (perr) { $b.prop('disabled', false); return $err.text(perr).removeClass('hidden'); }
    $err.addClass('hidden');
    C.api.post('fees.php', { action: 'collect', student_id: p.id, amount: amt, mode: col.mode, details: det })
      .done(function (r) { if (!r || !r.receipt) { $b.prop('disabled', false); return $err.text('Could not record the payment. Try again.').removeClass('hidden'); } showReceipt(r.receipt, true); route(); })
      .fail(function (x) { $b.prop('disabled', false); $err.text((x.responseJSON && x.responseJSON.error) || 'Could not record the payment. Try again.').removeClass('hidden'); });
  });
  $('#modal').on('click', '.act-print', function () { printReceipt(curRc); });

  renderChrome(); renderNav(); route();
  }
});
