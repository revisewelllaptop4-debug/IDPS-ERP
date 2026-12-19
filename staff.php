<?php
require __DIR__ . '/auth.php';
require_access('staff');               // 403 if this role may not open the module
$level = access_level('staff');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (($_POST['action'] ?? '') === 'update') {       // Edit drawer / popup (owner has edit rights)
        require_edit('staff');
        // TODO: validate $_POST (id, name, role, department, status) and UPDATE staff SET ... WHERE id = ? AND school_id = <the user's school>
        json_out(['ok' => true]);
    }
    require_full('staff');
    // TODO: validate $_POST (name, role, department, status) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO staff (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

$view = $_GET['view'] ?? 'school';
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true)) {     // Group Head (all schools), JCR (own district only: add WHERE s.district_id = $_SESSION['user']['district_id']) and Owner (own school, no school picking): school-wise cards, click one for that school's full details
    if ($view === 'schools') {
        require_grid('staff');
        // TODO: SELECT s.id, s.name, s.district, COUNT(st.id) AS staff, SUM(st.status = 'On leave') AS `leave` FROM schools s LEFT JOIN staff st ON st.school_id = s.id GROUP BY s.id
        // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
        json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'staff' => 91, 'leave' => 4], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'staff' => 32, 'leave' => 1], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'staff' => 98, 'leave' => 3]]);
    }
    $school_id = scope_school_id('staff');   // null = first school
    // TODO: SELECT name, role, department, phone, joined, status FROM staff WHERE school_id = ? ORDER BY name  (rows) + total, teaching, non-teaching and on-leave counts (stats). Do NOT return salary here.
    if (current_role() === 'group_head') {   // Group Head: teaching and non-teaching staff with profile details. Still NO salary or bank details.
        // TODO: SELECT id, emp_id, name, IF(role IN ('Teacher','Coordinator'), 'Teaching', 'Non-teaching') AS type, role AS designation, department, employment_type AS emp_type, phone, email, joined, status FROM staff WHERE school_id = ? ORDER BY name
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Total staff', 'value' => 91, 'fmt' => 'num'], ['label' => 'Teaching', 'value' => 74, 'fmt' => 'num'], ['label' => 'Non-teaching', 'value' => 17, 'fmt' => 'num'], ['label' => 'On leave', 'value' => 5, 'fmt' => 'num']],
            'rows' => [['id' => 1, 'emp_id' => 'EMP1001', 'name' => 'Sunita Verma', 'type' => 'Teaching', 'designation' => 'Teacher', 'department' => 'Mathematics', 'emp_type' => 'Permanent', 'phone' => '+91 98450 11223', 'email' => 'sunita.verma@idps.edu.in', 'joined' => '01 Jun 2018', 'status' => 'Active'],
                ['id' => 2, 'emp_id' => 'EMP1002', 'name' => 'Imran Khan', 'type' => 'Non-teaching', 'designation' => 'Accountant', 'department' => 'Accounts', 'emp_type' => 'Permanent', 'phone' => '+91 98450 55667', 'email' => 'imran.khan@idps.edu.in', 'joined' => '01 Aug 2020', 'status' => 'On leave']]]);
    }
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Total staff', 'value' => 91, 'fmt' => 'num'], ['label' => 'Teaching', 'value' => 72, 'fmt' => 'num'], ['label' => 'Non-teaching', 'value' => 19, 'fmt' => 'num'], ['label' => 'On leave', 'value' => 4, 'fmt' => 'num']], 'rows' => [['name' => 'Sunita Verma', 'role' => 'Teacher', 'department' => 'Mathematics', 'phone' => '+91 98450 11223', 'joined' => '01 Jun 2018', 'status' => 'Active'], ['name' => 'Pooja Menon', 'role' => 'Coordinator', 'department' => 'Primary', 'phone' => '+91 98450 33445', 'joined' => '01 Apr 2015', 'status' => 'Active'], ['name' => 'Imran Khan', 'role' => 'Accountant', 'department' => 'Accounts', 'phone' => '+91 98450 55667', 'joined' => '01 Aug 2020', 'status' => 'On leave']]]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: name, role, department, status
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM staff WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['name' => 'Sunita Verma', 'role' => 'Teacher', 'department' => 'Mathematics', 'status' => 'Active'], ['name' => 'Rajesh Kumar', 'role' => 'Teacher', 'department' => 'Science', 'status' => 'Active'], ['name' => 'Pooja Menon', 'role' => 'Coordinator', 'department' => 'Primary', 'status' => 'Active'], ['name' => 'Imran Khan', 'role' => 'Accountant', 'department' => 'Accounts', 'status' => 'On leave']]);
