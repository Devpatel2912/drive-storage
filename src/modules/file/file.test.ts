
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import app from "../../app.js";

const origin =
  process.env.BETTER_AUTH_TRUSTED_ORIGIN ?? "http://localhost:5173";

const email = `file-test-${randomUUID()}@example.com`;
const password = "StrongPassword123";

const request = async (
  method: "GET" | "POST" | "PATCH" | "DELETE",
  url: string,
  cookie = "",
  payload?: object,
) => {
  return app.inject({
    method,
    url,
    headers: {
      origin,
      host: "localhost:5000",
      ...(cookie ? { cookie } : {}),
    },
    ...(payload ? { payload } : {}),
  });
};

test("File APIs", async (t) => {
  let cookie = "";
  let fileId = "";
  let uploadUrl = "";
  let s3Key = "";

  const fileContent = Buffer.from(
    "%PDF-1.4\nTest PDF content\n%%EOF",
  );

  try {
    await t.test("Register and login test user", async () => {
      const signup = await request("POST", "/api/auth/sign-up/email", "", {
        name: "File Test User",
        email,
        password,
      });

      assert.equal(signup.statusCode, 200);

      const login = await request("POST", "/api/auth/sign-in/email", "", {
        email,
        password,
      });

      assert.equal(login.statusCode, 200);

      const setCookie = login.headers["set-cookie"];
      assert.ok(setCookie);

      cookie = (Array.isArray(setCookie) ? setCookie : [setCookie])
        .map((value) => value.split(";")[0])
        .join("; ");
    });

    await t.test("POST /api/v1/files/upload-url", async () => {
      const response = await request(
        "POST",
        "/api/v1/files/upload-url",
        cookie,
        {
          name: "test-file.pdf",
          mimeType: "application/pdf",
          size: fileContent.length,
        },
      );

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.ok(body.data.uploadUrl);
      assert.ok(body.data.key);

      uploadUrl = body.data.uploadUrl;
      s3Key = body.data.key;
    });

    await t.test("PUT S3 presigned upload URL", async () => {
      const response = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/pdf",
        },
        body: fileContent,
      });

      assert.equal(response.status, 200);
    });

    await t.test("POST /api/v1/files/upload-complete", async () => {
      const response = await request(
        "POST",
        "/api/v1/files/upload-complete",
        cookie,
        {
          name: "test-file.pdf",
          key: s3Key,
        },
      );

      assert.equal(response.statusCode, 201);

      const body = response.json();

      assert.equal(body.data.name, "test-file.pdf");
      assert.equal(body.data.type, "FILE");

      fileId = body.data.id;
      assert.ok(fileId);
    });

    await t.test("GET /api/v1/files/", async () => {
      const response = await request(
        "GET",
        "/api/v1/files/",
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.ok(Array.isArray(response.json().data));
    });

    await t.test("GET /api/v1/files/:id", async () => {
      const response = await request(
        "GET",
        `/api/v1/files/${fileId}`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.id, fileId);
    });

    await t.test("GET /api/v1/files/:id/download", async () => {
      const response = await request(
        "GET",
        `/api/v1/files/${fileId}/download`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.ok(response.json().data.downloadUrl);
    });

    await t.test("PATCH /api/v1/files/:id - Rename", async () => {
      const response = await request(
        "PATCH",
        `/api/v1/files/${fileId}`,
        cookie,
        { name: "renamed-test-file.pdf" },
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.name, "renamed-test-file.pdf");
    });

    await t.test("DELETE /api/v1/files/:id - Soft delete", async () => {
      const response = await request(
        "DELETE",
        `/api/v1/files/${fileId}`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.isDeleted, true);
    });
  } finally {
    await app.close();
  }
});
