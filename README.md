# IDPS ERP: HTML frontend with PHP placeholders

Plain HTML + Tailwind CSS + jQuery + Lucide icons. Desktop layout. Everything is bundled (no CDN).

## Open it now (no server needed)
Double-click `index.html`. Each role has its own login (no role dropdown):

| Role | Email | Password |
|---|---|---|
| Group Head | group.head@idps.edu.in | Group@123 |
| Zone Head | zone.head@idps.edu.in | Zone@123 |
| School Owner | owner@idps.edu.in | Owner@123 |
| Principal | principal@idps.edu.in | Principal@123 |
| Accountant | accountant@idps.edu.in | Accountant@123 |
| Teacher | teacher@idps.edu.in | Teacher@123 |

It runs on sample data because `USE_MOCK: true` in `config.js`.

## Pages
- `index.html`  Login
- `app.html`    The app (sidebar, dashboard, all modules, settings). Pages render inside `#view`

## How the PHP backend plugs in
The HTML never contains server code. It calls PHP files next to the HTML files through `api.js` and `auth.js`.
PHP spots in the HTML are marked with `<!-- PHP ... -->` comments, and in the JS with `// PHP:` comments.

| Screen action | PHP file | Notes |
|---|---|---|
| Page load (who is signed in) | `session.php` | returns `{user:{name,email}, role, csrf}` or 401 |
| Sign in | `login.php` | POST JSON `{email,password}`, returns `{ok:true}` or `{ok:false,error}` |
| Sign out | `logout.php` | |
| Every module list | `<module>.php` | GET returns an array of objects. POST saves the "Add new" form |
| Dashboard | `dashboard.php` | shape is shown in the file |
| School settings | `school.php` | GET and POST |
| Export | `export.php?module=students` | log the export, stream a CSV |

Each file has `TODO` comments where your PDO query goes. Role access is also enforced on the server
(`auth.php`: `require_access()`, `require_full()`, CSRF). The matrix lives in `config.php`
and `config.js`. Keep them in sync.


## School drill-down (Dashboard, Students, Admissions, Fee Collection, Attendance)
| Role | What they see |
|---|---|
| Group Head | All schools as cards. Click one: Students opens a "Find a student" popup (name, class, section). Admissions, Fees and Attendance open that school's details and class-wise rows. On the Dashboard, click any school in the ranking for its full profile. |
| Zone Head | The schools of their own district as summary cards (counts and totals only, no click-through). Dashboard ranking opens a school profile with totals only. |
| Owner, Principal, Accountant, Teacher | No school list. They go straight to their own school's class-wise view. Accountant sees only name, class, parent contact and dues when finding a student. Teacher sees only their own classes. |

The rules are in `DRILL` (`config.js`) and `$DRILL` (`config.php`). Keep them in sync.

| Call | File | Returns |
|---|---|---|
| `GET <module>.php?view=schools` | students, admissions, fees, attendance | array of schools: `id, name, district` + the numbers on the card |
| `GET <module>.php?school_id=ID` (id optional for single-school roles) | same | `{school:{id,name,district}, stats:[{label,value,fmt}], rows:[...]}` |
| `GET students.php?view=search&school_id=&name=&class=&section=` | students.php | array of students (max 12) |
| `GET school_detail.php?school_id=ID` | school_detail.php | `{school:{...}, stats:[...]}` for the dashboard profile |

The server enforces the scope with `require_grid()` and `scope_school_id()` in `auth.php`:
a Principal asking for another school gets 403, and a JCR cannot open a school. The JCR district check is a `TODO`.

## Group Head only: school-wise Exam Marks, Promote Students, Staff Records, Salary and Bank, Reports and Exports, Audit Log
Same pattern as Students/Admissions. Group Head sees every school as a card; clicking one opens that school's full details (summary tiles + table).
All other roles keep their normal single-school list for these modules (`only: true` in `DRILL` / `$DRILL`).

| Call | Returns |
|---|---|
| `GET <module>.php?view=schools` (exams, promotion, staff, salary, reports, audit) | array of `id, name, district` + card numbers |
| `GET <module>.php?school_id=ID` | `{school, stats:[...], rows:[...]}` |

Salary rows must only carry the masked account (`XXXX1234`), never the full number.

