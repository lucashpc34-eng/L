
import { pgTable, text, serial, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const streamSessions = pgTable("stream_sessions", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  status: text("status").notNull().default("pending"), // pending, active, completed, error
  startTime: timestamp("start_time").defaultNow(),
  endTime: timestamp("end_time"),
  totalBytes: integer("total_bytes").default(0),
  averageBitrate: integer("average_bitrate"), // in KB/s
});

export const streamLogs = pgTable("stream_logs", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  type: text("type").notNull(), // 'info', 'metric', 'error'
  data: jsonb("data").notNull(), // Store structured data like { rate: 12.5, chunkSize: 1024 }
});

export const insertSessionSchema = createInsertSchema(streamSessions).pick({
  url: true,
});

export type StreamSession = typeof streamSessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type StreamLog = typeof streamLogs.$inferSelect;
