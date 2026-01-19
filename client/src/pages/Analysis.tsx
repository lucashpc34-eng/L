import { useParams, Link } from "wouter";
import { useSession, useSessionStream } from "@/hooks/use-stream-sessions";
import { GlitchHeader } from "@/components/GlitchHeader";
import { TerminalCard } from "@/components/TerminalCard";
import { ArrowLeft, Wifi, Database, Clock, Download, AlertTriangle, CheckCircle2, Radio } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Analysis() {
  const { id } = useParams();
  const sessionId = Number(id);
  const { data: session, isLoading } = useSession(sessionId);
  const { events, isConnected, status } = useSessionStream(sessionId);
  
  const logContainerRef = useRef<HTMLDivElement>(null);
  
  // Auto-scroll logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [events]);

  // Extract metrics for chart
  const chartData = events
    .filter(e => e.type === 'metric')
    .map((e, i) => ({
      time: i,
      rate: e.data.rate || 0,
      timestamp: e.timestamp
    }))
    .slice(-50); // Keep last 50 points for better performance

  const logs = events.filter(e => e.type === 'log');
  
  // Calculate aggregate stats from latest metrics
  const latestMetric = events.slice().reverse().find(e => e.type === 'metric')?.data || {};
  const totalBytes = latestMetric.totalBytes ? (latestMetric.totalBytes / 1024 / 1024).toFixed(2) : "0.00";
  const currentRate = latestMetric.rate ? latestMetric.rate.toFixed(1) : "0.0";
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center font-mono text-primary">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <div className="animate-pulse tracking-widest">CONNECTING_TO_MAINFRAME...</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center font-mono text-destructive">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-2xl font-bold">SESSION_NOT_FOUND</h1>
          <p className="text-muted-foreground">The requested data stream does not exist or has been purged.</p>
          <Link href="/" className="inline-block mt-4 px-6 py-2 border border-primary text-primary hover:bg-primary/10">
            RETURN_HOME
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6 flex flex-col h-screen overflow-hidden relative">
      <div className="scanline" />
      
      {/* Audio Player - Core request */}
      <div className="fixed bottom-4 right-4 z-50 bg-black/80 border border-primary/30 p-4 backdrop-blur-md">
        <div className="text-[10px] font-mono text-primary mb-2 uppercase tracking-widest flex items-center gap-2">
          <Radio className="w-3 h-3 animate-pulse" />
          Live_Audio_Monitor
        </div>
        <audio 
          controls 
          autoPlay 
          src={session.url} 
          className="h-8 w-64 accent-primary"
        />
      </div>
      
      {/* Header Bar */}
      <header className="flex items-center justify-between mb-6 shrink-0 relative z-10">
        <div className="flex items-center gap-4">
          <Link href="/" className="p-2 border border-primary/20 hover:bg-primary/10 hover:border-primary text-primary transition-all group">
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </Link>
          <div>
            <h1 className="text-xl font-bold font-orbitron text-white tracking-widest flex items-center gap-2">
              SESSION #{sessionId.toString().padStart(4, '0')}
              <span className={`text-[10px] px-2 py-0.5 border ${
                status === 'completed' ? 'border-green-500 text-green-500' :
                status === 'error' ? 'border-destructive text-destructive' :
                'border-primary text-primary animate-pulse'
              }`}>
                {status.toUpperCase()}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground font-mono max-w-md truncate" title={session.url}>
              {session.url}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-6 text-xs font-mono hidden md:flex">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={isConnected ? 'text-green-500' : 'text-red-500'}>
              {isConnected ? 'LIVE_LINK_ESTABLISHED' : 'LINK_TERMINATED'}
            </span>
          </div>
          <div className="text-muted-foreground">
            {new Date().toLocaleTimeString()}
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0 relative z-10 pb-6">
        
        {/* Left Column: Metrics & Chart */}
        <div className="lg:col-span-2 flex flex-col gap-6 min-h-0">
          
          {/* Top Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
            <StatsCard 
              label="BITRATE" 
              value={currentRate} 
              unit="KB/s" 
              icon={<Wifi className="w-4 h-4 text-primary" />} 
              color="text-primary"
            />
            <StatsCard 
              label="TRANSFERRED" 
              value={totalBytes} 
              unit="MB" 
              icon={<Database className="w-4 h-4 text-secondary" />} 
              color="text-secondary"
            />
            <StatsCard 
              label="CHUNKS" 
              value={(latestMetric.chunks || 0).toString()} 
              unit="#" 
              icon={<Download className="w-4 h-4 text-accent" />} 
              color="text-accent"
            />
            <StatsCard 
              label="ELAPSED" 
              value={latestMetric.elapsed ? latestMetric.elapsed.toFixed(1) : "0.0"} 
              unit="s" 
              icon={<Clock className="w-4 h-4 text-green-500" />} 
              color="text-green-500"
            />
          </div>

          {/* Chart Area */}
          <TerminalCard title="BANDWIDTH_VISUALIZER" className="flex-1 min-h-[300px]" status={isConnected ? "active" : "idle"}>
            <div className="w-full h-full min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="time" 
                    hide={true} 
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={10} 
                    fontFamily="monospace"
                    tickFormatter={(val) => `${val} KB/s`}
                    domain={[0, 'auto']}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(0,0,0,0.9)', 
                      borderColor: 'hsl(var(--primary))',
                      color: 'hsl(var(--primary))',
                      fontFamily: 'monospace'
                    }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="rate" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorRate)" 
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </TerminalCard>
        </div>

        {/* Right Column: Console Log */}
        <div className="lg:col-span-1 min-h-0 h-full flex flex-col">
          <TerminalCard title="SYSTEM_LOGS" className="h-full flex flex-col font-mono text-xs" status="idle">
            <div 
              ref={logContainerRef}
              className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar font-mono"
            >
              <AnimatePresence initial={false}>
                {logs.length === 0 && (
                  <div className="text-muted-foreground opacity-50 italic py-4 text-center">
                    Initializing log stream...
                  </div>
                )}
                
                {logs.map((log, i) => (
                  <motion.div
                    key={`${log.timestamp}-${i}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="border-l-2 border-primary/20 pl-2 py-0.5 hover:bg-white/5 transition-colors"
                  >
                    <span className="text-muted-foreground mr-2">[{new Date(log.timestamp).toLocaleTimeString().split(' ')[0]}]</span>
                    <span className={
                      log.data.includes('error') ? 'text-destructive' :
                      log.data.includes('complete') ? 'text-green-500 font-bold' :
                      'text-primary/80'
                    }>
                      {log.data}
                    </span>
                  </motion.div>
                ))}
                
                {status === 'completed' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 p-2 border border-green-500/50 bg-green-500/10 text-green-500 text-center font-bold"
                  >
                    PROCESS_COMPLETED_SUCCESSFULLY
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </TerminalCard>
        </div>

      </div>
    </div>
  );
}

function StatsCard({ label, value, unit, icon, color }: { label: string, value: string, unit: string, icon: React.ReactNode, color: string }) {
  return (
    <div className="bg-black/40 border border-white/10 p-3 flex flex-col backdrop-blur-sm relative overflow-hidden group hover:border-white/30 transition-colors">
      <div className="flex justify-between items-start mb-2">
        <span className="text-[10px] text-muted-foreground font-mono tracking-widest">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1 relative z-10">
        <span className={`text-2xl font-bold font-orbitron ${color}`}>{value}</span>
        <span className="text-xs text-muted-foreground/50 font-mono">{unit}</span>
      </div>
      
      {/* Background decoration */}
      <div className={`absolute -right-4 -bottom-4 w-12 h-12 rounded-full ${color.replace('text-', 'bg-')} opacity-5 blur-xl group-hover:opacity-10 transition-opacity`} />
    </div>
  );
}
