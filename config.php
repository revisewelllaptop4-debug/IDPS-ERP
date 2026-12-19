<?php
/* ===== CONFIG: edit these for your server ===== */
define('SCHOOL_NAME',   'International Delhi Public School');
define('ACADEMIC_YEAR', '2026-27');
define('DEMO_MODE',     true);   // TODO: set to false in production. Demo mode accepts only the sample logins in $DEMO_LOGINS below (one per role).

define('DB_HOST', 'localhost');  // TODO: your MySQL details
define('DB_NAME', 'idps_erp');
define('DB_USER', 'root');
define('DB_PASS', '');

$ROLES = ['group_head' => 'Group Head', 'jcr' => 'Zone Head', 'owner' => 'School Owner', 'principal' => 'Principal', 'accountant' => 'Accountant', 'teacher' => 'Teacher'];

/* Sample logins, one for each role (only used while DEMO_MODE is true). Mirrors LOGINS in config.js. Remove before going live. */
$DEMO_LOGINS = [
    'group.head@idps.edu.in' => ['password' => 'Group@123',      'role' => 'group_head', 'name' => 'Group Head'],
    'zone.head@idps.edu.in'  => ['password' => 'Zone@123',       'role' => 'jcr',        'name' => 'Zone Head'],
    'owner@idps.edu.in'      => ['password' => 'Owner@123',      'role' => 'owner',      'name' => 'School Owner'],
    'principal@idps.edu.in'  => ['password' => 'Principal@123',  'role' => 'principal',  'name' => 'Principal'],
    'accountant@idps.edu.in' => ['password' => 'Accountant@123', 'role' => 'accountant', 'name' => 'Accountant'],
    'teacher@idps.edu.in'    => ['password' => 'Teacher@123',    'role' => 'teacher',    'name' => 'Teacher'],
];

/* Access matrix (server-side copy of config.js). Format 'level|note': f full, v view only, l limited, n none.
   Group Head is not listed: it always gets full access. Keep this in sync with config.js. */
$ACCESS = [
    'dashboard' => ['jcr' => 'f|All assigned regional schools', 'owner' => 'f|Own school overview', 'principal' => 'f|Own school overview', 'accountant' => 'l|Financial overview', 'teacher' => 'l|Assigned classes overview'],
    'students' => ['jcr' => 'f|View all assigned schools', 'owner' => 'f|View and edit student details', 'principal' => 'v|View student records', 'accountant' => 'v|View student fee details', 'teacher' => 'l|Assigned classes only'],
    'admissions' => ['jcr' => 'f|View assigned schools', 'owner' => 'f|Add and edit admissions', 'principal' => 'v|View admission records', 'accountant' => 'n|', 'teacher' => 'n|'],
    'fees' => ['jcr' => 'f|View assigned school fee details', 'owner' => 'f|Manage fee structure and collection', 'principal' => 'v|View fee records', 'accountant' => 'f|Collect fees and generate receipts', 'teacher' => 'n|'],
    'attendance' => ['jcr' => 'f|View attendance across assigned schools', 'owner' => 'v|View attendance', 'principal' => 'v|View attendance', 'accountant' => 'n|', 'teacher' => 'l|Mark attendance for assigned classes'],
    'exams' => ['jcr' => 'f|View examination records', 'owner' => 'v|View examination marks', 'principal' => 'f|Review, edit and approve marks', 'accountant' => 'n|', 'teacher' => 'l|Enter marks for assigned subjects'],
    'promotion' => ['jcr' => 'v|View promotion records', 'owner' => 'v|View promotion records', 'principal' => 'f|Promote and detain students', 'accountant' => 'v|View-only promotion records', 'teacher' => 'n|'],
    'staff' => ['jcr' => 'f|View staff records', 'owner' => 'f|Manage staff records and salary information', 'principal' => 'v|View staff records only; no salary or bank details', 'accountant' => 'n|', 'teacher' => 'l|Own profile only'],
    'salary' => ['jcr' => 'v|View salary processing summary', 'owner' => 'f|Authorise salary requests; manage salary records', 'principal' => 'n|', 'accountant' => 'l|Process salary only after owner authorisation', 'teacher' => 'l|Own salary and bank details'],
    'reports' => ['jcr' => 'f|Reports for assigned region', 'owner' => 'f|Reports for own school', 'principal' => 'f|Academic reports', 'accountant' => 'f|Financial reports', 'teacher' => 'l|Own assigned-class reports'],
    'audit' => ['jcr' => 'v|View district', 'owner' => 'v|View school', 'principal' => 'n|', 'accountant' => 'n|', 'teacher' => 'n|'],
    'users' => ['jcr' => 'n|', 'owner' => 'f|Manage own school users', 'principal' => 'n|', 'accountant' => 'n|', 'teacher' => 'n|'],
    'settings' => ['jcr' => 'n|', 'owner' => 'f|Full access', 'principal' => 'n|', 'accountant' => 'n|', 'teacher' => 'n|'],
];

/* Edit and approve rights (server-side copy of IDPS.EDIT / IDPS.APPROVE in config.js).
   Owner: edit rights on school data (student personal details, admissions, staff records, salary and bank, users); approves fee concessions and the final promotion list. */
$EDIT    = ['owner' => ['students', 'admissions', 'staff', 'salary', 'users'], 'principal' => ['exams']];
$APPROVE = [];

/* School drill-down rules (server-side copy of IDPS.DRILL in config.js).
   grid = roles that may list schools, open = roles that may open another school. Everyone else is limited to $_SESSION['user']['school_id']. */
$DRILL = [
    'students'   => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr']],
    'admissions' => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr']],
    'fees'       => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr']],
    'attendance' => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr']],
    // Group Head and JCR (JCR: own district only; salary stays Group Head only): school-wise cards that open a school's full details. 'only' = every other role keeps its normal list.
    'exams'      => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr'], 'only' => true],
    'promotion'  => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr'], 'only' => true],
    'staff'      => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr'], 'only' => true],
    'salary'     => ['grid' => ['group_head'], 'open' => ['group_head'], 'only' => true],
    'reports'    => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr'], 'only' => true],
    'audit'      => ['grid' => ['group_head', 'jcr'], 'open' => ['group_head', 'jcr'], 'only' => true],
];
$EXPORT_ONLY = ['accountant' => ['fees', 'reports']];   // roles listed here may export only these modules (mirrors EXPORT_ONLY in config.js)
$PROFILE_ROLES = ['group_head', 'jcr'];   // roles that may open a school profile from the dashboard ranking

function db() {   // PDO connection, created on first use
    static $pdo;
    if (!$pdo) {
        $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    }
    return $pdo;
}