## Group Head only: school -> class containers -> each student (Admissions, Fee Collection, Attendance, Exam Marks, Promote Students)
Click a school to see a container for every class. Click a class to see each student (fees: paid / not paid, attendance: present / absent,
exams: marks per subject, promotion: promoted / detained / pending, admissions: each application). Other roles keep their normal class-wise table.
Page address: `#module/schoolId` (classes) and `#module/schoolId/classNumber` (students).

| Call | Returns |
|---|---|
| `GET <module>.php?school_id=ID&view=classes` | `{school, stats:[...], classes:[{c, name, sub, ...card numbers}]}` |
| `GET <module>.php?school_id=ID&class=N` | `{school, class, stats:[...], rows:[one row per student]}` |

## Group Head only: filters and exam student cards
- Filters sit beside the search bar and work together with it: Admissions (stage), Fee Collection (paid / not paid), Attendance (present / absent),
  Promote Students (promoted / detained / pending), Staff Records (role, status), Salary and Bank (status, bank). Filtering happens in the browser on the rows already loaded.
- Exam Marks, inside a class: each student is a card with the name and total marks. Click one for the full details (marks per subject, total, percentage, result, class rank).
  The class rows from `exams.php?school_id=ID&class=N` may also carry `admission_no` and `attendance` for that popup.

## Counts on filtered tables (Group Head)
Admissions, Fee Collection, Attendance, Promote Students, Staff Records and Salary and Bank show a live count under the table title
(for example `148 students`, or `140 of 148 students` once a filter or search is applied). Promote Students has two filters: Fee clearance and Promotion.

## Zone Head (role key `jcr`) gets the same views as Group Head
Everything under the Group Head sections above (school cards, class containers, student tables, exam student cards, filters, counts) also works for JCR,
limited to the JCR's own district schools. Salary and Bank stays Group Head only because JCR has no access to it in the access matrix.
Students is now clickable for JCR too (school card -> "Find a student" popup), and the dashboard school profile shows the same quick links as Group Head.
In PHP the endpoints accept `group_head` and `jcr`; for JCR add `WHERE s.district_id = $_SESSION['user']['district_id']` (see the TODO comments) and
confirm `?school_id=` belongs to that district. The dashboard summary is unchanged.

## School Owner: edit rights and approvals
Owner has edit rights on school data and approves two things. Defined in `EDIT` / `APPROVE` in `config.js` and `$EDIT` / `$APPROVE` in `config.php`.

| What | Where in the screen | Endpoint |
|---|---|---|
| Edit student personal details | Students > Find a student > pick a student > Edit details | `POST students.php` with `action=update&id=` |
| Edit admissions, staff records, salary and bank, users | pencil at the end of each row | `POST <module>.php` with `action=update&id=` (checked with `require_edit()`) |
| Approve fee concessions | Fee Collection > Approve concessions | `GET fees.php?view=concessions`, `POST action=approve_concession&id=` (`require_approve()`) |
| Approve the final promotion list | Promote Students > Approve final list | `GET promotion.php?view=final`, `POST action=approve_final` (`require_approve()`) |

User Management is now full (add and edit) for the Owner, limited to the owner's own school. Attendance, Exam Marks and Audit Log stay view-only for the Owner.

## School Owner sees the same views as Group Head and Zone Head (own school only)
The Owner has one school, so there is no school picker. Students, Admissions, Fee Collection, Attendance, Exam Marks and Promote Students open straight on a
container for each class; click a class to see each student (students list with details popup, fee paid or not, present or absent, marks per subject, promotion).
Staff Records, Salary and Bank, Reports and Exports and Audit Log open on that school's summary tiles and table. Filters and counts work the same way.
Owner extras on top: edit student details (click a student), pencil edits on admissions / staff / salary, Add new, Approve concessions (Fee Collection),
Approve final list (Promote Students). Attendance, Exam Marks and Audit Log stay view-only.

| Call (Owner, own school) | Returns |
|---|---|
| `GET <module>.php?view=classes` (students, admissions, fees, attendance, exams, promotion) | `{school, stats, classes:[...]}` |
| `GET <module>.php?class=N` | `{school, class, stats, rows:[...]}` |
| `GET <module>.php` (staff, salary, reports, audit) | `{school, stats, rows}` |

