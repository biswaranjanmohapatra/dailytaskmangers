// Signs in to the same account in the Android app and on the website, and checks that tasks, the
// streak and the phone's reminders follow. Needs a local Supabase (never the production one), the
// website built for it on http://localhost:5199, and a phone or emulator with the debug app.
//
//   SUPABASE_URL=... SERVICE_KEY=... node mobile/account-test.mjs [--no-phone]
import { execFileSync } from "node:child_process";
import { _android, chromium } from "playwright";

const APP = "io.github.biswaranjanmohapatra.dailytaskmanager";
const SITE = "http://localhost:5199";
const { SUPABASE_URL, SERVICE_KEY } = process.env;
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(SUPABASE_URL ?? "")) {
  throw new Error("This test creates an account, so it only runs against a local Supabase.");
}
const withPhone = !process.argv.includes("--no-phone");
const email = `test-${Date.now()}@example.com`;
const password = `Test-${crypto.randomUUID()}`;

const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pass = (text) => console.log(`PASS: ${text}`);
async function until(what, check, seconds = 60) {
  const end = Date.now() + seconds * 1000;
  let last;
  while (Date.now() < end) {
    last = await check().catch((e) => e);
    if (last === true) return;
    await sleep(1000);
  }
  throw new Error(`FAIL: ${what} (last: ${String(last).slice(0, 300)})`);
}

