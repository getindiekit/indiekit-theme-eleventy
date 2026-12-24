import { existsSync } from "node:fs";
import { basename } from "node:path";

// Two sets of sample posts sit in content/, and one of them at most is built:
// fixture-demo-*.md, the site that `npm run demo` shows (THEME_SAMPLE_POSTS=demo),
// and the other fixture-*.md, which the test suite reads (unset).
// THEME_SAMPLE_POSTS=0 builds neither: a live site.
export const isDemo = process.env.THEME_SAMPLE_POSTS === "demo";

export function isHiddenSample(file) {
	const name = basename(file);
	if (!name.startsWith("fixture-")) return false;
	if (process.env.THEME_SAMPLE_POSTS === "0") return true;
	if (name.startsWith("fixture-demo-") !== isDemo) return true;
	// The owner's Now page wins over the demo's, which has the same address.
	return name === "fixture-demo-now.md" && existsSync("content/pages/now.md");
}
