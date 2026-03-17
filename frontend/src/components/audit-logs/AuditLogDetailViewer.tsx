type AuditLogDetailViewerProps = {
  item: Record<string, unknown> | null;
};

export function AuditLogDetailViewer({ item }: AuditLogDetailViewerProps) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <h3 className="text-lg font-semibold text-slate-950">Audit Log Detail</h3>
      {item ? (
        <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
          {JSON.stringify(item, null, 2)}
        </pre>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Select a log entry to inspect its full detail.</p>
      )}
    </section>
  );
}
