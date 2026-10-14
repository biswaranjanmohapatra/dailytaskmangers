const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const vercelStatic = path.join(root, ".vercel", "output", "static");
const outputPublic = path.join(root, ".output", "public");

const src = fs.existsSync(vercelStatic)
  ? vercelStatic
  : fs.existsSync(outputPublic)
    ? outputPublic
    : null;

if (src) {
  try {
    fs.mkdirSync(dist, { recursive: true });
    fs.cpSync(src, dist, { recursive: true, force: true });
    console.log(`[postbuild] Synced static assets to dist/ for hosting compatibility.`);
  } catch (err) {
    console.warn(`[postbuild] Warning: Could not sync to dist:`, err);
  }
}
