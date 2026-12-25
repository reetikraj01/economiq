import Link from "next/link";
import type { Metadata } from "next";
import { getGd } from "@/lib/data";
import { GdExplorer } from "@/components/GdExplorer";
import { Callout, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "GD Intelligence" };

export default function Gd() {
  const { topics } = getGd();
  const ai = topics.filter((t) => t.provenance === "ai_generated_practice").length;
  return (
    <div className="space-y-4">
      <PageHeader title="GD Intelligence" finding={<>{ai} practice topics built from this month’s sourced data, kept strictly apart from verified past GD topics.</>}>
        Each practice topic gives background, why it matters now, sourced statistics, arguments on both sides, stakeholders, business and rural implications, and a balanced conclusion. For fresh material, the <Link href="/news/#desk" className="text-accent hover:underline">live news desk</Link> gives every new story a GD angle and a likely PI question, and each <Link href="/indicators/" className="text-accent hover:underline">indicator explainer</Link> ends with GD-ready lines.
      </PageHeader>
      <Callout tone="warn" title="Read the label before you quote a topic">
        “AI-generated practice topic” means ECONOMIQ wrote it to help you practise. It has not been verified as a topic any company or institute used. Verified topics are added only with a source.
      </Callout>
      <GdExplorer topics={topics} />
    </div>
  );
}
