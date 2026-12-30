
import type { FastifyReply, FastifyRequest } from "fastify";
import * as fileService from "./service.js";
import { serializeData } from "../../utils/serialize.js";

interface GenerateUploadUrlBody {
  name: string;
  mimeType: string;
  size: number;
  parentId?: string;
}

interface UploadCompleteBody {
  name: string;
  key: string;
  parentId?: string;
}

interface FileParams {
  id: string;
}

interface RenameFileBody {
  name: string;
}

export const generateUploadUrlController = async (
  request: FastifyRequest<{ Body: GenerateUploadUrlBody }>,
  reply: FastifyReply,
) => {
  const result = await fileService.generateUploadUrl({
    userId: request.user.id,
    ...request.body,
  });

  return reply.code(200).send({
    success: true,
    message: "Upload URL generated successfully",
    data: serializeData(result),
  });
};

export const uploadCompleteController = async (
  request: FastifyRequest<{ Body: UploadCompleteBody }>,
  reply: FastifyReply,
) => {
  const file = await fileService.uploadComplete({
    userId: request.user.id,
    ...request.body,
  });

  return reply.code(201).send({
    success: true,
    message: "File uploaded successfully",
    data: serializeData(file),
  });
};

export const generateDownloadUrlController = async (
  request: FastifyRequest<{ Params: FileParams }>,
  reply: FastifyReply,
) => {
  const result = await fileService.generateDownloadUrl({
    userId: request.user.id,
    fileId: request.params.id,
  });

  return reply.code(200).send({
    success: true,
    message: "Download URL generated successfully",
    data: serializeData(result),
  });
};

export const getFilesController = async (
  request: FastifyRequest<{
    Querystring: { parentId?: string };
  }>,
  reply: FastifyReply,
) => {
  const files = await fileService.getFiles({
    userId: request.user.id,
    parentId: request.query.parentId,
  });

  return reply.code(200).send({
    success: true,
    message: "Files retrieved successfully",
    data: serializeData(files),
  });
};

export const getFileByIdController = async (
  request: FastifyRequest<{ Params: FileParams }>,
  reply: FastifyReply,
) => {
  const file = await fileService.getFileById(
    request.user.id,
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "File retrieved successfully",
    data: serializeData(file),
  });
};

export const renameFileController = async (
  request: FastifyRequest<{
    Params: FileParams;
    Body: RenameFileBody;
  }>,
  reply: FastifyReply,
) => {
  const file = await fileService.renameFile({
    userId: request.user.id,
    fileId: request.params.id,
    name: request.body.name,
  });

  return reply.code(200).send({
    success: true,
    message: "File renamed successfully",
    data: serializeData(file),
  });
};

export const softDeleteFileController = async (
  request: FastifyRequest<{ Params: FileParams }>,
  reply: FastifyReply,
) => {
  const file = await fileService.softDeleteFile(
    request.user.id,
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "File moved to trash successfully",
    data: serializeData(file),
  });
};
