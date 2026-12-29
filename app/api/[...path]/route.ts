/**
 * TODO: BACKEND  Placeholder for every /api route. Nothing is stored or counted here.
 * Request and response examples are in services/api.ts. Add real route files next to
 * this folder (for example app/api/contest/route.ts) and they take priority.
 */
async function notBuilt(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return Response.json({ error: "/api/" + path.join("/") + " is not built yet." }, { status: 501 });
}

export { notBuilt as GET, notBuilt as POST, notBuilt as PUT };
