import { Queue, Worker, type Job } from "bullmq";
import { Redis } from "ioredis";
import { QUEUE_NAMES, type DomainEvent } from "@reflect/shared";

export type RedisConnection = Redis;

export function createRedisConnection(url: string): RedisConnection {
  return new Redis(url, { maxRetriesPerRequest: null });
}

export function createQueue(name: string, connection: RedisConnection) {
  return new Queue(name, { connection });
}

export function createWorker<T>(
  name: string,
  connection: RedisConnection,
  processor: (job: Job<T>) => Promise<void>
) {
  return new Worker(name, processor, { connection });
}

export { QUEUE_NAMES, type DomainEvent };

export async function publishEvent(
  redis: RedisConnection,
  event: DomainEvent
): Promise<void> {
  await redis.publish("reflect:events", JSON.stringify(event));
}
