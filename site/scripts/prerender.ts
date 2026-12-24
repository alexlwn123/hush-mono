import react from "@vitejs/plugin-react";
import { createServer, type Plugin } from "vite";

const EMPTY_ROOT = '<div id="root"></div>';

async function renderPage(): Promise<string> {
  const server = await createServer({
    configFile: false,
    mode: "production",
    appType: "custom",
    logLevel: "error",
    plugins: [react()],
    server: { middlewareMode: true, ws: false },
  });
  try {
    const { render } = await server.ssrLoadModule("/src/render.tsx");
    return render();
  } finally {
    await server.close();
  }
}

/** Writes the page into index.html, so it reads (and the font masks) before any script runs. */
export function prerender(): Plugin {
  return {
    name: "prerender",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      async handler(html) {
        if (!html.includes(EMPTY_ROOT)) {
          throw new Error(`index.html must contain ${EMPTY_ROOT}`);
        }
        const page = await renderPage();
        return html.replace(EMPTY_ROOT, () => `<div id="root">${page}</div>`);
      },
    },
  };
}
