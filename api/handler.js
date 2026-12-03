export default async function handler(request, response) {
  if (!process.env.DATABASE_URL || (process.env.JWT_SECRET?.length ?? 0) < 32) {
    response.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify({ message: "Server configuration is incomplete." }));
    return;
  }

  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/api/handler") {
    const path = url.searchParams.get("siddaPath");
    url.searchParams.delete("siddaPath");
    if (path) request.url = "/api/" + path + url.search;
  }

  try {
    const { app } = await import("../backend/dist/app.js");
    app(request, response);
  } catch (error) {
    console.error("Unable to start the API:", error instanceof Error ? error.name : "Unknown error");
    response.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify({ message: "The API is temporarily unavailable." }));
  }
}
