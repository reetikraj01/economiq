import type { Metadata } from "next";
import { getArticles, getCompanies, getRecruitmentContext, getSectors } from "@/lib/data";
import { CompanyExplorer } from "@/components/CompanyExplorer";
import { Callout, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Corporate Intelligence" };

export default function Companies() {
  const companies = getCompanies();
  const latestNews: Record<string, string> = {};
  for (const a of getArticles()) for (const id of a.related_companies) if (!latestNews[id] || a.publication_timestamp > latestNews[id]) latestNews[id] = a.publication_timestamp;
  const rc = getRecruitmentContext();
  const documented = companies.filter((c) => c.recruitment.status === "documented_2023_25").length;
  return (
    <div className="space-y-4">
      <PageHeader title="Corporate Intelligence" finding={<>{companies.length} company profiles – {documented} from your TSU/IRMA recruiter brief, the rest tracked for FMCG and quick-commerce intelligence.</>}>
        Filter by sector, recruitment history and news date; tick up to three to compare. You can add or remove recruiters for your own list.
      </PageHeader>
      <Callout tone="warn" title="Historical recruitment ≠ future recruitment">{companies[0].recruitment.note} {rc.source_note}</Callout>
      <CompanyExplorer companies={companies} sectors={getSectors().sectors.map((s) => ({ id: s.id, name: s.name }))} latestNews={latestNews} />
    </div>
  );
}
