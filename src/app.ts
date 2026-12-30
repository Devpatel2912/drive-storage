import Fastify from "fastify";
import folderRoutes from "./modules/folder/routes.js";
import fileRoutes from "./modules/file/routes.js";
import authRoutes from "./modules/auth/routes.js";
import trashRoutes from "./modules/trash/routes.js";

const app = Fastify({
  logger: true,
});

app.register(authRoutes, {
  prefix: "/api/auth",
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

app.register(trashRoutes, { prefix: "/api/v1/trash" });

export default app;
