// Official learning resources for Tailwind CSS, React, and Node.js
// URLs are strictly preserved and verified.

export type DevResource = {
  id: string;
  category: "Tailwind CSS" | "React" | "Node.js";
  techName: string;
  title: string;
  type: "Documentation" | "Video Tutorial";
  resourceType: "VIDEO" | "DOCUMENTATION";
  videoNumber?: "01" | "02" | "03";
  url: string;
  plannedDate: string;
  isExternalDoc?: boolean;
  isYouTube?: boolean;
};

export interface DevVideoResource {
  id: string;
  number: "01" | "02" | "03";
  techName: string;
  title: string;
  resourceType: "VIDEO";
  url: string;
  plannedDate: string;
  category: "Tailwind CSS" | "React" | "Node.js";
}

export const DEV_VIDEO_RESOURCES: DevVideoResource[] = [
  {
    id: "dev-tailwind-video",
    number: "01",
    techName: "Tailwind CSS",
    title: "Tailwind CSS — Video Tutorial",
    resourceType: "VIDEO",
    url: "https://youtu.be/6a8CNTk9yo4",
    plannedDate: "2026-10-31",
    category: "Tailwind CSS",
  },
  {
    id: "dev-react-video",
    number: "02",
    techName: "React.js",
    title: "React.js — Video Tutorial",
    resourceType: "VIDEO",
    url: "https://youtu.be/3LRZRSIh_KE",
    plannedDate: "2026-11-24",
    category: "React",
  },
  {
    id: "dev-node-video",
    number: "03",
    techName: "Node.js",
    title: "Node.js — Video Tutorial",
    resourceType: "VIDEO",
    url: "https://youtu.be/0IciwnJ6PJI",
    plannedDate: "2026-11-30",
    category: "Node.js",
  },
];

export const DEV_RESOURCES: DevResource[] = [
  {
    id: "dev-tailwind-docs",
    category: "Tailwind CSS",
    techName: "Tailwind CSS",
    title: "Tailwind CSS — Official Documentation",
    type: "Documentation",
    resourceType: "DOCUMENTATION",
    url: "https://tailwindcss.com/docs/",
    plannedDate: "2026-10-30",
    isExternalDoc: true,
  },
  {
    id: "dev-tailwind-video",
    category: "Tailwind CSS",
    techName: "Tailwind CSS",
    title: "Tailwind CSS — Video Tutorial",
    type: "Video Tutorial",
    resourceType: "VIDEO",
    videoNumber: "01",
    url: "https://youtu.be/6a8CNTk9yo4",
    plannedDate: "2026-10-31",
    isYouTube: true,
  },
  {
    id: "dev-react-video",
    category: "React",
    techName: "React.js",
    title: "React.js — Video Tutorial",
    type: "Video Tutorial",
    resourceType: "VIDEO",
    videoNumber: "02",
    url: "https://youtu.be/3LRZRSIh_KE",
    plannedDate: "2026-11-24",
    isYouTube: true,
  },
  {
    id: "dev-node-video",
    category: "Node.js",
    techName: "Node.js",
    title: "Node.js — Video Tutorial",
    type: "Video Tutorial",
    resourceType: "VIDEO",
    videoNumber: "03",
    url: "https://youtu.be/0IciwnJ6PJI",
    plannedDate: "2026-11-30",
    isYouTube: true,
  },
];
