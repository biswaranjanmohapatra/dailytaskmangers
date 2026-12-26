// Signs in to the same account in the Android app and on the website, and checks that tasks, the
// streak and the phone's reminders follow. Needs a local Supabase, the website built for it on
// http://localhost:5199, and a phone or emulator with the debug app.
//
//   SUPABASE_URL=... SERVICE_KEY=... node mobile/account-test.mjs [--no-phone]
//
// With TEST_EMAIL and TEST_PASSWORD it runs against the website's real Supabase project instead. It
// then has no more rights than that one user, and refuses an account that may hold real data.
import { execFileSync } from "node:child_process";
import { _android, chromium } from "playwright";

const APP = "io.github.biswaranjanmohapatra.dailytaskmanager";
const SITE = "http://localhost:5199";
const { SUPABASE_URL, SERVICE_KEY, VITE_SUPABASE_PUBLISHABLE_KEY, TEST_EMAIL, TEST_PASSWORD } =
  process.env;
const real = !!TEST_EMAIL;
if (!real && !/^http:\/\/(localhost|127\.0\.0\.1):/.test(SUPABASE_URL ?? "")) {
  throw new Error("This test creates an account, so it only runs against a local Supabase.");
}
/** When the test account was agreed on. An older account belongs to someone and is refused. */
const REAL_TEST_ACCOUNTS_SINCE = Date.parse("2026-12-22T09:28:00Z");
const withPhone = !process.argv.includes("--no-phone");
const email = real ? TEST_EMAIL : `test-${Date.now()}@example.com`;
const password = real ? TEST_PASSWORD : `Test-${crypto.randomUUID()}`;
const run = Date.now().toString(36);
const IN_APP = `Added in the app ${run}`;
const ON_WEBSITE = `Added on the website ${run}`;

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

