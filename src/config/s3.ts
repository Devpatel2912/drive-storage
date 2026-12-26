import { S3Client } from "@aws-sdk/client-s3";

const region = process.env.AWS_REGION;

if(!region){
    throw new Error("AWS_REGION is required");
}

export const s3Client = new S3Client({
    region,
});

export const S3_BUCKET = process.env.AWS_S3_BUCKET;

if (!S3_BUCKET){
    throw new Error("AWS_S3_BUCKET is required");
}