
import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import https from "https";
import { EventEmitter } from "events";

// Global event emitter for stream updates
const streamEmitter = new EventEmitter();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Create a new analysis session
  app.post(api.sessions.create.path, async (req, res) => {
    try {
      const input = api.sessions.create.input.parse(req.body);
      const session = await storage.createSession(input);
      
      // Start processing in background
      startStreamAnalysis(session.id, session.url);
      
      res.status(201).json(session);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Get session details
  app.get(api.sessions.get.path, async (req, res) => {
    const session = await storage.getSession(Number(req.params.id));
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    res.json(session);
  });

  // List sessions
  app.get(api.sessions.list.path, async (req, res) => {
    const sessions = await storage.listSessions();
    res.json(sessions);
  });

  // Get logs for a session
  app.get(api.sessions.logs.path, async (req, res) => {
    const logs = await storage.getLogs(Number(req.params.id));
    res.json(logs);
  });

  // SSE Endpoint for real-time updates
  app.get('/api/sessions/:id/events', async (req, res) => {
    const sessionId = Number(req.params.id);
    
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (data: any) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    const handler = (data: any) => {
      sendEvent(data);
    };

    // Subscribe to events for this session
    streamEmitter.on(`session:${sessionId}`, handler);

    // Initial connection message
    sendEvent({ type: 'connected', message: 'Connected to stream events' });

    // Clean up on close
    req.on('close', () => {
      streamEmitter.off(`session:${sessionId}`, handler);
    });
  });

  return httpServer;
}

function startStreamAnalysis(sessionId: number, url: string) {
  // Update status to active
  storage.updateSessionStatus(sessionId, 'active');
  
  const emit = (type: string, data: any) => {
    const payload = { type, data, timestamp: new Date().toISOString() };
    streamEmitter.emit(`session:${sessionId}`, payload);
    
    // Log "significant" events to DB, avoid spamming every chunk
    if (type !== 'chunk') {
      storage.logEvent(sessionId, type, data);
    }
  };

  emit('info', { message: `Starting analysis for ${url}` });

  https.get(url, (res) => {
    emit('info', { message: 'Connection established', statusCode: res.statusCode });
    emit('headers', res.headers);

    let bytes = 0;
    let t0 = Date.now();
    let chunkCount = 0;

    res.on("data", (chunk) => {
      bytes += chunk.length;
      chunkCount++;

      const dt = (Date.now() - t0) / 1000;
      const rate = dt > 0 ? (bytes / 1024) / dt : 0;

      // Log to database for history/analysis
      storage.logEvent(sessionId, 'metric', {
        size: chunk.length,
        totalBytes: bytes,
        rate: parseFloat(rate.toFixed(1)),
        chunkIndex: chunkCount,
        elapsed: dt
      });

      // Emit every chunk to SSE for the visual effect
      emit('metric', {
        size: chunk.length,
        totalBytes: bytes,
        rate: parseFloat(rate.toFixed(1)),
        chunks: chunkCount,
        elapsed: dt
      });

      emit('log', `Chunk: ${chunk.length} KB | taxa ~ ${rate.toFixed(1)} KB/s`);
    });

    res.on("end", () => {
      const duration = (Date.now() - t0) / 1000;
      const avgRate = duration > 0 ? (bytes / 1024) / duration : 0;
      
      emit('info', { message: 'Stream finished' });
      emit('complete', { 
        totalBytes: bytes, 
        duration: duration.toFixed(2), 
        averageRate: avgRate.toFixed(1) 
      });
      
      storage.updateSessionStatus(sessionId, 'completed', { 
        totalBytes: bytes, 
        averageBitrate: Math.round(avgRate) 
      });
    });

    res.on("error", (err) => {
      emit('error', { message: err.message });
      storage.updateSessionStatus(sessionId, 'error');
    });

  }).on('error', (err) => {
    emit('error', { message: `Request failed: ${err.message}` });
    storage.updateSessionStatus(sessionId, 'error');
  });
}
