<?php
// Called by every HTML page on load. Returns who is signed in, or 401 so the page sends the user to index.html.
require __DIR__ . '/auth.php';
require_login_api();
$u = current_user();
json_out(['user' => ['name' => $u['name'], 'email' => $u['email']], 'role' => $u['role'], 'csrf' => csrf_token()]);
