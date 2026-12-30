
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import app from "../../app.js";

const origin =
  process.env.BETTER_AUTH_TRUSTED_ORIGIN ?? "http://localhost:5173";

const email = `trash-test-${randomUUID()}@example.com`;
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

test("Trash APIs", async (t) => {
  let cookie = "";
  let restoreFolderId = "";
  let permanentFolderId = "";

  try {
    await t.test("Register and login test user", async () => {
      const signup = await request("POST", "/api/auth/sign-up/email", "", {
        name: "Trash Test User",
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

    await t.test("Create folders for trash testing", async () => {
      const restoreResponse = await request(
        "POST",
        "/api/v1/folders/",
        cookie,
        { name: "Restore Test Folder" },
      );

      assert.equal(restoreResponse.statusCode, 201);
      restoreFolderId = restoreResponse.json().data.id;

      const permanentResponse = await request(
        "POST",
        "/api/v1/folders/",
        cookie,
        { name: "Permanent Delete Test Folder" },
      );

      assert.equal(permanentResponse.statusCode, 201);
      permanentFolderId = permanentResponse.json().data.id;
    });

    await t.test("Soft delete folders", async () => {
      const restoreResponse = await request(
        "DELETE",
        `/api/v1/folders/${restoreFolderId}`,
        cookie,
      );

      assert.equal(restoreResponse.statusCode, 200);

      const permanentResponse = await request(
        "DELETE",
        `/api/v1/folders/${permanentFolderId}`,
        cookie,
      );

      assert.equal(permanentResponse.statusCode, 200);
    });

    await t.test("GET /api/v1/trash", async () => {
      const response = await request(
        "GET",
        "/api/v1/trash",
        cookie,
      );

      assert.equal(response.statusCode, 200);

      const items = response.json().data;

      assert.ok(Array.isArray(items));
      assert.ok(items.some((item: { id: string }) =>
        item.id === restoreFolderId
      ));
      assert.ok(items.some((item: { id: string }) =>
        item.id === permanentFolderId
      ));
    });

    await t.test("PATCH /api/v1/trash/:id/restore", async () => {
      const response = await request(
        "PATCH",
        `/api/v1/trash/${restoreFolderId}/restore`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().success, true);

      const folder = await request(
        "GET",
        `/api/v1/folders/${restoreFolderId}`,
        cookie,
      );

      assert.equal(folder.statusCode, 200);
      assert.equal(folder.json().data.isDeleted, false);
    });

    await t.test("DELETE /api/v1/trash/:id", async () => {
      const response = await request(
        "DELETE",
        `/api/v1/trash/${permanentFolderId}`,
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().success, true);

      const folder = await request(
        "GET",
        `/api/v1/folders/${permanentFolderId}`,
        cookie,
      );

      assert.equal(folder.statusCode, 404);
    });

    await t.test("DELETE /api/v1/trash - Empty trash", async () => {
      const response = await request(
        "DELETE",
        "/api/v1/trash",
        cookie,
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.json().success, true);
    });
  } finally {
    await app.close();
  }
});
