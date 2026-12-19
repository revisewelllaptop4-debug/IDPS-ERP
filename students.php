<?php
require __DIR__ . '/auth.php';
require_access('students');                // 403 if this role may not open the module
$level = access_level('students');         // f full, v view only, l limited

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (current_role() === 'accountant') {   // Accountant: add a new student (name, class, parent and address details); fees are set from the class fee plan
        if (($_POST['action'] ?? '') !== 'add') json_out(['error' => 'Unknown action'], 400);
        $f = array_map('trim', $_POST);
        $ok = ($f['first_name'] ?? '') !== '' && ($f['last_name'] ?? '') !== '' && in_array($f['gender'] ?? '', ['Male', 'Female', 'Other'], true)
            && preg_match('/^\d{4}-\d{2}-\d{2}$/', $f['dob'] ?? '') && (int)($f['class'] ?? 0) >= 1 && (int)$f['class'] <= 12 && preg_match('/^[A-D]$/', $f['section'] ?? '')
            && ($f['father_name'] ?? '') !== '' && ($f['mother_name'] ?? '') !== '' && preg_match('/^[6-9]\d{9}$/', preg_replace('/\D/', '', $f['parent_contact'] ?? '') ) && ($f['address'] ?? '') !== ''
            && (($f['mother_contact'] ?? '') === '' || preg_match('/^[6-9]\d{9}$/', preg_replace('/\D/', '', $f['mother_contact'])));   // mother_contact is optional
        if (!$ok) json_out(['error' => 'Check the student details'], 422);
        // TODO, in one transaction, scoped to the accountant's school_id: INSERT INTO students (...), generate admission_no, then
        //       INSERT INTO fee_ledger (student_id, billed, paid) VALUES (?, <annual fee of that class>, 0) and the 3 fee_terms rows.
        audit_log('Added student', 'Students');
        json_out(['ok' => true, 'student' => ['id' => 90001, 'name' => $f['first_name'] . ' ' . $f['last_name'], 'admission_no' => 'ADM30001']]);
    }
    if (($_POST['action'] ?? '') === 'update') {       // Edit drawer / popup (owner has edit rights)
        require_edit('students');
        // TODO: validate $_POST (id, name, class, section, roll_no, father_name, father_phone, mother_name, mother_phone, status) and UPDATE students SET ... WHERE id = ? AND school_id = <the user's school>
        json_out(['ok' => true]);
    }
    require_full('students');
    // TODO: validate $_POST (name, class, section, father_name, father_phone, mother_name, mother_phone, status: Active | Inactive | Transferred | Passed out) and INSERT into students, scoped to the user's school
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if ($view === 'detail') {              // Accountant: one student's fee details (opened by clicking a student or a receipt)
    if (current_role() !== 'accountant') json_out(['error' => 'Forbidden'], 403);
    $school_id = scope_school_id('students'); $id = (int)($_GET['id'] ?? 0);
    // TODO: load the student WHERE id = ? AND school_id = ? (404 if it is not in the accountant's school). Select only: id, name, class_section, parent_contact, admission_no, parent_name, gender, dob, address.
    //       fee:      SELECT billed, paid, billed - paid AS due, IF(billed = paid, 'Paid', IF(paid > 0, 'Partial', 'Overdue')) AS status FROM fee_ledger WHERE student_id = ?
    //       terms:    SELECT term, amount, paid, amount - paid AS balance, IF(paid >= amount, 'Paid', IF(paid > 0, 'Partial', 'Due')) AS status FROM fee_terms WHERE student_id = ? ORDER BY term_no
    //       payments: SELECT receipt_no, student_id, student, class, amount, mode, ref, details, DATE_FORMAT(paid_on, '%d %b %Y') AS date, balance, collected_by, school FROM fee_receipts WHERE student_id = ? ORDER BY paid_on DESC, id DESC
    // student: id, name, class_section, parent_contact + admission_no, parent_name, gender, dob, address (the details entered in Add student). Never marks or attendance.
    json_out(['student' => ['id' => 10807, 'name' => 'Aarav Rao', 'class_section' => 'Class 8-A', 'parent_contact' => '+91 98504 39810', 'admission_no' => 'ADM20187', 'parent_name' => 'Mr. Suresh Rao', 'father_name' => 'Mr. Suresh Rao', 'father_contact' => '+91 98504 39810', 'mother_name' => 'Mrs. Kavya Rao', 'mother_contact' => '+91 98765 43210',   /* mother_contact is optional: send '' or omit it when not entered */ 'gender' => 'Male', 'dob' => '12 Mar 2012', 'address' => 'No. 21, North Layout, Bengaluru', 'roll_no' => 8, 'fee_status' => 'Partial', 'fee_due' => 9016, 'attendance' => 96.4, 'last_exam' => 78.2],
        'fee' => ['billed' => 30000, 'paid' => 20984, 'due' => 9016, 'discount' => 0, 'status' => 'Partial'],
        'terms' => [['term' => 'Term 1', 'amount' => 10000, 'paid' => 10000, 'balance' => 0, 'status' => 'Paid'], ['term' => 'Term 2', 'amount' => 10000, 'paid' => 10000, 'balance' => 0, 'status' => 'Paid'], ['term' => 'Term 3', 'amount' => 10000, 'paid' => 984, 'balance' => 9016, 'status' => 'Partial']],
        'payments' => [['receipt_no' => 'RCP-24100', 'student_id' => 10807, 'student' => 'Aarav Rao', 'class' => 'Class 8-A', 'amount' => 984, 'mode' => 'UPI', 'ref' => '', 'date' => '30 Nov 2026', 'balance' => 9016, 'collected_by' => 'Accounts', 'school' => 'IDPS Bengaluru North'], ['receipt_no' => 'RCP-22914', 'student_id' => 10807, 'student' => 'Aarav Rao', 'class' => 'Class 8-A', 'amount' => 20000, 'mode' => 'Cash', 'ref' => '', 'date' => '14 Apr 2026', 'balance' => 10000, 'collected_by' => 'Accounts', 'school' => 'IDPS Bengaluru North']]]);
}
if (current_role() === 'accountant' && $view === 'classes') {   // Accountant, Students: one card per class
    $school_id = scope_school_id('students');
    // TODO: SELECT class AS c, COUNT(*) AS students, SUM(f.billed > f.paid) AS due_count, GROUP_CONCAT(DISTINCT section ORDER BY section) AS sections FROM students WHERE school_id = ? GROUP BY class ORDER BY class
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 288, 'fmt' => 'num'], ['label' => 'Classes', 'value' => 12, 'fmt' => 'num']],
        'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => 'Sections A, B, C', 'students' => 24, 'due_count' => 3], ['c' => 2, 'name' => 'Class 2', 'sub' => 'Sections A, B, C', 'students' => 24, 'due_count' => 0]]]);
}
if (current_role() === 'accountant' && $view === 'class') {     // Accountant, Students: the students of one class, shown as cards (?view=class&class=8)
    $school_id = scope_school_id('students'); $c = (int)($_GET['class'] ?? 0);
    // TODO: SELECT s.id, s.name, s.section, s.roll_no, s.father_name, s.father_contact, IF(f.billed = f.paid, 'Paid', IF(f.paid > 0, 'Partial', 'Overdue')) AS fee_status FROM students s JOIN fee_ledger f USING (student_id) WHERE s.school_id = ? AND s.class = ? ORDER BY s.section, s.name
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class ' . $c, 'c' => $c, 'stats' => [['label' => 'Students', 'value' => 2, 'fmt' => 'num'], ['label' => 'Fully paid', 'value' => 1, 'fmt' => 'num'], ['label' => 'With dues', 'value' => 1, 'fmt' => 'num']],
        'rows' => [['id' => 10807, 'name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 8, 'father_name' => 'Mr. Suresh Rao', 'father_contact' => '+91 98504 39810', 'fee_status' => 'Partial'], ['id' => 10808, 'name' => 'Diya Nair', 'section' => 'A', 'roll_no' => 9, 'father_name' => 'Mr. Gopal Nair', 'father_contact' => '+91 98100 22110', 'fee_status' => 'Paid']]]);
}
if ($view === 'search') {              // popup: find a student by name, class and section (any of the three)
    $school_id = scope_school_id('students');   // JCR: also confirm the school is in their own district
    $name = trim($_GET['name'] ?? ''); $class = $_GET['class'] ?? ''; $section = $_GET['section'] ?? '';
    // TODO: SELECT name, class_section, roll_no, admission_no, parent_name, parent_contact, fee_status, fee_due, attendance, last_exam
    //       FROM students WHERE school_id = ? AND (? = '' OR name LIKE CONCAT('%', ?, '%')) AND (? = '' OR class = ?) AND (? = '' OR section = ?) LIMIT 12
    // Accountant must only get: id (needed to collect a fee), name, class_section, parent_contact, fee_status, fee_due, fee_billed, fee_paid. Teacher: own classes only.
    $rows = [['id' => 10807, 'name' => 'Aarav Rao', 'class_section' => 'Class 8-A', 'roll_no' => 8, 'admission_no' => 'ADM20187', 'parent_name' => 'Mrs. Kavya Rao', 'parent_contact' => '+91 98504 39810', 'fee_status' => 'Partial', 'fee_due' => 9016, 'fee_billed' => 30000, 'fee_paid' => 20984, 'attendance' => 95.3, 'last_exam' => 81.5], ['id' => 10816, 'name' => 'Aarav Menon', 'class_section' => 'Class 8-B', 'roll_no' => 7, 'admission_no' => 'ADM20189', 'parent_name' => 'Mr. Vihaan Menon', 'parent_contact' => '+91 97450 11751', 'fee_status' => 'Overdue', 'fee_due' => 15388, 'fee_billed' => 30000, 'fee_paid' => 14612, 'attendance' => 88.4, 'last_exam' => 73.4], ['id' => 10825, 'name' => 'Aarav Singh', 'class_section' => 'Class 8-C', 'roll_no' => 6, 'admission_no' => 'ADM20191', 'parent_name' => 'Mrs. Diya Singh', 'parent_contact' => '+91 94783 73791', 'fee_status' => 'Partial', 'fee_due' => 9917, 'fee_billed' => 30000, 'fee_paid' => 20083, 'attendance' => 88.3, 'last_exam' => 91.3]];
    if (current_role() === 'accountant') {   // never send roll, admission no, parent name, attendance or marks to the accountant
        $keep = array_flip(['id', 'name', 'class_section', 'parent_contact', 'fee_status', 'fee_due', 'fee_billed', 'fee_paid']);
        $rows = array_map(function ($r) use ($keep) { return array_intersect_key($r, $keep); }, $rows);
    }
    json_out($rows);
}

if ($view === 'schools') {             // school grid (Group Head: all schools, JCR: own district)
    require_grid('students');
    // TODO: SELECT s.id, s.name, s.district, COUNT(st.id) AS students FROM schools s LEFT JOIN students st ON st.school_id = s.id GROUP BY s.id
    //       JCR: add  WHERE s.district_id = $_SESSION['user']['district_id']
    // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
    json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'students' => 1543], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'students' => 540], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'students' => 1674], ['id' => 4, 'name' => 'IDPS Mumbai North', 'district' => 'Mumbai', 'students' => 1864], ['id' => 5, 'name' => 'IDPS Chennai North', 'district' => 'Chennai', 'students' => 1511], ['id' => 6, 'name' => 'IDPS Kolkata North', 'district' => 'Kolkata', 'students' => 689]]);
}

