import { useCallback, useEffect, useState } from 'react';
import { listAdmin } from '../services/adminService.js';
import { useDebounce } from './useDebounce.js';
import { useLiveTopic } from './useLive.js';

const TOPIC = { 'mentor-requests': 'mentor' }; // API resource name -> live-update topic (the others use the same name)

// Loads one page of an administrator list from the server and keeps page, page size, sorting and search in state.
// Pagination and sorting happen in the database (backend), never by slicing an array in the browser.
// The list also reloads by itself when the server announces a change to this resource (live updates).
//   const list = usePagedList('users', { sortBy: 'name' });  ->  list.rows, list.pagination, list.setPage, list.toggleSort('email') ...
export function usePagedList(resource, { sortBy = 'id', order = 'asc', limit = 10 } = {}) {
  const [page, setPage] = useState(1), [pageSize, setPageSize] = useState(limit);
  const [sort, setSort] = useState({ sortBy, order }), [q, setQ] = useState('');
  const [result, setResult] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const search = useDebounce(q, 400);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const r = await listAdmin(resource, { page, limit: pageSize, sortBy: sort.sortBy, order: sort.order, q: search });
      if (!r.data.length && page > 1) { setPage(Math.max(1, r.pagination.totalPages)); return; } // the last page became empty (e.g. after a delete)
      setResult(r); setError('');
    } catch (e) { setError(e.message); }
    setLoading(false);
  }, [resource, page, pageSize, sort, search]);
  useEffect(() => { reload(); }, [reload]);
  useLiveTopic([TOPIC[resource] || resource], reload);

  // Click a column: first ascending, then descending. Changing the sort returns to page 1 so the results stay predictable.
  const toggleSort = (key) => { setSort((s) => (s.sortBy === key ? { sortBy: key, order: s.order === 'asc' ? 'desc' : 'asc' } : { sortBy: key, order: 'asc' })); setPage(1); };
  const changeSearch = (v) => { setQ(v); setPage(1); };
  const changeSize = (n) => { setPageSize(n); setPage(1); };

  return { rows: result ? result.data : null, pagination: result ? result.pagination : null, sort, q, error, loading, setPage, setPageSize: changeSize, setQ: changeSearch, toggleSort, reload };
}