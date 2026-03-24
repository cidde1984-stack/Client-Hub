import { useState } from "react";
import { Link } from "wouter";
import { useListProjects } from "@workspace/api-client-react";
import { Plus, FolderKanban, ChevronRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { CreateProjectDialog } from "@/components/create-project-dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function ClientDashboard() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { data: projects, isLoading } = useListProjects();

  return (
    <div className="flex-1 flex flex-col p-6 md:p-10 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Projects</h1>
          <p className="text-muted-foreground mt-1">Manage and track your design requests.</p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-primary-foreground bg-primary shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-5 h-5" />
          New Request
        </button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : projects?.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-card rounded-3xl border border-dashed border-border shadow-sm min-h-[400px]">
          <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-6">
            <FolderKanban className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">No projects yet</h3>
          <p className="text-muted-foreground max-w-md mb-8">
            You haven't submitted any design requests. Start your first project by clicking the button below.
          </p>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-foreground bg-secondary hover:bg-secondary/80 border border-border transition-all"
          >
            Create First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects?.map((project, i) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <Link href={`/projects/${project.id}`}>
                <div className={cn(
                  "group h-full flex flex-col p-6 bg-card rounded-2xl border border-border cursor-pointer",
                  "shadow-sm hover:shadow-xl hover:border-primary/30 transition-all duration-300 relative overflow-hidden"
                )}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
                  
                  <div className="flex items-start justify-between mb-4 relative z-10">
                    <StatusBadge status={project.status} />
                    <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-1 rounded-md">
                      {project.projectType}
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors relative z-10">
                    {project.title}
                  </h3>
                  
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-6 flex-1 relative z-10">
                    {project.description}
                  </p>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-border mt-auto relative z-10">
                    <span className="text-xs font-medium text-muted-foreground">
                      Created {formatDate(project.createdAt)}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      <CreateProjectDialog 
        isOpen={isCreateOpen} 
        onClose={() => setIsCreateOpen(false)} 
      />
    </div>
  );
}
