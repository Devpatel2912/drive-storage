
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import prisma from "../../config/prisma.js";
import { s3Client, S3_BUCKET } from "../../config/s3.js";

interface GenerateUploadUrlInput {
  userId: string;
  name: string;
  mimeType: string;
  size: number;
  parentId?: string;
}

interface UploadCompleteInput {
  userId: string;
  name: string;
  key: string;
  parentId?: string;
}

interface GenerateDownloadUrlInput {
  userId: string;
  fileId: string;
}

interface GetFilesInput {
  userId: string;
  parentId?: string;
}

const allowedFiles: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export const generateUploadUrl = async ({
  userId,
  name,
  mimeType,
  size,
  parentId,
}: GenerateUploadUrlInput) => {
  if (!name.trim()) {
    throw Object.assign(new Error("File name is required"), {
      statusCode: 400,
    });
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw Object.assign(new Error("Invalid file size"), {
      statusCode: 400,
    });
  }

  const extension = extname(name).toLowerCase();

  if (!allowedFiles[extension] || allowedFiles[extension] !== mimeType) {
    throw Object.assign(new Error("Unsupported file type"), {
      statusCode: 400,
    });
  }

  if (parentId) {
    const parent = await prisma.file.findFirst({
      where: {
        id: parentId,
        userId,
        type: "FOLDER",
        isDeleted: false,
      },
    });

    if (!parent) {
      throw Object.assign(new Error("Parent folder not found"), {
        statusCode: 404,
      });
    }
  }

  const key = `users/${userId}/${randomUUID()}${extension}`;

  const command = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    ContentType: mimeType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: 300,
  });

  return {
    uploadUrl,
    key,
    bucket: S3_BUCKET,
    expiresIn: 300,
  };
};

export const uploadComplete = async ({
  userId,
  name,
  key,
  parentId,
}: UploadCompleteInput) => {
  if (!name.trim()) {
    throw Object.assign(new Error("File name is required"), {
      statusCode: 400,
    });
  }

  const extension = extname(name).toLowerCase();
  const expectedMimeType = allowedFiles[extension];

  if (!expectedMimeType) {
    throw Object.assign(new Error("Unsupported file type"), {
      statusCode: 400,
    });
  }

  if (!key.startsWith(`users/${userId}/`)) {
    throw Object.assign(new Error("Invalid S3 key"), {
      statusCode: 403,
    });
  }

  if (parentId) {
    const parent = await prisma.file.findFirst({
      where: {
        id: parentId,
        userId,
        type: "FOLDER",
        isDeleted: false,
      },
    });

    if (!parent) {
      throw Object.assign(new Error("Parent folder not found"), {
        statusCode: 404,
      });
    }
  }

  const existingFile = await prisma.file.findFirst({
    where: {
      userId,
      s3Key: key,
    },
  });

  if (existingFile) {
    throw Object.assign(new Error("File already registered"), {
      statusCode: 409,
    });
  }

  const uploadedObject = await s3Client.send(
    new HeadObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
    }),
  );

  if (uploadedObject.ContentLength === undefined) {
    throw Object.assign(new Error("Unable to verify uploaded file"), {
      statusCode: 400,
    });
  }

  if (uploadedObject.ContentType !== expectedMimeType) {
    throw Object.assign(new Error("Uploaded file type does not match"), {
      statusCode: 400,
    });
  }

  return prisma.file.create({
    data: {
      userId,
      parentId: parentId ?? null,
      name,
      type: "FILE",
      mimeType: uploadedObject.ContentType,
      extension,
      size: BigInt(uploadedObject.ContentLength),
      s3Key: key,
      s3Bucket: S3_BUCKET,
    },
  });
};

export const generateDownloadUrl = async ({
  userId,
  fileId,
}: GenerateDownloadUrlInput) => {
  const file = await prisma.file.findFirst({
    where: {
      id: fileId,
      userId,
      type: "FILE",
      isDeleted: false,
    },
  });

  if (!file || !file.s3Key || !file.s3Bucket) {
    throw Object.assign(new Error("File not found"), {
      statusCode: 404,
    });
  }

  const command = new GetObjectCommand({
    Bucket: file.s3Bucket,
    Key: file.s3Key,
    ResponseContentDisposition: `attachment; filename="${file.name.replace(/["\\\r\n]/g, "_")}"`,
  });

  const downloadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: 300,
  });

  return {
    downloadUrl,
    expiresIn: 300,
  };
};

export const getFiles = async ({ userId, parentId }: GetFilesInput) => {
  return prisma.file.findMany({
    where: {
      userId,
      type: "FILE",
      parentId: parentId ?? null,
      isDeleted: false,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};


export const getFileById = async (
  userId: string,
  fileId: string,
) => {
  const file = await prisma.file.findFirst({
    where: {
      id: fileId,
      userId,
      type: "FILE",
      isDeleted: false,
    },
  });

  if (!file) {
    throw Object.assign(new Error("File not found"), {
      statusCode: 404,
    });
  }

  return file;
};

export const renameFile = async ({
  userId,
  fileId,
  name,
}: {
  userId: string;
  fileId: string;
  name: string;
}) => {
  const trimmedName = name.trim();

  if (!trimmedName || trimmedName.length > 255) {
    throw Object.assign(new Error("Invalid file name"), {
      statusCode: 400,
    });
  }

  const file = await prisma.file.findFirst({
    where: {
      id: fileId,
      userId,
      type: "FILE",
      isDeleted: false,
    },
  });

  if (!file) {
    throw Object.assign(new Error("File not found"), {
      statusCode: 404,
    });
  }

  return prisma.file.update({
    where: {
      id: fileId,
    },
    data: {
      name: trimmedName,
    },
  });
};

export const softDeleteFile = async (
  userId: string,
  fileId: string,
) => {
  const file = await prisma.file.findFirst({
    where: {
      id: fileId,
      userId,
      type: "FILE",
      isDeleted: false,
    },
  });

  if (!file) {
    throw Object.assign(new Error("File not found"), {
      statusCode: 404,
    });
  }

  return prisma.file.update({
    where: {
      id: fileId,
    },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
    },
  });
};
