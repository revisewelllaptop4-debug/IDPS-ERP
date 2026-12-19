<?php
require __DIR__ . '/auth.php';
require_access('users');               // 403 if this role may not open the module
$level = access_level('users');        // f full, v view only, l limited: use it to shape the query

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (($_POST['action'] ?? '') === 'update') {       // Edit drawer / popup (owner has edit rights)
        require_edit('users');
        // TODO: validate $_POST (id, name, role, school, status) and UPDATE users SET ... WHERE id = ? AND school_id = <the user's school>. Owner may only manage users of their own school.
        json_out(['ok' => true]);
    }
    require_full('users');
    // TODO: validate $_POST (name, role, school, status) and INSERT, e.g.
    // $st = db()->prepare('INSERT INTO users (school_id, ...) VALUES (?, ...)'); $st->execute([...]);
    json_out(['ok' => true]);
}

// TODO: replace the sample rows with a PDO query. Each row needs the keys: name, role, school, status
// Scope by role: school_id = $_SESSION['user']['school_id'] (owner, principal, accountant, teacher),
// district_id = $_SESSION['user']['district_id'] (jcr), no filter for group_head.
// $st = db()->prepare('SELECT ... FROM users WHERE school_id = ?'); $st->execute([$_SESSION['user']['school_id']]);
// json_out($st->fetchAll());
json_out([['name' => 'Anita Joshi', 'role' => 'Principal', 'school' => 'IDPS Campus A', 'status' => 'Active'], ['name' => 'Imran Khan', 'role' => 'Accountant', 'school' => 'IDPS Campus A', 'status' => 'Active'], ['name' => 'Sunita Verma', 'role' => 'Teacher', 'school' => 'IDPS Campus A', 'status' => 'Active'], ['name' => 'Ravi Shetty', 'role' => 'Teacher', 'school' => 'IDPS Campus A', 'status' => 'Inactive']]);
