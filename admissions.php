<?php
require __DIR__ . '/auth.php';
require_access('admissions');                // 403 if this role may not open the module
$level = access_level('admissions');         // f full, v view only, l limited

if ($_SERVER['REQUEST_METHOD'] === 'POST' && current_role() === 'accountant' && ($_POST['action'] ?? '') === 'fee_setup') {   // Accountant: edit and submit the fee structure
    verify_csrf();
    $items = $_POST['items'] ?? [];
    if (!is_array($items) || !$items) json_out(['error' => 'No fee items'], 422);
    foreach ($items as $i) { if (!isset($i['item'], $i['amount']) || !is_numeric($i['amount']) || $i['amount'] < 0) json_out(['error' => 'Check the amounts'], 422); }
    $concession = (float)($_POST['concession'] ?? 0);   // optional concession (₹) on this application, with an optional reason in concession_note
    $gross = array_sum(array_map(function ($i) { return (float)$i['amount']; }, $items));
    if ($concession < 0 || $concession > $gross) json_out(['error' => 'Check the concession'], 422);
    // TODO: also save the concession: UPDATE admissions SET concession = ?, concession_note = ? WHERE id = ? AND school_id = ?
    // TODO: in one transaction, scoped to the accountant's school_id: look up the class of admissions.id = ?, then UPDATE fee_structure SET amount = ? WHERE school_id = ? AND class = ? AND item = ? for each item. Write an audit_log row.
    json_out(['ok' => true]);
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (($_POST['action'] ?? '') === 'update') {       // Edit drawer / popup (owner has edit rights)
        require_edit('admissions');
        // TODO: validate $_POST (id, applicant, father_name, parent_contact, date, stage: Approved | Pending | Under review | Rejected) and UPDATE admissions SET ... WHERE id = ? AND school_id = <the user's school>
        json_out(['ok' => true]);
    }
    require_full('admissions');
    // TODO: validate $_POST (applicant, class_applied, father_name, parent_contact, stage: Approved | Pending | Under review | Rejected) and INSERT into admissions, scoped to the user's school
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (current_role() === 'accountant') {   // Accountant: VIEW ONLY. Class by class, then one applicant with the fee setup.
    $school_id = scope_school_id('admissions');
    if ($view === 'applicant') {
        $id = (int)($_GET['id'] ?? 0);
        // TODO: SELECT id, app_no, applicant AS name, class_applied, parent_name, parent_contact, DATE_FORMAT(applied_on, '%d %b %Y') AS date, stage FROM admissions WHERE id = ? AND school_id = ? (404 if not theirs)
        //       fee_setup.items: the school's fee structure for that class: SELECT item, amount FROM fee_structure WHERE school_id = ? AND class = ? ORDER BY sort_no
        json_out(['applicant' => ['id' => 11, 'app_no' => 'APP-2026-1011', 'name' => 'Ishita Reddy', 'class_applied' => 'Class 4', 'parent_name' => 'Mrs. Pooja Reddy', 'parent_contact' => '+91 92684 62558', 'date' => '11 Nov 2026', 'stage' => 'Under review'],
            'fee_setup' => ['items' => [['item' => 'Registration fee', 'amount' => 1500], ['item' => 'Admission fee (one time)', 'amount' => 5000], ['item' => 'Tuition fee, Term 1', 'amount' => 8000]], 'total' => 14500, 'concession' => 0, 'concession_note' => '', 'note' => 'These fees apply only if the application is approved.']]);   // total = fee before concession; net payable = total - concession
    }
    if (isset($_GET['class'])) {          // applicants of one class
        $class = (int)$_GET['class'];
        // TODO: SELECT id, applicant, parent_name, parent_contact, DATE_FORMAT(applied_on, '%d %b %Y') AS date, stage FROM admissions WHERE school_id = ? AND class_applied = ? ORDER BY applied_on DESC
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 4', 'c' => 4, 'stats' => [['label' => 'Applications', 'value' => 10, 'fmt' => 'num'], ['label' => 'Approved', 'value' => 4, 'fmt' => 'num'], ['label' => 'Under review', 'value' => 3, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 2, 'fmt' => 'num']],
            'rows' => [['id' => 11, 'applicant' => 'Ishita Reddy', 'parent_name' => 'Mrs. Meera Reddy', 'parent_contact' => '+91 92684 62558', 'date' => '11 Nov 2026', 'stage' => 'Under review']]]);
    }
    // TODO: GROUP BY class_applied: COUNT(*) AS applications, SUM(stage = 'Approved') AS approved, SUM(stage = 'Under review') AS review, SUM(stage = 'Pending') AS pending, SUM(stage = 'Rejected') AS rejected. Row keys: c, name, sub, applications, approved, review, pending, rejected
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Applications', 'value' => 129, 'fmt' => 'num'], ['label' => 'Approved', 'value' => 52, 'fmt' => 'num'], ['label' => 'Under review', 'value' => 31, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 25, 'fmt' => 'num']],
        'classes' => [['c' => 4, 'name' => 'Class 4', 'sub' => '10 applications', 'applications' => 10, 'approved' => 4, 'review' => 3, 'pending' => 2, 'rejected' => 1]]]);
}


