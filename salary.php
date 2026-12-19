<?php
require __DIR__ . '/auth.php';
require_access('salary');               // 403 if this role may not open the module
$level = access_level('salary');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (current_role() === 'accountant') {   // Accountant may PROCESS an authorised salary, or EDIT pay items and bank name/holder of a salary that is not Paid yet. The account number is never edited here.
        $id = (int)($_POST['id'] ?? 0);
        if (($_POST['action'] ?? '') === 'edit' && $id) {
            foreach (['basic', 'hra', 'allowances', 'pf', 'pt', 'other'] as $k) { if (!isset($_POST[$k]) || !is_numeric($_POST[$k]) || $_POST[$k] < 0) json_out(['error' => 'Check the amounts'], 422); }
            if (trim($_POST['holder'] ?? '') === '' || trim($_POST['bank'] ?? '') === '') json_out(['error' => 'Enter the account holder and bank'], 422);
            if ($_POST['basic'] + $_POST['hra'] + $_POST['allowances'] - $_POST['pf'] - $_POST['pt'] - $_POST['other'] < 0) json_out(['error' => 'Deductions exceed gross pay'], 422);
            // TODO: UPDATE salary SET basic = ?, hra = ?, allowances = ?, pf = ?, pt = ?, other_deductions = ?, net_pay = ? WHERE id = ? AND school_id = ? AND status <> 'Paid'  (school_id from the session; 0 rows = 404/409). Then UPDATE staff SET bank = ?, account_holder = ? WHERE id = (SELECT staff_id FROM salary WHERE id = ?) AND school_id = ?
            audit_log('Edited salary and bank details', 'Salary and Bank');
            json_out(['ok' => true]);
        }
        if (($_POST['action'] ?? '') !== 'process' || !$id) json_out(['error' => 'Unknown action'], 400);
        // TODO: UPDATE salary SET status = 'Processing', processed_by = ? WHERE id = ? AND school_id = ? AND status = 'Pending' AND authorised_by IS NOT NULL
        $processed = DEMO_MODE;   // TODO: replace with ($st->rowCount() === 1). Fails closed once DEMO_MODE is false
        if (!$processed) json_out(['error' => 'Not authorised by the school owner yet'], 403);
        audit_log('Processed salary', 'Salary and Bank');
        json_out(['ok' => true]);
    }
    if (($_POST['action'] ?? '') === 'update') {       // Edit drawer / popup (owner has edit rights)
        require_edit('salary');
        // TODO: validate $_POST (id, staff, month, net_pay, status) and UPDATE salary SET ... WHERE id = ? AND school_id = <the user's school>. Mask or validate bank details.
        json_out(['ok' => true]);
    }
    require_full('salary');
    // TODO: validate $_POST (staff, month, net_pay, status) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO salary (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (in_array(current_role(), ['group_head', 'owner'], true)) {     // Group Head: school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('salary');
        // TODO: SELECT s.id, s.name, s.district, SUM(p.net_pay) AS payroll, SUM(CASE WHEN p.status <> 'Paid' THEN p.net_pay ELSE 0 END) AS salPending, ROUND(100 * SUM(CASE WHEN p.status = 'Paid' THEN p.net_pay ELSE 0 END) / SUM(p.net_pay), 1) AS paidPct FROM schools s LEFT JOIN salary p ON p.school_id = s.id AND p.month = ? GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'payroll' => 4335100, 'salPending' => 1480100, 'paidPct' => 65.9], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'payroll' => 1402300, 'salPending' => 210400, 'paidPct' => 85.0], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'payroll' => 4580900, 'salPending' => 902100, 'paidPct' => 80.3]]);
    }
    $school_id = scope_school_id('salary');   // null = first school
    // TODO: SELECT st.name AS staff, st.bank, CONCAT('XXXX', RIGHT(st.account_no, 4)) AS account, p.month, p.net_pay, p.status FROM salary p JOIN staff st ON st.id = p.staff_id WHERE p.school_id = ? ORDER BY st.name  (rows) + net payroll, paid, pending, staff count (stats). Never return the full account number.
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Net payroll', 'value' => 4335100, 'fmt' => 'inr'], ['label' => 'Paid', 'value' => 2855000, 'fmt' => 'inr'], ['label' => 'Pending', 'value' => 1480100, 'fmt' => 'inr'], ['label' => 'Staff on payroll', 'value' => 89, 'fmt' => 'num']], 'rows' => [['staff' => 'Sunita Verma', 'bank' => 'HDFC Bank', 'account' => 'XXXX4821', 'month' => 'Oct 2026', 'net_pay' => 48200, 'status' => 'Paid'], ['staff' => 'Pooja Menon', 'bank' => 'ICICI Bank', 'account' => 'XXXX1190', 'month' => 'Oct 2026', 'net_pay' => 61500, 'status' => 'Processing'], ['staff' => 'Imran Khan', 'bank' => 'State Bank of India', 'account' => 'XXXX7734', 'month' => 'Oct 2026', 'net_pay' => 39800, 'status' => 'Pending']]]);
}

