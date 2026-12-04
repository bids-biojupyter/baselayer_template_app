/** Which page of the app a URL path shows. */

/** The last path segment of the protein structure page. */
export const STRUCTURE_SEGMENT = "structure";

export type Page = "examples" | "structure";

export interface AppLocation {
  /** The path the app is served under, ending in "/". */
  base: string;
  page: Page;
}

/**
 * Split a URL path into the app's base path and the page within it.
 *
 * There is no client-side router: each page is a full page load of the
 * same index.html, and the server lists the paths it answers for in
 * template_app/app_server.py.
 */
export function locate(pathname: string): AppLocation {
  if (pathname.endsWith(`/${STRUCTURE_SEGMENT}`)) {
    return {
      base: pathname.slice(0, -STRUCTURE_SEGMENT.length),
      page: "structure",
    };
  }
  return { base: pathname, page: "examples" };
}
