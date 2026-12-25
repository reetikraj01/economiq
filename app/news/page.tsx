import type { Metadata } from "next";
import { getArticles, getCompanies, getSectors, getStatus } from "@/lib/data";
import { fmtDateTime } from "@/lib/format";
import { NewsFeed } from "@/components/NewsFeed";
import { NewsDesk } from "@/components/NewsDesk";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Business Newsroom" };

export default function News() {
  const articles = getArticles();
  const status = getStatus();
  return (
    <div>
      <PageHeader title="Business Newsroom" finding="Today's important stories for GD and PI, plus the sourced news archive.">
        Two sources: the <a href="#desk" className="text-accent hover:underline">live news desk</a> (Claude searches the web when you press a button, in the Claude-hosted copy) and the automatic archive below (news feeds collected every morning in the GitHub version; duplicates, recycled and undated stories removed). Archive: {articles.length} stories, last collection {fmtDateTime(status.last_successful_collection)}.
      </PageHeader>
      <div className="mb-6"><NewsDesk /></div>
      <h2 className="mb-2 text-base font-semibold text-ink">News archive</h2>
      <NewsFeed articles={articles} sectors={getSectors().sectors.map((s) => ({ id: s.id, name: s.name }))} companies={getCompanies().map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
