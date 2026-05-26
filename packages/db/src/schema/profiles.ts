import {
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  timezone: text("timezone").default("UTC"),
  voicePreference: text("voice_preference").default("marin"),
  safetySettings: jsonb("safety_settings").$type<{
    crisisThreshold?: "moderate" | "high" | "critical";
    enableTraces?: boolean;
  }>(),
  safetyConsentAt: timestamp("safety_consent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
