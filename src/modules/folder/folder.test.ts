
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import app from "../../app.js";

const origin =
  process.env.BETTER_AUTH_TRUSTED_ORIGIN ?? "http://localhost:5173";

const email = `folder-test-${randomUUID()}@example.com`;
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

test("Folder APIs", async (t) => {
  let cookie = "";
  let folderId = "";
  let nestedFolderId = "";

  try {
    await t.test("Register and login test user", async () => {
      const signup = await request("POST", "/api/auth/sign-up/email", "", {
        name: "Folder Test User",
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

      assert.ok(cookie);
    });

    await t.test("POST /api/v1/folders - Create root folder", async () => {
      const response = await request(
        "POST",
        "/api/v1/folders/",
        cookie,
        { name: "Test Folder" },
      );

      assert.equal(response.statusCode, 201);

      const body = response.json();
      assert.equal(body.success, true);

      folderId = body.data.id;
      assert.ok(folderId);
    });

    await t.test("POST /api/v1/folders - Create nested folder", async () => {
      const response = await request(
        "POST",
        "/api/v1/folders/",
        cookie,
        {
          name: "Nested Test Folder",
          parentId: folderId,
        },
      );

      assert.equal(response.statusCode, 201);

      nestedFolderId = response.json().data.id;
      assert.ok(nestedFolderId);
    });

    await t.test("GET /api/v1/folders - Get root folders", async () => {
      const response = await request(
        "GET",
        "/api/v1/folders/",
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.ok(Array.isArray(response.json().data));
      assert.ok(
        response.json().data.some((folder: { id: string }) =>
          folder.id === folderId
        ),
      );
    });

    await t.test("GET /api/v1/folders/:id - Get folder", async () => {
      const response = await request(
        "GET",
        `/api/v1/folders/${folderId}`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.id, folderId);
    });

    await t.test("GET /api/v1/folders/:id/contents", async () => {
      const response = await request(
        "GET",
        `/api/v1/folders/${folderId}/contents`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.ok(Array.isArray(response.json().data));
      assert.ok(
        response.json().data.some((item: { id: string }) =>
          item.id === nestedFolderId
        ),
      );
    });

    await t.test("PATCH /api/v1/folders/:id - Rename folder", async () => {
      const response = await request(
        "PATCH",
        `/api/v1/folders/${folderId}`,
        cookie,
        { name: "Renamed Test Folder" },
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().data.name, "Renamed Test Folder");
    });

    await t.test("DELETE /api/v1/folders/:id - Soft delete folder", async () => {
      const response = await request(
        "DELETE",
        `/api/v1/folders/${folderId}`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().success, true);
    });
  } finally {
    await app.close();
  }
});
