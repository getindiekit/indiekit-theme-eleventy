// The menu's page entries. Global data rather than a collection on purpose:
// every page reads the menu through its layout, and a template that consumes a
// collection cannot be a member of it, so a collection-based menu could never
// contain the pages it lists.
//
// Without `navigation` in site.json the menu has About, Now and the pages of the
// `extras`, when they exist.
// With it, exactly the pages listed.
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { DEFAULT_PAGES, EXTRA_PAGES, sitePages } from "../_11ty/sitePages.js";

export default function navigation() {
	const site = loadSiteConfig();
	const { written, defaults } = sitePages(site);

	const items = (site.navigation ?? [...new Set([...Object.keys(DEFAULT_PAGES), ...site.extras.map((name) => EXTRA_PAGES[name].slug)])].map((slug) => `/${slug}/`)).flatMap((path) => {
		const page = defaults.get(path) ?? written.get(path);
		if (page?.built) return page;
		if (!site.navigation) return [];
		if (!page) {
			throw new Error(`site.json navigation: ${path} is not a page (no content/pages/${path.replaceAll("/", "")}.md); create the page first, or remove it from the list`);
		}
		throw new Error(`site.json navigation: ${path} is a draft (${page.file}) and will not be built; publish it or remove it from the list`);
	});

	const unlisted = [...written.values()].filter((page) => !page.draft && !items.includes(page));
	if (unlisted.length > 0) {
		console.log(`[navigation] built but not in the menu: ${unlisted.map((p) => p.url).join(", ")} (list a page under "navigation" in site.json to add it)`);
	}
	return items;
}
