import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { MENTORS } from '../data/careers';
import { Page, Card, Chip, Bar } from '../components/ui';
import { api } from '../services/api';
import { ADMIN_SECTIONS } from '../constants/adminSections';
import { usePagedList } from '../hooks/usePagedList';
import { useLiveTopic } from '../hooks/useLive';
import Pagination from '../components/common/Pagination';
import SortHeader from '../components/common/SortHeader';

const fmt = (d) => (d ? new Date(d).toLocaleString() : '-');
const nums = (s) => String(s).split(',').map((x) => Number(x.trim()));

// Admin Panel (CCA edition). Everything here is stored in MySQL through /api/admin/*, which the server only
// allows for the admin role. Sections: dashboard, users, careers, quiz questions, mentorship requests, portfolios, activity log.
const TITLES = Object.fromEntries(ADMIN_SECTIONS.map(([k, l]) => [k, l]));

// Administrator console (CCA edition). The administrator has full control: users, careers, quiz questions, mentorship,
// portfolios and the activity log. Everything is stored in MySQL through /api/admin/*, which the server only allows for the admin role.
export function Admin({ section = 'dash' }) {
  const { refreshCatalog } = useApp();
  const tab = section;
  const [err, setErr] = useState(''), [msg, setMsg] = useState('');
  const [d, setD] = useState({});
  const load = useCallback(async (what) => {
    try { const r = await api('/api/admin/' + what); setD((x) => ({ ...x, [what]: r })); setErr(''); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { setErr(''); setMsg(''); const w = { dash: 'stats', folios: 'portfolios' }[tab]; if (w) load(w); if (tab === 'careers') refreshCatalog(); }, [tab, load, refreshCatalog]);
  // live: a student or another administrator changed something, so reload the dashboard numbers / portfolio list now
  useLiveTopic(['stats', 'portfolios'], () => { const w = { dash: 'stats', folios: 'portfolios' }[tab]; if (w) load(w); });
  const run = async (fn, what, ok) => { setErr(''); setMsg(''); try { const r = await fn(); setMsg(ok); if (typeof what === 'function') await what(); else if (what) await load(what); await refreshCatalog(); return r; } catch (e) { setErr(e.message); return undefined; } };

  return (
    <Page title={TITLES[tab]} hint="Administrator console. Only administrators can open it, and the server checks the role on every request.">
      {err && <p className="error" role="alert">{err}</p>}
      {msg && <p className="muted" role="status">{msg}</p>}
      {tab === 'dash' && <Dash s={d.stats} />}
      {tab === 'users' && <Users run={run} />}
      {tab === 'careers' && <Careers run={run} />}
      {tab === 'quiz' && <Quiz run={run} />}
      {tab === 'mentor' && <Mentorship run={run} />}
      {tab === 'folios' && <Folios list={d.portfolios?.portfolios} run={run} />}
      {tab === 'log' && <Log />}
      {tab === 'account' && <Account run={run} />}
    </Page>
  );
}

// Search box + loading/error line shared by the paginated tables.
function ListBar({ list, placeholder }) {
  return (<>
    {placeholder && <input placeholder={placeholder} value={list.q} onChange={(e) => list.setQ(e.target.value)} aria-label={placeholder} />}
    {list.error && <p className="error" role="alert">{list.error}</p>}
    {list.loading && !list.rows && <p className="muted">Loading...</p>}
  </>);
}

function Dash({ s }) {
  if (!s) return <p className="muted">Loading...</p>;
  const stat = (label, v) => <Card key={label} className="center"><b className="big">{v}</b><span className="muted">{label}</span></Card>;
  const max = Math.max(1, ...s.signups.map((x) => x.n));
  return (
    <>
      <div className="grid three">{[['Registered users', s.users], ['New this week', s.newThisWeek], ['Admins', s.admins], ['Disabled accounts', s.disabled], ['Careers in catalog', s.careers], ['Quiz questions', s.questions], ['Users with saved data', s.withData], ['Portfolios published', s.portfolios], ['Mentor requests (pending)', `${s.mentorRequests} (${s.pendingMentor})`]].map(([l, v]) => stat(l, v))}</div>
      <div className="grid two">
        <Card title="Sign-ups, last 14 days">{!s.signups.length ? <p className="muted">No sign-ups yet.</p> : s.signups.map((x) => <Bar key={x.day} label={String(x.day).slice(0, 10)} pct={Math.round((x.n / max) * 100)} />)}</Card>
        <Card title="Most chosen target careers">{!s.topTargets.length ? <p className="muted">No one has chosen a target yet.</p> : s.topTargets.map((t) => <p key={t.name}><b>{t.name}</b> <span className="muted">{t.n} user(s)</span></p>)}</Card>
      </div>
    </>
  );
}

function Users({ run }) {
  const { user } = useApp();
  const list = usePagedList('users', { sortBy: 'createdAt', order: 'desc' });
  const [sel, setSel] = useState(null), [detail, setDetail] = useState(null);
  const blank = { name: '', email: '', password: '', role: 'user' };
  const [nf, setNf] = useState(blank), [ef, setEf] = useState({ name: '', email: '' }), [pw, setPw] = useState('');
  const rows = list.rows || [];
  const upd = (u, body, ok) => run(() => api('/api/admin/users/' + u.id, { method: 'PUT', body }), list.reload, ok);
  const open = async (u) => { setSel(u); setEf({ name: u.name, email: u.email }); setPw(''); setDetail(null); try { setDetail(await api('/api/admin/users/' + u.id)); } catch (e) { setDetail({ error: e.message }); } };
  const create = (e) => { e.preventDefault(); run(() => api('/api/admin/users', { method: 'POST', body: nf }), list.reload, 'Account created').then((r) => r && setNf(blank)); };
  const st = detail && detail.state;
  return (
    <>
      <Card title={`Users (${list.pagination ? list.pagination.totalRecords : '...'})`}>
        <ListBar list={list} placeholder="Search by name or email" />
        <div className="table-wrap"><table className="table"><thead><tr><SortHeader label="Name" field="name" sort={list.sort} onSort={list.toggleSort} /><SortHeader label="Email" field="email" sort={list.sort} onSort={list.toggleSort} /><SortHeader label="Role" field="role" sort={list.sort} onSort={list.toggleSort} /><SortHeader label="Status" field="active" sort={list.sort} onSort={list.toggleSort} /><SortHeader label="Last login" field="lastLogin" sort={list.sort} onSort={list.toggleSort} /><th>Actions</th></tr></thead><tbody>
          {rows.map((u) => (
            <tr key={u.id}><td>{u.name}</td><td>{u.email}{u.verified ? '' : ' (unverified)'}</td><td><Chip tone={u.role === 'admin' ? 'good' : ''}>{u.role}</Chip></td><td>{u.active ? 'Active' : 'Disabled'}</td><td>{fmt(u.lastLogin)}</td>
              <td><div className="row">
                <button className="btn ghost" onClick={() => open(u)}>Manage</button>
                {u.id !== user.id && <>
                  <button className="btn ghost" onClick={() => upd(u, { role: u.role === 'admin' ? 'user' : 'admin' }, 'Role updated')}>{u.role === 'admin' ? 'Make student' : 'Make admin'}</button>
                  <button className="btn ghost" onClick={() => upd(u, { active: !u.active }, u.active ? 'Account disabled' : 'Account enabled')}>{u.active ? 'Disable' : 'Enable'}</button>
                  <button className="btn ghost" onClick={() => window.confirm(`Delete ${u.email} and all their data?`) && run(() => api('/api/admin/users/' + u.id, { method: 'DELETE' }), list.reload, 'User deleted').then(() => sel && sel.id === u.id && setSel(null))}>Delete</button></>}
              </div></td></tr>
          ))}
        </tbody></table></div>
        {list.rows && !rows.length && <p className="muted">No users match your search.</p>}
        <Pagination pagination={list.pagination} onPage={list.setPage} onSize={list.setPageSize} />
      </Card>
      {sel && (
        <div className="grid two">
          <Card title={`Manage ${sel.name}`}>
            <input placeholder="Name" value={ef.name} onChange={(e) => setEf({ ...ef, name: e.target.value })} />
            <input type="email" placeholder="Email" value={ef.email} onChange={(e) => setEf({ ...ef, email: e.target.value })} />
            <button className="btn" onClick={() => upd(sel, ef, 'Details saved')}>Save name and email</button>
            <hr />
            <input type="text" placeholder="New password (8+ characters, letters and numbers)" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button className="btn" disabled={!pw} onClick={() => upd(sel, { password: pw }, 'Password reset. The user was signed out everywhere.').then(() => setPw(''))}>Reset password</button>
            <hr />
            <button className="btn ghost" onClick={() => window.confirm(`Clear all saved CareerCompass data of ${sel.name}? The account stays.`) && run(() => api(`/api/admin/users/${sel.id}/data`, { method: 'DELETE' }), list.reload, 'Saved data cleared').then(() => open(sel))}>Clear saved data</button>
            <button className="btn ghost" onClick={() => setSel(null)}>Close</button>
          </Card>
          <Card title={`${sel.name}'s CareerCompass data`}>
            {!detail ? <p className="muted">Loading...</p> : detail.error ? <p className="error">{detail.error}</p> : !st ? <p className="muted">This user has not saved any data yet.</p> : (
              <>
                <p><b>Target career:</b> {st.target || '-'} · <b>Skills:</b> {(st.skills || []).length} · <b>GitHub:</b> {st.github ? `${st.github.user} (${st.github.repos} repos)` : '-'}</p>
                <div className="chips">{(st.skills || []).map((s) => <Chip key={s}>{s}</Chip>)}</div>
                <p><b>Quiz scores:</b> {Object.entries(st.quiz || {}).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ') || '-'}</p>
                <p><b>Projects ({(st.projects || []).length}):</b></p>
                {(st.projects || []).map((p) => <Bar key={p.name} label={p.name} pct={p.score || 0} />)}
                <p className="muted">Saved {fmt(detail.savedAt)} · Mentorship: {detail.mentorRequests.map((m) => `${m.mentor} (${m.status})`).join(', ') || 'none'}</p>
              </>
            )}
          </Card>
        </div>
      )}
      <form className="card" onSubmit={create}>
        <h3>Create an account</h3>
        <div className="grid two">
          <input placeholder="Full name" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} required />
          <input type="email" placeholder="Email (any valid address)" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} required />
          <input type="text" placeholder="Password (8+ characters, letters and numbers)" value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} required />
          <select value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value })}><option value="user">Student</option><option value="admin">Administrator</option></select>
        </div>
        <button className="btn">Create account</button>
      </form>
    </>
  );
}

