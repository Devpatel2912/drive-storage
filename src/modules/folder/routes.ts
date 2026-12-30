
import type { FastifyPluginAsync } from "fastify";
import * as folderController from "./controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const folderRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook("preHandler", requireAuth);

  fastify.post("/", folderController.createFolderController);

  fastify.get("/", folderController.getRootFoldersController);

  fastify.get("/:id", folderController.getFolderByIdController);

  fastify.get("/:id/contents", folderController.getFolderContentsController);

  fastify.patch("/:id", folderController.renameFolderController);

  fastify.delete("/:id", folderController.softDeleteFolderController);
};

export default folderRoutes;
