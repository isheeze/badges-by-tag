// One-line JSON logs, readable and searchable in Render's log viewer at no cost.

export function shopFromRequest(request) {
  try {
    const url = new URL(request.url);
    return url.searchParams.get("shop") || null;
  } catch {
    return null;
  }
}

export function formatErrorLog({
  error,
  request,
  context = {},
  now = new Date(),
}) {
  let route = null;
  let method = null;
  if (request) {
    method = request.method ?? null;
    try {
      route = new URL(request.url).pathname;
    } catch {
      route = null;
    }
  }

  return JSON.stringify({
    level: "error",
    time: now.toISOString(),
    shop: request ? shopFromRequest(request) : null,
    method,
    route,
    message: error?.message ?? String(error),
    name: error?.name ?? null,
    stack:
      typeof error?.stack === "string"
        ? error.stack.split("\n").slice(0, 6).join("\n")
        : null,
    ...context,
  });
}

export function logError(args, sink = console.error) {
  // Responses thrown by loaders (redirects, auth) are control flow, not errors.
  if (args?.error instanceof Response) return;
  sink(formatErrorLog(args));
}
