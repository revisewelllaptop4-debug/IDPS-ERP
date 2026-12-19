<?php
require __DIR__ . '/auth.php';
require_access('dashboard');
$role = current_user()['role'];

// TODO: replace the sample numbers with real totals from the database, scoped by role:
// group_head = all 160 schools, jcr = own district, owner/principal/accountant = own school, teacher = own classes.
$f = ['group_head' => 1, 'jcr' => .12, 'owner' => .0065, 'principal' => .0065, 'accountant' => .0065, 'teacher' => .0015][$role] ?? 1;
$all = [   // label, icon, roles that may see it, value, format (num | inr | pct)
    ['Schools',            'school',         ['group_head', 'jcr'], $role === 'jcr' ? 19 : 160, 'num'],
    ['Students',           'users',          ['group_head', 'jcr', 'owner', 'principal', 'teacher'], (int)round(96420 * $f), 'num'],
    ['Staff',              'briefcase',      ['group_head'], 11849, 'num'],   // TODO: COUNT of staff across all schools
    ['Fees collected',     'indian-rupee',   ['group_head', 'jcr', 'owner', 'principal', 'accountant'], (int)round(412600000 * $f), 'inr'],
    ['Fees pending',       'hourglass',      ['group_head', 'jcr', 'owner', 'principal', 'accountant'], (int)round(98400000 * $f), 'inr'],
    ['Discount given',     'percent',        ['accountant'], (int)round(8200000 * $f), 'inr'],   // TODO: SUM of concessions for the school's fee ledger
    ['Average attendance', 'calendar-check', ['group_head', 'jcr', 'owner', 'principal', 'teacher'], 93.4, 'pct'],
    ['Exam average',       'clipboard-list', ['group_head'], 92.6, 'pct'],     // TODO: examination performance summary across all schools
    ['Pass rate',          'badge-check',    ['group_head'], 92.4, 'pct'],
    ['Admissions',         'user-plus',      ['group_head'], 16071, 'num'],    // TODO: admission statistics across all schools
];
$stats = [];
foreach ($all as $s) if (in_array($role, $s[2])) $stats[] = ['label' => $s[0], 'icon' => $s[1], 'value' => $s[3], 'fmt' => $s[4]];

$receipts = [['receipt_no' => 'RCP-24100', 'student' => 'Aarav Rao', 'class' => 'Class 8-A', 'amount' => 9016, 'date' => '30 Nov 2026'], ['receipt_no' => 'RCP-24099', 'student' => 'Diya Patel', 'class' => 'Class 5-B', 'amount' => 15388, 'date' => '30 Nov 2026'], ['receipt_no' => 'RCP-24098', 'student' => 'Kabir Gowda', 'class' => 'Class 10-C', 'amount' => 9917, 'date' => '29 Nov 2026']];   // TODO: last 8 receipts of the accountant's own school
$titles = ['group_head' => 'School rankings across the network', 'jcr' => 'Schools in your district', 'teacher' => 'My classes', 'accountant' => 'Recent fee receipts'];
if (in_array($role, ['owner', 'principal'], true) && isset($_GET['class'])) {     // Owner: click a class in Class overview for all of its details
    $class = (int)$_GET['class'];
    // TODO: for the owner's school and this class: student count, attendance (today and term), fees (collected, pending, students not paid), exam average / pass rate / highest total, promotion counts, and the sections with their class teachers.
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class ' . $class,
        'tiles' => [['label' => 'Students', 'value' => 142, 'fmt' => 'num'], ['label' => 'Attendance', 'value' => 95.1, 'fmt' => 'pct'], ['label' => 'Fee collection', 'value' => 82.4, 'fmt' => 'pct'], ['label' => 'Exam average', 'value' => 88.6, 'fmt' => 'pct']],
        'groups' => [['title' => 'Attendance', 'items' => [['label' => 'Present today', 'value' => 135, 'fmt' => 'num'], ['label' => 'Absent today', 'value' => 7, 'fmt' => 'num'], ['label' => 'Term average', 'value' => 95.1, 'fmt' => 'pct']]],
            ['title' => 'Fees', 'items' => [['label' => 'Collected', 'value' => 2418063, 'fmt' => 'inr'], ['label' => 'Pending', 'value' => 516437, 'fmt' => 'inr'], ['label' => 'Students not paid', 'value' => 25, 'fmt' => 'num']]],
            ['title' => 'Exams', 'items' => [['label' => 'Class average', 'value' => 88.6, 'fmt' => 'pct'], ['label' => 'Pass rate', 'value' => 96.5, 'fmt' => 'pct'], ['label' => 'Highest total (of 500)', 'value' => 489, 'fmt' => 'num']]],
            ['title' => 'Promotion', 'items' => [['label' => 'Promoted', 'value' => 133, 'fmt' => 'num'], ['label' => 'Detained', 'value' => 4, 'fmt' => 'num'], ['label' => 'Pending', 'value' => 5, 'fmt' => 'num']]]],
        'sections' => [['section' => 'A', 'students' => 48, 'teacher' => 'Sunita Verma'], ['section' => 'B', 'students' => 47, 'teacher' => 'Pooja Menon'], ['section' => 'C', 'students' => 47, 'teacher' => 'Anita Joshi']]]);
}

json_out([
    'stats'     => $stats,
    'trend'     => $role === 'accountant' ? null : [['Mon', 92], ['Tue', 94], ['Wed', 93], ['Thu', 95], ['Fri', 91], ['Sat', 89]],
    'fees'      => $role === 'teacher' ? null : [['Collected', 81], ['Pending', 19], ['Concessions', 6]],
    'listTitle' => $titles[$role] ?? 'Class overview',
    // Group Head and JCR: one row per school (the id makes the row clickable). Owner: one row per class with id = class number (clickable). Other roles: class rows without an id.
    'list'      => $role === 'accountant' ? $receipts : (in_array($role, ['owner', 'principal'], true) ? [['id' => 1, 'rank' => 1, 'name' => 'Class 1', 'score' => '96.2%', 'trend' => 'Steady'], ['id' => 2, 'rank' => 2, 'name' => 'Class 2', 'score' => '94.8%', 'trend' => 'Up']] : [['id' => 58, 'rank' => 1, 'name' => 'IDPS Dehradun East', 'score' => '97.4%', 'trend' => 'Steady'], ['id' => 95, 'rank' => 2, 'name' => 'IDPS Vizag Central', 'score' => '97.3%', 'trend' => 'Up'], ['id' => 128, 'rank' => 3, 'name' => 'IDPS Lucknow Heights', 'score' => '97.3%', 'trend' => 'Steady'], ['id' => 41, 'rank' => 4, 'name' => 'IDPS Bengaluru East', 'score' => '96.8%', 'trend' => 'Down'], ['id' => 137, 'rank' => 5, 'name' => 'IDPS Ranchi Heights', 'score' => '96.8%', 'trend' => 'Steady'], ['id' => 94, 'rank' => 6, 'name' => 'IDPS Mysuru Central', 'score' => '96.7%', 'trend' => 'Steady'], ['id' => 96, 'rank' => 7, 'name' => 'IDPS Patna Central', 'score' => '96.7%', 'trend' => 'Down'], ['id' => 136, 'rank' => 8, 'name' => 'IDPS Patna Heights', 'score' => '96.6%', 'trend' => 'Up'], ['id' => 97, 'rank' => 9, 'name' => 'IDPS Ranchi Central', 'score' => '96.1%', 'trend' => 'Up'], ['id' => 66, 'rank' => 10, 'name' => 'IDPS Kolkata West', 'score' => '96%', 'trend' => 'Steady']]),
]);
