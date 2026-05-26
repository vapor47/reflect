import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  OPENAI_API_KEY: z.string().min(1),
  SUPABASE_JWT_SECRET: z.string().min(1),
  API_PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.warn("Env validation warnings:", result.error.flatten());
    return {
      DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54322/postgres",
      REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
      OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? "",
      SUPABASE_JWT_SECRET: process.env.SUPABASE_JWT_SECRET ?? "dev-secret-change-me",
      API_PORT: Number(process.env.API_PORT) || 3001,
      NODE_ENV: "development",
    };
  }
  return result.data;
}
