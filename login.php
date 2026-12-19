<?php
require __DIR__ . '/auth.php';
$in    = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = trim($in['email'] ?? '');
$pass  = $in['password'] ?? '';
if ($email === '' || $pass === '') json_out(['ok' => false, 'error' => 'Enter your email and password.'], 422);

if (DEMO_MODE) {   // TODO: remove this block in production. Each role has its own sample login in $DEMO_LOGINS (config.php).
    $u = $DEMO_LOGINS[strtolower($email)] ?? null;
    if (!$u || !hash_equals($u['password'], (string)$pass)) json_out(['ok' => false, 'error' => 'Incorrect email or password.'], 401);
    session_regenerate_id(true);
    $_SESSION['user'] = ['id' => 1, 'name' => $u['name'], 'email' => strtolower($email), 'role' => $u['role'], 'school_id' => 1, 'district_id' => 1];
    json_out(['ok' => true]);
}

// TODO: real login against your users table
// $st = db()->prepare('SELECT id, name, email, password_hash, role, school_id, district_id FROM users WHERE email = ? AND active = 1');
// $st->execute([$email]); $u = $st->fetch();
// if (!$u || !password_verify($pass, $u['password_hash'])) json_out(['ok' => false, 'error' => 'Incorrect email or password.'], 401);
// session_regenerate_id(true);
// $_SESSION['user'] = ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'school_id' => $u['school_id'], 'district_id' => $u['district_id']];
// json_out(['ok' => true]);
json_out(['ok' => false, 'error' => 'Login is not connected to the database yet.'], 501);
