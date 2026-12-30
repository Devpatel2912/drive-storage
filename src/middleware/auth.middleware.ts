
import type {
  FastifyReply,
  FastifyRequest,
} from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";

export const requireAuth = async (
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });

  if (!session) {
    return reply.code(401).send({
      success: false,
      message: "Unauthorized. Please login.",
    });
  }

  request.user = session.user;
};
