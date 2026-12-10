// Server-side pagination and sorting helpers (used with Sequelize findAndCountAll).
//   GET /api/admin/users?page=2&limit=10&sortBy=name&order=asc&q=ali
const { Op } = require('sequelize');

function parsePagination(query, { defaultLimit = 10, maxLimit = 100 } = {}) {
  const p = Number.parseInt(query.page, 10), l = Number.parseInt(query.limit, 10);
  const page = Number.isInteger(p) && p > 0 ? p : 1;
  const limit = Number.isInteger(l) ? Math.min(Math.max(l, 1), maxLimit) : defaultLimit;
  return { page, limit, offset: (page - 1) * limit };
}

// `allowed` maps a public sort key to an ORM column path, so a request can never sort by an arbitrary expression:
//   { name: ['name'], userName: [{ model: User, as: 'user' }, 'name'] }
function parseSort(query, allowed, defaultKey) {
  const sortBy = Object.prototype.hasOwnProperty.call(allowed, query.sortBy) ? query.sortBy : defaultKey;
  const order = String(query.order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  // second key (id) keeps the order stable when many rows share the same value, so pages never overlap
  return { sortBy, order, clause: [[...allowed[sortBy], order], ['id', 'ASC']] };
}

// LIKE search over several columns; % and _ typed by the user are escaped.
function searchWhere(q, columns) {
  const text = String(q || '').trim().slice(0, 80);
  if (!text) return undefined;
  const like = `%${text.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
  return { [Op.or]: columns.map((c) => ({ [c]: { [Op.like]: like } })) };
}

function pageResult(rows, count, { page, limit }, sort) {
  return { data: rows, pagination: { page, limit, totalRecords: count, totalPages: Math.max(1, Math.ceil(count / limit)) }, sort: { sortBy: sort.sortBy, order: sort.order.toLowerCase() } };
}

module.exports = { parsePagination, parseSort, searchWhere, pageResult };
