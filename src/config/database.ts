import prisma from "./prisma.js";

export const connectDatabase = async () => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;

  console.log("PostgreSQL connected successfully");
};

export const disconnectDatabase = async () => {
  await prisma.$disconnect();
};