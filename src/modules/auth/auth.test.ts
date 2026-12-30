
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import app from "../../app.js";

const origin =
  process.env.BETTER_AUTH_TRUSTED_ORIGIN ?? "http://localhost:5173";

const extractCookie = (setCookie: string | string[] | undefined) => {
  if (!setCookie) return "";

  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];

  return cookies
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
};

test("Better Auth API", async (t) => {
  const email = `test-${randomUUID()}@example.com`;
  const password = "StrongPassword123";
  const name = "Test User";

  let sessionCookie = "";

  try {
    await t.test("POST /api/auth/sign-up/email", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/auth/sign-up/email",
        headers: {
          origin,
          "content-type": "application/json",
          host: "localhost:5000",
        },
        payload: {
          name,
          email,
          password,
        },
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.ok(body.user);
      assert.equal(body.user.email, email);
    });

    await t.test("POST /api/auth/sign-in/email", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/auth/sign-in/email",
        headers: {
          origin,
          "content-type": "application/json",
          host: "localhost:5000",
        },
        payload: {
          email,
          password,
        },
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.ok(body.user);
      assert.equal(body.user.email, email);

      sessionCookie = extractCookie(response.headers["set-cookie"]);

      assert.ok(sessionCookie, "Session cookie should be returned");
    });

    await t.test("GET /api/auth/get-session", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/auth/get-session",
        headers: {
          origin,
          host: "localhost:5000",
          cookie: sessionCookie,
        },
      });

      assert.equal(response.statusCode, 200);

      const body = response.json();

      assert.ok(body);
      assert.equal(body.user.email, email);
    });

    await t.test("POST /api/auth/sign-out", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/auth/sign-out",
        headers: {
          origin,
          host: "localhost:5000",
          cookie: sessionCookie,
        },
        payload: {},
      });

      assert.equal(response.statusCode, 200);
    });

    await t.test("GET session after sign-out", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/auth/get-session",
        headers: {
          origin,
          host: "localhost:5000",
          cookie: sessionCookie,
        },
      });

      assert.equal(response.statusCode, 200);
      assert.equal(response.json(), null);
    });
  } finally {
    await app.close();
  }
});
