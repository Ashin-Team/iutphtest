import { createAppServer } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const { server } = createAppServer({ config });

server.listen(config.port, config.host, () => {
  console.log(
    `[physics-library] Server listening on http://${config.host}:${config.port} (env=${config.nodeEnv}, iutboxConfigured=${config.configured})`,
  );
  if (config.configError) {
    console.warn(`[physics-library] Configuration warning: ${config.configError}`);
  }
});

const shutdown = () => {
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
