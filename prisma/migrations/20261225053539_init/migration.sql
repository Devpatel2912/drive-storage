-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('FOLDER', 'FILE');

-- CreateTable
CREATE TABLE "files" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(255) NOT NULL,
    "type" "FileType" NOT NULL,
    "mime_type" VARCHAR(100),
    "extension" VARCHAR(20),
    "size" BIGINT NOT NULL DEFAULT 0,
    "s3_key" TEXT,
    "s3_bucket" VARCHAR(255),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "files_user_id_parent_id_idx" ON "files"("user_id", "parent_id");

-- CreateIndex
CREATE INDEX "files_user_id_type_idx" ON "files"("user_id", "type");

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