if ($view === 'schools') {             // school grid (Group Head: all schools, JCR: own district)
    require_grid('admissions');
    // TODO: SELECT s.id, s.name, s.district, COUNT(a.id) AS admissions, SUM(a.stage = 'Pending') AS pending FROM schools s LEFT JOIN admissions a ON a.school_id = s.id GROUP BY s.id
    //       JCR: add  WHERE s.district_id = $_SESSION['user']['district_id']
    // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
    json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'admissions' => 129, 'pending' => 25], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'admissions' => 42, 'pending' => 12], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'admissions' => 145, 'pending' => 30], ['id' => 4, 'name' => 'IDPS Mumbai North', 'district' => 'Mumbai', 'admissions' => 73, 'pending' => 15], ['id' => 5, 'name' => 'IDPS Chennai North', 'district' => 'Chennai', 'admissions' => 31, 'pending' => 3], ['id' => 6, 'name' => 'IDPS Kolkata North', 'district' => 'Kolkata', 'admissions' => 46, 'pending' => 8]]);
}

// Detail for ONE school: summary tiles + class-wise rows
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true) && ($view === 'classes' || isset($_GET['class'])) ){   // Group Head, JCR (only schools of own district) and Owner (own school): class containers, then each student of one class
    $school_id = scope_school_id('admissions');
    if (isset($_GET['class'])) {
        $class = (int)$_GET['class'];
        // TODO: SELECT applicant, father_name, parent_contact AS father phone, date, stage (Approved | Pending | Under review | Rejected) FROM admissions WHERE school_id = ? AND class_applied = ? ORDER BY date
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Applications', 'value' => 9, 'fmt' => 'num'], ['label' => 'Approved', 'value' => 5, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 2, 'fmt' => 'num'], ['label' => 'Under review', 'value' => 2, 'fmt' => 'num']], 'rows' => [['applicant' => 'Diya Patel', 'father_name' => 'Mr. Rajesh Patel', 'parent_contact' => '+91 97646 71352', 'date' => '01 Nov 2026', 'stage' => 'Approved'], ['applicant' => 'Arjun Rao', 'father_name' => 'Mr. Suresh Rao', 'parent_contact' => '+91 91117 11178', 'date' => '02 Nov 2026', 'stage' => 'Pending']]]);
    }
    // TODO: SELECT class_applied AS class, COUNT(*) AS admissions, SUM(stage = 'Pending') AS pending FROM admissions WHERE school_id = ? GROUP BY class_applied. Row keys: c (class number), name ('Class 3'), sub, admissions, pending
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Applications', 'value' => 129, 'fmt' => 'num'], ['label' => 'Approved', 'value' => 64, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 25, 'fmt' => 'num'], ['label' => 'Under review', 'value' => 20, 'fmt' => 'num']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => 'Class applied', 'admissions' => 11, 'pending' => 2], ['c' => 2, 'name' => 'Class 2', 'sub' => 'Class applied', 'admissions' => 9, 'pending' => 1]]]);
}
$school_id = scope_school_id('admissions');  // enforces who may open which school (null = Group Head's first school)
// TODO: SELECT applicant, class_applied, parent_contact, date, stage FROM admissions WHERE school_id = ? ORDER BY date DESC  (rows) + counts per stage (stats)
json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Applications', 'value' => 129, 'fmt' => 'num'], ['label' => 'Approved', 'value' => 64, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 25, 'fmt' => 'num'], ['label' => 'Under review', 'value' => 20, 'fmt' => 'num']], 'rows' => [['applicant' => 'Diya Patel', 'class_applied' => 'Class 2', 'parent_contact' => '+91 97646 71352', 'date' => '01 Nov 2026', 'stage' => 'Approved'], ['applicant' => 'Arjun Rao', 'class_applied' => 'Class 7', 'parent_contact' => '+91 91117 11178', 'date' => '02 Nov 2026', 'stage' => 'Under review'], ['applicant' => 'Pooja Menon', 'class_applied' => 'Class 12', 'parent_contact' => '+91 91766 79233', 'date' => '03 Nov 2026', 'stage' => 'Rejected'], ['applicant' => 'Vihaan Singh', 'class_applied' => 'Class 5', 'parent_contact' => '+91 97714 90625', 'date' => '04 Nov 2026', 'stage' => 'Pending'], ['applicant' => 'Navya Iyer', 'class_applied' => 'Class 10', 'parent_contact' => '+91 93355 69469', 'date' => '05 Nov 2026', 'stage' => 'Rejected'], ['applicant' => 'Kabir Gowda', 'class_applied' => 'Class 3', 'parent_contact' => '+91 99997 20166', 'date' => '06 Nov 2026', 'stage' => 'Rejected'], ['applicant' => 'Kavya Jain', 'class_applied' => 'Class 8', 'parent_contact' => '+91 99399 65237', 'date' => '07 Nov 2026', 'stage' => 'Approved'], ['applicant' => 'Rohan Sharma', 'class_applied' => 'Class 1', 'parent_contact' => '+91 91945 36342', 'date' => '08 Nov 2026', 'stage' => 'Approved'], ['applicant' => 'Saanvi Nair', 'class_applied' => 'Class 6', 'parent_contact' => '+91 98323 33571', 'date' => '09 Nov 2026', 'stage' => 'Approved'], ['applicant' => 'Aarav Khan', 'class_applied' => 'Class 11', 'parent_contact' => '+91 99207 41202', 'date' => '10 Nov 2026', 'stage' => 'Approved']]]);
