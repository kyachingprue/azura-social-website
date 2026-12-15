interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  valueFormatter?: (val: number) => string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md dark:border-slate-700 dark:bg-[#0B1426]">
      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-xs"
                style={{backgroundColor: entry.color || '#2563EB'}}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
              {typeof entry.value === 'number' && valueFormatter
                ? valueFormatter(entry.value)
                : Number(entry.value ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
