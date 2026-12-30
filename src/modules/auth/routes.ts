
import type { FastifyPluginAsync } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../../config/auth.js";

const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.route({
    method: ["GET", "POST"],
    url: "/*",
    handler: async (request, reply) => {
      try {
        const url = new URL(
          request.url,
          `http://${request.headers.host}`,
        );

        const headers = fromNodeHeaders(request.headers);

        const authRequest = new Request(url.toString(), {
          method: request.method,
          headers,
          ...(request.body !== undefined
            ? { body: JSON.stringify(request.body) }
            : {}),
        });

        const response = await auth.handler(authRequest);

        reply.status(response.status);

        response.headers.forEach((value, key) => {
          reply.header(key, value);
        });

        return reply.send(
          response.body ? await response.text() : null,
        );
      } catch (error) {
        fastify.log.error(error);

        return reply.code(500).send({
          success: false,
          message: "Authentication request failed",
        });
      }
    },
  });
};

export default authRoutes;
