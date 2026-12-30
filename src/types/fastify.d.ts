import type { AuthSession } from "../config/auth.js";

declare module "fastify" {
  interface FastifyRequest {
    user: AuthSession["user"];
  }
}