function Account({ run }) {
  const { user } = useApp();
  const [f, setF] = useState({ current: '', next: '' });
  return (
    <div className="grid two">
      <Card title="Signed in as"><p><b>{user.name}</b></p><p className="muted">{user.email} · administrator</p></Card>
      <form className="card" onSubmit={(e) => { e.preventDefault(); run(() => api('/api/auth/password', { method: 'POST', body: f }), null, 'Password changed').then(() => setF({ current: '', next: '' })); }}>
        <h3>Change my password</h3>
        <input type="password" placeholder="Current password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required />
        <input type="password" placeholder="New password (8+ characters, letters and numbers)" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required />
        <button className="btn">Change password</button>
      </form>
    </div>
  );
}

function Careers({ run }) {
  const list = usePagedList('careers', { sortBy: 'name' });
  const blank = { name: '', icon: '⭐', skills: '', salary: '80, 180, 350', usd: '45, 85, 130', demandPk: 50, demandGlobal: 50 };
  const [f, setF] = useState(blank), [editing, setEditing] = useState(null);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const body = () => ({ ...f, skills: f.skills.split(','), salary: nums(f.salary), usd: nums(f.usd) });
  const submit = (e) => {
    e.preventDefault();
    run(() => (editing ? api('/api/admin/careers/' + editing, { method: 'PUT', body: body() }) : api('/api/admin/careers', { method: 'POST', body: body() })), list.reload, editing ? 'Career updated' : 'Career added').then(() => { setF(blank); setEditing(null); });
  };
  const edit = (c) => { setEditing(c.id); setF({ name: c.name, icon: c.icon, skills: c.skills.join(', '), salary: c.salary.join(', '), usd: c.usd.join(', '), demandPk: c.demand.pk, demandGlobal: c.demand.global }); };
  return (
    <div className="grid two">
      <Card title={`Careers (${list.pagination ? list.pagination.totalRecords : '...'})`}>
        <ListBar list={list} placeholder="Search careers" />
        <div className="table-wrap"><table className="table"><thead><tr>
          <SortHeader label="Career" field="name" sort={list.sort} onSort={list.toggleSort} />
          <SortHeader label="PK demand" field="demandPk" sort={list.sort} onSort={list.toggleSort} />
          <SortHeader label="Global demand" field="demandGlobal" sort={list.sort} onSort={list.toggleSort} /><th>Actions</th></tr></thead><tbody>
          {(list.rows || []).map((c) => (
            <tr key={c.id}><td>{c.icon} {c.name} <span className="muted">({c.skills.length} skills)</span></td><td>{c.demand.pk}%</td><td>{c.demand.global}%</td>
              <td><div className="row"><button className="btn ghost" onClick={() => edit(c)}>Edit</button>
                <button className="btn ghost" onClick={() => window.confirm(`Delete ${c.name}?`) && run(() => api('/api/admin/careers/' + c.id, { method: 'DELETE' }), list.reload, 'Career deleted')}>Delete</button></div></td></tr>
          ))}
        </tbody></table></div>
        <Pagination pagination={list.pagination} onPage={list.setPage} onSize={list.setPageSize} />
      </Card>
      <form className="card" onSubmit={submit}>
        <h3>{editing ? 'Edit career' : 'Add career'}</h3>
        <input placeholder="Career name" value={f.name} onChange={up('name')} required />
        <input placeholder="Icon (emoji)" value={f.icon} onChange={up('icon')} />
        <input placeholder="Skills, comma separated" value={f.skills} onChange={up('skills')} required />
        <input placeholder="Salary PKR thousands/month: junior, mid, senior" value={f.salary} onChange={up('salary')} />
        <input placeholder="Salary USD thousands/year: junior, mid, senior" value={f.usd} onChange={up('usd')} />
        <div className="row"><input type="number" min="0" max="100" placeholder="Pakistan demand %" value={f.demandPk} onChange={up('demandPk')} /><input type="number" min="0" max="100" placeholder="Global demand %" value={f.demandGlobal} onChange={up('demandGlobal')} /></div>
        <div className="row"><button className="btn">{editing ? 'Save changes' : 'Add career'}</button>{editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setF(blank); }}>Cancel</button>}</div>
      </form>
    </div>
  );
}

