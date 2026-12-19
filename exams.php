<?php
require __DIR__ . '/auth.php';
require_access('exams');               // 403 if this role may not open the module
$level = access_level('exams');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf(); require_full('exams');
    // TODO: validate $_POST (class, subject, average, pass_rate) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO exams (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true)) {     // Group Head (all schools), JCR (own district only: add WHERE s.district_id = $_SESSION['user']['district_id']) and Owner (own school, no school picking): school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('exams');
        // TODO: SELECT s.id, s.name, s.district, ROUND(AVG(e.average),1) AS average, ROUND(AVG(e.pass_rate),1) AS pass FROM schools s LEFT JOIN exams e ON e.school_id = s.id GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'average' => 89.4, 'pass' => 95.1], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'average' => 91.2, 'pass' => 97.3], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'average' => 88.0, 'pass' => 93.6]]);
    }
    if ($view === 'classes' || isset($_GET['class'])) {   // Group Head, JCR (only schools of own district) and Owner (own school): class containers, then each student of one class
        $school_id = scope_school_id('exams');
        if (isset($_GET['class'])) {
            $class = (int)$_GET['class'];
            // TODO: SELECT name, section, roll_no, english, mathematics, science, hindi, social_science, total, admission_no, attendance_pct AS attendance, IF(passed, 'Pass', 'Fail') AS status FROM exam_results JOIN students USING (student_id) WHERE school_id = ? AND class = ? ORDER BY section, roll_no  (marks per subject, out of 100)
            json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Students', 'value' => 123, 'fmt' => 'num'], ['label' => 'Class average', 'value' => 86.8, 'fmt' => 'pct'], ['label' => 'Pass rate', 'value' => 96.7, 'fmt' => 'pct'], ['label' => 'Highest total', 'value' => 489, 'fmt' => 'num']], 'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'english' => 92, 'mathematics' => 88, 'science' => 85, 'hindi' => 79, 'social_science' => 90, 'total' => 434, 'admission_no' => 'ADM20101', 'attendance' => 96.2, 'status' => 'Pass'], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'english' => 71, 'mathematics' => 28, 'science' => 64, 'hindi' => 70, 'social_science' => 66, 'total' => 299, 'admission_no' => 'ADM20102', 'attendance' => 88.5, 'status' => 'Fail']]]);
        }
        // TODO: SELECT class, COUNT(DISTINCT student_id) AS students, ROUND(AVG(pct), 1) AS average, ROUND(100 * AVG(passed), 1) AS pass FROM exam_results WHERE school_id = ? GROUP BY class. Row keys: c, name, sub, average, pass
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1556, 'fmt' => 'num'], ['label' => 'Average score', 'value' => 89.1, 'fmt' => 'pct'], ['label' => 'Pass rate', 'value' => 95.5, 'fmt' => 'pct']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '123 students', 'average' => 90.2, 'pass' => 97.6], ['c' => 2, 'name' => 'Class 2', 'sub' => '111 students', 'average' => 88.7, 'pass' => 95.5]]]);
    }
    $school_id = scope_school_id('exams');   // null = first school
    // TODO: SELECT class, subject, average, pass_rate, status FROM exams WHERE school_id = ? ORDER BY class, subject  (rows) + overall average, pass rate, published and awaiting-approval counts (stats)
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Average score', 'value' => 89.4, 'fmt' => 'pct'], ['label' => 'Pass rate', 'value' => 95.1, 'fmt' => 'pct'], ['label' => 'Published', 'value' => 39, 'fmt' => 'num'], ['label' => 'Awaiting approval', 'value' => 21, 'fmt' => 'num']], 'rows' => [['class' => 'Class 1', 'subject' => 'English', 'average' => 92.4, 'pass_rate' => 100, 'status' => 'Published'], ['class' => 'Class 1', 'subject' => 'Mathematics', 'average' => 88.1, 'pass_rate' => 97.5, 'status' => 'In review'], ['class' => 'Class 2', 'subject' => 'Science', 'average' => 85.7, 'pass_rate' => 95.2, 'status' => 'Draft']]]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: class, subject, average, pass_rate
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM exams WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['class' => '8-A', 'subject' => 'Mathematics', 'average' => '74%', 'pass_rate' => '96%'], ['class' => '8-A', 'subject' => 'Science', 'average' => '71%', 'pass_rate' => '94%'], ['class' => '10-A', 'subject' => 'English', 'average' => '78%', 'pass_rate' => '99%'], ['class' => '9-B', 'subject' => 'Hindi', 'average' => '69%', 'pass_rate' => '91%']]);
