
import type { FastifyPluginAsync } from "fastify";
import * as controller from "./controller.js";

const folderRoutes: FastifyPluginAsync = async (app) => {
  app.post("/", controller.createFolder);

  app.get("/", controller.getRootFolders);

  app.get("/:id", controller.getFolderById);

  app.get("/:id/contents", controller.getFolderContents);

  app.patch("/:id", controller.renameFolder);
};

export default folderRoutes;