const admin = { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` };
const created = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
  method: "POST",
  headers: { ...admin, "content-type": "application/json" },
  body: JSON.stringify({ email, password, email_confirm: true }),
});
if (!created.ok) throw new Error(`Could not create the test account: ${await created.text()}`);
const { id: userId } = await created.json();
const rows = async (table) =>
  (await fetch(`${SUPABASE_URL}/rest/v1/${table}?user_id=eq.${userId}`, { headers: admin })).json();

async function signIn(page, secret) {
  await page.goto(`${SITE}/login`);
  await page.waitForLoadState("networkidle");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(secret);
  await page.locator("form button[type=submit]").click();
}
async function addTask(page, title) {
  await page.goto(`${SITE}/tasks`);
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder(/Task title/).fill(title);
  await page.getByRole("button", { name: "+ Add Task" }).click();
}
const taskRow = (page, title) => page.locator("tr", { hasText: title });

const browser = await chromium.launch(process.env.CHROME ? { channel: process.env.CHROME } : {});
const web = await (await browser.newContext()).newPage();

let app;
async function openApp() {
  adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
  const [device] = await _android.devices();
  const view = await device.webView({ pkg: APP }, { timeout: 60000 });
  app = await view.page();
}
if (withPhone) {
  adb("shell", "pm", "clear", APP);
  adb("shell", "pm", "grant", APP, "android.permission.POST_NOTIFICATIONS");
  await openApp();
} else {
  app = await (await browser.newContext()).newPage();
}
const stored = () =>
  adb("shell", "cat", `/data/data/${APP}/shared_prefs/reminders.xml`).replaceAll("&quot;", '"');
const reminders = async (what, check) => {
  if (withPhone) await until(what, async () => check(stored()));
};

await signIn(web, "wrong-password-1");
await web.getByText("Incorrect email or password.").waitFor({ timeout: 15000 });
pass("a wrong password is refused");

await signIn(app, password);
await app.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
await app.goto(`${SITE}/today`);
await app.getByRole("button", { name: /Start my 180-day roadmap/ }).click({ timeout: 30000 });
await until("the plan is stored in the account", async () => !!(await rows("user_state"))[0]?.plan);
await reminders("the plan reached the phone's reminders", (s) => /"pending":\["/.test(s));
pass(`sign-in in the ${withPhone ? "Android app" : "app page"}; the plan is saved to the account`);

await signIn(web, password);
await web.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
await web.goto(`${SITE}/today`);
await web.getByLabel("Daily streak").waitFor({ timeout: 30000 });
const start = (page) =>
  page.evaluate(() => JSON.parse(localStorage["sde-planner-v1"]).plan.startDate);
if ((await start(web)) !== (await start(app))) throw new Error("FAIL: the two plans differ");
pass("sign-in on the website shows the same plan");

await addTask(app, "Added in the app");
await until("the app's task is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === "Added in the app"),
);
await web.goto(`${SITE}/tasks`);
await taskRow(web, "Added in the app").waitFor({ timeout: 20000 });
pass("a task added in the app appears on the website");

await addTask(web, "Added on the website");
await until("the website's task is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === "Added on the website"),
);
if (withPhone) {
  // The way a user meets it: the app was in the background and is opened again.
  // Playwright pretends that a page is always in front; the app must see the real state.
  const cdp = await app.context().newCDPSession(app);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
  await app.evaluate(() => {
    window.seen = [];
    document.addEventListener("visibilitychange", () =>
      window.seen.push([document.visibilityState, Date.now()]),
    );
  });
  adb("shell", "input", "keyevent", "KEYCODE_HOME");
  await sleep(25000);
  adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
  await sleep(2000);
  const seen = await app.evaluate(() => window.seen);
  console.log("    the app's page was:", JSON.stringify(seen));
  if (seen[0]?.[0] !== "hidden" || seen[1]?.[0] !== "visible") {
    throw new Error("FAIL: the page did not notice that the app was left and opened again");
  }
} else {
  await app.goto(`${SITE}/tasks`);
}
await taskRow(app, "Added on the website").waitFor({ timeout: 30000 });
await reminders("the website's task is in the reminders", (s) =>
  s.includes("Added on the website"),
);
pass("a task added on the website appears in the app and its reminders after returning to it");

await taskRow(app, "Added on the website").locator("button").first().click();
await until("the completion is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === "Added on the website" && t.done),
);
await reminders("a finished task left the reminders", (s) => !s.includes("Added on the website"));
await web.goto(`${SITE}/tasks`);
await web.getByRole("button", { name: /Completed/ }).click();
await taskRow(web, "Added on the website").waitFor({ timeout: 20000 });
pass("a task completed in the app is completed on the website and no longer in the reminders");

await web.getByRole("button", { name: /Open Tasks/ }).click();
await taskRow(web, "Added in the app").getByTitle("Delete task").click();
await until(
  "the deletion is in the account",
  async () => !(await rows("tasks")).some((t) => t.title === "Added in the app"),
);
pass("a deleted task is removed from the account");

// Finish the whole day in the app; the streak must reach the account and the website.
await app.goto(`${SITE}/today`);
await app.getByLabel("Daily streak").waitFor({ timeout: 30000 });
await app.waitForLoadState("networkidle");
await until(
  "every task of the day is finished",
  async () => {
    await app.evaluate(() => {
      const open = [...document.querySelectorAll("tbody tr")].find(
        (r) => !/emerald/.test(r.className),
      );
      open?.querySelector("button")?.click();
    });
    return /100%/.test(await app.getByLabel("Daily streak").innerText());
  },
  90,
);
await until("the streak day is in the account", async () =>
  (await rows("day_logs")).some((d) => d.log?.streak?.qualified === true),
);
await web.goto(`${SITE}/today`);
await until("the website shows the streak", async () =>
  /1 day\b/.test(await web.getByLabel("Daily streak").innerText()),
);
pass("the streak earned in the app shows on the website");

if (withPhone) {
  adb("shell", "am", "force-stop", APP);
  await sleep(3000);
  await openApp();
  await until("the streak after a restart", async () =>
    /1 day\b/.test(await app.getByLabel("Daily streak").innerText({ timeout: 5000 })),
  );
  pass("after an app restart the user is still signed in and the streak is there");
}

await app.evaluate(() => {
  const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"));
  if (!key) throw new Error("not signed in");
});
console.log("ACCOUNT TEST OK");
await browser.close();
process.exit(0);
