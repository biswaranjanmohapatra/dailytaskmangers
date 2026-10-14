// Official learning resources for Tailwind CSS, React, and Node.js
// URLs are strictly preserved and verified.

export type DevResource = {
  id: string;
  category: "Tailwind CSS" | "React" | "Node.js";
  title: string;
  type: "Documentation" | "Video Tutorial";
  url: string;
  plannedDate: string;
  isExternalDoc?: boolean;
  isYouTube?: boolean;
};

export const DEV_RESOURCES: DevResource[] = [
  {
    id: "dev-tailwind-docs",
    category: "Tailwind CSS",
    title: "Tailwind CSS — Official Documentation",
    type: "Documentation",
    url: "https://tailwindcss.com/docs/",
    plannedDate: "2026-10-30",
    isExternalDoc: true,
  },
  {
    id: "dev-tailwind-video",
    category: "Tailwind CSS",
    title: "Tailwind CSS — Video Tutorial",
    type: "Video Tutorial",
    url: "https://youtu.be/6a8CNTk9yo4",
    plannedDate: "2026-10-31",
    isYouTube: true,
  },
  {
    id: "dev-react-video",
    category: "React",
    title: "React.js — Video Tutorial",
    type: "Video Tutorial",
    url: "https://youtu.be/3LRZRSIh_KE",
    plannedDate: "2026-11-24",
    isYouTube: true,
  },
  {
    id: "dev-node-video",
    category: "Node.js",
    title: "Node.js — Video Tutorial",
    type: "Video Tutorial",
    url: "https://youtu.be/0IciwnJ6PJI",
    plannedDate: "2026-11-30",
    isYouTube: true,
  },
];