function Quiz({ run }) {
  const list = usePagedList('questions', { sortBy: 'skill' });
  const [f, setF] = useState({ skill: '', question: '', options: '', answer: 0 });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); run(() => api('/api/admin/questions', { method: 'POST', body: { ...f, answer: Number(f.answer) } }), list.reload, 'Question added').then(() => setF({ skill: '', question: '', options: '', answer: 0 })); };
  return (
    <div className="grid two">
      <Card title={`Quiz questions (${list.pagination ? list.pagination.totalRecords : '...'})`}>
        <ListBar list={list} placeholder="Search skill or question" />
        <div className="table-wrap"><table className="table"><thead><tr>
          <SortHeader label="Skill" field="skill" sort={list.sort} onSort={list.toggleSort} />
          <SortHeader label="Question" field="question" sort={list.sort} onSort={list.toggleSort} /><th>Actions</th></tr></thead><tbody>
          {(list.rows || []).map((x) => (
            <tr key={x.id}><td><Chip>{x.skill}</Chip></td><td>{x.question} <span className="muted">(answer: {x.options[x.answer]})</span></td>
              <td><button className="btn ghost" onClick={() => run(() => api('/api/admin/questions/' + x.id, { method: 'DELETE' }), list.reload, 'Question deleted')}>Delete</button></td></tr>
          ))}
        </tbody></table></div>
        <Pagination pagination={list.pagination} onPage={list.setPage} onSize={list.setPageSize} />
      </Card>
      <form className="card" onSubmit={submit}>
        <h3>Add question</h3>
        <input placeholder="Skill (e.g. React)" value={f.skill} onChange={up('skill')} required />
        <input placeholder="Question" value={f.question} onChange={up('question')} required />
        <input placeholder="Options, comma separated" value={f.options} onChange={up('options')} required />
        <input type="number" min="0" placeholder="Correct option number (0 = first)" value={f.answer} onChange={up('answer')} required />
        <button className="btn">Add question</button>
      </form>
    </div>
  );
}

