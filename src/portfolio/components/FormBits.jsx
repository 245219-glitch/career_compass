import icons from '../data/icons.jsx';

export const Field = ({ label, children, hint }) => (<label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>);

// Editable list of rows (education, experience, certifications, achievements ...).
export function ListEditor({ items, fields, onChange, addLabel, blank }) {
  const set = (i, k, v) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <div>
      {items.length === 0 && <p className="muted">Nothing added yet.</p>}
      {items.map((it, i) => (
        <div key={i} className="row-edit">
          <div className="row-fields">{fields.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.area ? <textarea rows={f.rows || 2} value={it[f.key] || ''} placeholder={f.ph} onChange={(e) => set(i, f.key, e.target.value)} />
                : <input type="text" value={it[f.key] || ''} placeholder={f.ph} onChange={(e) => set(i, f.key, e.target.value)} />}
            </Field>))}</div>
          <button type="button" className="icon-button small danger" aria-label="Remove row" onClick={() => onChange(items.filter((_, j) => j !== i))}>{icons.trash}</button>
        </div>
      ))}
      <button type="button" className="btn-ghost small" onClick={() => onChange([...items, { ...blank }])}>{icons.plus} {addLabel}</button>
    </div>
  );
}
