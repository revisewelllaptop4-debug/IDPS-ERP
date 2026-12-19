<?php
require_once __DIR__ . '/config.php';
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);

function e($s)            { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }   // use in every template echo
function is_logged_in()   { return !empty($_SESSION['user']); }
function current_user()   { return $_SESSION['user'] ?? null; }
function json_out($data, $code = 200) { http_response_code($code); header('Content-Type: application/json'); echo json_encode($data); exit; }

function require_login_page() { if (!is_logged_in()) { header('Location: index.php'); exit; } }
function require_login_api()  { if (!is_logged_in()) json_out(['error' => 'Not signed in'], 401); }

function csrf_token()  { if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16)); return $_SESSION['csrf']; }
function verify_csrf() { if (!hash_equals($_SESSION['csrf'] ?? '', $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) json_out(['error' => 'Bad CSRF token'], 419); }

/* Access: returns f (full), v (view only), l (limited) or n (none) for the signed-in role. Group Head is always f. */
function access_level($module) {
    global $ACCESS;
    $role = $_SESSION['user']['role'] ?? '';
    if ($role === 'group_head') return 'f';
    return substr($ACCESS[$module][$role] ?? 'n', 0, 1);
}
function require_access($module) { require_login_api(); if (access_level($module) === 'n') json_out(['error' => 'Forbidden'], 403); }
function require_full($module)   { if (access_level($module) !== 'f') json_out(['error' => 'Read-only for your role'], 403); }

/* Edit rights (update existing records) and approvals, see $EDIT / $APPROVE in config.php. Group Head keeps full access. */
function can_edit($module)    { global $EDIT;    return current_role() === 'group_head' || in_array($module, $EDIT[current_role()] ?? [], true); }
function can_approve($module) { global $APPROVE; return current_role() === 'group_head' || in_array($module, $APPROVE[current_role()] ?? [], true); }
function require_edit($module)    { if (!can_edit($module))    json_out(['error' => 'You cannot edit this data'], 403); }
function require_approve($module) { if (!can_approve($module)) json_out(['error' => 'You cannot approve this'], 403); }

/* Some roles may export only some modules (Accountant: fee data only). Every export is also written to the audit log. */
function require_export($module) {
    global $EXPORT_ONLY;
    $allowed = $EXPORT_ONLY[current_role()] ?? null;
    if ($allowed !== null && !in_array($module, $allowed, true)) json_out(['error' => 'Forbidden'], 403);
}
function audit_log($action, $module) {
    // TODO: INSERT INTO audit (school_id, user_id, action, module, created_at) VALUES (?, ?, ?, ?, NOW())  using $_SESSION['user']
}

function initial($name) { $c = function_exists('mb_substr') ? mb_substr($name, 0, 1) : substr($name, 0, 1); return strtoupper($c); }   // avatar letter

/* ----- school scope helpers (used by the drill-down endpoints) ----- */
function current_role() { return $_SESSION['user']['role'] ?? ''; }

/* The "all schools" grid: only roles listed in $DRILL[module]['grid'] may call it. */
function require_grid($module) {
    global $DRILL;
    if (!in_array(current_role(), $DRILL[$module]['grid'] ?? [], true)) json_out(['error' => 'Forbidden'], 403);
}

/* Which school should this request read? Returns a school id, or null meaning "the first/all schools" for Group Head.
   - Group Head, and roles in $DRILL[module]['open'], may ask for any school with ?school_id=
   - JCR: TODO also check that the school belongs to their district before returning it
   - Everyone else always gets their own school, and asking for another one is a 403. */
function scope_school_id($module) {
    global $DRILL;
    $u = current_user(); $req = (int)($_GET['school_id'] ?? 0);
    if (in_array($u['role'], $DRILL[$module]['open'] ?? [], true)) return $req ?: null;
    if ($req && $req !== (int)$u['school_id']) json_out(['error' => 'Forbidden'], 403);
    return (int)$u['school_id'];
}

/* School profile (dashboard ranking click) */
function require_profile() {
    global $PROFILE_ROLES;
    if (!in_array(current_role(), $PROFILE_ROLES, true)) json_out(['error' => 'Forbidden'], 403);
}
