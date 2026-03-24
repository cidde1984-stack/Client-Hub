import { Link } from "wouter";
import { useAdminListAllProjects } from "@workspace/api-client-react";
import { Loader2, FolderKanban, Search } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { useState } from "react";

export default function AdminDashboard() {
  const { data: projects, isLoading } = useAdminListAllProjects();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredProjects = projects?.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.clientName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col p-6 md:p-10 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of all client requests and active projects.</p>
        </div>
      </div>

      <div className="glass-panel p-6 rounded-2xl mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="text-center px-4">
            <p className="text-3xl font-display font-bold text-primary">{projects?.length || 0}</p>
            <p className="text-sm font-medium text-muted-foreground">Total Projects</p>
          </div>
          <div className="w-px h-10 bg-border hidden sm:block" />
          <div className="text-center px-4">
            <p className="text-3xl font-display font-bold text-foreground">
              {projects?.filter(p => p.status === 'in_progress').length || 0}
            </p>
            <p className="text-sm font-medium text-muted-foreground">In Progress</p>
          </div>
          <div className="w-px h-10 bg-border hidden sm:block" />
          <div className="text-center px-4">
            <p className="text-3xl font-display font-bold text-foreground">
              {projects?.filter(p => p.status === 'submitted').length || 0}
            </p>
            <p className="text-sm font-medium text-muted-foreground">New Requests</p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input 
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-background border border-border focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all text-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filteredProjects?.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-card rounded-3xl border border-dashed border-border min-h-[300px]">
          <FolderKanban className="w-10 h-10 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No projects found</h3>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-secondary/50 text-muted-foreground border-b border-border font-medium">
                <tr>
                  <th className="px-6 py-4">Project</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProjects?.map((project) => (
                  <tr key={project.id} className="hover:bg-secondary/30 transition-colors group">
                    <td className="px-6 py-4">
                      <Link href={`/projects/${project.id}`} className="font-semibold text-foreground group-hover:text-primary transition-colors block">
                        {project.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium">{project.clientName || 'Unknown User'}</span>
                        <span className="text-xs text-muted-foreground">{project.clientEmail}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{project.projectType}</td>
                    <td className="px-6 py-4"><StatusBadge status={project.status} /></td>
                    <td className="px-6 py-4 text-muted-foreground">{formatDate(project.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