function Mentorship({ run }) {
  const list = usePagedList('mentor-requests', { sortBy: 'id', order: 'desc' });
  return (
    <Card title={`Mentorship requests (${list.pagination ? list.pagination.totalRecords : '...'})`}>
      <ListBar list={list} />
      <div className="table-wrap"><table className="table"><thead><tr>
        <SortHeader label="Student" field="userName" sort={list.sort} onSort={list.toggleSort} />
        <SortHeader label="Mentor" field="mentor" sort={list.sort} onSort={list.toggleSort} />
        <SortHeader label="Requested" field="createdAt" sort={list.sort} onSort={list.toggleSort} />
        <SortHeader label="Status" field="status" sort={list.sort} onSort={list.toggleSort} /><th>Actions</th></tr></thead><tbody>
        {(list.rows || []).map((r) => (
          <tr key={r.id}><td><b>{r.userName}</b> <span className="muted">({r.email})</span></td><td>{r.mentor}</td><td>{fmt(r.createdAt)}</td>
            <td><Chip tone={r.status === 'approved' ? 'good' : r.status === 'declined' ? 'warn' : ''}>{r.status}</Chip></td>
            <td><div className="row">{['approved', 'declined', 'pending'].filter((x) => x !== r.status).map((x) => <button key={x} className="btn ghost" onClick={() => run(() => api('/api/admin/mentor-requests/' + r.id, { method: 'PUT', body: { status: x } }), list.reload, 'Request ' + x)}>{x === 'pending' ? 'Reset' : x === 'approved' ? 'Approve' : 'Decline'}</button>)}</div></td></tr>
        ))}
      </tbody></table></div>
      {list.rows && !list.rows.length && <p className="muted">No requests yet.</p>}
      <Pagination pagination={list.pagination} onPage={list.setPage} onSize={list.setPageSize} />
    </Card>
  );
}

