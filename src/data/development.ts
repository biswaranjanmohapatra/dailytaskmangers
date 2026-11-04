// Development learning resources: videos, courses, documentation and guides.
//
// Every URL below is used exactly as supplied by the project owner (including YouTube `?si=`
// share parameters). Titles are neutral labels - the app does not know, and does not invent,
// the real video titles, durations, descriptions or thumbnails.
//
// IDs are stable and are the keys under which a user's progress and notes are stored
// (state.items["development"][id]). Never rename or reuse an id.

export type DevCategory = "Tailwind CSS" | "React" | "Node.js" | "Java" | "Python";
export type DevResourceKind = "video" | "course" | "documentation" | "guide";

export type DevResource = {
  /** Stable id - also the persistence key for status, notes and dates. */
  id: string;
  category: DevCategory;
  /** Technology label shown on the row. */
  techName: string;
  title: string;
  kind: DevResourceKind;
  /** Badge label shown on the row. */
  resourceType: "VIDEO" | "COURSE" | "DOCUMENTATION" | "GUIDE";
  /** Legacy `type` label consumed by the generic tracker table. */
  type: "Video Tutorial" | "Course" | "Documentation" | "Guide";
  /** Display number for the ordered video list ("01", "02", ...). */
  videoNumber?: string;
  url: string;
  /**
   * Default "planned" date shown for people on the original fixed 28-Sep-2026 plan. Only
   * resources that already existed carry one. New-plan users never see it: their planned dates
   * come from their own schedule.
   */
  legacyPlannedDate?: string;
  isExternalDoc?: boolean;
  isYouTube?: boolean;
  /** Present only for resources added in the SDE-prep upgrade. */
  addedOn?: string;
};

const ADDED = "2026-10-28";

// ── Videos (display order: React, Node, Java, then the pre-existing Tailwind video) ──────────

const reactVideo: DevResource = {
  id: "dev-react-video",
  category: "React",
  techName: "React.js",
  title: "React.js - Video Tutorial",
  kind: "video",
  resourceType: "VIDEO",
  type: "Video Tutorial",
  videoNumber: "01",
  url: "https://youtu.be/3LRZRSIh_KE?si=h3Vb6Dzucaxp93Ee",
  legacyPlannedDate: "2026-11-24",
  isYouTube: true,
};

const nodeVideo: DevResource = {
  id: "dev-node-video",
  category: "Node.js",
  techName: "Node.js",
  title: "Node.js - Video Tutorial",
  kind: "video",
  resourceType: "VIDEO",
  type: "Video Tutorial",
  videoNumber: "02",
  url: "https://youtu.be/0IciwnJ6PJI?si=mU-3p-jsfOsL5RIt",
  legacyPlannedDate: "2026-11-30",
  isYouTube: true,
};

const javaVideo: DevResource = {
  id: "dev-java-video",
  category: "Java",
  techName: "Java",
  title: "Java - Video Tutorial",
  kind: "video",
  resourceType: "VIDEO",
  type: "Video Tutorial",
  videoNumber: "03",
  url: "https://youtu.be/q6z_UCBM5Ek?si=mryReBir0bf5o9_h",
  isYouTube: true,
  addedOn: ADDED,
};

/** Pre-existing resource from the original app; kept (with its progress) after the upgrade. */
const tailwindVideo: DevResource = {
  id: "dev-tailwind-video",
  category: "Tailwind CSS",
  techName: "Tailwind CSS",
  title: "Tailwind CSS - Video Tutorial",
  kind: "video",
  resourceType: "VIDEO",
  type: "Video Tutorial",
  videoNumber: "04",
  url: "https://youtu.be/6a8CNTk9yo4",
  legacyPlannedDate: "2026-10-31",
  isYouTube: true,
};

// ── Courses ──────────────────────────────────────────────────────────────────────────────────

const pythonCourse: DevResource = {
  id: "dev-python-course",
  category: "Python",
  techName: "Python",
  title: "Python - BigBinary Academy Course",
  kind: "course",
  resourceType: "COURSE",
  type: "Course",
  url: "https://courses.bigbinaryacademy.com/learn-python/",
  addedOn: ADDED,
};

// ── Documentation & guides ───────────────────────────────────────────────────────────────────

const tailwindDocs: DevResource = {
  id: "dev-tailwind-docs",
  category: "Tailwind CSS",
  techName: "Tailwind CSS",
  title: "Tailwind CSS - Official Documentation",
  kind: "documentation",
  resourceType: "DOCUMENTATION",
  type: "Documentation",
  url: "https://tailwindcss.com/docs/",
  legacyPlannedDate: "2026-10-30",
  isExternalDoc: true,
};

const tailwindInstall: DevResource = {
  id: "dev-tailwind-install",
  category: "Tailwind CSS",
  techName: "Tailwind CSS",
  title: "Tailwind CSS - Installation Guide",
  kind: "guide",
  resourceType: "GUIDE",
  type: "Guide",
  url: "https://tailwindcss.com/docs/installation",
  isExternalDoc: true,
  addedOn: ADDED,
};

/**
 * Every development resource. Original four first, in their original order, so the sequential
 * labels in the generic tracker stay stable for existing users; new resources are appended.
 */
export const DEV_RESOURCES: DevResource[] = [
  tailwindDocs,
  tailwindVideo,
  reactVideo,
  nodeVideo,
  javaVideo,
  tailwindInstall,
  pythonCourse,
];

/** Videos in the order the Development page shows them: React, Node.js, Java, Tailwind. */
export const DEV_VIDEO_RESOURCES: DevResource[] = [reactVideo, nodeVideo, javaVideo, tailwindVideo];

export const DEV_COURSE_RESOURCES: DevResource[] = [pythonCourse];

export const DEV_DOC_RESOURCES: DevResource[] = [tailwindDocs, tailwindInstall];

const BY_ID = new Map(DEV_RESOURCES.map((resource) => [resource.id, resource]));

export function getDevResource(id: string): DevResource | undefined {
  return BY_ID.get(id);
}

/** URL of a development resource. Throws on an unknown id so a typo fails loudly in tests. */
export function devUrl(id: string): string {
  const resource = BY_ID.get(id);
  if (!resource) throw new Error(`Unknown development resource: ${id}`);
  return resource.url;
}
