// ============================================================
//  FacultyPulse — printable IFER (Annex C) + FEDAF (Annex D)
//
//  Builds the printable document only. It follows the QA Office's
//  Word template "Template_IFER-and-FEDAF.docx": A4, Arial 11 pt body,
//  14 pt / 12 pt titles, 8 pt italic notes, the same table columns and
//  the same #FFF2CC / #FFBD59 shading. The BatSC letterhead and the
//  Vision/Mission footer repeat on every printed page (css/ifer.css).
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

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

function infoTable(rows) {
  return `
    <table class="ifer-info">
      <colgroup><col class="ifer-info-label"><col class="ifer-info-colon"><col></colgroup>
      ${rows.map(([label, value]) => `
        <tr><td>${label}</td><td>:</td><td>${esc(value)}</td></tr>`).join("")}
    </table>`;
}

function commentsTable(title, lines, emptyText) {
  const body = lines.length
    ? lines.map((line, i) => `
        <tr><td class="c">${i + 1}</td><td class="ifer-wrap">${esc(line)}</td></tr>`).join("")
    : `<tr><td colspan="2" class="c ifer-empty">${emptyText}</td></tr>`;
  return `
    <table class="ifer-grid ifer-comments">
      <colgroup><col style="width:7.2%"><col></colgroup>
      <thead><tr><th>Seq</th><th>${title}</th></tr></thead>
      <tbody>${body}</tbody>
    </table>`;
}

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
 */