## Owner dashboard class overview and the Add student form
- Owner dashboard, **Class overview**: all 12 classes are clickable (row `id` = class number). A click opens a popup with the class's students, attendance, fees, exams, promotion and sections with class teachers, plus buttons that open the class in Students, Fee Collection, Attendance, Exam Marks or Promote Students. Endpoint: `GET dashboard.php?class=N` (owner only).
- **Add student** (Students, Add new) now asks for: name, class, section, father name and phone, mother name and phone, and a Status dropdown (Active, Inactive, Transferred, Passed out).
  The same fields are used when editing a student's details. `POST students.php` receives `name, class, section, father_name, father_phone, mother_name, mother_phone, status`.

## Owner: student and application cards
Inside a class, the Owner's Students and Admissions pages show one card per student / per application (instead of a table), with a live count, search, Export and
(Admissions) the stage filter, pencil edit and Add new. Student cards show the father's name and phone, and a status filter (Active, Inactive, Transferred, Passed out) sits beside Search. Clicking a student card opens the full details popup. Application cards show the father's name and phone; the stage (Approved, Pending, Under review, Rejected) is a dropdown in the edit and add forms. Group Head, Zone Head and other roles keep the table.

## Group Head (updated to the design document, section 2)
Group Head only. Every other role is unchanged. Group Head is view-only here (no Add new or edit buttons).

| Module | What the Group Head sees |
|---|---|
| Dashboard | Schools, students, staff, fees collected and pending, attendance, exam average, pass rate, admissions |
| Students | School card, then class (with its sections), then student cards. Click a student for the full profile |
| Admissions, Fee Collection, Attendance, Exam Marks | School card, then class, then a **Section** bar (All, A, B, C) that filters the records of that class |
| Fee Collection | Class page also shows the fee structure and instalments. Total collection, paid and pending. Each student card opens the individual fee record |
| Attendance | Present, absent and **leave** for each student, with a date picker for daily attendance and the term percentage |
| Staff Records | Teaching and non-teaching filter, designation, department, employment type. Click a staff member for the profile (no salary or bank details) |
| Reports and Exports | Pick a school, then a report (student, admission, fee, attendance, exam, staff, consolidated) and download it as **Excel or PDF** |

PHP: `export.php?module=reports&report=students&format=xlsx|pdf&school_id=` (placeholder, stream the real file there).
`attendance.php?school_id=&class=&date=YYYY-MM-DD`, `fees.php?school_id=&class=` (adds `structure`), `staff.php` and `reports.php` return the new Group Head row shapes.

## Switch to the real backend
1. Put all the files from this folder in one web folder.
2. In `config.js` set `USE_MOCK: false` (and `API_BASE` if the PHP lives in another folder).
3. In `config.php` fill in the `DB_*` details.
4. In `login.php` uncomment the users-table block. Store `id, name, email, role, school_id, district_id` in `$_SESSION['user']`.
   `role` must be one of: group_head, jcr, owner, principal, accountant, teacher.
5. Replace the sample rows in each the `*.php` files with PDO queries, scoped by role (school_id, district_id, or no filter for Group Head).
6. Before going live: set `DEMO_MODE` to false in `config.php`, `DEMO: false` in `config.js`,
   and delete `mock.js`.

## Optional: render values on the server instead
If your team prefers PHP templates, rename `app.html` to `app.php`, add `require_login_page();` at the top,
and echo the values shown in the `<!-- PHP: ... -->` comments.

## Rebuild CSS (only after changing classes)
    npm install
    npx tailwindcss -i input.css -o styles.css --minify

