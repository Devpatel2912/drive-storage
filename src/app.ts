import Fastify from "fastify";
import folderRoutes from "./modules/folder/routes.js";
import fileRoutes from "./modules/file/routes.js";

const app = Fastify({
  logger: true,
});

app.get("/", async () => ({
  success: true,
  message: "Drive Storage API is running",
}));

app.get("/health", async () => ({
  success: true,
  status: "OK",
}));

app.register(folderRoutes, {
  prefix: "/api/v1/folders",
});

app.register(fileRoutes, {
  prefix: "/api/v1/files",
});

export default app;