import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const participants = sqliteTable("participants", {
  id: text("id").primaryKey(),
  nickname: text("nickname").notNull(),
  color: text("color").notNull().unique(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const availability = sqliteTable("availability", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  participantId: text("participant_id").notNull().references(() => participants.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  status: text("status", { enum: ["possible", "unavailable"] }).notNull(),
  start: text("start_time"),
  end: text("end_time"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => [uniqueIndex("availability_slot_unique").on(t.participantId, t.date, t.status, t.start, t.end)]);
