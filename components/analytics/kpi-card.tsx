import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export function KpiCard({
  label,
  value,
  detail,
  comparison,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  comparison?: { label: string; value: string; detail?: string };
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium uppercase tracking-normal text-zinc-500">
          {label}
        </p>
        <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
        {detail ? <p className="mt-1 text-xs text-zinc-500">{detail}</p> : null}
        {comparison ? (
          <dl className="mt-3 border-t border-zinc-100 pt-2">
            <dt className="text-xs font-medium text-zinc-500">{comparison.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold tabular-nums text-zinc-800">
              {comparison.value}
            </dd>
            {comparison.detail ? (
              <dd className="mt-1 text-xs text-zinc-500">{comparison.detail}</dd>
            ) : null}
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
}