export function buildIferDocument(d) {
  const classRows = (d.classData || []).map((c, i) => `
    <tr>
      <td class="c b">${i + 1}</td>
      <td class="ifer-wrap">${esc(c.course)}</td>
      <td class="c ifer-wrap">${esc(c.section)}</td>
      <td class="c shade-light">${esc(c.noStudents)}</td>
      <td class="c">${num(c.avgSETRating)}</td>
      <td class="c shade-light">${num(c.weightedScore)}</td>
    </tr>`).join("");

  const fedafSigned = !!d.fedaf?.supervisor_signed;
  const planBox = (label, text) => `
    <tr><td class="ifer-plan">
      <div>${label}</div>
      ${fedafSigned ? `<div class="ifer-plan-text ifer-wrap">${esc(text)}</div>` : ""}
    </td></tr>`;

  const signBlock = (who) => `
    <tr class="ifer-sign-head"><td colspan="3" class="shade c b">${who}</td></tr>
    <tr><td>Signature</td><td>:</td><td></td></tr>
    <tr><td>Name</td><td>:</td><td></td></tr>
    <tr><td>Date Signed</td><td>:</td><td></td></tr>`;

  const annexC = `
    <h1 class="ifer-title">INDIVIDUAL FACULTY EVALUATION REPORT</h1>

    <h2 class="ifer-h"><span>A.</span>Faculty Information</h2>
    ${infoTable([
      ["Name of Faculty Evaluated", d.facultyName],
      ["Department/College", d.department],
      ["Current Faculty Rank", d.rank],
      ["Semester/ Term &amp; Academic Year", d.semesterLabel],
    ])}

    <h2 class="ifer-h"><span>B.</span>Summary of Average SET Rating</h2>
    <table class="ifer-grid">
      <colgroup>
        <col style="width:7.2%"><col style="width:19.6%"><col style="width:19.6%">
        <col style="width:15.7%"><col style="width:19.1%"><col style="width:18.8%">
      </colgroup>
      <thead>
        <tr>
          <th>Seq</th><th>Course Code</th><th>Year/ Section</th>
          <th class="shade-light">Number of Students</th>
          <th>Average<br/>SET Rating</th>
          <th class="shade-light">Weighted<br/>SET Score</th>
        </tr>
      </thead>
      <tbody>
        ${classRows}
        <tr>
          <td colspan="3" class="c b">TOTAL</td>
          <td class="c b shade-light">${esc(d.totalEnrolled)}</td>
          <td class="c b">TOTAL</td>
          <td class="c b shade-light">${num(d.totalWeighted)}</td>
        </tr>
      </tbody>
    </table>
    <p class="ifer-note"><span>Note:</span>The Weighted SET Score is computed by multiplying the number of students in each class by the corresponding Average SET rating.</p>

    <h2 class="ifer-h"><span>C.</span>SET and SEF Rating</h2>
    <table class="ifer-grid">
      <colgroup><col style="width:33.4%"><col style="width:33.3%"><col style="width:33.3%"></colgroup>
      <thead><tr><th></th><th>SET Rating</th><th>SEF Rating</th></tr></thead>
      <tbody>
        <tr>
          <td class="c b">OVERALL RATING</td>
          <td class="c b">${num(d.overallSET)}</td>
          <td class="c b">${esc(d.sefRating)}</td>
        </tr>
      </tbody>
    </table>
    <p class="ifer-note"><span>Note:</span>The Overall SET Rating is calculated by dividing the Total Weighted SET Score by the Total Number of Students. SEF Rating is given by the immediate supervisor using the SEF instrument.</p>

    <h2 class="ifer-h"><span>D.</span>Summary of Qualitative Comments and Suggestions</h2>
    <p class="ifer-screen-note no-print">Comments shown exactly as submitted, without student identity, per CMO No. 19, s. 2025.</p>
    ${commentsTable("Comments and Suggestions from the Students", d.studentComments || [],
      "No student comments submitted for this faculty this semester.")}
    ${commentsTable("Comments and Suggestions from the Supervisor", d.supervisorLines || [],
      "No supervisor comments submitted for this faculty this semester.")}

    <table class="ifer-sign ifer-prepared">
      <colgroup><col style="width:28%"><col style="width:3.2%"><col></colgroup>
      <tr><td colspan="3">Prepared by:</td></tr>
      <tr><td class="b">Signature of Staff</td><td>:</td><td></td></tr>
      <tr><td class="b">Name of Staff</td><td>:</td><td></td></tr>
      <tr><td class="b">Date</td><td>:</td><td></td></tr>
    </table>`;

  const annexD = `
    <h1 class="ifer-title ifer-title-d">FACULTY EVALUATION AND DEVELOPMENT ACKNOWLEDGEMENT FORM</h1>

    <h2 class="ifer-h"><span>A.</span>FACULTY MEMBER INFORMATION</h2>
    ${infoTable([
      ["Name of Faculty", d.facultyName],
      ["Department", d.department],
      ["Current Faculty Rank", d.rank],
      ["Semester &amp; Academic Year", d.semesterLabel],
    ]).replace('class="ifer-info"', 'class="ifer-info ifer-info-d"')}

    <h2 class="ifer-h"><span>B.</span>FACULTY EVALUATION SUMMARY</h2>
    <table class="ifer-grid">
      <colgroup><col style="width:50%"><col style="width:50%"></colgroup>
      <tbody>
        <tr><td colspan="2" class="c b">Overall Rating</td></tr>
        <tr>
          <td class="c shade">Student Evaluation of Teachers (SET)</td>
          <td class="c shade">Supervisor’s Evaluation of Faculty (SEF)</td>
        </tr>
        <tr>
          <td class="c b">${num(d.overallSET)}</td>
          <td class="c b">${esc(d.sefRating)}</td>
        </tr>
      </tbody>
    </table>

    <h2 class="ifer-h"><span>C.</span>DEVELOPMENT PLAN <i>(To be jointly accomplished by the Supervisor and Faculty)</i></h2>
    <table class="ifer-grid ifer-plan-table">
      ${planBox("Areas for Improvement", d.fedaf?.areas_improvement)}
      ${planBox("Proposed Learning and Development Activities", d.fedaf?.proposed_activities)}
      ${planBox("Action Plan", d.fedaf?.action_plan)}
    </table>

    <p class="ifer-ack">I acknowledge that I have received and reviewed the faculty evaluation conducted for the period mentioned above. I understand that my signature below does not necessarily indicate agreement with the evaluation but confirms that I have been given the opportunity to discuss it with my supervisor.</p>

    ${["SUPERVISOR", "FACULTY"].map(who => `
    <table class="ifer-sign">
      <colgroup><col style="width:17.6%"><col style="width:3.2%"><col></colgroup>
      ${signBlock(who)}
    </table>`).join("")}`;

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
