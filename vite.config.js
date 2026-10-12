import { defineConfig } from "vite";

export default defineConfig({
  build: { rollupOptions: { input: ["index.html", "library.html"] } },
  plugins: [
    {
      name: "physics-library-api",
      configureServer(server) {
        let resolverPromise = null;
        server.middlewares.use(async (req, res, next) => {
          if (
            !req.url ||
            (!req.url.startsWith("/api/") && req.url !== "/api")
          ) {
            return next();
          }
          try {
            const { handleApiRequest } =
              await server.ssrLoadModule("/src/server/app.ts");
            if (!resolverPromise) {
              resolverPromise = (async () => {
                const { loadConfig } = await server.ssrLoadModule(
                  "/src/server/config.ts",
                );
                const { ResourceResolver } = await server.ssrLoadModule(
                  "/src/server/resolver.ts",
                );
                return new ResourceResolver(loadConfig());
              })();
            }
            const resolver = await resolverPromise;
            const handled = await handleApiRequest(req, res, resolver);
            if (!handled) next();
          } catch (err) {
            next(err);
          }
        });
      },
    },
  ],
});
