import { callEventService } from "@/lib/own-events";
import { currentSession, fromThisSite } from "@/lib/session";

/**
 * PUT /api/saved/{slug} saves an event for the visitor, DELETE forgets it.
 * Answers 204, or the service's refusal: 401 for a guest, 404 for an event
 * that is not public, 409 when the list is full.
 */
export async function PUT(request: Request, { params }: RouteContext<"/api/saved/[slug]">): Promise<Response> {
  return pass(request, "PUT", (await params).slug);
}

export async function DELETE(request: Request, { params }: RouteContext<"/api/saved/[slug]">): Promise<Response> {
  return pass(request, "DELETE", (await params).slug);
}

async function pass(request: Request, method: "PUT" | "DELETE", slug: string): Promise<Response> {
  if (!fromThisSite(request)) {
    return new Response(null, { status: 403 });
  }
  const session = await currentSession();
  if (session.state !== "signed-in") {
    return new Response(null, { status: session.state === "signed-out" ? 401 : 503 });
  }
  const response = await callEventService(method, `/v1/own/saved/${encodeURIComponent(slug)}`, session.jwt);
  return new Response(null, { status: response ? response.status : 503 });
}
