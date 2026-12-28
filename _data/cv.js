// The CV kept with @rmdes/indiekit-endpoint-cv.
import { read, webUrl } from "../_11ty/indiekitData.js";
import { loadSiteConfig } from "../_11ty/siteConfig.js";
import { sitePages } from "../_11ty/sitePages.js";

const lists = (byCategory = {}) => Object.entries(byCategory).filter(([, names]) => names.length > 0);

export default async function () {
	if (!sitePages(loadSiteConfig()).defaults.has("/resume/")) return {};

	const cv = await read("cv/data.json", "json");
	return {
		...cv,
		projects: cv.projects?.map((project) => ({ ...project, url: webUrl(project.url) })),
		skills: lists(cv.skills),
		interests: lists(cv.interests),
	};
}
