import markdownIt from "markdown-it";
import sanitizeHTML from "sanitize-html";

const { unescapeAll } = markdownIt().utils;

// Rendered HTML to the text a reader sees: tags out, entities decoded. The
// result is NOT safe to print; escape it like any other text.
export function htmlToText(html = "") {
	// Blocks can touch, as in <li>one</li><li>two</li>; their words must not.
	const spaced = String(html).replace(/<\/(p|li|h[1-6]|div|blockquote|pre|t[dhr]|d[td]|figcaption)>|<br\s*\/?>/g, "$& ");
	return sanitizeHTML(spaced, { allowedTags: [], allowedAttributes: {} })
		// One entity at a time: unescapeAll also strips Markdown backslashes.
		.replace(/&#?\w+;/g, (entity) => unescapeAll(entity))
		.replace(/\s+/g, " ")
		.trim();
}
