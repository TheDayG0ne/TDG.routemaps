async function get(path, params = {}) {
  const url = new URL(path, window.location.origin);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  const response = await fetch(url);
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (body.error) message = body.error;
    } catch { /* ignore */ }
    throw new Error(message);
  }
  return response.json();
}

export function buildParams({ services, format, options }) {
  const params = {
    services: services.join(","),
    format,
  };
  if (options.gateway) params.gateway = options.gateway;
  if (options.iface) params.iface = options.iface;
  if (options.persistent === false) params.persistent = "false";
  if (options.maxLines) params.maxLines = options.maxLines;
  params.comments = String(options.comments ?? format !== "domains");
  return params;
}

export const api = {
  status: () => get("/api/status"),
  services: () => get("/api/services"),
  preview: (params) => get("/api/preview", params),
  forceUpdate: () => fetch("/api/update", { method: "POST" }).then((r) => r.json()),
  downloadUrl: (params) => {
    const url = new URL("/api/download", window.location.origin);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
    return url.toString();
  },
};
