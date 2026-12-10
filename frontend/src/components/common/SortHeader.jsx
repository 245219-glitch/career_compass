// Clickable table header: click to sort ascending, click again for descending. Sorting is done by the server.
function SortHeader({ label, field, sort, onSort }) {
  const active = sort.sortBy === field;
  return (
    <th aria-sort={active ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sort-btn" onClick={() => onSort(field)}>{label}<span aria-hidden="true">{active ? (sort.order === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span></button>
    </th>
  );
}

export default SortHeader;