if (in_array(current_role(), ['group_head', 'owner', 'principal'], true) && ($view === 'classes' || isset($_GET['class']))) {   // Group Head (any school: ?school_id=), Owner and Principal (own school): class containers, then each student of one class
    $school_id = scope_school_id('students');
    if (isset($_GET['class'])) {
        $class = (int)$_GET['class'];
        // TODO: SELECT id, name, section, roll_no, admission_no, CONCAT('Class ', class, '-', section) AS class_section, father_name, father_phone, mother_name, mother_phone, status, fee_status, fee_due, attendance, last_exam
        //       FROM students WHERE school_id = ? AND class = ? ORDER BY section, roll_no
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Students', 'value' => 142, 'fmt' => 'num'], ['label' => 'Sections', 'value' => 3, 'fmt' => 'num'], ['label' => 'Attendance', 'value' => 95.1, 'fmt' => 'pct']],
            'rows' => [['id' => 10807, 'name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'admission_no' => 'ADM20187', 'class_section' => 'Class 1-A', 'father_name' => 'Mr. Vikram Rao', 'father_phone' => '+91 98504 39812', 'mother_name' => 'Mrs. Kavya Rao', 'mother_phone' => '+91 98504 39813', 'status' => 'Active', 'fee_status' => 'Paid', 'fee_due' => 0, 'attendance' => 96.2, 'last_exam' => 88.4]]]);
    }
    // TODO: SELECT class AS c, CONCAT('Class ', class) AS name, COUNT(*) AS students, COUNT(DISTINCT section) AS sections FROM students WHERE school_id = ? GROUP BY class
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1569, 'fmt' => 'num'], ['label' => 'Classes', 'value' => 12, 'fmt' => 'num'], ['label' => 'Sections', 'value' => 36, 'fmt' => 'num']],
        'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '142 students', 'students' => 142, 'sections' => 3], ['c' => 2, 'name' => 'Class 2', 'sub' => '111 students', 'students' => 111, 'sections' => 3]]]);
}

