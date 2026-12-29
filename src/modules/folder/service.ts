
import prisma from "../../config/prisma.js";

interface CreateFolderInput {
  userId: string;
  name: string;
  parentId?: string;
}

interface RenameFolderInput {
  userId: string;
  folderId: string;
  name: string;
}

const findFolder = async (userId: string, folderId: string) => {
  return prisma.file.findFirst({
    where: {
      id: folderId,
      userId,
      type: "FOLDER",
      isDeleted: false,
    },
  });
};

export const createFolder = async ({
  userId,
  name,
  parentId,
}: CreateFolderInput) => {
  if (parentId) {
    const parent = await findFolder(userId, parentId);

    if (!parent) {
      throw Object.assign(new Error("Parent folder not found"), {
        statusCode: 404,
      });
    }
  }

  return prisma.file.create({
    data: {
      userId,
      name,
      type: "FOLDER",
      parentId: parentId ?? null,
    },
  });
};

export const getRootFolders = async (userId: string) => {
  return prisma.file.findMany({
    where: {
      userId,
      parentId: null,
      type: "FOLDER",
      isDeleted: false,
    },
    orderBy: { createdAt: "desc" },
  });
};

export const getFolderById = async (
  userId: string,
  folderId: string,
) => {
  const folder = await findFolder(userId, folderId);

  if (!folder) {
    throw Object.assign(new Error("Folder not found"), {
      statusCode: 404,
    });
  }

  return folder;
};

export const getFolderContents = async (
  userId: string,
  folderId: string,
) => {
  const folder = await findFolder(userId, folderId);

  if (!folder) {
    throw Object.assign(new Error("Folder not found"), {
      statusCode: 404,
    });
  }

  return prisma.file.findMany({
    where: {
      userId,
      parentId: folderId,
      isDeleted: false,
    },
    orderBy: [
      { type: "asc" },
      { name: "asc" },
    ],
  });
};

export const renameFolder = async ({
  userId,
  folderId,
  name,
}: RenameFolderInput) => {
  const folder = await findFolder(userId, folderId);

  if (!folder) {
    throw Object.assign(new Error("Folder not found"), {
      statusCode: 404,
    });
  }

  return prisma.file.update({
    where: {
      id: folderId,
    },
    data: {
      name,
    },
  });
};


export const softDeleteFolder = async (
  userId: string,
  folderId: string,
) => {
  return prisma.$transaction(async (tx) => {
    const folder = await tx.file.findFirst({
      where: {
        id: folderId,
        userId,
        type: "FOLDER",
        isDeleted: false,
      },
    });

    if (!folder) {
      throw Object.assign(new Error("Folder not found"), {
        statusCode: 404,
      });
    }

    const allIds: string[] = [folderId];
    let parentIds: string[] = [folderId];

    while (parentIds.length > 0) {
      const children = await tx.file.findMany({
        where: {
          userId,
          parentId: {
            in: parentIds,
          },
          isDeleted: false,
        },
        select: {
          id: true,
        },
      });

      const childIds = children.map((child) => child.id);

      allIds.push(...childIds);
      parentIds = childIds;
    }

    const deletedAt = new Date();

    await tx.file.updateMany({
      where: {
        id: {
          in: allIds,
        },
        userId,
        isDeleted: false,
      },
      data: {
        isDeleted: true,
        deletedAt,
      },
    });

    return {
      folderId,
      deletedCount: allIds.length,
      deletedAt,
    };
  });
};
