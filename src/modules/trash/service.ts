
import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import prisma from "../../config/prisma.js";
import { s3Client } from "../../config/s3.js";

interface TrashItem {
  id: string;
  parentId: string | null;
  type: "FILE" | "FOLDER";
  isDeleted: boolean;
  deletedAt: Date | null;
  s3Key: string | null;
  s3Bucket: string | null;
}

const collectSubtree = async (
  userId: string,
  rootIds: string[],
): Promise<TrashItem[]> => {
  if (rootIds.length === 0) return [];

  const result: TrashItem[] = [];
  let parentIds = rootIds;

  const roots = await prisma.file.findMany({
    where: {
      id: { in: rootIds },
      userId,
    },
    select: {
      id: true,
      parentId: true,
      type: true,
      isDeleted: true,
      deletedAt: true,
      s3Key: true,
      s3Bucket: true,
    },
  });

  result.push(...roots);

  while (parentIds.length > 0) {
    const children = await prisma.file.findMany({
      where: {
        userId,
        parentId: { in: parentIds },
      },
      select: {
        id: true,
        parentId: true,
        type: true,
        isDeleted: true,
        deletedAt: true,
        s3Key: true,
        s3Bucket: true,
      },
    });

    if (children.length === 0) break;

    result.push(...children);
    parentIds = children.map((child) => child.id);
  }

  return result;
};

const deleteS3Objects = async (items: TrashItem[]) => {
  const bucketGroups = new Map<string, string[]>();

  for (const item of items) {
    if (!item.s3Key || !item.s3Bucket) continue;

    const keys = bucketGroups.get(item.s3Bucket) ?? [];
    keys.push(item.s3Key);
    bucketGroups.set(item.s3Bucket, keys);
  }

  for (const [bucket, keys] of bucketGroups) {
    for (let index = 0; index < keys.length; index += 1000) {
      const batch = keys.slice(index, index + 1000);

      const response = await s3Client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: batch.map((key) => ({ Key: key })),
            Quiet: false,
          },
        }),
      );

      if (response.Errors?.length) {
        throw Object.assign(
          new Error("Some S3 files could not be permanently deleted"),
          { statusCode: 502 },
        );
      }
    }
  }
};

const permanentlyDeleteItems = async (items: TrashItem[]) => {
  if (items.length === 0) return 0;

  await deleteS3Objects(items);

  const ids = items.map((item) => item.id);
  const itemMap = new Map(items.map((item) => [item.id, item]));
  const remaining = new Set(ids);
  const orderedIds: string[] = [];

  while (remaining.size > 0) {
    const leafIds = [...remaining].filter((id) => {
      return !items.some((item) => item.parentId === id && remaining.has(item.id));
    });

    if (leafIds.length === 0) {
      throw Object.assign(new Error("Unable to determine deletion order"), {
        statusCode: 500,
      });
    }

    orderedIds.push(...leafIds);
    leafIds.forEach((id) => remaining.delete(id));
  }

  await prisma.$transaction(async (tx) => {
    for (const id of orderedIds) {
      await tx.file.deleteMany({
        where: { id },
      });
    }
  });

  return itemMap.size;
};

export const getTrash = async (userId: string) => {
  return prisma.file.findMany({
    where: {
      userId,
      isDeleted: true,
    },
    orderBy: {
      deletedAt: "desc",
    },
  });
};

export const restoreTrashItem = async (userId: string, id: string) => {
  const item = await prisma.file.findFirst({
    where: {
      id,
      userId,
      isDeleted: true,
    },
  });

  if (!item) {
    throw Object.assign(new Error("Trash item not found"), {
      statusCode: 404,
    });
  }

  let ids = [item.id];

  if (item.type === "FOLDER") {
    const allItems = await collectSubtree(userId, [item.id]);

    ids = allItems
      .filter(
        (child) =>
          child.isDeleted &&
          child.deletedAt?.getTime() === item.deletedAt?.getTime(),
      )
      .map((child) => child.id);
  }

  await prisma.$transaction(async (tx) => {
    await tx.file.updateMany({
      where: {
        id: { in: ids },
        userId,
        isDeleted: true,
      },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
    });
  });

  return {
    id,
    restoredCount: ids.length,
  };
};

export const permanentlyDeleteTrashItem = async (
  userId: string,
  id: string,
) => {
  const item = await prisma.file.findFirst({
    where: {
      id,
      userId,
      isDeleted: true,
    },
  });

  if (!item) {
    throw Object.assign(new Error("Trash item not found"), {
      statusCode: 404,
    });
  }

  const items =
    item.type === "FOLDER"
      ? await collectSubtree(userId, [item.id])
      : [item];

  const deletedCount = await permanentlyDeleteItems(items);

  return {
    id,
    deletedCount,
  };
};

export const emptyTrash = async (userId: string) => {
  const deletedItems = await prisma.file.findMany({
    where: {
      userId,
      isDeleted: true,
    },
    select: {
      id: true,
      parentId: true,
    },
  });

  if (deletedItems.length === 0) {
    return { deletedCount: 0 };
  }

  const deletedIds = new Set(deletedItems.map((item) => item.id));

  const rootIds = deletedItems
    .filter((item) => !item.parentId || !deletedIds.has(item.parentId))
    .map((item) => item.id);

  const items = await collectSubtree(userId, rootIds);
  const deletedCount = await permanentlyDeleteItems(items);

  return { deletedCount };
};
