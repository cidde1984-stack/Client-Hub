import { useAuth } from "@workspace/replit-auth-web";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

export default function LandingPage() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden flex flex-col">
      {/* Header */}
      <header className="px-6 py-6 md:px-12 flex items-center justify-between z-10 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="text-primary-foreground font-display font-bold text-xl leading-none">S</span>
          </div>
          <span className="font-display font-bold text-xl tracking-tight">Studio Portal</span>
        </div>
        <button 
          onClick={() => login()}
          className="px-5 py-2.5 rounded-full font-medium text-sm border border-border bg-card hover:bg-secondary transition-colors"
        >
          Sign In
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center relative px-6 md:px-12 pt-10 pb-20">
        
        {/* Background decorative elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[600px] opacity-40 pointer-events-none z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-abstract.png`} 
            alt="Abstract background" 
            className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-lighten opacity-60"
          />
        </div>
        <div className="absolute top-20 right-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl opacity-50" />
        <div className="absolute bottom-20 left-10 w-80 h-80 bg-orange-400/10 rounded-full blur-3xl opacity-50" />

        <div className="max-w-3xl w-full text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/80 border border-border/50 text-sm font-medium text-muted-foreground mb-8 backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>A better way to collaborate</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-display font-bold tracking-tight text-balance leading-[1.1] mb-6">
              Your design requests, <br/>
              <span className="text-primary">beautifully organized.</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto text-balance">
              Submit project briefs, upload assets, track progress, and review deliverables all in one dedicated client workspace.
            </p>

            <button 
              onClick={() => login()}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-lg text-primary-foreground bg-primary shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-1 transition-all duration-300"
            >
              Access Your Portal
              <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 text-left"
          >
            {[
              { title: "Streamlined Requests", desc: "No more messy email threads. Submit clear briefs." },
              { title: "Asset Management", desc: "Upload brand files and reference imagery securely." },
              { title: "Real-time Status", desc: "Know exactly where your project stands at any time." }
            ].map((feature, i) => (
              <div key={i} className="glass-panel p-6 rounded-2xl bg-card/60">
                <CheckCircle2 className="w-6 h-6 text-primary mb-4" />
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
