<?php
require __DIR__ . '/auth.php';
require_access('fees');                // 403 if this role may not open the module
$level = access_level('fees');         // f full, v view only, l limited

if ($_SERVER['REQUEST_METHOD'] === 'POST') {      // "Add new" drawer
    verify_csrf();
    if (($_POST['action'] ?? '') === 'approve_concession') {   // owner approves a concession request
        require_approve('fees');
        // TODO: UPDATE concessions SET status = 'Approved', approved_by = ?, approved_at = NOW() WHERE id = ? AND school_id = <the user's school>; write to the audit log
        json_out(['ok' => true]);
    }
    require_full('fees');
    if (current_role() === 'accountant') {   // Accountant: collect a payment and issue a receipt
        if (($_POST['action'] ?? '') !== 'collect') json_out(['error' => 'Unknown action'], 400);
        $student_id = (int)($_POST['student_id'] ?? 0); $amount = (float)($_POST['amount'] ?? 0);
        $mode = $_POST['mode'] ?? ''; $d = is_array($_POST['details'] ?? null) ? array_map('trim', $_POST['details']) : [];
        if (!$student_id || $amount <= 0 || !in_array($mode, ['Cash', 'UPI', 'Card', 'Cheque'], true)) json_out(['error' => 'Enter a valid student, amount and payment mode'], 422);
        // Payment details by mode (validate on the server too). NEVER accept or store a full card number or CVV: only the last 4 digits.
        $bad = false;
        if ($mode === 'UPI')    $bad = !preg_match('/^[\w.\-]{2,}@[a-zA-Z]{2,}$/', $d['upi_id'] ?? '') || !preg_match('/^\d{12}$/', $d['utr'] ?? '');            // payer UPI ID + 12-digit UTR (upi_app optional)
        if ($mode === 'Card')   $bad = empty($d['holder']) || !in_array($d['card_type'] ?? '', ['Debit', 'Credit'], true) || !in_array($d['network'] ?? '', ['Visa', 'Mastercard', 'RuPay', 'Amex'], true) || !preg_match('/^\d{4}$/', $d['last4'] ?? '') || !preg_match('/^[A-Za-z0-9]{6}$/', $d['auth_code'] ?? '');
        if ($mode === 'Cheque') $bad = !preg_match('/^\d{6}$/', $d['cheque_no'] ?? '') || empty($d['cheque_date']) || empty($d['bank']) || empty($d['branch']) || empty($d['holder']);   // receipt status starts as 'Pending clearance'
        if ($bad) json_out(['error' => 'Check the ' . $mode . ' payment details'], 422);
        $ref = $mode === 'UPI' ? 'UTR ' . $d['utr'] : ($mode === 'Card' ? $d['network'] . ' ****' . $d['last4'] : ($mode === 'Cheque' ? 'Chq ' . $d['cheque_no'] : ''));
        // TODO: also save $d (JSON column fee_receipts.details) so the receipt can print it; for Cheque set details.status = 'Pending clearance' and update it when the bank clears the cheque.
        // TODO, inside one DB transaction: load the student's fee_ledger row WHERE school_id = the accountant's school (404 if not theirs),
        //       reject if $amount > billed - paid (422), UPDATE fee_ledger SET paid = paid + ?, INSERT INTO fee_receipts (receipt_no, school_id, student_id, amount, mode, ref, collected_by, paid_on).
        audit_log('Collected fee', 'Fees');
        json_out(['ok' => true, 'receipt' => ['receipt_no' => 'RCP-24101', 'student_id' => $student_id, 'student' => 'Aarav Rao', 'class' => 'Class 8-A', 'amount' => $amount, 'mode' => $mode, 'ref' => $ref, 'details' => $d, 'date' => date('d M Y'), 'balance' => 0, 'collected_by' => current_user()['name'], 'school' => 'IDPS Bengaluru North']]);   // TODO: build from the rows above
    }
    // TODO: validate $_POST (student, class, amount_due, status) and INSERT into fees, scoped to the user's school
    json_out(['ok' => true]);
}

if (($_GET['view'] ?? '') === 'concessions') {      // popup: concession requests waiting for the owner
    require_approve('fees');
    // TODO: SELECT id, student, class, reason, amount, status FROM concessions WHERE school_id = <the user's school> ORDER BY status = 'Pending' DESC, id DESC
    json_out(['rows' => [['id' => 1, 'student' => 'Aarav Rao', 'class' => 'Class 6', 'reason' => 'Sibling discount', 'amount' => 6000, 'status' => 'Pending'], ['id' => 2, 'student' => 'Diya Patel', 'class' => 'Class 9', 'reason' => 'Merit scholarship', 'amount' => 12000, 'status' => 'Pending']]]);
}

