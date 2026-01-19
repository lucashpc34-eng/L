
import { db } from "./db";
import {
  streamSessions,
  streamLogs,
  type InsertSession,
  type StreamSession,
  type StreamLog,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createSession(session: InsertSession): Promise<StreamSession>;
  getSession(id: number): Promise<StreamSession | undefined>;
  listSessions(): Promise<StreamSession[]>;
  updateSessionStatus(id: number, status: string, stats?: { totalBytes?: number; averageBitrate?: number }): Promise<void>;
  logEvent(sessionId: number, type: string, data: any): Promise<void>;
  getLogs(sessionId: number): Promise<StreamLog[]>;
}

export class DatabaseStorage implements IStorage {
  async createSession(session: InsertSession): Promise<StreamSession> {
    const [newSession] = await db
      .insert(streamSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async getSession(id: number): Promise<StreamSession | undefined> {
    const [session] = await db
      .select()
      .from(streamSessions)
      .where(eq(streamSessions.id, id));
    return session;
  }

  async listSessions(): Promise<StreamSession[]> {
    return await db
      .select()
      .from(streamSessions)
      .orderBy(desc(streamSessions.startTime));
  }

  async updateSessionStatus(id: number, status: string, stats?: { totalBytes?: number; averageBitrate?: number }): Promise<void> {
    await db
      .update(streamSessions)
      .set({ 
        status, 
        ...(stats?.totalBytes !== undefined ? { totalBytes: stats.totalBytes } : {}),
        ...(stats?.averageBitrate !== undefined ? { averageBitrate: stats.averageBitrate } : {}),
        endTime: status === 'completed' || status === 'error' ? new Date() : undefined
      })
      .where(eq(streamSessions.id, id));
  }

  async logEvent(sessionId: number, type: string, data: any): Promise<void> {
    await db.insert(streamLogs).values({
      sessionId,
      type,
      data,
    });
  }

  async getLogs(sessionId: number): Promise<StreamLog[]> {
    return await db
      .select()
      .from(streamLogs)
      .where(eq(streamLogs.sessionId, sessionId))
      .orderBy(streamLogs.timestamp);
  }
}

export const storage = new DatabaseStorage();
