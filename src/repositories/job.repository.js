import { pool } from "../db.js";

const COLS = `id, company, role, status, applied_on AS "appliedOn", pending_resume_key AS "pendingResumeKey", resume_key AS "resumeKey"`;
const UPDATEABLE = {
  status: "status",
  appliedOn: "applied_on",
};

export const findAll = async (status) => {
  const { rows } = status
    ? await pool.query(
        `SELECT ${COLS} FROM jobs WHERE status = $1 ORDER BY applied_on DESC`,
        [status],
      )
    : await pool.query(`SELECT ${COLS} FROM jobs ORDER BY applied_on DESC`);
  return rows;
};
export const findById = async (id) => {
  const { rows } = await pool.query(`SELECT ${COLS} FROM jobs WHERE id = $1`, [
    id,
  ]);
  return rows[0];
};
export const create = async (job) => {
  const { company, role, status, appliedOn } = job;
  const { rows } = await pool.query(
    `INSERT INTO jobs (company, role, status, applied_on) 
    VALUES($1, $2, $3, $4) 
    RETURNING ${COLS}`,
    [company, role, status, appliedOn],
  );
  return rows[0];
};
export const update = async (id, changes, expectedStatus) => {
  const sets = [];
  const values = [];

  for (const [field, column] of Object.entries(UPDATEABLE)) {
    if (changes[field] !== undefined) {
      values.push(changes[field]);
      sets.push(`${column} = $${values.length}`);
    }
  }

  if (sets.length === 0) return null;

  values.push(id);
  let where = `id = $${values.length}`;

  if (expectedStatus !== undefined) {
    values.push(expectedStatus);
    where += ` AND status = $${values.length}`;
  }

  const { rows } = await pool.query(
    `UPDATE jobs
    SET ${sets.join(", ")}
    WHERE ${where}
    RETURNING ${COLS}`,
    values,
  );
  return rows[0];
};

export const remove = async (id) => {
  const result = await pool.query("DELETE FROM jobs WHERE id = $1", [id]);
  return result.rowCount > 0;
};

export const setPendingResumeKey = async (id, pendingKey) => {
  const { rows } = await pool.query(
    `UPDATE jobs
    SET pending_resume_key = $2
    WHERE id = $1
    RETURNING ${COLS}`,
    [id, pendingKey],
  );
  return rows[0];
};

export const saveResume = async (id, finalKey, size, pendingResumeKey) => {
  const { rows, rowCount } = await pool.query(
    `UPDATE jobs j
    SET resume_key = $2, 
    resume_size = $3, 
    resume_uploaded_at = now(),
    pending_resume_key = NULL
    FROM (SELECT resume_key AS old_key FROM jobs where id = $1) old
    WHERE id = $1 AND j.pending_resume_key = $4
    RETURNING old.old_key`,
    [id, finalKey, size, pendingResumeKey],
  );
  if (rowCount === 0) return { updated: false };
  return { updated: true, oldKey: rows[0].old_key };
};

export const findPage = async ({ status, limit, cursor, q }) => {
  const conditions = [];
  const values = [];
  if (status) {
    conditions.push(`status = $${values.push(status)}`);
  }
  if (cursor) {
    const a = values.push(cursor.appliedOn);
    const b = values.push(cursor.id);
    conditions.push(`(applied_on, id) < ($${a}, $${b})`);
  }

  if (q) {
    const n = values.push(`%${q}%`);
    conditions.push(`company ILIKE $${n}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const limitParam = values.push(limit + 1);
  const sql = `SELECT ${COLS} FROM jobs ${where} ORDER BY applied_on DESC, id DESC LIMIT $${limitParam}`;
  const { rows } = await pool.query(sql, values);
  return rows;
};
