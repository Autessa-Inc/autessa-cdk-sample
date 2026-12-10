// Shared by every help desk tool: plain-language refusals, input checks and the one entry point.
// Scripts can't import, so infra/define.ts joins the libraries a tool needs after its TOOL and TABLES header.

// ---- Plain-language refusals -----------------------------------------------------------------------------------
class HelpdeskError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
function fail(code, message) { throw new HelpdeskError(code, message); }

// ---- Inputs ------------------------------------------------------------------------------------------------------
// Inputs arrive as strings. Each check names the field the way the screen does, so its message can be shown as is.
function rawInput(name) {
  const v = variables.get(name);
  return v === undefined || v === null || String(v).trim() === '' ? null : v;
}

const Input = {
  has(name) { return rawInput(name) !== null; },
  text(name, opts) {
    const o = opts || {};
    const label = o.label || name;
    const raw = rawInput(name);
    if (raw === null) {
      if (o.required) fail('MISSING_INPUT', 'Please provide ' + label.toLowerCase() + '.');
      return null;
    }
    const v = String(raw).trim();
    const max = o.max || 500;
    if (v.length > max) fail('INPUT_TOO_LONG', label + ' is too long. Please keep it under ' + max + ' characters.');
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) fail('BAD_INPUT', label + ' has characters we cannot accept.');
    if (o.oneOf) {
      const up = v.toUpperCase();
      if (o.oneOf.indexOf(up) < 0) fail('BAD_INPUT', label + ' must be one of: ' + o.oneOf.map(Labels.word).join(', ') + '.');
      return up;
    }
    return v;
  },
  int(name, opts) {
    const o = opts || {};
    const label = o.label || name;
    const raw = rawInput(name);
    if (raw === null) {
      if (o.required) fail('MISSING_INPUT', 'Please provide ' + label.toLowerCase() + '.');
      return null;
    }
    if (!/^-?\d{1,12}$/.test(String(raw).trim())) fail('BAD_INPUT', label + ' must be a whole number.');
    const v = parseInt(String(raw), 10);
    if (o.min !== undefined && v < o.min) fail('BAD_INPUT', label + ' must be at least ' + o.min + '.');
    if (o.max !== undefined && v > o.max) fail('BAD_INPUT', label + ' must be at most ' + o.max + '.');
    return v;
  },
  email(name, opts) {
    const o = opts || {};
    const v = Input.text(name, Object.assign({ max: 200 }, o));
    if (v === null) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail('BAD_INPUT', (o.label || name) + ' must be an email address.');
    return v.toLowerCase();
  },
  bool(name) {
    const raw = rawInput(name);
    if (raw === null) return null;
    return String(raw) === 'true';
  },
};

// ---- The desk's vocabulary (the same choices as the columns in infra/schema.ts) ----------------------------------
const STATUSES = ['NEW', 'OPEN', 'WAITING', 'SOLVED'];
const PRIORITIES = ['URGENT', 'HIGH', 'NORMAL', 'LOW'];
const CATEGORIES = ['ACCOUNT', 'BILLING', 'SYNC', 'SHARING', 'OTHER'];
const TIERS = ['ENTERPRISE', 'BUSINESS', 'STANDARD'];

// ---- Words for people --------------------------------------------------------------------------------------------
const Labels = {
  // URGENT -> Urgent, ON_TRACK -> On track
  word(v) {
    if (v === null || v === undefined || v === '') return 'none';
    const s = String(v).toLowerCase().replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  },
  status(v) { return ({ NEW: 'New', OPEN: 'Open', WAITING: 'Waiting on customer', SOLVED: 'Solved' })[v] || Labels.word(v); },
};

// ---- One entry point ---------------------------------------------------------------------------------------------
// Every tool answers { ok: true, data } or { ok: false, code, message }, where message is safe to show a person.
function main(body) {
  try {
    const who = Who.need(TOOL.roles);
    const data = body(who);
    response.setResponse(JSON.stringify({ ok: true, data: data === undefined ? null : data }));
  } catch (e) {
    if (e instanceof HelpdeskError) {
      response.setResponse(JSON.stringify({ ok: false, code: e.code, message: e.message }));
      return;
    }
    throw e;
  }
}
