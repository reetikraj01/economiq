import type { Metadata } from "next";
import { getObservations, getRegistry } from "@/lib/data";
import { INDICATOR_CATEGORY_LABELS } from "@/lib/format";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Economic Data Archive" };

export default function ArchivePage() {
  const reg = new Map(getRegistry().map((r) => [r.indicator_id, r.category]));
  const rows = getObservations().map((o) => ({ ...o, category: reg.get(o.indicator_id) ?? "other" }));
  const earliest = rows.reduce((m, r) => (r.period_start < m ? r.period_start : m), "9999");
  return (
    <div>
      <PageHeader title="Economic Data Archive" finding={<>{rows.length} stored observations across {reg.size} indicators, from {earliest.slice(0, 7)} onwards – nothing is ever overwritten.</>}>
        Revisions are added as new rows that point to the value they replace. Filter, then copy or download the rows as CSV (the download works on the deployed site; some previews block downloads).
      </PageHeader>
      <ArchiveExplorer rows={rows} categories={INDICATOR_CATEGORY_LABELS} />
    </div>
  );
}
