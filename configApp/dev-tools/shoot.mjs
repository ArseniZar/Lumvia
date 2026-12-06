// UI check: opens the app against the fake device in headless Firefox (the one installed
// on this Mac, with a throwaway profile), clicks through steps, saves screenshots.
//
//   pnpm -C dev-tools shot  # default scenario (whole flow)
//   THEME=light pnpm -C dev-tools shot  # light theme (default: dark)
//   W=320 H=568 pnpm -C dev-tools shot  # viewport size (default 390x844)
//   pnpm -C dev-tools shot "go" "shot start" "click text=Home_5G" "fill input[placeholder^=Password] 12345678" "shot form"
//
// Steps (selector = CSS, or `text=Some text`):
//   go [path]            open the page (default /)
//   wait <selector>      wait until the element is visible
//   click <selector>     click it
//   fill <selector> <v>  type a value into an input
//   press <key>          press a key (Enter, Tab…)
//   sleep <ms>           pause
//   shot <name>          save .shots/<name>.png
//
// Uses the running dev server on :5180 if there is one, otherwise starts `vite --mode mock` and stops it after.
// FIREFOX env var overrides the browser path.

import { spawn } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const FIREFOX = process.env.FIREFOX ?? "/Applications/Firefox.app/Contents/MacOS/firefox";
const PORT = 5180;
const BASE = `http://localhost:${PORT}`;
const SHOTS = fileURLToPath(new URL(".shots", import.meta.url));

const DEFAULT = [
  "go", "wait text=Home_5G", "shot 1-list",
  "click text=Home_5G", "fill input[placeholder^=Password] wrongpass", "shot 2-password",
  "click button[type=submit]", "shot 3-connecting",
  "wait text=Wrong password", "shot 4-failed",
  "click text=Try again", "wait input[placeholder^=Password]", "shot 5-retry",
  "click text=Networks", "click text=Other network", "fill input[placeholder^=Network] MyHidden", "shot 6-manual",
  "click text=Networks", "click text=Cafe Free WiFi", "sleep 400", "shot 7-open", "click button[type=submit]", "wait text=Connected", "shot 8-connected",
];

const up = () => fetch(BASE).then((r) => r.ok, () => false);
const sel = (s) => (s.startsWith("text=") ? `::-p-text(${s.slice(5)})` : s);

let server;
if (!(await up())) {
  // --bypass-lock: Vite refuses a 2nd dev server per project, and the user may have `pnpm dev` open.
  server = spawn("pnpm", ["exec", "vite", "--mode", "mock", "--port", String(PORT), "--strictPort", "--bypass-lock"], {
    cwd: root,
    detached: true,
    stdio: ["ignore", "ignore", "pipe"],
  });
  let log = "";
  server.stderr.on("data", (d) => (log += d));
  for (let i = 0; !(await up()); i++) {
    if (i > 50 || server.exitCode !== null) throw new Error(`dev server did not start\n${log}`);
    await new Promise((r) => setTimeout(r, 200));
  }
}

rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS);

const browser = await puppeteer.launch({
  browser: "firefox",
  executablePath: FIREFOX,
  headless: true,
  // prefers-color-scheme for the throwaway profile: 0 = dark, 1 = light
  extraPrefsFirefox: { "layout.css.prefers-color-scheme.content-override": process.env.THEME === "light" ? 1 : 0 },
});
const page = await browser.newPage();
// W/H env: viewport size (default iPhone 15; W=320 for iPhone SE 1st gen / smallest phones)
await page.setViewport({ width: Number(process.env.W ?? 390), height: Number(process.env.H ?? 844), deviceScaleFactor: 2 });
page.setDefaultTimeout(10_000);
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));

let failed = false;
for (const step of process.argv.length > 2 ? process.argv.slice(2) : DEFAULT) {
  const [cmd, ...rest] = step.split(" ");
  const arg = rest.join(" ");
  console.log(`> ${step}`);
  try {
    if (cmd === "go") await page.goto(BASE + (arg || "/"));
    else if (cmd === "wait") await page.waitForSelector(sel(arg), { visible: true });
    else if (cmd === "click") await page.locator(sel(arg)).click();
    else if (cmd === "fill") await page.locator(sel(rest[0])).fill(rest.slice(1).join(" "));
    else if (cmd === "press") await page.keyboard.press(arg);
    else if (cmd === "sleep") await new Promise((r) => setTimeout(r, Number(arg)));
    else if (cmd === "shot") console.log(`  saved ${await shot(arg)}`);
    else throw new Error(`unknown step "${cmd}"`);
  } catch (e) {
    console.error(`  FAILED: ${e.message.split("\n")[0]}`);
    console.error(`  saved ${await shot("error")}`);
    failed = true;
    break;
  }
}

if (errors.length) console.error(`console errors:\n  ${errors.join("\n  ")}`);
await browser.close();
if (server) process.kill(-server.pid);
process.exit(failed || errors.length ? 1 : 0);

async function shot(name) {
  const path = `${SHOTS}/${name}.png`;
  await page.screenshot({ path, fullPage: true });
  return path;
}