if (current_role() === 'accountant' && $view === 'detail') {   // Accountant: click a row. Bank name and LAST 4 digits only, never the full account number.
    $id = (int)($_GET['id'] ?? 0);
    // TODO: SELECT p.id, p.month, p.status, p.basic, p.hra, p.allowances, p.gross, p.pf, p.pt, p.other_deductions AS other, p.net_pay AS net, st.name, st.role, st.department, st.phone, st.joined, st.bank, CONCAT('XXXX', RIGHT(st.account_no, 4)) AS account, IF(p.status = 'Pending', IF(p.authorised_by IS NULL, 'locked', 'process'), '') AS action FROM salary p JOIN staff st ON st.id = p.staff_id WHERE p.id = ? AND p.school_id = ?   (school_id from the session; 404 if no row)
    json_out(['id' => $id, 'staff' => ['name' => 'Pooja Menon', 'role' => 'Coordinator', 'department' => 'Primary', 'phone' => '+91 98450 12345', 'joined' => '12 Jun 2019'],
        'pay' => ['month' => 'Oct 2026', 'status' => 'Pending', 'basic' => 41100, 'hra' => 17100, 'allowances' => 14200, 'gross' => 72400, 'pf' => 4932, 'pt' => 200, 'other' => 5768, 'deductions' => 10900, 'net' => 61500],
        'bank' => ['holder' => 'Pooja Menon', 'bank' => 'ICICI Bank', 'account' => 'XXXX1190', 'mode' => 'Bank transfer (NEFT)'], 'action' => 'process', 'editable' => true]);
}
if (current_role() === 'accountant') {   // Accountant: payroll status only, never bank or account numbers in the list. row_action: 'process' (owner authorised), 'locked' (not yet), '' (nothing to do)
    // TODO: SELECT p.id, st.name AS staff, p.month, p.net_pay, p.status, IF(p.status = 'Pending', IF(p.authorised_by IS NULL, 'locked', 'process'), '') AS row_action FROM salary p JOIN staff st ON st.id = p.staff_id WHERE p.school_id = ? ORDER BY st.name
    json_out([['id' => 1, 'staff' => 'Sunita Verma', 'month' => 'Oct 2026', 'net_pay' => 48200, 'status' => 'Paid', 'row_action' => ''], ['id' => 3, 'staff' => 'Pooja Menon', 'month' => 'Oct 2026', 'net_pay' => 61500, 'status' => 'Pending', 'row_action' => 'process'], ['id' => 4, 'staff' => 'Imran Khan', 'month' => 'Oct 2026', 'net_pay' => 39800, 'status' => 'Pending', 'row_action' => 'locked']]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: staff, month, net_pay, status
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM salary WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['staff' => 'Sunita Verma', 'month' => 'Oct 2026', 'net_pay' => '₹ 48,200', 'status' => 'Paid'], ['staff' => 'Rajesh Kumar', 'month' => 'Oct 2026', 'net_pay' => '₹ 52,000', 'status' => 'Paid'], ['staff' => 'Pooja Menon', 'month' => 'Oct 2026', 'net_pay' => '₹ 61,500', 'status' => 'Processing'], ['staff' => 'Imran Khan', 'month' => 'Oct 2026', 'net_pay' => '₹ 39,800', 'status' => 'Pending']]);