$view = $_GET['view'] ?? 'school';
if ($view === 'receipts') {            // Accountant: recent receipts of their own school
    if (current_role() !== 'accountant') json_out(['error' => 'Forbidden'], 403);
    // TODO: SELECT receipt_no, student_id, student, class, amount, mode, ref, DATE_FORMAT(paid_on, '%d %b %Y') AS date, balance, collected_by, school FROM fee_receipts WHERE school_id = ? ORDER BY paid_on DESC, id DESC LIMIT 50
    json_out([['receipt_no' => 'RCP-24100', 'student_id' => 10807, 'student' => 'Aarav Rao', 'class' => 'Class 8-A', 'amount' => 9016, 'mode' => 'UPI', 'ref' => '', 'date' => '30 Nov 2026', 'balance' => 0, 'collected_by' => 'Accounts', 'school' => 'IDPS Bengaluru North'], ['receipt_no' => 'RCP-24099', 'student_id' => 10834, 'student' => 'Diya Patel', 'class' => 'Class 5-B', 'amount' => 15388, 'mode' => 'Cash', 'ref' => '', 'date' => '30 Nov 2026', 'balance' => 0, 'collected_by' => 'Accounts', 'school' => 'IDPS Bengaluru North']]);
}


if ($view === 'schools') {             // school grid (Group Head: all schools, JCR: own district)
    require_grid('fees');
    // TODO: SELECT s.id, s.name, s.district, SUM(f.paid) AS collected, SUM(f.billed - f.paid) AS pending, ROUND(100 * SUM(f.paid) / SUM(f.billed), 1) AS pct FROM schools s JOIN fee_ledger f ON f.school_id = s.id GROUP BY s.id
    //       JCR: add  WHERE s.district_id = $_SESSION['user']['district_id']
    // Row keys the screen reads: id, name, district + the numbers shown on each card (see the sample below).
    json_out([['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru', 'collected' => 42642823, 'pending' => 8982871, 'pct' => 82.6], ['id' => 2, 'name' => 'IDPS Hyderabad North', 'district' => 'Hyderabad', 'collected' => 16699824, 'pending' => 1876176, 'pct' => 89.9], ['id' => 3, 'name' => 'IDPS Pune North', 'district' => 'Pune', 'collected' => 41678442, 'pending' => 11012382, 'pct' => 79.1], ['id' => 4, 'name' => 'IDPS Mumbai North', 'district' => 'Mumbai', 'collected' => 54543473, 'pending' => 7863247, 'pct' => 87.4], ['id' => 5, 'name' => 'IDPS Chennai North', 'district' => 'Chennai', 'collected' => 48660554, 'pending' => 3382819, 'pct' => 93.5], ['id' => 6, 'name' => 'IDPS Kolkata North', 'district' => 'Kolkata', 'collected' => 14932461, 'pending' => 3709812, 'pct' => 80.1]]);
}

