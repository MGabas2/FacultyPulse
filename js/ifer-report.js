// ============================================================
//  FacultyPulse — printable IFER (Annex C) + FEDAF (Annex D)
//
//  Layout and wording follow CMO No. 19, s. 2025, Annex C (Individual
//  Faculty Evaluation Report) and Annex D (Faculty Evaluation and
//  Development Acknowledgment Form) — the system's original report
//  design. Only the BatSC letterhead (top) and the Vision/Mission footer
//  (bottom) are added; they repeat on every printed page (css/ifer.css).
//
//  Pure function: no Supabase calls and no DOM access, so the admin
//  dashboard and the print preview render exactly the same markup.
//  Every value that comes from the database goes through esc().
// ============================================================

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\r?\n/g, "<br/>");
}

// "BSHM-III-2026-2027" -> "BSHM-III" for the Year/Section column. The
// academic year is already in section A, and dropping it keeps each class
// on one line. Display only: the stored section name is not changed.
function shortSection(name) {
  return String(name ?? "").replace(/-\d{4}-\d{4}$/, "");
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

function infoTable(rows) {
  return `
    <table class="ifer-info">
      ${rows.map(([label, value, bold]) => `
        <tr><td class="ifer-info-label">${label}</td><td class="${bold ? "b " : ""}ifer-wrap">: ${esc(value)}</td></tr>`).join("")}
    </table>`;
}

function commentsTable(title, lines, emptyText) {
  const body = lines.length
    ? lines.map((line, i) => `
        <tr><td class="c">${i + 1}</td><td class="ifer-wrap">${esc(line)}</td></tr>`).join("")
    : `<tr><td colspan="2" class="c i">${emptyText}</td></tr>`;
  return `
    <table class="ifer-grid ifer-comments">
      <colgroup><col style="width:40px"><col></colgroup>
      <thead><tr><th>Seq</th><th>${title}</th></tr></thead>
      <tbody>${body}</tbody>
    </table>`;
}

const signLine = (label, bold) => `
  <div class="ifer-line"><span class="${bold ? "b" : ""}">${label}</span><span>:</span><span class="ifer-blank">&nbsp;</span></div>`;

const signTable = (who) => `
  <table class="ifer-grid ifer-signbox">
    <colgroup><col style="width:30%"><col></colgroup>
    <thead><tr><th colspan="2" class="ifer-dark">${who}</th></tr></thead>
    <tbody>
      <tr><td>Signature</td><td class="ifer-tall"></td></tr>
      <tr><td>Name</td><td></td></tr>
      <tr><td>Date Signed</td><td class="ifer-tall"></td></tr>
    </tbody>
  </table>`;

/**
 * @param {object} d
 * @param {string} d.facultyName
 * @param {string} d.department
 * @param {string} d.rank
 * @param {string} d.semesterLabel
 * @param {Array<{course:string, section:string, noStudents:number, avgSETRating:number, weightedScore:number}>} d.classData
 * @param {number} d.totalEnrolled
 * @param {number} d.totalWeighted
 * @param {number} d.overallSET
 * @param {string} d.sefRating           already formatted, or "—"
 * @param {string[]} d.studentComments
 * @param {string[]} d.supervisorLines
 * @param {object|null} d.fedaf          { areas_improvement, proposed_activities, action_plan, supervisor_signed }
 * @param {string} d.headerSrc
 * @param {string} d.footerSrc
 * @param {string} [d.screenOnlyAfterC]  trusted HTML built by the caller, shown on
 *                                       screen after section C and never printed
 *                                       (Category Breakdown — not part of Annex C)
 */
export function buildIferDocument(d) {
  const classRows = (d.classData || []).map((c, i) => `
    <tr>
      <td class="c">${i + 1}</td>
      <td class="i ifer-wrap">${esc(c.course)}</td>
      <td class="c ifer-wrap">${esc(shortSection(c.section))}</td>
      <td class="c">${esc(c.noStudents)}</td>
      <td class="c">${num(c.avgSETRating)}</td>
      <td class="c">${num(c.weightedScore)}</td>
    </tr>`).join("");

  const fedafSigned = !!d.fedaf?.supervisor_signed;
  const planRow = (label, text) => `
    <tr>
      <td class="b">${label}</td>
      <td class="ifer-plan ifer-wrap">${fedafSigned ? esc(text) : ""}</td>
    </tr>`;

  const annexC = `
    <h3 class="ifer-title">Individual Faculty Evaluation Report</h3>

    <p class="ifer-h">A. Faculty Information</p>
    ${infoTable([
      ["Name of Faculty Evaluated", d.facultyName, true],
      ["Department/College", d.department],
      ["Current Faculty Rank", d.rank],
      ["Semester/Term &amp; Academic Year", d.semesterLabel],
    ])}

    <p class="ifer-h ifer-h-tight">B. Summary of Average SET Rating</p>
    <p class="ifer-small">Computation:</p>
    <p class="ifer-small ifer-step"><b>Step 1</b>: Get the average SET rating for each class.</p>
    <p class="ifer-small ifer-step"><b>Step 2</b>: Multiply the number of students in each class with its average SET rating to get the Weighted SET Score per class.</p>
    <p class="ifer-small ifer-step ifer-step-last"><b>Step 3</b>: Get the total number of students and the total weighted SET score</p>

    <table class="ifer-grid ifer-classes">
      <colgroup>
        <col style="width:8%"><col style="width:24%"><col style="width:20%">
        <col style="width:14%"><col style="width:16%"><col style="width:18%">
      </colgroup>
      <thead>
        <tr>
          <th>Seq</th>
          <th>(1)<br/>Course Code</th>
          <th>(2)<br/>Year/Section</th>
          <th>(3)<br/>No. of Students</th>
          <th>(4)<br/>Average SET Rating</th>
          <th>(3 x 4)<br/>Weighted SET Score</th>
        </tr>
      </thead>
      <tbody>
        ${classRows}
        <tr>
          <td colspan="3" class="c b">TOTAL</td>
          <td class="c b">${esc(d.totalEnrolled)}</td>
          <td class="c b">TOTAL</td>
          <td class="c b">${num(d.totalWeighted)}</td>
        </tr>
      </tbody>
    </table>

    <p class="ifer-h">C. SET and SEF Ratings</p>
    <p class="ifer-small ifer-para">
      <b>Computation</b>: Calculate the Overall SET Rating by dividing the total Weighted SET Score by the total number of students.
      In the example above, the total weighted value is ${num(d.totalWeighted)} while the total number of students is ${esc(d.totalEnrolled)}.
      Therefore, ${num(d.totalWeighted)}÷${esc(d.totalEnrolled)} = <b>${num(d.overallSET)}</b>
    </p>

    <table class="ifer-grid ifer-ratings">
      <colgroup><col style="width:40%"><col style="width:30%"><col style="width:30%"></colgroup>
      <thead><tr><th></th><th>SET Rating</th><th>SEF Rating</th></tr></thead>
      <tbody>
        <tr>
          <td class="b">OVERALL RATING</td>
          <td class="c b ifer-big">${num(d.overallSET)}</td>
          <td class="c b ifer-big">${esc(d.sefRating)}</td>
        </tr>
      </tbody>
    </table>
    <p class="ifer-note">*Note: rating given by the supervisor using the SEF instrument</p>
    ${d.screenOnlyAfterC ? `<div class="no-print">${d.screenOnlyAfterC}</div>` : ""}

    <p class="ifer-h ifer-h-tight">D. Summary of Qualitative Comments and Suggestions</p>
    <p class="ifer-note ifer-note-top">Comments shown exactly as submitted, without student identity, per CMO No. 19, s. 2025</p>
    ${commentsTable("Comments and Suggestions from the Students", d.studentComments || [],
      "No student comments submitted for this faculty this semester.")}
    ${commentsTable("Comments and Suggestions from the Supervisor", d.supervisorLines || [],
      "No supervisor comments submitted for this faculty this semester.")}

    <div class="ifer-signatures">
      <div class="ifer-signgroup">
        <p><b>Prepared by:</b></p>
        ${signLine("Signature of Staff", true)}
        ${signLine("Name of Staff")}
        ${signLine("Date")}
      </div>
      <div class="ifer-signgroup">
        <p><b>Reviewed by:</b></p>
        ${signLine("Signature of Authorized Official", true)}
        ${signLine("Name of Authorized Official")}
        ${signLine("Date")}
      </div>
    </div>`;

  const annexD = `
    <h3 class="ifer-title ifer-title-d">Faculty Evaluation and Development Acknowledgment Form</h3>

    <p class="ifer-h">A. FACULTY MEMBER INFORMATION</p>
    ${infoTable([
      ["Name of Faculty", d.facultyName, true],
      ["Department/College", d.department],
      ["Current Faculty Rank", d.rank],
      ["Semester/Term &amp; Academic Year", d.semesterLabel],
    ])}

    <p class="ifer-h">B. FACULTY EVALUATION SUMMARY</p>
    <table class="ifer-grid ifer-summary">
      <colgroup><col style="width:50%"><col style="width:50%"></colgroup>
      <thead>
        <tr><th colspan="2">Overall Rating</th></tr>
        <tr>
          <th>Student Evaluation of Teachers (SET)</th>
          <th>Supervisor's Evaluation of Faculty (SEF)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="c b ifer-huge">${num(d.overallSET)}</td>
          <td class="c b ifer-huge">${esc(d.sefRating)}</td>
        </tr>
      </tbody>
    </table>

    <p class="ifer-h ifer-h-tight">C. DEVELOPMENT PLAN
      <span class="ifer-h-sub">(to be jointly accomplished by the Supervisor and Faculty)</span>
    </p>
    <table class="ifer-grid ifer-planbox">
      <colgroup><col style="width:30%"><col></colgroup>
      ${planRow("Areas for Improvement", d.fedaf?.areas_improvement)}
      ${planRow("Proposed Learning and Development Activities", d.fedaf?.proposed_activities)}
      ${planRow("Action Plan", d.fedaf?.action_plan)}
    </table>

    <p class="ifer-ack">I acknowledge that I have received and reviewed the faculty evaluation conducted for the period mentioned above. I understand that my signature below does not necessarily indicate agreement with the evaluation but confirms that I have been given the opportunity to discuss it with my supervisor.</p>

    ${signTable("SUPERVISOR")}
    ${signTable("FACULTY")}`;

  // Each annex is its own frame table: the empty thead/tfoot rows repeat on
  // every printed page and reserve the space the fixed letterhead and footer
  // images are drawn into, so text never runs under them.
  const frame = (cls, inner) => `
    <table class="ifer-frame ${cls}">
      <thead><tr><td><div class="ifer-hdr-space"></div></td></tr></thead>
      <tfoot><tr><td><div class="ifer-ftr-space"></div></td></tr></tfoot>
      <tbody><tr><td class="ifer-page">${inner}</td></tr></tbody>
    </table>`;

  return `
    <div class="ifer-doc">
      <img class="ifer-print-header" src="${esc(d.headerSrc)}" alt="Batanes State College letterhead" />
      ${frame("ifer-annex-c", annexC)}
      ${frame("ifer-annex-d", annexD)}
      <img class="ifer-print-footer" src="${esc(d.footerSrc)}" alt="Batanes State College vision and mission" />
    </div>`;
}

/** Splits the supervisor's comment text into one row per sentence/line (same rule as before). */
export function splitSupervisorComments(text) {
  return text
    ? String(text).split(/\n|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean)
    : [];
}
