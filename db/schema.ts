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

export const memos = sqliteTable("memos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  participantId: text("participant_id").notNull().references(() => participants.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  adminParticipantId: text("admin_participant_id").notNull(),
  inputMode: text("input_mode", { enum: ["possible", "unavailable"] }).notNull().default("unavailable"),
  maxParticipants: integer("max_participants").notNull().default(20),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const eventParticipants = sqliteTable("event_participants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  participantId: text("participant_id").notNull(),
  nickname: text("nickname").notNull(),
  color: text("color").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => [
  uniqueIndex("event_participant_unique").on(t.eventId, t.participantId),
  uniqueIndex("event_color_unique").on(t.eventId, t.color),
]);

export const eventAvailability = sqliteTable("event_availability", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  participantId: text("participant_id").notNull(),
  date: text("date").notNull(),
  start: text("start_time"),
  end: text("end_time"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (t) => [uniqueIndex("event_availability_unique").on(t.eventId, t.participantId, t.date, t.start, t.end)]);

export const eventMemos = sqliteTable("event_memos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  participantId: text("participant_id").notNull(),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
