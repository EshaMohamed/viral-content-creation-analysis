export type AppPage = "studio" | "analysis" | "generate";

export interface PageMeta {
  id: AppPage;
  step: string;
  label: string;
  description: string;
}

export const APP_PAGES: PageMeta[] = [
  {
    id: "studio",
    step: "01",
    label: "3D Studio",
    description: "Explore the interactive workspace",
  },
  {
    id: "analysis",
    step: "02",
    label: "Analysis",
    description: "Paste script & inspect pie-chart scores",
  },
  {
    id: "generate",
    step: "03",
    label: "Generate",
    description: "3 updated scripts in English, Tanglish, or Tamil",
  },
];

export function parsePageFromHash(hash: string, analysisDone: boolean): AppPage {
  const cleaned = hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (cleaned === "analysis" || cleaned === "input") {
    return "analysis";
  }
  if (cleaned === "generate" || cleaned === "generation") {
    return analysisDone ? "generate" : "analysis";
  }
  return "studio";
}

export function resolvePageForZone(
  zoneSection: "input" | "analysis" | "generation",
  analysisDone: boolean,
): AppPage {
  if (zoneSection === "generation") {
    return analysisDone ? "generate" : "analysis";
  }
  return "analysis";
}

export function getPageHash(page: AppPage): string {
  return `#${page}`;
}
