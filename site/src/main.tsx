import { Analytics } from "@vercel/analytics/react";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.tsx";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

const app = (
  <StrictMode>
    <App />
    {import.meta.env.VITE_VERCEL_ENV === "production" && (
      <Analytics
        configString={import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG}
        beforeSend={({ type }) =>
          type === "pageview" ? { type, url: `${window.location.origin}/` } : null
        }
      />
    )}
  </StrictMode>
);

// The build writes the page into index.html. The dev server does not.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
