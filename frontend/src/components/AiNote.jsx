// Status line under every AI-powered result: loading, error (with the fallback notice) or "AI-generated" + refresh button.
function AiNote({ loading, error, data, onRefresh, usingFallback }) {
  if (loading) return <p className="muted" role="status"><span className="spinner small"></span> Asking the AI...</p>;
  if (error) return <p className="error" role="alert">{error}{usingFallback ? ' Showing the saved catalog data instead.' : ''}</p>;
  if (!data) return null;
  return (
    <p className="muted">
      AI-generated estimate ({data.model}{data.cached ? ', saved answer' : ''}), not official statistics.{' '}
      {onRefresh && <button type="button" className="btn ghost" onClick={onRefresh}>Ask again</button>}
    </p>
  );
}

export default AiNote;
