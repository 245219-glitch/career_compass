// Turns a Career row (JSON text columns) into the object the React app uses.
const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };

const serializeCareer = (r) => ({
  id: r.id, name: r.name, icon: r.icon,
  skills: parse(r.skills, []), salary: parse(r.salaryPkr, [0, 0, 0]), usd: parse(r.salaryUsd, [0, 0, 0]),
  demand: { pk: r.demandPk, global: r.demandGlobal },
});

module.exports = { serializeCareer, parse };
