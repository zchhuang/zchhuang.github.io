// Stands in for Meteor so the original game runs in one browser tab: methods are plain function calls and collections live in memory.
import React from 'react';
const copy = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const listeners = new Set();
export const onChange = f => { listeners.add(f); };
const changed = () => listeners.forEach(f => f());
class MeteorError extends Error { constructor(error, reason) { super(reason || error); this.error = error; } }
const methods = {};
export const Meteor = {
  isServer: true, isClient: true, Error: MeteorError,
  methods: more => Object.assign(methods, more),
  call(name, ...args) {
    const back = typeof args[args.length - 1] === 'function' ? args.pop() : null;
    if (!back) return methods[name].apply({}, args);
    let result;
    try { result = methods[name].apply({}, args); } catch (e) { back(e); return; }
    if (result && result.then) result.then(r => back(undefined, r), back); else back(undefined, result);
  },
  publish() {}, subscribe: () => ({ ready: () => true }), startup: f => f(),
};
const test = (doc, sel) => sel == null ? true : typeof sel === 'string' ? doc._id === sel : Object.entries(sel).every(([k, v]) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).every(([op, x]) => op === '$eq' ? doc[k] === x : op === '$nin' ? !x.includes(doc[k]) : op === '$in' ? x.includes(doc[k]) : false) : doc[k] === v);
let ids = 0;
class Collection {
  constructor() { this.docs = []; }
  insert(doc) { const _id = 'id' + ++ids; this.docs.push({ _id, ...copy(doc) }); changed(); return _id; }
  find(sel) { const hits = () => this.docs.filter(d => test(d, sel)).map(copy); return { fetch: hits, count: () => hits().length }; }
  findOne(sel) { return copy(this.docs.find(d => test(d, sel))); }
  remove(sel) { this.docs = this.docs.filter(d => !test(d, sel)); changed(); }
  update(sel, change) {
    const doc = this.docs.find(d => test(d, sel)); if (!doc) return 0;
    for (const [op, fields] of Object.entries(change)) for (const [k, raw] of Object.entries(fields)) {
      const v = copy(raw);
      if (op === '$set') doc[k] = v;
      else if (op === '$inc') doc[k] += v;
      else if (op === '$pull') doc[k] = doc[k].filter(x => x !== v);
      else if (op === '$push') {
        if (v && v.$each) { doc[k].splice(v.$position ?? doc[k].length, 0, ...v.$each); if (v.$slice != null) doc[k] = doc[k].slice(0, v.$slice); } else doc[k].push(v);
      } else throw new Error('Unknown change ' + op);
    }
    changed(); return 1;
  }
  rawCollection() { return { findOneAndUpdate: async ({ _id }, change) => { const value = this.findOne(_id); this.update(_id, change); return { value }; } }; }
}
export const Mongo = { Collection };
export const check = () => {};
