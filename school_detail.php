<?php
// Dashboard: click a school in the ranking to see its profile. Group Head (any school) and JCR (own district only).
require __DIR__ . '/auth.php';
require_access('dashboard'); require_profile();
$school_id = (int)($_GET['school_id'] ?? 0);
// TODO: JCR: confirm the school belongs to $_SESSION['user']['district_id'], otherwise json_out(['error' => 'Forbidden'], 403)
// TODO: one row from schools (name, district, principal, phone, address) plus totals: students, staff, fees collected,
//       fees pending, average attendance, pass rate, admissions this year, and its rank by score across the network.
json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'principal' => 'Rajesh Kumar', 'phone' => '+91 80101 51001', 'address' => 'North campus, Bengaluru'], 'stats' => [['label' => 'Students', 'value' => 1543, 'fmt' => 'num'], ['label' => 'Staff', 'value' => 91, 'fmt' => 'num'], ['label' => 'Fees collected', 'value' => 42642823, 'fmt' => 'inr'], ['label' => 'Fees pending', 'value' => 8982871, 'fmt' => 'inr'], ['label' => 'Average attendance', 'value' => 95.2, 'fmt' => 'pct'], ['label' => 'Pass rate', 'value' => 86.9, 'fmt' => 'pct'], ['label' => 'Admissions this year', 'value' => 129, 'fmt' => 'num'], ['label' => 'Network rank', 'value' => 113, 'fmt' => 'num']]]);
