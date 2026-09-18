import { prisma } from "./db";
import type { Section } from "./schema/sections";
import { SECTION_TYPE_LABELS } from "./schema/sections";

export type SectionEngagement = {
  sectionId: string;
  label: string;
  totalMs: number;
  views: number;
};

export type ProposalAnalytics = {
  pageViews: number;
  uniqueVisitors: number;
  totalEngagedMs: number;
  sections: SectionEngagement[];
  viewsByDay: { date: string; views: number }[];
};

function sectionLabel(section: Section): string {
  if ("heading" in section && section.heading) return section.heading;
  if (section.type === "cover") return section.headline;
  return SECTION_TYPE_LABELS[section.type];
}

export async function getProposalAnalytics(
  proposalId: string,
  sections: Section[]
): Promise<ProposalAnalytics> {
  const [pageViews, sessions, sectionTimes, dailyRows] = await Promise.all([
    prisma.viewEvent.count({ where: { proposalId, type: "page_view" } }),
    prisma.viewEvent.groupBy({ by: ["sessionId"], where: { proposalId } }),
    prisma.viewEvent.groupBy({
      by: ["sectionId"],
      where: { proposalId, type: "section_time" },
      _sum: { durationMs: true },
      _count: { _all: true },
    }),
    prisma.$queryRaw<{ day: Date; views: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS views
      FROM "ViewEvent"
      WHERE "proposalId" = ${proposalId} AND "type" = 'page_view'
      GROUP BY 1
      ORDER BY 1 ASC
    `,
  ]);

  const timeBySection = new Map(
    sectionTimes
      .filter((row): row is typeof row & { sectionId: string } => row.sectionId !== null)
      .map((row) => [
        row.sectionId,
        { totalMs: row._sum.durationMs ?? 0, views: row._count._all },
      ])
  );

  // Driven by the proposal's own section order, so the chart reads top-to-bottom
  // like the document and includes sections nobody reached (zero time).
  const sectionEngagement = sections.map((section) => {
    const stats = timeBySection.get(section.id);
    return {
      sectionId: section.id,
      label: sectionLabel(section),
      totalMs: stats?.totalMs ?? 0,
      views: stats?.views ?? 0,
    };
  });

  return {
    pageViews,
    uniqueVisitors: sessions.length,
    totalEngagedMs: sectionEngagement.reduce((sum, section) => sum + section.totalMs, 0),
    sections: sectionEngagement,
    viewsByDay: dailyRows.map((row) => ({
      date: row.day.toISOString().slice(0, 10),
      views: Number(row.views),
    })),
  };
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return "0s";
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
