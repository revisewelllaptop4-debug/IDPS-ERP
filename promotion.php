<?php
require __DIR__ . '/auth.php';
require_access('promotion');               // 403 if this role may not open the module
$level = access_level('promotion');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (current_role() === 'accountant') {
        json_out(['error' => 'Promotion records are view-only for the Accountant'], 403);
    }
    if (($_POST['action'] ?? '') === 'approve_final') {   // owner approves the final promotion list
        require_approve('promotion');
        // TODO: UPDATE promotion_lists SET status = 'Approved', approved_by = ?, approved_at = NOW() WHERE school_id = <the user's school> AND ay = <current academic year>; write to the audit log
        json_out(['ok' => true]);
    }
    if (($_POST['action'] ?? '') === 'promotion_set') {   // Principal: promote or detain the selected students of one class
        require_full('promotion');
        // TODO: validate $_POST['ids'] (array of student ids), $_POST['class'] and $_POST['result'] ('Promoted' or 'Detained'), then
        //       UPDATE promotion SET result = ? WHERE school_id = <the user's school> AND class = ? AND student_id IN (...); write to the audit log.
        //       On promote, carry any unpaid fee balance to the student's Old Balance for the next class.
        json_out(['ok' => true]);
    }
    require_full('promotion');
    // TODO: validate $_POST (class, promoted, detained, status) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO promotion (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

if (($_GET['view'] ?? '') === 'final') {      // popup: the final promotion list waiting for the owner
    require_approve('promotion');
    // TODO: SELECT COUNT(*) AS students, SUM(result = 'Promoted') AS promoted, SUM(result = 'Detained') AS detained, COUNT(DISTINCT CASE WHEN status <> 'Cleared' THEN class END) AS pending /* classes still in review */ FROM promotion WHERE school_id = <the user's school>
    json_out(['status' => 'Awaiting approval', 'students' => 1556, 'promoted' => 1480, 'detained' => 37, 'pending' => 39]);
}

