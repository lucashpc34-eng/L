import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateSession, useSessions } from "@/hooks/use-stream-sessions";
import { insertSessionSchema } from "@shared/schema";
import { useLocation, Link } from "wouter";
import { GlitchHeader } from "@/components/GlitchHeader";
import { CyberButton } from "@/components/CyberButton";
import { CyberInput } from "@/components/CyberInput";
import { TerminalCard } from "@/components/TerminalCard";
import { formatDistanceToNow } from "date-fns";
import { Activity, Radio, Play, History, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const defaultUrl = "https://file-examples.com/storage/fe555ad5b66708453b0f589/2017/11/file_example_MP3_700KB.mp3";

export default function Home() {
  const [, setLocation] = useLocation();
  const createSession = useCreateSession();
  const { data: sessions, isLoading: loadingHistory } = useSessions();

  const form = useForm<z.infer<typeof insertSessionSchema>>({
    resolver: zodResolver(insertSessionSchema),
    defaultValues: {
      url: defaultUrl,
    },
  });

  const onSubmit = (data: z.infer<typeof insertSessionSchema>) => {
    createSession.mutate(data, {
      onSuccess: (session) => {
        setLocation(`/session/${session.id}`);
      },
    });
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 lg:p-12 relative overflow-hidden">
      <div className="scanline" />
      
      <div className="max-w-4xl mx-auto relative z-10">
        <GlitchHeader 
          text="STREAM_ANALYZER_V1" 
          subtext="Advanced Audio Stream Diagnostics Terminal"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
          {/* Main Action Area */}
          <div className="lg:col-span-2 space-y-8">
            <motion.section 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <TerminalCard title="INITIATE_PROTOCOL" className="bg-black/40 backdrop-blur-xl">
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="space-y-2">
                    <CyberInput
                      label="TARGET_URL"
                      placeholder="Enter stream URL..."
                      {...form.register("url")}
                    />
                    {form.formState.errors.url && (
                      <p className="text-destructive text-xs font-mono">
                        {form.formState.errors.url.message}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-4 items-center bg-primary/5 p-4 border border-primary/10">
                    <Radio className="w-5 h-5 text-primary animate-pulse" />
                    <div className="text-xs font-mono text-muted-foreground">
                      SYSTEM READY. WAITING FOR INPUT STREAM.
                    </div>
                  </div>

                  <CyberButton 
                    type="submit" 
                    className="w-full"
                    isLoading={createSession.isPending}
                  >
                    START_ANALYSIS <Play className="w-4 h-4 ml-2 fill-current" />
                  </CyberButton>
                </form>
              </TerminalCard>
            </motion.section>

            <motion.section 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-primary/20 bg-black/40 p-4 relative group hover:border-primary/50 transition-colors">
                  <Activity className="w-8 h-8 text-primary mb-2 opacity-50 group-hover:opacity-100 transition-opacity" />
                  <h3 className="text-primary font-bold uppercase tracking-wider mb-1">Real-time Metrics</h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    Monitor bitrate fluctuations and chunk sizes with sub-millisecond precision.
                  </p>
                </div>
                <div className="border border-secondary/20 bg-black/40 p-4 relative group hover:border-secondary/50 transition-colors">
                  <div className="w-8 h-8 mb-2 flex items-center justify-center text-secondary opacity-50 group-hover:opacity-100 transition-opacity font-mono text-xl font-bold">
                    HTTP
                  </div>
                  <h3 className="text-secondary font-bold uppercase tracking-wider mb-1">Header Inspection</h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    Deep packet inspection of response headers and metadata.
                  </p>
                </div>
              </div>
            </motion.section>
          </div>

          {/* Sidebar / History */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="lg:col-span-1"
          >
            <TerminalCard title="RECENT_LOGS" className="h-full max-h-[600px] flex flex-col">
              {loadingHistory ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <motion.div 
                  variants={container}
                  initial="hidden"
                  animate="show"
                  className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1"
                >
                  {sessions?.slice(0, 10).map((session) => (
                    <motion.div variants={item} key={session.id}>
                      <Link 
                        href={`/session/${session.id}`}
                        className="block p-3 border border-border hover:border-primary hover:bg-primary/5 transition-all group"
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-xs font-mono text-primary/70 group-hover:text-primary">
                            #{session.id.toString().padStart(4, '0')}
                          </span>
                          <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 border ${
                            session.status === 'completed' ? 'border-green-500 text-green-500' :
                            session.status === 'error' ? 'border-destructive text-destructive' :
                            'border-primary text-primary animate-pulse'
                          }`}>
                            {session.status}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground truncate font-mono mb-2" title={session.url}>
                          {session.url}
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-muted-foreground/60 font-mono">
                          <span>{session.startTime ? formatDistanceToNow(new Date(session.startTime), { addSuffix: true }) : 'Just now'}</span>
                          <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                  
                  {(!sessions || sessions.length === 0) && (
                    <div className="text-center py-8 text-muted-foreground text-xs font-mono border border-dashed border-border">
                      NO_LOGS_FOUND
                    </div>
                  )}
                </motion.div>
              )}
            </TerminalCard>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
