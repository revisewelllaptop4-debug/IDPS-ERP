<?php
require __DIR__ . '/auth.php';
require_access('settings');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Save changes"
    verify_csrf(); require_full('settings');
    // TODO: validate $_POST (school_name, principal_name, phone, address, affiliation_no, academic_year) and UPDATE
    // $st = db()->prepare('UPDATE schools SET name = ?, principal = ?, phone = ?, address = ?, affiliation_no = ? WHERE id = ?');
    json_out(['ok' => true]);
}

// TODO: SELECT from your schools table where id = $_SESSION['user']['school_id']
json_out(['school_name' => SCHOOL_NAME, 'principal_name' => '', 'phone' => '', 'address' => '', 'affiliation_no' => '', 'academic_year' => ACADEMIC_YEAR]);