## Accountant role (follows the ERP Access Matrix)
| Module | Accountant gets |
|---|---|
| Dashboard | Fees collected / pending, fee-collection widget, recent receipts (click a student for the fees paid). No attendance or academic data |
| Students | **All students** of the school: name, class, parent contact, fee status, fee due. Click a student for their details and fees paid. "Find a student" opens the same details |
| Admissions | View only. Class cards, click a class for its applicants, click an applicant for the application and fee setup |
| Fee Collection | Full: class-wise totals, **Collect fee** (large window: find student, fee summary, amount, mode, reference), recent receipts. Click a student in the receipts list for the fees paid; View / Print opens the receipt |
| Attendance, Exam Marks, Staff Records, Audit Log, User Management, Settings | No access |
| Promote Students | Class cards (promoted, detained, pending, fee dues). Click a class: each student with class, section, exam %, attendance %, fee clearance and a Promote / Detain button (click again to undo). `POST promotion.php {action:'decide', student_id, decision}`. A name opens the fee details |
| Salary and Bank | Payroll list. Click a row for the full details: earnings, deductions, net pay, bank name and masked account (last 4 digits only), staff details. **Process** works only on rows the owner has authorised (row button or inside the details window) |
| Reports and Exports | Fee reports only. Click a row for the report details, key figures and class-wise table, with an Export button. Exports are limited to fees and reports (`EXPORT_ONLY`) and logged |
Edit rights: fees only. Table columns for this role live in `RCOLS` (`config.js`). the `*.php` files return the same keys.
> **Note:** in the access matrix (`config.js` and `config.php`) Promote Students is currently set to no access (`n|`) for the Accountant, so that screen is hidden. The class-wise Promote / Detain screens and endpoints are in the code; change the Accountant cell for `promotion` to `l|` in both files to show them.


## Accountant: student details and fees paid
Opened by clicking a student on **Students**, **Dashboard > Recent receipts** or **Fee Collection > Recent receipts**. It shows only what the matrix allows
(name, class, parent contact) plus fee data: total, paid, due, term-wise split and every receipt. A **Collect fee** button opens the payment window for that student.

| Call | Returns |
|---|---|
| `GET students.php` (accountant) | `{school, stats, rows:[{id, name, class, parent_contact, fee_status, due}]}` for every student |
| `GET students.php?view=detail&id=ID` (accountant only) | `{student:{id,name,class_section,parent_contact}, fee:{billed,paid,due,status}, terms:[{term,amount,paid,balance,status}], payments:[receipt]}` |
| `GET fees.php?view=receipts` | receipts now include `student_id` so a row can open the student |

The Collect fee window is large (`#modalBox.modal-wide` in `input.css`; rebuild CSS after changing it).

## Accountant: payment details, Add student, clickable names
- **Payment modes** in Collect fee each ask for what really happens: **UPI** (payer UPI ID, app, 12-digit UTR), **Card** (cardholder, debit/credit, network, last 4 digits, POS approval code; the full card number and CVV are never entered or stored), **Cheque** (number, date, bank, branch, account holder; the receipt says *Pending clearance* until the bank clears it), **Cash** (received from). The details print on the receipt.
  `POST fees.php { action:'collect', student_id, amount, mode, details:{...} }`. The server validates the details for the chosen mode.
- **Add student** (Students page): student details, parent or guardian, address. The class fee is billed in full until a payment is collected.
  `POST students.php { action:'add', first_name, last_name, gender, dob, class, section, parent_name, relation, parent_contact, email, address }`.
  The matrix note for Accountant > Students was updated to say they can add students. Keep `config.js` and `config.php` in sync.
- **Clickable names**: a student name (dotted underline) opens the student details window on Dashboard, Students, Fee Collection (receipts) and Promote Students.
  Admissions lists applicants who are not enrolled yet, so they have no student record to open.

## Accountant: class-wise Fee Collection, Admissions and Promote Students
Page address: `#module` (classes) and `#module/class/8` (students of Class 8). Names and class rows are bold green, no underline.

| Call (Accountant) | Returns |
|---|---|
| `GET fees.php` | `{school, stats, rows:[{c, class, students, collected, pending, pct}]}`. A row opens its class |
| `GET fees.php?view=class&class=N` | `{school, class, c, stats, rows:[{id, name, section, parent_contact, billed, paid_amount, due, fee_status}]}` |
| `GET promotion.php?view=classes` / `?class=N` | classes: `{c, name, sub, students, cleared, due_count, due_amount, pct}`. Students: `{id, name, section, parent_contact, due, fee_status: Cleared or Due}` |
| `GET admissions.php?view=classes` / `?class=N` | classes: `{c, name, sub, applications, approved, review, pending, rejected}`. Applicants: `{id, applicant, parent_contact, date, stage}` |
| `GET admissions.php?view=applicant&id=ID` | `{applicant, fee_setup:{items:[{item,amount}], total, note}}` (view only) |

In the sample data the dashboard, class totals and student details are all built from the same students, so the numbers agree.