// Detail for ONE school: summary tiles + class-wise rows
$school_id = scope_school_id('students');  // enforces who may open which school (null = Group Head's first school)
if (current_role() === 'accountant') {   // Accountant: every student of their school, with name, class, parent contact and fee status. Nothing else.
    // Each row needs its id: clicking a row opens students.php?view=detail&id=ID
    // TODO: SELECT s.id, s.name, CONCAT('Class ', s.class, '-', s.section) AS class, s.parent_contact, IF(f.billed = f.paid, 'Paid', IF(f.paid > 0, 'Partial', 'Overdue')) AS fee_status, f.billed - f.paid AS due FROM students s JOIN fee_ledger f USING (student_id) WHERE s.school_id = ? ORDER BY s.class, s.section, s.name
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 288, 'fmt' => 'num'], ['label' => 'Students with dues', 'value' => 3, 'fmt' => 'num'], ['label' => 'Total due', 'value' => 34321, 'fmt' => 'inr']], 'rows' => [['id' => 10807, 'name' => 'Aarav Rao', 'class' => 'Class 8-A', 'parent_contact' => '+91 98504 39810', 'fee_status' => 'Partial', 'due' => 9016], ['id' => 10816, 'name' => 'Aarav Menon', 'class' => 'Class 8-B', 'parent_contact' => '+91 97450 11751', 'fee_status' => 'Overdue', 'due' => 15388], ['id' => 10825, 'name' => 'Aarav Singh', 'class' => 'Class 8-C', 'parent_contact' => '+91 94783 73791', 'fee_status' => 'Partial', 'due' => 9917], ['id' => 10834, 'name' => 'Diya Patel', 'class' => 'Class 8-A', 'parent_contact' => '+91 98100 22345', 'fee_status' => 'Paid', 'due' => 0]]]);
}
// TODO: SELECT class, section, COUNT(*) AS students, teacher FROM students JOIN class_sections ... WHERE school_id = ? GROUP BY class, section
json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1569, 'fmt' => 'num'], ['label' => 'Classes', 'value' => 12, 'fmt' => 'num'], ['label' => 'Sections', 'value' => 36, 'fmt' => 'num']], 'rows' => [['class' => 'Class 1', 'section' => 'A', 'students' => 41, 'teacher' => 'Pooja Menon'], ['class' => 'Class 1', 'section' => 'B', 'students' => 41, 'teacher' => 'Imran Khan'], ['class' => 'Class 1', 'section' => 'C', 'students' => 41, 'teacher' => 'Anita Joshi'], ['class' => 'Class 2', 'section' => 'A', 'students' => 37, 'teacher' => 'Imran Khan'], ['class' => 'Class 2', 'section' => 'B', 'students' => 37, 'teacher' => 'Anita Joshi'], ['class' => 'Class 2', 'section' => 'C', 'students' => 37, 'teacher' => 'Ravi Shetty'], ['class' => 'Class 3', 'section' => 'A', 'students' => 45, 'teacher' => 'Anita Joshi'], ['class' => 'Class 3', 'section' => 'B', 'students' => 44, 'teacher' => 'Ravi Shetty'], ['class' => 'Class 3', 'section' => 'C', 'students' => 44, 'teacher' => 'Neha Kapoor']]]);
