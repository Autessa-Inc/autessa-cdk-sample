// Table access. Every read and write goes through the table tools listed in this tool's TABLES header, which holds
// only what the tool declared in infra/domains/. A table or operation it didn't declare isn't there, so it's refused.
function tableCall(table, op, args) {
  const t = TABLES[table];
  if (!t || !t[op]) fail('NOT_ALLOWED', 'This action is not set up to use ' + table + '.');
  const raw = tools.invokeById(t[op], JSON.stringify(args));
  const reply = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (reply && (reply.error || (reply.errors && reply.errors.length))) {
    console.log(table + '.' + op + ' failed: ' + JSON.stringify(reply.errorMessage || reply.errors));
    throw new Error('Table call failed: ' + table + '.' + op);
  }
  const r = reply && reply.result !== undefined ? reply.result : reply;
  return typeof r === 'string' ? JSON.parse(r) : r;
}

function cell(type, value) {
  if (value === null || value === undefined) return { columnType: type };
  if (type === 'INTEGER') return { columnType: type, integerValue: Number(value) };
  if (type === 'FLOAT') return { columnType: type, floatValue: Number(value) };
  if (type === 'BOOLEAN') return { columnType: type, booleanValue: value === true };
  return { columnType: type, textValue: String(value) };
}

function flatten(row) {
  const out = { id: row.id, created_at: row.createdAt, updated_at: row.updatedAt };
  const data = row.columnData || {};
  Object.keys(data).forEach(function (k) {
    const c = data[k];
    if (c === null || typeof c !== 'object') { out[k] = c; return; }
    const v = [c.textValue, c.integerValue, c.floatValue, c.booleanValue].find(function (x) { return x !== undefined && x !== null; });
    out[k] = v === undefined ? null : v;
  });
  return out;
}

const Db = {
  eq(column, value) { return { columnName: column, operator: 'EQUALS', value: value }; },
  ne(column, value) { return { columnName: column, operator: 'NOT_EQUALS', value: value }; },
  gte(column, value) { return { columnName: column, operator: 'GREATER_THAN_OR_EQUAL', value: value }; },
  isIn(column, values) { return { columnName: column, operator: 'IN', value: values }; },

  page(table, conditions, opts) {
    const o = opts || {};
    const r = tableCall(table, 'query', {
      whereGroups: conditions && conditions.length ? [{ logicalOperator: 'AND', conditions: conditions }] : [],
      orderBy: o.orderBy || [{ columnName: 'id', direction: o.newestFirst ? 'DESC' : 'ASC' }],
      pageSize: Math.min(o.pageSize || 100, 100),
      includeTotal: false,
      cursor: o.cursor,
    });
    return { rows: (r.rows || []).map(flatten), hasMore: !!r.hasMore, nextCursor: r.nextCursor };
  },
  query(table, conditions, opts) { return Db.page(table, conditions, opts).rows; },
  // Every page, up to a limit that stops a runaway read.
  all(table, conditions, opts) {
    const o = Object.assign({}, opts || {});
    const limit = o.limit || 5000;
    const out = [];
    let cursor;
    for (;;) {
      const p = Db.page(table, conditions, Object.assign({}, o, { pageSize: 100, cursor: cursor }));
      p.rows.forEach(function (r) { out.push(r); });
      if (!p.hasMore || !p.nextCursor || out.length >= limit) return out;
      cursor = p.nextCursor;
    }
  },
  one(table, conditions) { return Db.query(table, conditions, { pageSize: 1 })[0] || null; },
  get(table, id, what) {
    const row = id === null || id === undefined ? null : Db.one(table, [Db.eq('id', id)]);
    if (!row) fail('NOT_FOUND', 'We could not find that ' + (what || 'record') + '.');
    return row;
  },
  // id -> row, for joining a few small tables in a tool.
  byId(table, conditions) {
    const out = {};
    Db.all(table, conditions || []).forEach(function (r) { out[r.id] = r; });
    return out;
  },
  cells(table, values) {
    const cols = TABLES[table].cols;
    const out = {};
    Object.keys(values).forEach(function (k) {
      if (!cols[k]) throw new Error('Unknown column ' + table + '.' + k);
      out[k] = cell(cols[k], values[k]);
    });
    return out;
  },
  insert(table, values) {
    const r = tableCall(table, 'insert', { values: Db.cells(table, values) });
    return Object.assign({ id: r.insertedId }, values);
  },
  update(table, id, values) {
    tableCall(table, 'update', { rowId: id, values: Db.cells(table, values) });
    return Object.assign({ id: id }, values);
  },
};
