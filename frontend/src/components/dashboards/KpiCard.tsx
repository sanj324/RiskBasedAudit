type KpiCardProps = {
  label: string;
  value: number;
  format?: "number" | "percent";
};

export function KpiCard({ label, value, format = "number" }: KpiCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">
        {format === "percent" ? `${value.toFixed(2)}%` : value.toLocaleString("en-IN")}
      </p>
    </article>
  );
}
