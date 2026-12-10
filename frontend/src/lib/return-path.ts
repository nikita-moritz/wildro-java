/**
 * An address of this site's own pages: "/<locale>", a path under it and a query.
 * No second slash in a row, no dot segment, no backslash and no fragment, so it
 * can never name another site.
 */
const OWN_ADDRESS = /^\/(de|en|ru)(\/[A-Za-z0-9_-]+)*(\?[A-Za-z0-9_.*=&%+-]*)?$/;

/**
 * Where the sign-in page sends someone afterwards: the address they came from
 * when it is one of this site's, the fallback otherwise.
 */
export function returnPath(next: unknown, fallback: string): string {
  return typeof next === "string" && OWN_ADDRESS.test(next) ? next : fallback;
}
