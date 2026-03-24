import { useState, useCallback } from "react";
import { useParams } from "wouter";
import { useDropzone } from "react-dropzone";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  useGetProject, 
  useListProjectComments, 
  useCreateProjectComment, 
  useListProjectFiles,
  useUploadProjectFile,
  useUpdateProject,
  useAdminListAllProjects,
  getGetProjectQueryKey,
  getListProjectCommentsQueryKey,
  getListProjectFilesQueryKey,
  getAdminListAllProjectsQueryKey,
  getListProjectsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { 
  Loader2, ArrowLeft, Calendar, DollarSign, UploadCloud, 
  FileText, Download, Send, MessageSquare, Briefcase, File
} from "lucide-react";
import { Link } from "wouter";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatBytes, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty"),
});

export default function ProjectDetail() {
  const { id } = useParams();
  const projectId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Determine if admin
  const { isError: isAdminError, isLoading: isAdminLoading } = useAdminListAllProjects({
    query: { retry: false, staleTime: Infinity }
  });
  const isAdmin = !isAdminLoading && !isAdminError;

  // Queries
  const { data: project, isLoading: projectLoading } = useGetProject(projectId);
  const { data: comments, isLoading: commentsLoading } = useListProjectComments(projectId);
  const { data: files, isLoading: filesLoading } = useListProjectFiles(projectId);

  // Mutations
  const createComment = useCreateProjectComment();
  const uploadFile = useUploadProjectFile();
  const updateProject = useUpdateProject();

  // Comment Form
  const form = useForm({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: "" }
  });

  const onSubmitComment = (data: z.infer<typeof commentSchema>) => {
    createComment.mutate({ id: projectId, data }, {
      onSuccess: () => {
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListProjectCommentsQueryKey(projectId) });
      }
    });
  };

  // File Upload
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];
    
    uploadFile.mutate({ id: projectId, data: { file } }, {
      onSuccess: () => {
        toast({ title: "File uploaded successfully" });
        queryClient.invalidateQueries({ queryKey: getListProjectFilesQueryKey(projectId) });
      },
      onError: () => {
        toast({ title: "Failed to upload file", variant: "destructive" });
      }
    });
  }, [projectId, uploadFile, queryClient, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  // Admin Update Status
  const handleStatusChange = (newStatus: any) => {
    updateProject.mutate({ id: projectId, data: { status: newStatus } }, {
      onSuccess: () => {
        toast({ title: "Status updated" });
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
        queryClient.invalidateQueries({ queryKey: getAdminListAllProjectsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      }
    });
  };

  // Admin Update Notes
  const [adminNotes, setAdminNotes] = useState("");
  const handleSaveNotes = () => {
    updateProject.mutate({ id: projectId, data: { adminNotes } }, {
      onSuccess: () => {
        toast({ title: "Notes saved" });
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      }
    });
  };

  // Initialize notes state when project loads
  if (project?.adminNotes && adminNotes === "" && !updateProject.isPending) {
    setAdminNotes(project.adminNotes);
  }

  if (projectLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) return <div>Project not found</div>;

  return (
    <div className="flex-1 flex flex-col w-full">
      {/* Header Bar */}
      <div className="bg-card border-b border-border px-6 py-4 sticky top-0 md:top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <Link href="/" className="p-2 -ml-2 rounded-lg hover:bg-secondary text-muted-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold font-display truncate">{project.title}</h1>
              <StatusBadge status={project.status} />
            </div>
            <p className="text-xs font-medium text-muted-foreground">ID: #{project.id} • {project.projectType}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content Column */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Project Details Card */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                Project Brief
              </h2>
              <div className="prose prose-sm max-w-none text-foreground mb-6">
                <p className="whitespace-pre-wrap leading-relaxed text-[15px]">{project.description}</p>
              </div>
              
              <div className="flex flex-wrap gap-4 pt-4 border-t border-border">
                {project.budget && (
                  <div className="flex items-center gap-2 text-sm bg-secondary px-3 py-1.5 rounded-lg font-medium">
                    <DollarSign className="w-4 h-4 text-muted-foreground" />
                    {project.budget}
                  </div>
                )}
                {project.deadline && (
                  <div className="flex items-center gap-2 text-sm bg-secondary px-3 py-1.5 rounded-lg font-medium">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Due {formatDate(project.deadline)}
                  </div>
                )}
              </div>
            </div>

            {/* Admin Controls (Only visible to admin) */}
            {isAdmin && (
              <div className="bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl border border-amber-200 dark:border-amber-900/30 p-6">
                <h2 className="text-lg font-bold mb-4 text-amber-900 dark:text-amber-500">Admin Controls</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-amber-900 dark:text-amber-500">Update Status</label>
                    <select 
                      value={project.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      disabled={updateProject.isPending}
                      className="w-full px-4 py-2.5 rounded-xl bg-card border border-amber-200 dark:border-amber-900/50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-sm"
                    >
                      <option value="submitted">Submitted</option>
                      <option value="in_review">In Review</option>
                      <option value="in_progress">In Progress</option>
                      <option value="delivered">Delivered</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-amber-900 dark:text-amber-500">Internal Notes (Not visible to client)</label>
                    <div className="flex gap-2">
                      <input 
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Private notes..."
                        className="flex-1 px-4 py-2.5 rounded-xl bg-card border border-amber-200 dark:border-amber-900/50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-sm"
                      />
                      <button 
                        onClick={handleSaveNotes}
                        disabled={updateProject.isPending || adminNotes === project.adminNotes}
                        className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium text-sm transition-colors disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Discussion Thread */}
            <div className="bg-card rounded-2xl border border-border flex flex-col shadow-sm overflow-hidden h-[500px]">
              <div className="p-4 border-b border-border bg-secondary/30 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <h2 className="font-bold">Discussion</h2>
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-background/50">
                {commentsLoading ? (
                  <div className="flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                ) : comments?.length === 0 ? (
                  <div className="text-center text-muted-foreground mt-10">No comments yet. Start the conversation!</div>
                ) : (
                  comments?.map(comment => {
                    const isMe = comment.userId === user?.id;
                    return (
                      <div key={comment.id} className={cn("flex flex-col max-w-[85%]", isMe ? "ml-auto items-end" : "items-start")}>
                        <div className="flex items-center gap-2 mb-1 px-1">
                          <span className="text-xs font-semibold">{comment.authorName || 'User'}</span>
                          {comment.isAdmin && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase font-bold">Admin</span>}
                          <span className="text-[10px] text-muted-foreground">{formatDate(comment.createdAt)}</span>
                        </div>
                        <div className={cn(
                          "px-4 py-3 rounded-2xl text-sm shadow-sm",
                          isMe 
                            ? "bg-primary text-primary-foreground rounded-tr-sm" 
                            : "bg-card border border-border text-foreground rounded-tl-sm"
                        )}>
                          {comment.content}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-4 border-t border-border bg-card">
                <form onSubmit={form.handleSubmit(onSubmitComment)} className="flex gap-3">
                  <input 
                    {...form.register("content")}
                    placeholder="Type a message..."
                    autoComplete="off"
                    className="flex-1 px-4 py-3 rounded-xl bg-secondary/50 border border-transparent focus:bg-background focus:border-primary focus:ring-1 focus:ring-primary/50 outline-none transition-all text-sm"
                  />
                  <button 
                    type="submit"
                    disabled={createComment.isPending || !form.watch("content")}
                    className="w-12 h-12 flex items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                  >
                    {createComment.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 ml-1" />}
                  </button>
                </form>
              </div>
            </div>

          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            
            {/* Files Panel */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <File className="w-5 h-5 text-primary" />
                Project Files
              </h2>
              
              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors mb-6",
                  isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-secondary/50"
                )}
              >
                <input {...getInputProps()} />
                <UploadCloud className={cn("w-8 h-8 mx-auto mb-3", isDragActive ? "text-primary" : "text-muted-foreground")} />
                <p className="text-sm font-medium">Click or drag files to upload</p>
                <p className="text-xs text-muted-foreground mt-1">Supports images, PDFs, docs</p>
                {uploadFile.isPending && <p className="text-xs text-primary mt-2 font-medium animate-pulse">Uploading...</p>}
              </div>

              <div className="space-y-3">
                {filesLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : files?.length === 0 ? (
                  <div className="text-center py-6 text-sm text-muted-foreground bg-secondary/30 rounded-xl border border-border border-dashed">
                    No files uploaded yet
                  </div>
                ) : (
                  files?.map(file => (
                    <div key={file.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border/50 group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-background border border-border flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate" title={file.originalName}>{file.originalName}</p>
                          <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                        </div>
                      </div>
                      {file.url && (
                        <a 
                          href={file.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-background border border-border text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors flex-shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
