import { readFileSync } from "node:fs";
import { calculateBudget, buildChecklist, createShareText, createShareUrl } from "../src/main.js";

const requiredFiles = [
  "index.html",
  "src/main.js",
  "src/styles.css",
  "README.md",
  "privacy.html",
  "ads.txt",
  "docs/7-day-log.md",
  "docs/launch-guide.md",
  "docs/portfolio.md",
  "robots.txt",
  "sitemap.xml",
  "vercel.json",
  "netlify.toml"
];

const requiredHtmlSnippets = [
  "<title>",
  'name="description"',
  'property="og:title"',
  'application/ld+json',
  'id="app"'
];

for (const file of requiredFiles) {
  readFileSync(file, "utf8");
}

const html = readFileSync("index.html", "utf8");
for (const snippet of requiredHtmlSnippets) {
  if (!html.includes(snippet)) {
    throw new Error(`Missing HTML snippet: ${snippet}`);
  }
}

const adsTxt = readFileSync("ads.txt", "utf8");
if (!adsTxt.includes("google.com, pub-6953163639716460, DIRECT, f08c47fec0942fa0")) {
  throw new Error("ads.txt is missing the AdSense publisher record.");
}

const js = readFileSync("src/main.js", "utf8");
for (const exportedName of ["calculateBudget", "buildChecklist", "createShareText", "createShareUrl"]) {
  if (!js.includes(exportedName)) {
    throw new Error(`Missing function: ${exportedName}`);
  }
}

const sample = calculateBudget({
  household: 2,
  income: 420,
  homeMeals: 11,
  eatOut: 10,
  goal: 12,
  diet: "balanced"
});

if (sample.target <= 0 || sample.weekly <= 0 || sample.daily <= 0 || sample.ratio <= 0) {
  throw new Error("Budget calculation returned invalid values.");
}

if (buildChecklist(sample).length < 5) {
  throw new Error("Checklist is too short.");
}

if (!createShareText(sample).includes("월 목표 식비")) {
  throw new Error("Share text is missing the monthly budget phrase.");
}

if (!createShareUrl(sample).includes("/goal?")) {
  throw new Error("Share URL does not point to the goal route.");
}

if (!js.includes("data-ad-placeholder=\"adsense-result\"")) {
  throw new Error("Result-only AdSense placeholder marker is missing.");
}

console.log("Project check passed.");
