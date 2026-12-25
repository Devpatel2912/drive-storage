
import Fastify from "fastify";
import folderRoutes from "./modules/folder/routes.js";

const app = Fastify({
  logger: true,
});

app.get("/", async () => {
  return {
    success: true,
    message: "Drive Storage API is running",
  };
});

app.get("/health", async () => {
  return {
    success: true,
    status: "OK",
  };
});

app.register(folderRoutes, {
  prefix: "/api/v1/folders",
});

export default app;
