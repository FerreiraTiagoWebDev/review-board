const PLACEHOLDER = '__DATA__';

/** Puts the review data into the page template, safe against `</script>` inside a diff. */
export function fillPage(template, data) {
  if (!template.includes(PLACEHOLDER)) throw new Error('page template has no data placeholder');
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return template.replace(PLACEHOLDER, () => json);
}

/** Reads the data back out of a built page. */
export function pageData(html) {
  const match = /<script id="review-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  if (!match) throw new Error('no review data in page');
  return JSON.parse(match[1]);
}
