import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertSession } from "@shared/routes";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

// ============================================
// REST HOOKS
// ============================================

export function useSessions() {
  return useQuery({
    queryKey: [api.sessions.list.path],
    queryFn: async () => {
      const res = await fetch(api.sessions.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sessions");
      return api.sessions.list.responses[200].parse(await res.json());
    },
    refetchInterval: 5000, // Poll for list updates
  });
}

export function useSession(id: number) {
  return useQuery({
    queryKey: [api.sessions.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.sessions.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch session");
      return api.sessions.get.responses[200].parse(await res.json());
    },
    // Don't refetch automatically, we rely on SSE for updates mostly
    // But refetching on window focus ensures sync if connection lost
    staleTime: 0, 
  });
}

export function useSessionLogs(id: number) {
  return useQuery({
    queryKey: [api.sessions.logs.path, id],
    queryFn: async () => {
      const url = buildUrl(api.sessions.logs.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch logs");
      return api.sessions.logs.responses[200].parse(await res.json());
    },
  });
}

export function useCreateSession() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (data: InsertSession) => {
      // Validate with shared schema first
      const validated = api.sessions.create.input.parse(data);
      
      const res = await fetch(api.sessions.create.path, {
        method: api.sessions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.sessions.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create session");
      }
      
      return api.sessions.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.sessions.list.path] });
    },
    onError: (error) => {
      toast({
        title: "Error Creating Session",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}

// ============================================
// SSE STREAMING HOOK
// ============================================

export interface StreamEvent {
  type: 'log' | 'metric' | 'status' | 'error';
  data: any;
  timestamp: string;
}

export function useSessionStream(sessionId: number) {
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [status, setStatus] = useState<string>("pending");
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Only connect if we have a valid ID
    if (!sessionId) return;

    const url = `/api/sessions/${sessionId}/events`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onopen = () => {
      setIsConnected(true);
      console.log(`[SSE] Connected to session ${sessionId}`);
    };

    es.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data);
        const newEvent: StreamEvent = {
          type: payload.type,
          data: payload.data,
          timestamp: new Date().toISOString()
        };

        setEvents(prev => [...prev, newEvent]);

        // If completion or error, invalidate query to get final state
        if (payload.type === 'status' && (payload.data.status === 'completed' || payload.data.status === 'error')) {
          setStatus(payload.data.status);
          queryClient.invalidateQueries({ queryKey: [api.sessions.get.path, sessionId] });
          es.close();
          setIsConnected(false);
        }
      } catch (err) {
        console.error('[SSE] Failed to parse message', err);
      }
    };

    es.onerror = (e) => {
      console.error('[SSE] Connection error', e);
      setIsConnected(false);
      es.close();
    };

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [sessionId, queryClient]);

  return { events, isConnected, status };
}
