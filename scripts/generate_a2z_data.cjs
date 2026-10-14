const fs = require("fs");

const finalData = JSON.parse(
  fs.readFileSync(
    "C:/Users/biswa/.gemini/antigravity/brain/c12076f7-46e1-444d-bc39-b63cd0f4cd86/scratch/final_a2z_495.json",
    "utf8",
  ),
);

// Topic ranges mapping to clean standard DSA topics
function getTopic(idx, name, origCategory) {
  if (idx >= 1 && idx <= 10) return "Fundamentals";
  if (idx >= 11 && idx <= 34) return "Patterns";
  if (idx >= 35 && idx <= 40) return "Fundamentals";
  if (idx >= 41 && idx <= 43) return "Hashing";
  if (idx >= 44 && idx <= 56) return "Basic Maths";
  if (idx >= 57 && idx <= 63) return "Basic Arrays";
  if (idx >= 64 && idx <= 71) return "Basic Strings";
  if (idx >= 72 && idx <= 83) return "Basic Recursion";
  if (idx >= 84 && idx <= 90) return "Sorting";
  if (idx >= 91 && idx <= 127) return "Arrays";
  if (idx >= 128 && idx <= 159) return "Binary Search";
  if (idx >= 160 && idx <= 184) return "Recursion";
  if (idx >= 185 && idx <= 239) return "Linked List";
  if (idx >= 240 && idx <= 256) return "Bit Manipulation";
  if (idx >= 257 && idx <= 270) return "Greedy";
  if (idx >= 271 && idx <= 280) return "Sliding Window & Two Pointer";
  if (idx >= 281 && idx <= 304) return "Stack and Queues";
  if (idx >= 305 && idx <= 345) return "Binary Trees";
  if (idx >= 346 && idx <= 359) return "Binary Search Trees";
  if (idx >= 360 && idx <= 377) return "Heaps";
  if (idx >= 378 && idx <= 421) return "Graphs";
  if (idx >= 422 && idx <= 474) return "Dynamic Programming";
  if (idx >= 475 && idx <= 480) return "Tries";
  if (idx >= 481 && idx <= 483) return "Strings Advanced";
  if (idx >= 484 && idx <= 489) return "String Algorithms";
  if (idx >= 490 && idx <= 495) return "Number Theory";
  return origCategory || "DSA";
}

const formattedProblems = finalData.map((item) => {
  const topic = getTopic(item.index, item.name, item.category);
  const tufArticle = item.blogUrl ? `https://takeuforward.org${item.blogUrl}` : null;

  return {
    id: item.id,
    index: item.index,
    slug: item.slug,
    name: item.name,
    difficulty: item.difficulty,
    section: topic,
    tufUrl: item.tufUrl || null,
    tufArticle: tufArticle,
    lcUrl: item.lcUrl || null,
    ytUrl: item.ytUrl || null,
    link: item.tufUrl || null,
  };
});

console.log("Total problems:", formattedProblems.length);
console.log("Sample problem 1 (Breaking The Myth):", formattedProblems[0]);
console.log(
  "Sample problem with article & LC:",
  formattedProblems.find((p) => p.tufArticle && p.lcUrl),
);

// Generate the TypeScript file content
const tsContent = `// Official Striver A2Z DSA Sheet Dataset (495 problems & topics)
// Source: https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet

export type A2ZDifficulty = "Easy" | "Medium" | "Hard";

export type A2ZProblem = {
  id: string;
  index: number;
  slug: string;
  name: string;
  difficulty: A2ZDifficulty;
  section: string;
  tufUrl?: string | null;
  tufArticle?: string | null;
  lcUrl?: string | null;
  ytUrl?: string | null;
  link?: string | null;
};

export const A2Z_PROBLEMS: A2ZProblem[] = ${JSON.stringify(formattedProblems, null, 2)};
`;

fs.writeFileSync("src/data/striverA2z.ts", tsContent, "utf8");
console.log("Successfully wrote src/data/striverA2z.ts!");