function Folios({ list, run }) {
  if (!list) return <p className="muted">Loading...</p>;
  return (
    <Card title={`Published portfolios (${list.length})`}>
      {!list.length && <p className="muted">No portfolios have been published with the Portfolio Maker yet.</p>}
      {list.map((p) => (
        <div key={p.slug} className="row between"><span><b>{p.name}</b> <span className="muted">{p.title} · {p.template} · {p.views} view(s) · </span><a href={`/p/${p.slug}`} target="_blank" rel="noreferrer">/p/{p.slug}</a></span>
          <button className="btn ghost" onClick={() => window.confirm(`Delete portfolio ${p.slug}?`) && run(() => api('/api/admin/portfolios/' + p.slug, { method: 'DELETE' }), 'portfolios', 'Portfolio deleted')}>Delete</button></div>
      ))}
    </Card>
  );
}

function Log() {
  const list = usePagedList('log', { sortBy: 'id', order: 'desc' });
  return (
    <Card title="Activity log">
      <ListBar list={list} />
      <div className="table-wrap"><table className="table"><thead><tr>
        <SortHeader label="When" field="createdAt" sort={list.sort} onSort={list.toggleSort} />
        <SortHeader label="Action" field="action" sort={list.sort} onSort={list.toggleSort} />
        <SortHeader label="User" field="userName" sort={list.sort} onSort={list.toggleSort} /><th>Detail</th></tr></thead><tbody>
        {(list.rows || []).map((l) => <tr key={l.id}><td>{fmt(l.createdAt)}</td><td><b>{l.action}</b></td><td>{l.userName || '-'}</td><td className="muted">{l.detail}</td></tr>)}
      </tbody></table></div>
      <Pagination pagination={list.pagination} onPage={list.setPage} onSize={list.setPageSize} />
    </Card>
  );
}

export function Community() {
  const [sent, setSent] = useState([]), [err, setErr] = useState('');
  const loadSent = useCallback(() => api('/api/cc/mentor-requests').then((r) => setSent(r.requests)).catch(() => {}), []);
  useEffect(() => { loadSent(); }, [loadSent]);
  useLiveTopic(['mentor'], loadSent); // an administrator approved or declined a request: show it now
  const request = async (name) => { setErr(''); try { await api('/api/cc/mentor-requests', { method: 'POST', body: { mentor: name } }); await loadSent(); } catch (e) { setErr(e.message); } };
  const statusOf = (name) => (sent.find((x) => x.mentor === name) || {}).status;
  return (
    <Page title="Community & Mentors" hint="Connect with mentors in your field (sample profiles). Requests are saved and reviewed by an administrator.">
      {err && <p className="error">{err}</p>}
      <div className="grid two">
        {MENTORS.map((m) => (
          <Card key={m.name} title={m.name}>
            <p className="muted">{m.role}</p>
            <div className="chips">{m.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>
            {statusOf(m.name)
              ? <Chip tone={statusOf(m.name) === 'approved' ? 'good' : statusOf(m.name) === 'declined' ? 'warn' : ''}>Request {statusOf(m.name)}</Chip>
              : <button className="btn" onClick={() => request(m.name)}>Request mentorship</button>}
          </Card>
        ))}
      </div>
    </Page>
  );
}