$view = $_GET['view'] ?? 'school';
if (current_role() === 'accountant') {    // Accountant: class by class. Each student: exam %, attendance %, fee clearance and the promote / detain decision.
    $school_id = scope_school_id('promotion');
    if (isset($_GET['class'])) {          // one class: each student. Rows with dues first.
        $class = (int)$_GET['class'];
        // TODO: SELECT s.id, s.name, CONCAT('Class ', s.class) AS class, s.section, p.exam_pct, p.attendance_pct AS att_pct, COALESCE(p.result, 'Pending') AS status, IF(f.billed = f.paid, 'Cleared', 'Due') AS fee_status FROM students s JOIN promotion p USING (student_id) JOIN fee_ledger f USING (student_id) WHERE s.school_id = ? AND s.class = ? ORDER BY s.section, s.name   (status: Promoted, Detained or Pending)
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 8', 'c' => 8, 'stats' => [['label' => 'Students', 'value' => 24, 'fmt' => 'num'], ['label' => 'Promoted', 'value' => 1, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 0, 'fmt' => 'num'], ['label' => 'With dues', 'value' => 3, 'fmt' => 'num']],
            'rows' => [['id' => 10807, 'name' => 'Aarav Rao', 'class' => 'Class 8', 'section' => 'A', 'exam_pct' => 86.8, 'att_pct' => 96.2, 'status' => 'Pending', 'fee_status' => 'Due'], ['id' => 10834, 'name' => 'Diya Patel', 'class' => 'Class 8', 'section' => 'A', 'exam_pct' => 59.8, 'att_pct' => 88.5, 'status' => 'Promoted', 'fee_status' => 'Cleared']]]);
    }
    // TODO: per class: COUNT(*) AS students, SUM(result = 'Promoted') AS promoted, SUM(result = 'Detained') AS detained, SUM(billed = paid) AS cleared, SUM(billed > paid) AS due_count, SUM(billed - paid) AS due_amount, ROUND(100 * cleared / students, 1) AS pct  (GROUP BY class). Row keys: c, name, sub, students, promoted, detained, cleared, due_count, due_amount, pct
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 288, 'fmt' => 'num'], ['label' => 'Promoted', 'value' => 0, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 0, 'fmt' => 'num'], ['label' => 'With dues', 'value' => 67, 'fmt' => 'num']],
        'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '24 students', 'students' => 24, 'promoted' => 0, 'detained' => 0, 'cleared' => 16, 'due_count' => 8, 'due_amount' => 73947, 'pct' => 66.7], ['c' => 2, 'name' => 'Class 2', 'sub' => '24 students', 'students' => 24, 'promoted' => 0, 'detained' => 0, 'cleared' => 21, 'due_count' => 3, 'due_amount' => 16104, 'pct' => 87.5]]]);
}
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true)) {     // Group Head (all schools), JCR (own district only: add WHERE s.district_id = $_SESSION['user']['district_id']) and Owner (own school, no school picking): school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('promotion');
        // TODO: SELECT s.id, s.name, s.district, SUM(p.promoted) AS promoted, SUM(p.detained) AS detained FROM schools s LEFT JOIN promotion p ON p.school_id = s.id GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'promoted' => 1519, 'detained' => 37], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'promoted' => 512, 'detained' => 28], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'promoted' => 1601, 'detained' => 73]]);
    }
    if ($view === 'classes' || isset($_GET['class'])) {   // Group Head, JCR (only schools of own district) and Owner (own school): class containers, then each student of one class
        $school_id = scope_school_id('promotion');
        if (isset($_GET['class'])) {
            $class = (int)$_GET['class'];
            // TODO: SELECT name, section, roll_no, exam_pct AS pct, attendance_pct AS average, IF(fee_cleared, 'Cleared', 'Due') AS fee_status, result AS status FROM promotion JOIN students USING (student_id) WHERE school_id = ? AND class = ? ORDER BY section, roll_no
            json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Students', 'value' => 123, 'fmt' => 'num'], ['label' => 'Promoted', 'value' => 118, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 3, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 2, 'fmt' => 'num']], 'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'pct' => 86.8, 'average' => 96.2, 'fee_status' => 'Cleared', 'status' => 'Promoted'], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'pct' => 59.8, 'average' => 88.5, 'fee_status' => 'Due', 'status' => 'Pending']]]);
        }
        // TODO: SELECT class, COUNT(*) AS students, SUM(result = 'Promoted') AS promoted, SUM(result = 'Detained') AS detained FROM promotion WHERE school_id = ? GROUP BY class. Row keys: c, name, sub, promoted, detained
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1556, 'fmt' => 'num'], ['label' => 'Promoted', 'value' => 1480, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 37, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 39, 'fmt' => 'num']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '123 students', 'promoted' => 118, 'detained' => 3], ['c' => 2, 'name' => 'Class 2', 'sub' => '111 students', 'promoted' => 106, 'detained' => 2]]]);
    }
    $school_id = scope_school_id('promotion');   // null = first school
    // TODO: SELECT class, COUNT(*) AS students, SUM(result = 'Promoted') AS promoted, SUM(result = 'Detained') AS detained, status FROM promotion WHERE school_id = ? GROUP BY class  (rows) + totals (stats)
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1556, 'fmt' => 'num'], ['label' => 'Promoted', 'value' => 1519, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 37, 'fmt' => 'num'], ['label' => 'Classes cleared', 'value' => 5, 'fmt' => 'num']], 'rows' => [['class' => 'Class 1', 'students' => 142, 'promoted' => 138, 'detained' => 4, 'status' => 'Cleared'], ['class' => 'Class 2', 'students' => 131, 'promoted' => 127, 'detained' => 4, 'status' => 'In review'], ['class' => 'Class 3', 'students' => 150, 'promoted' => 143, 'detained' => 7, 'status' => 'Pending']]]);
}

if (current_role() === 'accountant') {   // Accountant: flat list (the screen uses the class view above).
    // TODO: SELECT s.name, CONCAT('Class ', s.class, '-', s.section) AS class, IF(f.billed - f.paid = 0, 'Cleared', 'Due') AS fee_status FROM students s JOIN fee_ledger f USING (student_id) WHERE s.school_id = ? ORDER BY fee_status DESC, s.class, s.section, s.name
    json_out([['name' => 'Aarav Rao', 'class' => 'Class 8-A', 'fee_status' => 'Due'], ['name' => 'Diya Patel', 'class' => 'Class 5-B', 'fee_status' => 'Cleared'], ['name' => 'Kabir Gowda', 'class' => 'Class 10-C', 'fee_status' => 'Cleared']]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: class, promoted, detained, status
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM promotion WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['class' => 'Class 5', 'promoted' => '112', 'detained' => '3', 'status' => 'Cleared'], ['class' => 'Class 8', 'promoted' => '98', 'detained' => '5', 'status' => 'In review'], ['class' => 'Class 9', 'promoted' => '104', 'detained' => '7', 'status' => 'Pending'], ['class' => 'Class 10', 'promoted' => '96', 'detained' => '2', 'status' => 'Cleared']]);
