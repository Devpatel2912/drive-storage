
import type { FastifyReply, FastifyRequest } from "fastify";
import * as folderService from "./service.js";
import { serializeData } from "../../utils/serialize.js";

interface FolderParams {
  id: string;
}

interface CreateFolderBody {
  name: string;
  parentId?: string;
}

interface RenameFolderBody {
  name: string;
}

const getUserId = (request: FastifyRequest) => {
  const userId = request.headers["x-user-id"];

  if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) {
    throw Object.assign(new Error("Valid user ID required"), {
      statusCode: 401,
    });
  }

  return userId;
};

export const createFolder = async (
  request: FastifyRequest<{ Body: CreateFolderBody }>,
  reply: FastifyReply,
) => {
  const userId = getUserId(request);

  const folder = await folderService.createFolder({
    userId,
    name: request.body.name,
    parentId: request.body.parentId,
  });

  return reply.code(201).send({
    success: true,
    message: "Folder created successfully",
    data: serializeData(folder),
  });
};

export const getRootFolders = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const folders = await folderService.getRootFolders(getUserId(request));

  return reply.send({
    success: true,
    data: folders,
  });
};

export const getFolderById = async (
  request: FastifyRequest<{ Params: FolderParams }>,
  reply: FastifyReply,
) => {
  const folder = await folderService.getFolderById(
    getUserId(request),
    request.params.id,
  );

  return reply.send({
    success: true,
    data: folder,
  });
};

export const getFolderContents = async (
  request: FastifyRequest<{ Params: FolderParams }>,
  reply: FastifyReply,
) => {
  const contents = await folderService.getFolderContents(
    getUserId(request),
    request.params.id,
  );

  return reply.send({
    success: true,
    data: contents,
  });
};

export const renameFolder = async (
  request: FastifyRequest<{
    Params: FolderParams;
    Body: RenameFolderBody;
  }>,
  reply: FastifyReply,
) => {
  const folder = await folderService.renameFolder({
    userId: getUserId(request),
    folderId: request.params.id,
    name: request.body.name,
  });

  return reply.send({
    success: true,
    message: "Folder renamed successfully",
    data: folder,
  });
};
