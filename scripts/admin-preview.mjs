// Isolated component fixture. Not a Next route, not part of npm build/start.
// Binds loopback only and refuses all API requests; no Supabase client is loaded.
import { createServer } from "vite";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const server = await createServer({
  configFile: false,
  root: resolve(root, "tests/admin-preview"),
  publicDir: resolve(root, "public"),
  envDir: false,
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: [
      { find: "@", replacement: resolve(root, "src") },
      ...["navigation", "link", "image", "script"].map((name) => ({
        find: `next/${name}`,
        replacement: resolve(
          root,
          `tests/admin-preview/${name}.${name === "navigation" ? "ts" : "tsx"}`,
        ),
      })),
    ],
  },
  define: {
    "process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY":
      JSON.stringify("fixture-only"),
  },
  server: {
    host: "127.0.0.1",
    port: 3102,
    strictPort: true,
    fs: { allow: [root] },
  },
  plugins: [
    {
      name: "deny-fixture-writes",
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/api/")) {
            res.writeHead(503, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                error: "Design fixture: live actions are unavailable.",
              }),
            );
            return;
          }
          next();
        });
      },
    },
  ],
});
await server.listen();
console.log(
  "Isolated admin design fixture: http://127.0.0.1:3102/admin — synthetic data, no live writes.",
);
