import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const TABLES = {
  departments: { table: 'departments', idCol: 'department_id', label: 'Department' },
  skill_categories: { table: 'skill_categories', idCol: 'category_id', label: 'Skill category' },
  skills: { table: 'skills', idCol: 'skill_id', label: 'Skill' },
};

export function createLookupRepo(key) {
  const meta = TABLES[key];
  if (!meta) throw new Error(`Unknown lookup table: ${key}`);
  const { table, idCol } = meta;

  const sortMap = {
    name_asc: 'name ASC',
    name_desc: 'name DESC',
    id_asc: `${idCol} ASC`,
    id_desc: `${idCol} DESC`,
  };

  return {
    async list(queryParams = {}) {
      const { page, limit, offset } = parsePagination(queryParams);
      const orderBy = pickSort(queryParams.sort, sortMap, 'name ASC');
      const params = [];
      let where = '';

      if (queryParams.search && String(queryParams.search).trim()) {
        where = 'WHERE name LIKE ?';
        params.push(`%${escapeLike(queryParams.search.trim())}%`);
      }

      const countSql = `SELECT COUNT(*) AS total FROM ${table} ${where}`;
      const countRes = await runSql(countSql, params);
      const total = Number(countRes.rows[0]?.total || 0);

      const listSql = `SELECT ${idCol}, name FROM ${table} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
      const listRes = await runSql(listSql, [...params, limit, offset]);

      return {
        items: listRes.rows,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
        sqlMeta: { sql: listRes.sql, params: listRes.params },
      };
    },

    async getById(id) {
      const sql = `SELECT ${idCol}, name FROM ${table} WHERE ${idCol} = ?`;
      const res = await runSql(sql, [id]);
      return { item: res.rows[0] || null, sqlMeta: { sql: res.sql, params: res.params } };
    },

    async create({ name }) {
      const sql = `INSERT INTO ${table} (name) VALUES (?)`;
      const res = await runSql(sql, [name]);
      const created = await this.getById(res.rows.insertId);
      return { item: created.item, sqlMeta: { sql: res.sql, params: res.params } };
    },

    async update(id, { name }) {
      const sql = `UPDATE ${table} SET name = ? WHERE ${idCol} = ?`;
      const res = await runSql(sql, [name, id]);
      if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params: res.params } };
      const updated = await this.getById(id);
      return { item: updated.item, sqlMeta: { sql: res.sql, params: res.params } };
    },

    async remove(id) {
      const sql = `DELETE FROM ${table} WHERE ${idCol} = ?`;
      const res = await runSql(sql, [id]);
      return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql: res.sql, params: res.params } };
    },
  };
}