// Detail for ONE school: summary tiles + class-wise rows
if (in_array(current_role(), ['group_head', 'jcr', 'owner', 'principal'], true) && ($view === 'classes' || isset($_GET['class'])) ){   // Group Head, JCR (only schools of own district) and Owner (own school): class containers, then each student of one class
    $school_id = scope_school_id('fees');
    if (isset($_GET['class'])) {
        $class = (int)$_GET['class'];
        // TODO: SELECT name, section, roll_no, billed, paid AS paid_amount, billed - paid AS due, IF(billed - paid = 0, 'Paid', 'Not paid') AS status FROM fee_ledger JOIN students USING (student_id) WHERE school_id = ? AND class = ? ORDER BY section, roll_no
        if (current_role() === 'group_head') {   // Group Head: total collection, paid / pending, plus the fee structure and instalments of the class
            // TODO: structure = the class's fee components and instalments from fee_structure (items add up to total)
            json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Total collection', 'value' => 1911000, 'fmt' => 'inr'], ['label' => 'Pending', 'value' => 487500, 'fmt' => 'inr'], ['label' => 'Students paid', 'value' => 98, 'fmt' => 'num'], ['label' => 'Students not paid', 'value' => 25, 'fmt' => 'num']],
                'structure' => ['total' => 19500, 'items' => [['item' => 'Tuition fee', 'amount' => 11700], ['item' => 'Development fee', 'amount' => 2950], ['item' => 'Lab and activity fee', 'amount' => 1950], ['item' => 'Library and sports fee', 'amount' => 950], ['item' => 'Examination fee', 'amount' => 1950]],
                    'instalments' => [['name' => 'Term 1', 'due' => '15 Apr 2026', 'amount' => 6500], ['name' => 'Term 2', 'due' => '15 Aug 2026', 'amount' => 6500], ['name' => 'Term 3', 'due' => '15 Dec 2026', 'amount' => 6500]]],
                'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'billed' => 19500, 'paid_amount' => 19500, 'due' => 0, 'status' => 'Paid'], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'billed' => 19500, 'paid_amount' => 0, 'due' => 19500, 'status' => 'Not paid']]]);
        }
        json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 1', 'stats' => [['label' => 'Students', 'value' => 123, 'fmt' => 'num'], ['label' => 'Paid', 'value' => 98, 'fmt' => 'num'], ['label' => 'Not paid', 'value' => 25, 'fmt' => 'num'], ['label' => 'Amount due', 'value' => 487500, 'fmt' => 'inr']], 'rows' => [['name' => 'Aarav Rao', 'section' => 'A', 'roll_no' => 1, 'billed' => 19500, 'paid_amount' => 19500, 'due' => 0, 'status' => 'Paid'], ['name' => 'Diya Patel', 'section' => 'A', 'roll_no' => 2, 'billed' => 19500, 'paid_amount' => 0, 'due' => 19500, 'status' => 'Not paid']]]);
    }
    // TODO: SELECT class, COUNT(DISTINCT student_id) AS students, SUM(paid) AS collected, SUM(billed - paid) AS pending, ROUND(100 * SUM(paid) / SUM(billed), 1) AS pct FROM fee_ledger WHERE school_id = ? GROUP BY class. Row keys: c, name, sub ('123 students'), collected, pending, pct
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Collected', 'value' => 36012392, 'fmt' => 'inr'], ['label' => 'Pending', 'value' => 7666108, 'fmt' => 'inr'], ['label' => 'Collection rate', 'value' => 82.4, 'fmt' => 'pct']], 'classes' => [['c' => 1, 'name' => 'Class 1', 'sub' => '123 students', 'collected' => 1818063, 'pending' => 580437, 'pct' => 75.8], ['c' => 2, 'name' => 'Class 2', 'sub' => '111 students', 'collected' => 1790208, 'pending' => 540792, 'pct' => 76.8]]]);
}
$school_id = scope_school_id('fees');  // enforces who may open which school (null = Group Head's first school)
if (current_role() === 'accountant' && $view === 'class') {   // Accountant: one class, each student's fee status (names open students.php?view=detail)
    $class = (int)($_GET['class'] ?? 0);
    // TODO: SELECT s.id, s.name, s.section, s.parent_contact, f.billed, f.paid AS paid_amount, f.billed - f.paid AS due, IF(f.billed = f.paid, 'Paid', IF(f.paid > 0, 'Partial', 'Overdue')) AS fee_status FROM students s JOIN fee_ledger f USING (student_id) WHERE s.school_id = ? AND s.class = ? ORDER BY s.section, s.name
    json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'class' => 'Class 8', 'c' => 8, 'stats' => [['label' => 'Students', 'value' => 24, 'fmt' => 'num'], ['label' => 'Fully paid', 'value' => 21, 'fmt' => 'num'], ['label' => 'With dues', 'value' => 3, 'fmt' => 'num'], ['label' => 'Amount due', 'value' => 34321, 'fmt' => 'inr']],
        'rows' => [['id' => 10807, 'name' => 'Aarav Rao', 'section' => 'A', 'parent_contact' => '+91 98504 39810', 'billed' => 30000, 'paid_amount' => 20984, 'due' => 9016, 'fee_status' => 'Partial']]]);
}
// Class rows for the Accountant also need 'c' (the class number) so a row can open ?view=class&class=N
// TODO: SELECT class, COUNT(DISTINCT student_id) AS students, SUM(paid) AS collected, SUM(billed - paid) AS pending, ROUND(100 * SUM(paid) / SUM(billed), 1) AS pct FROM fee_ledger WHERE school_id = ? GROUP BY class
json_out(['school' => ['id' => 1, 'name' => 'IDPS Bengaluru North', 'district' => 'Bengaluru'], 'stats' => [['label' => 'Collected', 'value' => 36012392, 'fmt' => 'inr'], ['label' => 'Pending', 'value' => 7666108, 'fmt' => 'inr'], ['label' => 'Collection rate', 'value' => 82.4, 'fmt' => 'pct']], 'rows' => [['c' => 1, 'class' => 'Class 1', 'students' => 123, 'collected' => 1818063, 'pending' => 580437, 'pct' => 75.8], ['c' => 2, 'class' => 'Class 2', 'students' => 111, 'collected' => 1790208, 'pending' => 540792, 'pct' => 76.8], ['c' => 3, 'class' => 'Class 3', 'students' => 133, 'collected' => 2573550, 'pending' => 418950, 'pct' => 86], ['c' => 4, 'class' => 'Class 4', 'students' => 117, 'collected' => 2226744, 'pending' => 581256, 'pct' => 79.3], ['c' => 5, 'class' => 'Class 5', 'students' => 119, 'collected' => 2718912, 'pending' => 315588, 'pct' => 89.6], ['c' => 6, 'class' => 'Class 6', 'students' => 146, 'collected' => 3496554, 'pending' => 445446, 'pct' => 88.7], ['c' => 7, 'class' => 'Class 7', 'students' => 135, 'collected' => 2966423, 'pending' => 881077, 'pct' => 77.1], ['c' => 8, 'class' => 'Class 8', 'students' => 153, 'collected' => 3993300, 'pending' => 596700, 'pct' => 87], ['c' => 9, 'class' => 'Class 9', 'students' => 142, 'collected' => 3954132, 'pending' => 518868, 'pct' => 88.4], ['c' => 10, 'class' => 'Class 10', 'students' => 130, 'collected' => 3354780, 'pending' => 935220, 'pct' => 78.2], ['c' => 11, 'class' => 'Class 11', 'students' => 115, 'collected' => 3221610, 'pending' => 745890, 'pct' => 81.2], ['c' => 12, 'class' => 'Class 12', 'students' => 139, 'collected' => 3898116, 'pending' => 1105884, 'pct' => 77.9]]]);
