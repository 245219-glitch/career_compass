// Page controls for server-paginated lists. The numbers come from the backend (`pagination` in the API response).
function Pagination({ pagination, onPage, onSize, sizes = [5, 10, 25, 50] }) {
  if (!pagination) return null;
  const { page, limit, totalRecords, totalPages } = pagination;
  const from = totalRecords ? (page - 1) * limit + 1 : 0, to = Math.min(page * limit, totalRecords);
  return (
    <nav className="pager" aria-label="Pagination">
      <span className="muted">{from}-{to} of {totalRecords}</span>
      <div className="row">
        <label className="muted">Rows <select value={limit} onChange={(e) => onSize(Number(e.target.value))}>{sizes.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => onPage(1)} aria-label="First page">«</button>
        <button type="button" className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span>Page <b>{page}</b> of {totalPages}</span>
        <button type="button" className="btn ghost" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
        <button type="button" className="btn ghost" disabled={page >= totalPages} onClick={() => onPage(totalPages)} aria-label="Last page">»</button>
      </div>
    </nav>
  );
}

export default Pagination;
