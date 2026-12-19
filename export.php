<?php
require __DIR__ . '/auth.php';
$module = preg_replace('/[^a-z_]/', '', $_GET['module'] ?? '');
require_access($module);
require_export($module);                          // Accountant: fees and reports only (reports: fee reports only)
audit_log('Exported ' . $module, $module);        // every export must be logged
// TODO: with ?id= (a single report from its details window) export just that report. Honour ?school_id= (same scope rules as the module endpoint) and query the same rows as api/<module>.php and stream them below.
// Group Head, Reports and Exports: ?report=students|admissions|fees|attendance|exams|staff|consolidated&format=xlsx|pdf&school_id=
// TODO: build the chosen report for that school and stream it as .xlsx (e.g. PhpSpreadsheet) or .pdf (e.g. Dompdf). Reports must stay inside the user's school scope.
$format = in_array($_GET['format'] ?? '', ['xlsx', 'pdf'], true) ? $_GET['format'] : 'csv';
$types  = ['xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'pdf' => 'application/pdf', 'csv' => 'text/csv'];
$name   = preg_replace('/[^a-z_]/', '', $_GET['report'] ?? $module);
header('Content-Type: ' . $types[$format]);
header('Content-Disposition: attachment; filename="' . $name . '-' . date('Y-m-d') . '.' . $format . '"');
echo "id,name\n";   // placeholder body: replace with the real file contents
