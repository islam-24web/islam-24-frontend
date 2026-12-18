/**
 * Narrow Strapi populate/fields builders. Every relation is populated with an
 * explicit field list, one level deep — no "populate=*", no unbounded trees.
 */

type Params = Record<string, string>;

export function fields(prefix: string, list: readonly string[]): Params {
  const out: Params = {};
  list.forEach((f, i) => (out[prefix ? `${prefix}[fields][${i}]` : `fields[${i}]`] = f));
  return out;
}

const NAME_REF = ["documentId", "slug", "arabic", "number"] as const;
const PASSAGE_REF = ["documentId", "slug", "surah", "ayahStart", "ayahEnd", "heading"] as const;
const ARTICLE_REF = ["documentId", "slug", "title"] as const;
const MEDIA_REF = ["documentId", "slug", "title", "durationSeconds"] as const;
export const SOURCE_FIELDS = ["documentId", "slug", "title", "author", "edition", "publisher", "year", "url", "kind"] as const;
const JOURNEY_REF = ["documentId", "slug", "title"] as const;

/** Populate params for an `editorial.link` component (or journey step) at `prefix`. */
export function linkPopulate(prefix: string): Params {
  return {
    ...fields(`${prefix}[populate][name]`, NAME_REF),
    [`${prefix}[populate][name][populate][review][fields][0]`]: "status",
    [`${prefix}[populate][passage][populate][review][fields][0]`]: "status",
    ...fields(`${prefix}[populate][passage]`, PASSAGE_REF),
    ...fields(`${prefix}[populate][article]`, ARTICLE_REF),
    [`${prefix}[populate][article][populate][review][fields][0]`]: "status",
    [`${prefix}[populate][video][populate][review][fields][0]`]: "status",
    ...fields(`${prefix}[populate][video]`, MEDIA_REF),
    [`${prefix}[populate][video][populate][chapters]`]: "true",
    [`${prefix}[populate][audio][populate][review][fields][0]`]: "status",
    ...fields(`${prefix}[populate][audio]`, MEDIA_REF),
    [`${prefix}[populate][audio][populate][chapters]`]: "true",
    [`${prefix}[populate][source][populate][review][fields][0]`]: "status",
    ...fields(`${prefix}[populate][source]`, SOURCE_FIELDS),
    [`${prefix}[populate][journey][populate][review][fields][0]`]: "status",
    ...fields(`${prefix}[populate][journey]`, JOURNEY_REF),
  };
}

export const REVIEW_STATUS = (prefix = "populate[review]"): Params => ({ [`${prefix}[fields][0]`]: "status" });
/** Source fields plus the source's own review status. */
export const SOURCE_POPULATE = (prefix: string): Params => ({
  ...fields(prefix, SOURCE_FIELDS),
  [`${prefix}[populate][review][fields][0]`]: "status",
});
export const MEDIA_FILE = (prefix: string): Params =>
  fields(prefix, ["url", "mime", "size", "width", "height", "alternativeText"]);
