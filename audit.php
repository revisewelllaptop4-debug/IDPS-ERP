<?php
require __DIR__ . '/auth.php';
require_access('audit');               // 403 if this role may not open the module
$level = access_level('audit');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf(); require_full('audit');
    // TODO: validate $_POST (user, action, module, time) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO audit (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (in_array(current_role(), ['group_head', 'jcr', 'owner'], true)) {     // Group Head (all schools), JCR (own district only: add WHERE s.district_id = $_SESSION['user']['district_id']) and Owner (own school, no school picking): school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('audit');
        // TODO: SELECT s.id, s.name, s.district, COUNT(a.id) AS events, DATE_FORMAT(MAX(a.created_at), '%d %b, %H:%i') AS last FROM schools s LEFT JOIN audit a ON a.school_id = s.id GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'events' => 312, 'last' => '28 Nov, 10:42'], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'events' => 140, 'last' => '28 Nov, 09:15'], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'events' => 405, 'last' => '27 Nov, 16:30']]);
    }
    $school_id = scope_school_id('audit');   // null = first school
    // TODO: SELECT user, action, module, time FROM audit WHERE school_id = ? ORDER BY created_at DESC LIMIT 200  (rows) + events, exports, approvals, active users (stats)
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Events logged', 'value' => 312, 'fmt' => 'num'], ['label' => 'Exports', 'value' => 37, 'fmt' => 'num'], ['label' => 'Approvals', 'value' => 56, 'fmt' => 'num'], ['label' => 'Active users', 'value' => 12, 'fmt' => 'num']], 'rows' => [['user' => 'Anita Joshi (Principal)', 'action' => 'Published results', 'module' => 'Exam Marks', 'time' => '28 Nov, 10:42'], ['user' => 'Imran Khan (Accountant)', 'action' => 'Exported fee report', 'module' => 'Fees', 'time' => '28 Nov, 09:15'], ['user' => 'Rajesh Kumar (Owner)', 'action' => 'Approved concession', 'module' => 'Fees', 'time' => '27 Nov, 16:30']]]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: user, action, module, time
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM audit WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['user' => 'Principal', 'action' => 'Published results', 'module' => 'Exam Marks', 'time' => '18 Nov, 10:42'], ['user' => 'Accountant', 'action' => 'Exported fee report', 'module' => 'Fees', 'time' => '18 Nov, 09:15'], ['user' => 'Owner', 'action' => 'Approved concession', 'module' => 'Fees', 'time' => '17 Nov, 16:30'], ['user' => 'Teacher', 'action' => 'Marked attendance', 'module' => 'Attendance', 'time' => '17 Nov, 08:05']]);
