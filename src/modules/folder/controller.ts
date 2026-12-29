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

const getUserId = (request: FastifyRequest): string => {
  const userId = request.headers["x-user-id"];

  if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) {
    throw Object.assign(new Error("Valid user ID required"), {
      statusCode: 401,
    });
  }

  return userId;
};

export const createFolderController = async (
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

export const getRootFoldersController = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const folders = await folderService.getRootFolders(getUserId(request));

  return reply.code(200).send({
    success: true,
    message: "Folders retrieved successfully",
    data: serializeData(folders),
  });
};

export const getFolderByIdController = async (
  request: FastifyRequest<{ Params: FolderParams }>,
  reply: FastifyReply,
) => {
  const folder = await folderService.getFolderById(
    getUserId(request),
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "Folder retrieved successfully",
    data: serializeData(folder),
  });
};

export const getFolderContentsController = async (
  request: FastifyRequest<{ Params: FolderParams }>,
  reply: FastifyReply,
) => {
  const contents = await folderService.getFolderContents(
    getUserId(request),
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "Folder contents retrieved successfully",
    data: serializeData(contents),
  });
};

export const renameFolderController = async (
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

  return reply.code(200).send({
    success: true,
    message: "Folder renamed successfully",
    data: serializeData(folder),
  });
};


export const softDeleteFolderController = async (
  request: FastifyRequest<{ Params: FolderParams }>,
  reply: FastifyReply,
) => {
  const result = await folderService.softDeleteFolder(
    getUserId(request),
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "Folder and its contents moved to trash successfully",
    data: serializeData(result),
  });
};


