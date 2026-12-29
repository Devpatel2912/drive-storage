import type { FastifyPluginAsync } from "fastify";
import * as fileController from "./controller.js";

const fileRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post("/upload-url", fileController.generateUploadUrlController);

  fastify.post("/upload-complete", fileController.uploadCompleteController);

  fastify.get("/:id/download", fileController.generateDownloadUrlController);

  fastify.get("/", fileController.getFilesController);

  fastify.get("/:id", fileController.getFileByIdController);

  fastify.patch("/:id", fileController.renameFileController);

  fastify.delete("/:id", fileController.softDeleteFileController);
};

export default fileRoutes;
