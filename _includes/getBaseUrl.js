// A page's URL without query, hash or trailing slash. Indiekit publishes and
// syndicates /notes/foo while the theme serves /notes/foo/, so webmentions
// arrive for both forms and must match the same page.
export default function getBaseUrl(url) {
  return url.split(/[?#]/)[0].replace(/\/+$/, "");
}
