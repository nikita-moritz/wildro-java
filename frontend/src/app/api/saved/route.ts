import { savedSlugs } from "@/lib/saved";
import { currentSession } from "@/lib/session";

/**
 * GET /api/saved: {slugs} of what the visitor saved, for the bookmarks on a
 * page that is one cached render for everyone. A guest gets 401, and the
 * bookmarks then lead to signing in.
 */
export async function GET(): Promise<Response> {
  const session = await currentSession();
  if (session.state !== "signed-in") {
    return Response.json({ slugs: null }, { status: session.state === "signed-out" ? 401 : 503 });
  }
  const slugs = await savedSlugs(session.jwt);
  return slugs ? Response.json({ slugs }) : Response.json({ slugs: null }, { status: 503 });
}
