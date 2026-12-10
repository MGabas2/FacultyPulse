// ============================================================
//  FacultyPulse — Department / program vocabulary (single source)
//  sections.department holds a DEGREE PROGRAM code (BEED, BSA, BSED, BSHM,
//  BSIT, BSInfoTech, BSTM, PEU). users.department holds an ORG DEPARTMENT
//  code (CIT, Agri, HTM, TEd). One department can cover several
//  programs. Programs with NO owning department (PEU = general ed / PE, or
//  anything unmapped) are treated as "minor / general" courses.
//
//  2026-12-09 (QA Office): ICT and IT merged into one department,
//  "Computing and Industrial Technology" (code CIT). Department names
//  follow the QA Office's wording.
// ============================================================

export const ORG_DEPARTMENTS = ["CIT", "Agri", "HTM", "TEd"];

// Full names — what reports and dropdowns show. The code is what is stored.
export const ORG_DEPARTMENT_NAMES = {
  CIT:  "Computing and Industrial Technology",
  Agri: "Agriculture",
  HTM:  "Hospitality and Tourism Management",
  TEd:  "Teacher Education",
};

// Codes that existed before the merge. Accounts still holding them are read
// as their new department, so the app works the same before and after the
// stored values are updated, and old import sheets still load.
export const LEGACY_DEPARTMENT_CODES = { ICT: "CIT", IT: "CIT" };

export const PROGRAM_TO_ORG_DEPARTMENT = {
  BEED: "TEd", BSED: "TEd",
  BSHM: "HTM", BSTM: "HTM",
  BSIT: "CIT", BSInfoTech: "CIT",
  BSA: "Agri",
};

/** Current code for a stored code ("IT" -> "CIT"); unknown codes pass through. */
export const normalizeDepartment = (code) =>
  LEGACY_DEPARTMENT_CODES[code] || code || "";

/** Every stored value that means this department (for .in() queries). */
export const departmentCodesFor = (code) => {
  const current = normalizeDepartment(code);
  if (!current) return [];
  return [current, ...Object.keys(LEGACY_DEPARTMENT_CODES).filter(k => LEGACY_DEPARTMENT_CODES[k] === current)];
};

/**
 * Resolves a typed department (import sheet, etc.) to its code. Accepts the
 * code ("CIT"), an old code ("ICT"), or the full name, any letter case.
 */
export const resolveDepartment = (raw) => {
  const v = String(raw || "").trim().toLowerCase();
  if (!v) return "";
  const legacy = Object.keys(LEGACY_DEPARTMENT_CODES).find(k => k.toLowerCase() === v);
  if (legacy) return LEGACY_DEPARTMENT_CODES[legacy];
  return ORG_DEPARTMENTS.find(d =>
    d.toLowerCase() === v || ORG_DEPARTMENT_NAMES[d].toLowerCase() === v) || "";
};

export const orgDepartmentOf = (program) => PROGRAM_TO_ORG_DEPARTMENT[program] || null;

/** Full department name for a stored code, e.g. "IT" -> "Computing and Industrial Technology". */
export const departmentName = (code) => {
  const c = normalizeDepartment(code);
  return ORG_DEPARTMENT_NAMES[c] || code || "";
};

/** Dropdown label: "Computing and Industrial Technology (CIT)". */
export const departmentLabel = (code) => {
  const c = normalizeDepartment(code);
  return ORG_DEPARTMENT_NAMES[c] ? `${ORG_DEPARTMENT_NAMES[c]} (${c})` : code;
};

/** Department name for a program code; the program code itself when unmapped (e.g. PEU). */
export const programDepartmentName = (program) => {
  const org = orgDepartmentOf(program);
  return org ? ORG_DEPARTMENT_NAMES[org] : (program || "");
};
