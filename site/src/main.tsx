import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.tsx";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root element");

const observability = import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG;
/** The page address as Vercel sees it, without the query string or fragment. */
const pageUrl = () => `${window.location.origin}/`;

const app = (
  <StrictMode>
    <App />
    {import.meta.env.VITE_VERCEL_ENV === "production" && (
      <>
        <Analytics
          configString={observability}
          beforeSend={({ type }) => (type === "pageview" ? { type, url: pageUrl() } : null)}
        />
        <SpeedInsights
          configString={observability}
          beforeSend={({ type }) => ({ type, url: pageUrl() })}
        />
      </>
    )}
  </StrictMode>
);

// The build writes the page into index.html. The dev server does not.
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
