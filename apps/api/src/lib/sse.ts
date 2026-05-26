import type { FastifyReply } from "fastify";
import type { SseEventType } from "@reflect/shared";

export function initSse(reply: FastifyReply) {
  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
}

export function sendSseEvent(
  reply: FastifyReply,
  type: SseEventType,
  data: unknown
) {
  reply.raw.write(`event: ${type}\n`);
  reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
}

export function endSse(reply: FastifyReply) {
  reply.raw.end();
}
