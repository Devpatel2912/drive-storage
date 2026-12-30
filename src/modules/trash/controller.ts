
import type { FastifyReply, FastifyRequest } from "fastify";
import * as trashService from "./service.js";
import { serializeData } from "../../utils/serialize.js";

interface TrashParams {
  id: string;
}

export const getTrashController = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const trash = await trashService.getTrash(request.user.id);

  return reply.code(200).send({
    success: true,
    message: "Trash retrieved successfully",
    data: serializeData(trash),
  });
};

export const restoreTrashItemController = async (
  request: FastifyRequest<{ Params: TrashParams }>,
  reply: FastifyReply,
) => {
  const result = await trashService.restoreTrashItem(
    request.user.id,
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "Item restored successfully",
    data: serializeData(result),
  });
};

export const permanentlyDeleteTrashItemController = async (
  request: FastifyRequest<{ Params: TrashParams }>,
  reply: FastifyReply,
) => {
  const result = await trashService.permanentlyDeleteTrashItem(
    request.user.id,
    request.params.id,
  );

  return reply.code(200).send({
    success: true,
    message: "Item permanently deleted successfully",
    data: serializeData(result),
  });
};

export const emptyTrashController = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const result = await trashService.emptyTrash(request.user.id);

  return reply.code(200).send({
    success: true,
    message: "Trash emptied successfully",
    data: serializeData(result),
  });
};
