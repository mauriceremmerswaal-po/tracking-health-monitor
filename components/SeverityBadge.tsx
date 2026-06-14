import type { FindingSeverity, FindingStatus } from "../lib/types.ts";

const severityClass: Record<FindingSeverity, string> = {
  critical: "border-critical/30 bg-red-50 text-critical",
  warning: "border-warning/30 bg-amber-50 text-warning",
  info: "border-slate-300 bg-slate-50 text-slate-700"
};

const statusClass: Record<FindingStatus, string> = {
  open: "border-critical/30 bg-red-50 text-critical",
  acknowledged: "border-blue-300 bg-blue-50 text-blue-800",
  resolved: "border-ok/30 bg-emerald-50 text-ok",
  false_positive: "border-slate-300 bg-slate-50 text-slate-700"
};

export function SeverityBadge({ severity }: { severity: FindingSeverity }) {
  return <span className={`rounded border px-2 py-1 text-xs font-medium ${severityClass[severity]}`}>{severity}</span>;
}

export function StatusBadge({ status }: { status: FindingStatus }) {
  return <span className={`rounded border px-2 py-1 text-xs font-medium ${statusClass[status]}`}>{status.replace("_", " ")}</span>;
}
