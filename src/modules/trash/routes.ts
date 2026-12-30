
import type { FastifyPluginAsync } from "fastify";
import * as trashController from "./controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const trashRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook("preHandler", requireAuth);

  fastify.get("/", trashController.getTrashController);

  fastify.patch("/:id/restore", trashController.restoreTrashItemController);

  fastify.delete("/:id", trashController.permanentlyDeleteTrashItemController);

  fastify.delete("/", trashController.emptyTrashController);
};

export default trashRoutes;