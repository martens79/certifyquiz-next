import { businessSandboxEnabled } from "@/features/business/gate";
export const dynamic = "force-dynamic";
async function proxy(
  req: Request,
  ctx: { params: Promise<{ path: string[] }> },
) {
  if (!businessSandboxEnabled())
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  const origin = new URL(
    process.env.BUSINESS_BACKEND_ORIGIN || "http://127.0.0.1:8080",
  );
  if (
    origin.protocol !== "http:" ||
    origin.hostname !== "127.0.0.1" ||
    !origin.port ||
    origin.pathname !== "/" ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash
  )
    return Response.json({ error: "LOCAL_BACKEND_REQUIRED" }, { status: 503 });
  const { path } = await ctx.params;
  if (
    path.some(
      (p) => !p || p === "." || p === ".." || !/^[-a-zA-Z0-9_]+$/.test(p),
    )
  )
    return Response.json({ error: "INVALID_PATH" }, { status: 400 });
  const target = new URL(
    "/api/business/" + path.map(encodeURIComponent).join("/"),
    origin,
  );
  target.search = new URL(req.url).search;
  const headers = new Headers({ "content-type": "application/json" });
  const authorization = req.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);
  try {
    const response = await fetch(target, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : await req.text(),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    });
  } catch {
    return Response.json(
      { error: "BUSINESS_UNAVAILABLE" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
