<?php
require __DIR__ . '/auth.php';
require_access('reports');               // 403 if this role may not open the module
$level = access_level('reports');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf(); require_full('reports');
    if (current_role() === 'accountant') $_POST['category'] = 'fee';   // accountant can only create fee reports
    audit_log('Generated report', 'Reports and Exports');   // reports are logged
    // TODO: validate $_POST (report, scope, generated_by, date) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO reports (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true)) {     // Group Head (all schools), JCR (own district only: add WHERE s.district_id = $_SESSION['user']['district_id']) and Owner (own school, no school picking): school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('reports');
        // TODO: SELECT s.id, s.name, s.district, COUNT(r.id) AS reports, SUM(r.type = 'export') AS exports FROM schools s LEFT JOIN reports r ON r.school_id = s.id GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'reports' => 18, 'exports' => 11], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'reports' => 9, 'exports' => 5], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'reports' => 24, 'exports' => 14]]);
    }
    $school_id = scope_school_id('reports');   // null = first school
    if (current_role() === 'group_head') {   // Group Head: pick a report type for the school, download it as Excel or PDF (export.php?module=reports&report=<id>&format=xlsx|pdf&school_id=)
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1543, 'fmt' => 'num'], ['label' => 'Staff', 'value' => 91, 'fmt' => 'num'], ['label' => 'Admissions this year', 'value' => 129, 'fmt' => 'num'], ['label' => 'Fee collection', 'value' => 82.6, 'fmt' => 'pct']],
            'rows' => [['id' => 'students', 'report' => 'Student report', 'covers' => 'Class-wise and section-wise student records', 'format' => 'Excel, PDF'], ['id' => 'admissions', 'report' => 'Admission report', 'covers' => 'New admissions and admission status', 'format' => 'Excel, PDF'],
                ['id' => 'fees', 'report' => 'Fee collection report', 'covers' => 'Fee structure, paid and pending fees', 'format' => 'Excel, PDF'], ['id' => 'attendance', 'report' => 'Attendance report', 'covers' => 'Present, absent and leave summaries', 'format' => 'Excel, PDF'],
                ['id' => 'exams', 'report' => 'Examination report', 'covers' => 'Subject-wise marks and results', 'format' => 'Excel, PDF'], ['id' => 'staff', 'report' => 'Staff report', 'covers' => 'Teaching and non-teaching staff details', 'format' => 'Excel, PDF'],
                ['id' => 'consolidated', 'report' => 'School consolidated report', 'covers' => 'Students, admissions, fees, attendance, exams and staff in one report', 'format' => 'Excel, PDF']]]);
    }
    // TODO: SELECT report, scope, generated_by, date FROM reports WHERE school_id = ? ORDER BY date DESC  (rows) + counts: generated, exports logged, academic, fee (stats)
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Reports generated', 'value' => 18, 'fmt' => 'num'], ['label' => 'Exports logged', 'value' => 11, 'fmt' => 'num'], ['label' => 'Academic reports', 'value' => 7, 'fmt' => 'num'], ['label' => 'Fee reports', 'value' => 8, 'fmt' => 'num']], 'rows' => [['report' => 'Fee collection summary', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '15 Nov 2026'], ['report' => 'Term 1 results', 'scope' => 'Class 10', 'generated_by' => 'Principal', 'date' => '10 Nov 2026'], ['report' => 'Attendance by class', 'scope' => 'School', 'generated_by' => 'Admin', 'date' => '08 Nov 2026']]]);
}

if (current_role() === 'accountant' && $view === 'detail') {   // Accountant: click a row. Fee reports only (404 for any other category).
    $id = (int)($_GET['id'] ?? 0);
    // TODO: SELECT id, report AS name, scope, generated_by, date FROM reports WHERE id = ? AND school_id = ? AND category = 'fee'  + class-wise figures from fee_ledger (students, collected, pending, due_count)
    json_out(['report' => ['id' => $id, 'name' => 'Fee collection summary', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '15 Nov 2026', 'category' => 'Fee report', 'format' => 'CSV', 'description' => 'Built from the fee ledger. Every export is written to the audit log.'],
        'tiles' => [['label' => 'Collected', 'value' => '₹ 38.2 L'], ['label' => 'Pending', 'value' => '₹ 6.4 L'], ['label' => 'Collection rate', 'value' => '85.6%'], ['label' => 'Students with dues', 'value' => '67']],
        'classes' => [['class' => 'Class 1', 'students' => 24, 'collected' => 301000, 'pending' => 73947, 'due_count' => 8], ['class' => 'Class 2', 'students' => 24, 'collected' => 330000, 'pending' => 16104, 'due_count' => 3]]]);
}
if (current_role() === 'accountant') {   // Accountant: fee reports only. Each row needs an id (the screen opens details with it)
    // TODO: SELECT id, report, scope, generated_by, date FROM reports WHERE school_id = ? AND category = 'fee' ORDER BY date DESC
    json_out([['id' => 1, 'report' => 'Fee collection summary', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '15 Nov 2026'], ['id' => 2, 'report' => 'Defaulter list', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '12 Nov 2026'], ['id' => 3, 'report' => 'Fee receipts export', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '10 Nov 2026']]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: report, scope, generated_by, date
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM reports WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['report' => 'Fee collection summary', 'scope' => 'School', 'generated_by' => 'Accounts', 'date' => '15 Nov 2026'], ['report' => 'Term 1 results', 'scope' => 'Class 10', 'generated_by' => 'Principal', 'date' => '10 Nov 2026'], ['report' => 'Attendance by class', 'scope' => 'School', 'generated_by' => 'Admin', 'date' => '08 Nov 2026']]);
