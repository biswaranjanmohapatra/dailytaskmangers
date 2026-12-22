// Prints the public Supabase settings that the live website itself uses, as NAME=value lines, so that
// a test build uses the same project. Both values are public: every visitor's browser receives them.
const SITE = "https://dailytaskmangers.vercel.app";
const text = async (path) => (await fetch(SITE + path)).text();

const seen = new Set();
let code = "";
let next = [...(await text("/login")).matchAll(/\/assets\/[\w.-]+\.js/g)].map((m) => m[0]);
while (next.length) {
  next.forEach((path) => seen.add(path));
  const files = (await Promise.all(next.map(text))).join("\n");
  code += files;
  next = [...files.matchAll(/["'`/]([\w.-]+\.js)["'`]/g)].map((m) => `/assets/${m[1]}`);
  next = [...new Set(next)].filter((path) => !seen.has(path));
}
const only = (pattern) => {
  const found = [...new Set(code.match(pattern) ?? [])];
  if (found.length !== 1)
    throw new Error(`Expected one ${pattern} on the website, not ${found.length}`);
  return found[0];
};
const url = only(/https:\/\/[a-z0-9]{20}\.supabase\.co/g);
const key = only(/sb_publishable_[\w-]{20,}/g);
console.log(`VITE_SUPABASE_URL=${url}\nSUPABASE_URL=${url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${key}`);