let reader; // the headers for reading the account's rows
let userId;
async function readAsTestUser() {
  const answer = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: VITE_SUPABASE_PUBLISHABLE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const { access_token, user, error_code } = await answer.json();
  if (!answer.ok) throw new Error(`The test account could not sign in: ${error_code}`);
  if (!(Date.parse(user.created_at) > REAL_TEST_ACCOUNTS_SINCE)) {
    throw new Error("This account is older than the test, so it may hold real data. Not touched.");
  }
  userId = user.id;
  reader = { apikey: VITE_SUPABASE_PUBLISHABLE_KEY, authorization: `Bearer ${access_token}` };
}
if (real) {
  await readAsTestUser();
} else {
  reader = { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}` };
  const created = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { ...reader, "content-type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!created.ok) throw new Error(`Could not create the test account: ${await created.text()}`);
  userId = (await created.json()).id;
}
const rows = async (table) =>
  (
    await fetch(`${SUPABASE_URL}/rest/v1/${table}?user_id=eq.${userId}`, { headers: reader })
  ).json();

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
let device;
async function openApp() {
  adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
  [device] = await _android.devices();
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
const begin = app.getByRole("button", { name: /Start my 180-day roadmap/ });
await begin.or(app.getByLabel("Daily streak")).first().waitFor({ timeout: 30000 });
if (await begin.isVisible()) await begin.click(); // the real test account keeps its plan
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

await addTask(app, IN_APP);
await until("the app's task is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === IN_APP),
);
await web.goto(`${SITE}/tasks`);
await taskRow(web, IN_APP).waitFor({ timeout: 20000 });
pass("a task added in the app appears on the website");

await addTask(web, ON_WEBSITE);
await until("the website's task is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === ON_WEBSITE),
);
if (withPhone) {
  // The way a user meets it: the app was in the background and is opened again.
  // A connected Playwright pretends that the page is always in front, so it is disconnected here.
  await app.evaluate(() => {
    window.seen = [];
    document.addEventListener("visibilitychange", () =>
      window.seen.push([document.visibilityState, Date.now()]),
    );
  });
  await device.close();
  await sleep(2000);
  adb("shell", "input", "keyevent", "KEYCODE_HOME");
  await sleep(25000);
  adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
  await reminders("the website's task is in the reminders", (s) => s.includes(ON_WEBSITE));
  await openApp();
  const seen = await app.evaluate(() => window.seen);
  console.log("    the app's page was:", JSON.stringify(seen));
  if (seen[0]?.[0] !== "hidden" || seen[1]?.[0] !== "visible") {
    throw new Error("FAIL: the page did not notice that the app was left and opened again");
  }
} else {
  await app.goto(`${SITE}/tasks`);
}
await taskRow(app, ON_WEBSITE).waitFor({ timeout: 30000 });
pass("a task added on the website appears in the app and its reminders after returning to it");

await taskRow(app, ON_WEBSITE).locator("button").first().click();
await until("the completion is in the account", async () =>
  (await rows("tasks")).some((t) => t.title === ON_WEBSITE && t.done),
);
await reminders("a finished task left the reminders", (s) => !s.includes(ON_WEBSITE));
await web.goto(`${SITE}/tasks`);
await web.getByRole("button", { name: /Completed/ }).click();
await taskRow(web, ON_WEBSITE).waitFor({ timeout: 20000 });
pass("a task completed in the app is completed on the website and no longer in the reminders");

await web.getByRole("button", { name: /Open Tasks/ }).click();
await taskRow(web, IN_APP).getByTitle("Delete task").click();
await until(
  "the deletion is in the account",
  async () => !(await rows("tasks")).some((t) => t.title === IN_APP),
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

// The whole history, as each side shows it.
const history = async (page) => {
  await page.goto(`${SITE}/completed`);
  await page.getByText(/[1-9]\d* Total Finished/).waitFor({ timeout: 20000 });
  return page.evaluate(() => document.querySelector("main").innerText);
};
await until(
  "the same history on both sides",
  async () => (await history(app)) === (await history(web)),
);
pass("the app and the website show the same task history");

// The profile: a name and coding accounts entered in the app belong to this account.
// The statistics themselves come from outside, so only the profile lookup is answered here.
const NAME = `Test ${run}`;
await app.route("**/api/coding?**", (route) => {
  const username = new URL(route.request().url()).searchParams.get("user");
  const preview = route.request().url().includes("view=preview");
  return preview
    ? route.fulfill({ json: { ok: true, data: { platform: "leetcode", username, facts: [] } } })
    : route.fulfill({ status: 503, json: { ok: false, reason: "unavailable" } });
});
const settings = async () => (await rows("user_state"))[0]?.settings;
if (!real) {
  await app.goto(`${SITE}/profile`);
  await app.getByRole("button", { name: "Edit profile" }).click();
  await app.getByLabel("Display name").fill(NAME);
  await app.getByRole("button", { name: "Save changes" }).click();
  await app.getByRole("button", { name: "Connect LeetCode" }).click();
  await app.getByLabel(/LeetCode username/).fill("https://leetcode.com/u/test_handle/");
  await app.getByRole("button", { name: "Find profile" }).click();
  await app.getByRole("button", { name: "Connect this account" }).click();
  await until("name and LeetCode account are in the account", async () => {
    const s = await settings();
    return s?.displayName === NAME && s?.profiles?.leetcode === "test_handle";
  });
  await web.goto(`${SITE}/profile`);
  await web.locator("main").getByText(NAME).waitFor({ timeout: 20000 });
  await web.getByRole("link", { name: /test_handle/ }).waitFor({ timeout: 20000 });
  pass("a name and coding account saved in the app appear on the website");

  // Without a session the statistics are refused.
  const open = await fetch(`${SITE}/api/coding?platform=leetcode&user=test_handle`);
  if (open.status !== 401) throw new Error(`FAIL: /api/coding answered ${open.status}`);
  const forged = await fetch(`${SITE}/api/coding?platform=leetcode&user=test_handle`, {
    headers: { authorization: "Bearer not.a.token" },
  });
  if (forged.status !== 401) throw new Error(`FAIL: a made-up token gave ${forged.status}`);
  pass("statistics need a signed-in user");

  // A second user on the same browser sees nothing of the first and cannot reach the row.
  const other = {
    email: `other-${Date.now()}@example.com`,
    password: `Test-${crypto.randomUUID()}`,
  };
  const made = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { ...reader, "content-type": "application/json" },
    body: JSON.stringify({ ...other, email_confirm: true }),
  });
  if (!made.ok) throw new Error(`Could not create the second account: ${await made.text()}`);
  await web.getByRole("button", { name: "Sign out" }).first().click();
  await web.waitForURL((u) => u.pathname.startsWith("/login"), { timeout: 30000 });
  await web.locator("input[type=email]").fill(other.email);
  await web.locator("input[type=password]").fill(other.password);
  await web.locator("form button[type=submit]").click();
  const fresh = web.getByRole("button", { name: /Start my 180-day roadmap/ });
  await fresh.waitFor({ timeout: 30000 });
  await fresh.click();
  await web.goto(`${SITE}/profile`);
  await web.getByText("No name yet").waitFor({ timeout: 20000 });
  const seen = await web.locator("body").innerText();
  if (seen.includes(NAME) || seen.includes("test_handle")) {
    throw new Error("FAIL: the second user sees the first user's profile");
  }
  const token = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: VITE_SUPABASE_PUBLISHABLE_KEY, "content-type": "application/json" },
    body: JSON.stringify(other),
  }).then((r) => r.json());
  const asOther = {
    apikey: VITE_SUPABASE_PUBLISHABLE_KEY,
    authorization: `Bearer ${token.access_token}`,
    "content-type": "application/json",
    prefer: "return=representation",
  };
  const row = `${SUPABASE_URL}/rest/v1/user_state?user_id=eq.${userId}`;
  const read = await fetch(row, { headers: asOther }).then((r) => r.json());
  const changed = await fetch(row, {
    method: "PATCH",
    headers: asOther,
    body: JSON.stringify({ settings: { displayName: "taken over" } }),
  }).then((r) => r.json());
  if (read.length || (Array.isArray(changed) && changed.length)) {
    throw new Error("FAIL: a user can reach another user's settings");
  }
  if ((await settings()).displayName !== NAME) throw new Error("FAIL: the name was changed");
  pass("a second user sees and changes nothing of the first user's profile");
  await web.getByRole("button", { name: "Sign out" }).first().click();
  await web.waitForURL((u) => u.pathname.startsWith("/login"), { timeout: 30000 });
  await signIn(web, password);
  await web.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
}

for (const [name, page] of [
  ["app", app],
  ["website", web],
]) {
  await page.goto(`${SITE}/today`);
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await until("signed out", () =>
    page.evaluate(() => !Object.keys(localStorage).some((k) => k.endsWith("-auth-token"))),
  );
  if (name === "app")
    await reminders("no reminders while signed out", (s) => !s.includes("snapshot"));
  await signIn(page, password);
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
  await page.goto(`${SITE}/today`);
  await until("the streak after signing in again", async () =>
    /1 day\b/.test(await page.getByLabel("Daily streak").innerText({ timeout: 5000 })),
  );
  if (name === "app") await reminders("the reminders are back", (s) => s.includes("snapshot"));
}
if (real) await readAsTestUser(); // signing out ends the account's other sessions too
await until(
  "the same history after signing in again",
  async () => (await history(app)) === (await history(web)),
);
pass("signing out and in again, in the app and on the website, brings everything back");
if (!real) {
  for (const page of [app, web]) {
    await page.goto(`${SITE}/profile`);
    await page.locator("main").getByText(NAME).waitFor({ timeout: 20000 });
    await page.getByRole("link", { name: /test_handle/ }).waitFor({ timeout: 20000 });
  }
  pass("the profile is there after signing in again");
}

if (withPhone) {
  adb("shell", "am", "force-stop", APP);
  await sleep(3000);
  await openApp();
  await until("the streak after a restart", async () =>
    /1 day\b/.test(await app.getByLabel("Daily streak").innerText({ timeout: 5000 })),
  );
  pass("after an app restart the user is still signed in and the streak is there");
  if (!real) {
    await app.goto(`${SITE}/profile`);
    await app.locator("main").getByText(NAME).waitFor({ timeout: 20000 });
    pass("after an app restart the profile is there");
  }
}

await app.evaluate(() => {
  const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"));
  if (!key) throw new Error("not signed in");
});
console.log("ACCOUNT TEST OK");
await browser.close();
process.exit(0);
