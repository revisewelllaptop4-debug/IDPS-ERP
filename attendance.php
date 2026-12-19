<?php
require __DIR__ . '/auth.php';
require_access('attendance');                // 403 if this role may not open the module
$level = access_level('attendance');         // f full, v view only, l limited

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf(); require_full('attendance');
    // TODO: validate $_POST (class, present, absent, average) and INSERT into attendance, scoped to the user's school
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';

if ($view === 'schools') {             // school grid (Group Head: all schools, JCR: own district)
    require_grid('attendance');
    // TODO: SELECT s.id, s.name, s.district, ROUND(AVG(a.present) * 100, 1) AS average FROM schools s JOIN attendance a ON a.school_id = s.id WHERE a.date = CURDATE() GROUP BY s.id
    //       JCR: add  WHERE s.district_id = $_SESSION['user']['district_id']
    // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
    json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'average' => 95.2], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'average' => 90.4], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'average' => 91.5], ['id' => 4, 'name' => 'IDPS Mumbai North', 'district' => 'Mumbai', 'average' => 90.9], ['id' => 5, 'name' => 'IDPS Chennai North', 'district' => 'Chennai', 'average' => 92], ['id' => 6, 'name' => 'IDPS Kolkata North', 'district' => 'Kolkata', 'average' => 95.1]]);
}

// Detail for ONE school: summary tiles + class-wise rows
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true) && ($view === 'classes' || isset($_GET['class'])) ){   // Group Head, JCR (only schools of own district) and Owner (own school): class containers, then each student of one class
    $school_id = scope_school_id('attendance');
    if (isset($_GET['class'])) {
        $class = (int)$_GET['class'];
        // TODO: SELECT name, section, roll_no, IF(today = 'P', 'Present', 'Absent') AS status, term_pct AS average FROM attendance JOIN students USING (student_id) WHERE school_id = ? AND class = ? ORDER BY section, roll_no
        if (current_role() === 'group_head') {   // Group Head: Present, Absent and Leave for any date (?date=YYYY-MM-DD, default today), with section and term %
            $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $_GET['date'] ?? '') ? $_GET['date'] : date('Y-m-d');
            // TODO: SELECT name, section, roll_no, CASE day_status WHEN 'P' THEN 'Present' WHEN 'L' THEN 'Leave' ELSE 'Absent' END AS status, term_pct AS average FROM attendance JOIN students USING (student_id) WHERE school_id = ? AND class = ? AND date = ? ORDER BY section, roll_no
            json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'date_label' => date('d M Y', strtotime($date)), 'stats' => [['label' => 'Present', 'value' => 117, 'fmt' => 'num'], ['label' => 'Absent', 'value' => 4, 'fmt' => 'num'], ['label' => 'On leave', 'value' => 2, 'fmt' => 'num'], ['label' => 'Term average', 'value' => 95.1, 'fmt' => 'pct']], 'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'status' => 'Present', 'average' => 96.2], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'status' => 'Leave', 'average' => 88.5], ['name' => 'Kabir Singh', 'section' => 'B', 'roll_no' => 1, 'status' => 'Absent', 'average' => 81.0]]]);
        }
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Students', 'value' => 123, 'fmt' => 'num'], ['label' => 'Present today', 'value' => 117, 'fmt' => 'num'], ['label' => 'Absent today', 'value' => 6, 'fmt' => 'num'], ['label' => 'Term average', 'value' => 95.1, 'fmt' => 'pct']], 'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'status' => 'Present', 'average' => 96.2], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'status' => 'Absent', 'average' => 88.5]]]);
    }
    // TODO: SELECT class, COUNT(*) AS students, SUM(today = 'P') AS present, SUM(today = 'A') AS absent, ROUND(AVG(term_pct), 1) AS average FROM attendance WHERE school_id = ? GROUP BY class. Row keys: c, name, sub, present, absent, average
    if (current_role() === 'group_head') {   // Group Head: class containers also carry the leave count (row key: leave)
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Average attendance', 'value' => 94.2, 'fmt' => 'pct'], ['label' => 'Present today', 'value' => 1431, 'fmt' => 'num'], ['label' => 'Absent today', 'value' => 52, 'fmt' => 'num'], ['label' => 'On leave today', 'value' => 35, 'fmt' => 'num']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '123 students', 'present' => 117, 'absent' => 4, 'leave' => 2, 'average' => 95.1]]]);
    }
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Average attendance', 'value' => 94.2, 'fmt' => 'pct'], ['label' => 'Present today', 'value' => 1431, 'fmt' => 'num'], ['label' => 'Absent today', 'value' => 87, 'fmt' => 'num']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '123 students', 'present' => 117, 'absent' => 6, 'average' => 95.1], ['c' => 2, 'name' => 'Class 2', 'sub' => '111 students', 'present' => 104, 'absent' => 7, 'average' => 93.4]]]);
}
$school_id = scope_school_id('attendance');  // enforces who may open which school (null = Group Head's first school)
// TODO: SELECT class, COUNT(*) AS students, SUM(present) AS present, SUM(1 - present) AS absent, ROUND(AVG(present) * 100, 1) AS average FROM attendance WHERE school_id = ? AND date = CURDATE() GROUP BY class
json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Average attendance', 'value' => 95.2, 'fmt' => 'pct'], ['label' => 'Present today', 'value' => 1488, 'fmt' => 'num'], ['label' => 'Absent today', 'value' => 75, 'fmt' => 'num']], 'rows' => [['class' => 'Class 1', 'students' => 123, 'present' => 115, 'absent' => 8, 'average' => 93.8], ['class' => 'Class 2', 'students' => 111, 'present' => 109, 'absent' => 2, 'average' => 98.2], ['class' => 'Class 3', 'students' => 133, 'present' => 130, 'absent' => 3, 'average' => 97.8], ['class' => 'Class 4', 'students' => 117, 'present' => 109, 'absent' => 8, 'average' => 92.8], ['class' => 'Class 5', 'students' => 119, 'present' => 116, 'absent' => 3, 'average' => 97.1], ['class' => 'Class 6', 'students' => 146, 'present' => 143, 'absent' => 3, 'average' => 97.7], ['class' => 'Class 7', 'students' => 135, 'present' => 126, 'absent' => 9, 'average' => 93.3], ['class' => 'Class 8', 'students' => 153, 'present' => 145, 'absent' => 8, 'average' => 94.6], ['class' => 'Class 9', 'students' => 142, 'present' => 132, 'absent' => 10, 'average' => 93.2], ['class' => 'Class 10', 'students' => 130, 'present' => 124, 'absent' => 6, 'average' => 95.7], ['class' => 'Class 11', 'students' => 115, 'present' => 108, 'absent' => 7, 'average' => 93.8], ['class' => 'Class 12', 'students' => 139, 'present' => 131, 'absent' => 8, 'average' => 94.1]]]);
