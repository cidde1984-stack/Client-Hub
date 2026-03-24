import { useState, useCallback, useMemo } from "react";
import { useParams } from "wouter";
import { useDropzone } from "react-dropzone";
import { useForm, useFieldArray } from "react-hook-form";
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
  useListProjectQuotes,
  useCreateProjectQuote,
  useAcceptQuote,
  useRejectQuote,
  useListProjectInvoices,
  useCreateProjectInvoice,
  useUpdateInvoice,
  getGetProjectQueryKey,
  getListProjectCommentsQueryKey,
  getListProjectFilesQueryKey,
  getAdminListAllProjectsQueryKey,
  getListProjectsQueryKey,
  getListProjectQuotesQueryKey,
  getListProjectInvoicesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { 
  Loader2, ArrowLeft, Calendar, DollarSign, UploadCloud, 
  FileText, Download, Send, MessageSquare, Briefcase, File,
  Receipt, FileCheck, Plus, Trash2, Check, X, Euro
} from "lucide-react";
import { Link } from "wouter";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatBytes, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const commentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty"),
});

// Format currency
const formatEuro = (amount: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
};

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
  const { data: quotes, isLoading: quotesLoading } = useListProjectQuotes(projectId);
  const { data: invoices, isLoading: invoicesLoading } = useListProjectInvoices(projectId);

  // Mutations
  const createComment = useCreateProjectComment();
  const uploadFile = useUploadProjectFile();
  const updateProject = useUpdateProject();
  const acceptQuote = useAcceptQuote();
  const rejectQuote = useRejectQuote();
  const updateInvoice = useUpdateInvoice();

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

  // Quote / Invoice Action Handlers
  const handleAcceptQuote = (quoteId: number) => {
    acceptQuote.mutate({ id: quoteId }, {
      onSuccess: () => {
        toast({ title: "Quote accepted" });
        queryClient.invalidateQueries({ queryKey: getListProjectQuotesQueryKey(projectId) });
      }
    });
  };

  const handleRejectQuote = (quoteId: number) => {
    rejectQuote.mutate({ id: quoteId }, {
      onSuccess: () => {
        toast({ title: "Quote rejected" });
        queryClient.invalidateQueries({ queryKey: getListProjectQuotesQueryKey(projectId) });
      }
    });
  };

  const handleMarkInvoicePaid = (invoiceId: number) => {
    updateInvoice.mutate({ id: invoiceId, data: { status: "paid", paidAt: new Date().toISOString() } }, {
      onSuccess: () => {
        toast({ title: "Invoice marked as paid" });
        queryClient.invalidateQueries({ queryKey: getListProjectInvoicesQueryKey(projectId) });
      }
    });
  };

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
      <div className="bg-card border-b border-border px-6 py-4 sticky top-0 z-20 shadow-sm">
        <div className="max-w-[1400px] mx-auto flex items-center gap-4">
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
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          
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

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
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

            {/* Quotes Panel */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-primary" />
                  Quotes
                </h2>
                {isAdmin && <NewQuoteDialog projectId={projectId} />}
              </div>

              <div className="space-y-4">
                {quotesLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : quotes?.length === 0 ? (
                  <div className="text-center py-6 text-sm text-muted-foreground bg-secondary/30 rounded-xl border border-border border-dashed">
                    No quotes available
                  </div>
                ) : (
                  quotes?.map(quote => (
                    <div key={quote.id} className="rounded-xl border border-border overflow-hidden bg-background">
                      <div className="p-4 bg-secondary/30 border-b border-border">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-sm truncate pr-2">{quote.title}</h3>
                          <StatusBadge status={quote.status} />
                        </div>
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              {quote.validUntil ? `Valid until ${formatDate(quote.validUntil)}` : `Created ${formatDate(quote.createdAt)}`}
                            </p>
                            <p className="font-bold text-lg">{formatEuro(quote.total)}</p>
                          </div>
                          {!isAdmin && quote.status === "sent" && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleRejectQuote(quote.id)}
                                disabled={rejectQuote.isPending}
                                className="p-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg transition-colors"
                                title="Decline Quote"
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleAcceptQuote(quote.id)}
                                disabled={acceptQuote.isPending}
                                className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg transition-colors"
                                title="Accept Quote"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="space-y-2 mb-3">
                          {quote.lineItems.map((item, i) => (
                            <div key={i} className="flex justify-between text-xs">
                              <span className="text-muted-foreground truncate mr-2 flex-1">
                                {item.quantity}x {item.description}
                              </span>
                              <span className="font-medium whitespace-nowrap">{formatEuro((item.total || (item.quantity * item.unitPrice)))}</span>
                            </div>
                          ))}
                        </div>
                        {(quote.taxPercent || 0) > 0 && (
                          <div className="flex justify-between text-xs pt-2 border-t border-border/50 text-muted-foreground">
                            <span>Subtotal</span>
                            <span>{formatEuro(quote.subtotal)}</span>
                          </div>
                        )}
                        {(quote.taxPercent || 0) > 0 && (
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Tax ({quote.taxPercent}%)</span>
                            <span>{formatEuro(quote.total - quote.subtotal)}</span>
                          </div>
                        )}
                        {quote.notes && (
                          <div className="mt-3 p-3 bg-secondary/50 rounded-lg text-xs italic text-muted-foreground">
                            {quote.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Invoices Panel */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-primary" />
                  Invoices
                </h2>
                {isAdmin && <NewInvoiceDialog projectId={projectId} />}
              </div>

              <div className="space-y-4">
                {invoicesLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                ) : invoices?.length === 0 ? (
                  <div className="text-center py-6 text-sm text-muted-foreground bg-secondary/30 rounded-xl border border-border border-dashed">
                    No invoices available
                  </div>
                ) : (
                  invoices?.map(invoice => (
                    <div key={invoice.id} className="rounded-xl border border-border overflow-hidden bg-background">
                      <div className="p-4 bg-secondary/30 border-b border-border">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-sm truncate pr-2">{invoice.title}</h3>
                          <StatusBadge status={invoice.status} />
                        </div>
                        <div className="flex justify-between items-end">
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              {invoice.dueDate ? `Due ${formatDate(invoice.dueDate)}` : `Created ${formatDate(invoice.createdAt)}`}
                            </p>
                            <p className="font-bold text-lg">{formatEuro(invoice.total)}</p>
                          </div>
                          {isAdmin && invoice.status === "sent" && (
                            <button
                              onClick={() => handleMarkInvoicePaid(invoice.id)}
                              disabled={updateInvoice.isPending}
                              className="px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="space-y-2 mb-3">
                          {invoice.lineItems.map((item, i) => (
                            <div key={i} className="flex justify-between text-xs">
                              <span className="text-muted-foreground truncate mr-2 flex-1">
                                {item.quantity}x {item.description}
                              </span>
                              <span className="font-medium whitespace-nowrap">{formatEuro((item.total || (item.quantity * item.unitPrice)))}</span>
                            </div>
                          ))}
                        </div>
                        {invoice.notes && (
                          <div className="mt-3 p-3 bg-secondary/50 rounded-lg text-xs italic text-muted-foreground">
                            {invoice.notes}
                          </div>
                        )}
                        {invoice.paidAt && (
                          <div className="mt-3 text-xs text-emerald-600 font-medium flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Paid on {formatDate(invoice.paidAt)}
                          </div>
                        )}
                      </div>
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

// ----------------------------------------------------------------------
// Admin Dialogs for Quotes & Invoices
// ----------------------------------------------------------------------

const lineItemSchema = z.object({
  description: z.string().min(1, "Required"),
  quantity: z.coerce.number().min(1),
  unitPrice: z.coerce.number().min(0),
});

const quoteFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  lineItems: z.array(lineItemSchema).min(1, "At least one item required"),
  taxPercent: z.coerce.number().min(0).max(100).default(0),
  validUntil: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["draft", "sent"]).default("draft")
});

function NewQuoteDialog({ projectId }: { projectId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createQuote = useCreateProjectQuote();
  
  const form = useForm<z.infer<typeof quoteFormSchema>>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      title: "",
      lineItems: [{ description: "", quantity: 1, unitPrice: 0 }],
      taxPercent: 0,
      validUntil: "",
      notes: "",
      status: "draft"
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lineItems"
  });

  const watchLineItems = form.watch("lineItems");
  const watchTaxPercent = form.watch("taxPercent") || 0;
  
  const subtotal = useMemo(() => {
    return watchLineItems.reduce((acc, item) => acc + ((item.quantity || 0) * (item.unitPrice || 0)), 0);
  }, [watchLineItems]);

  const total = subtotal * (1 + watchTaxPercent / 100);

  const onSubmit = (data: z.infer<typeof quoteFormSchema>) => {
    createQuote.mutate({ 
      id: projectId, 
      data: {
        ...data,
        validUntil: data.validUntil || undefined,
        notes: data.notes || undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: "Quote created successfully" });
        queryClient.invalidateQueries({ queryKey: getListProjectQuotesQueryKey(projectId) });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => {
        toast({ title: "Failed to create quote", variant: "destructive" });
      }
    });
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors"
      >
        <Plus className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-2xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-border flex items-center justify-between bg-amber-50 dark:bg-amber-900/10 rounded-t-2xl">
              <h2 className="text-xl font-bold text-amber-900 dark:text-amber-500 flex items-center gap-2">
                <FileCheck className="w-5 h-5" /> New Quote
              </h2>
              <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="quote-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-semibold">Quote Title</label>
                    <input 
                      {...form.register("title")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                      placeholder="e.g. Website Design Phase 1"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Valid Until</label>
                    <input 
                      type="date"
                      {...form.register("validUntil")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Status</label>
                    <select 
                      {...form.register("status")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    >
                      <option value="draft">Draft (Client cannot see)</option>
                      <option value="sent">Sent (Client can accept/decline)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center justify-between">
                    Line Items
                    <button type="button" onClick={() => append({ description: "", quantity: 1, unitPrice: 0 })} className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1">
                      <Plus className="w-3 h-3" /> Add Item
                    </button>
                  </label>
                  
                  <div className="space-y-2">
                    {fields.map((field, index) => (
                      <div key={field.id} className="flex gap-2 items-start">
                        <div className="flex-1">
                          <input 
                            {...form.register(`lineItems.${index}.description`)}
                            placeholder="Description"
                            className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <div className="w-20">
                          <input 
                            type="number"
                            {...form.register(`lineItems.${index}.quantity`)}
                            placeholder="Qty"
                            className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <div className="w-28 relative">
                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                            <span className="text-muted-foreground text-sm">€</span>
                          </div>
                          <input 
                            type="number"
                            step="0.01"
                            {...form.register(`lineItems.${index}.unitPrice`)}
                            placeholder="Price"
                            className="w-full pl-6 pr-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <button 
                          type="button" 
                          onClick={() => remove(index)}
                          className="p-2 mt-0.5 text-muted-foreground hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-6 border-t border-border pt-4">
                  <div className="w-1/3 space-y-2">
                    <label className="text-sm font-semibold">Tax Percentage (%)</label>
                    <input 
                      type="number"
                      step="0.1"
                      {...form.register("taxPercent")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    />
                  </div>
                  <div className="flex-1 space-y-2 text-right">
                    <div className="text-sm text-muted-foreground">Subtotal: {formatEuro(subtotal)}</div>
                    <div className="text-sm text-muted-foreground">Tax: {formatEuro(total - subtotal)}</div>
                    <div className="text-xl font-bold text-foreground">Total: {formatEuro(total)}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold">Notes</label>
                  <textarea 
                    {...form.register("notes")}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm resize-none"
                    placeholder="Additional terms or notes..."
                  />
                </div>
              </form>
            </div>
            
            <div className="p-4 border-t border-border bg-secondary/30 flex justify-end gap-3 rounded-b-2xl">
              <button 
                type="button" 
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
              <button 
                form="quote-form"
                type="submit"
                disabled={createQuote.isPending}
                className="px-6 py-2 rounded-xl text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {createQuote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Create Quote
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const invoiceFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  lineItems: z.array(lineItemSchema).min(1, "At least one item required"),
  taxPercent: z.coerce.number().min(0).max(100).default(0),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["draft", "sent"]).default("draft")
});

function NewInvoiceDialog({ projectId }: { projectId: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createInvoice = useCreateProjectInvoice();
  
  const form = useForm<z.infer<typeof invoiceFormSchema>>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      title: "",
      lineItems: [{ description: "", quantity: 1, unitPrice: 0 }],
      taxPercent: 0,
      dueDate: "",
      notes: "",
      status: "draft"
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lineItems"
  });

  const watchLineItems = form.watch("lineItems");
  const watchTaxPercent = form.watch("taxPercent") || 0;
  
  const subtotal = useMemo(() => {
    return watchLineItems.reduce((acc, item) => acc + ((item.quantity || 0) * (item.unitPrice || 0)), 0);
  }, [watchLineItems]);

  const total = subtotal * (1 + watchTaxPercent / 100);

  const onSubmit = (data: z.infer<typeof invoiceFormSchema>) => {
    createInvoice.mutate({ 
      id: projectId, 
      data: {
        ...data,
        dueDate: data.dueDate || undefined,
        notes: data.notes || undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: "Invoice created successfully" });
        queryClient.invalidateQueries({ queryKey: getListProjectInvoicesQueryKey(projectId) });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => {
        toast({ title: "Failed to create invoice", variant: "destructive" });
      }
    });
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors"
      >
        <Plus className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-2xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-border flex items-center justify-between bg-amber-50 dark:bg-amber-900/10 rounded-t-2xl">
              <h2 className="text-xl font-bold text-amber-900 dark:text-amber-500 flex items-center gap-2">
                <Receipt className="w-5 h-5" /> New Invoice
              </h2>
              <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="invoice-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 col-span-2">
                    <label className="text-sm font-semibold">Invoice Title</label>
                    <input 
                      {...form.register("title")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                      placeholder="e.g. Website Design Final Payment"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Due Date</label>
                    <input 
                      type="date"
                      {...form.register("dueDate")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Status</label>
                    <select 
                      {...form.register("status")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    >
                      <option value="draft">Draft (Client cannot see)</option>
                      <option value="sent">Sent (Client can see and pay)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center justify-between">
                    Line Items
                    <button type="button" onClick={() => append({ description: "", quantity: 1, unitPrice: 0 })} className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1">
                      <Plus className="w-3 h-3" /> Add Item
                    </button>
                  </label>
                  
                  <div className="space-y-2">
                    {fields.map((field, index) => (
                      <div key={field.id} className="flex gap-2 items-start">
                        <div className="flex-1">
                          <input 
                            {...form.register(`lineItems.${index}.description`)}
                            placeholder="Description"
                            className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <div className="w-20">
                          <input 
                            type="number"
                            {...form.register(`lineItems.${index}.quantity`)}
                            placeholder="Qty"
                            className="w-full px-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <div className="w-28 relative">
                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                            <span className="text-muted-foreground text-sm">€</span>
                          </div>
                          <input 
                            type="number"
                            step="0.01"
                            {...form.register(`lineItems.${index}.unitPrice`)}
                            placeholder="Price"
                            className="w-full pl-6 pr-3 py-2 rounded-lg bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 outline-none text-sm"
                          />
                        </div>
                        <button 
                          type="button" 
                          onClick={() => remove(index)}
                          className="p-2 mt-0.5 text-muted-foreground hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-6 border-t border-border pt-4">
                  <div className="w-1/3 space-y-2">
                    <label className="text-sm font-semibold">Tax Percentage (%)</label>
                    <input 
                      type="number"
                      step="0.1"
                      {...form.register("taxPercent")}
                      className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm"
                    />
                  </div>
                  <div className="flex-1 space-y-2 text-right">
                    <div className="text-sm text-muted-foreground">Subtotal: {formatEuro(subtotal)}</div>
                    <div className="text-sm text-muted-foreground">Tax: {formatEuro(total - subtotal)}</div>
                    <div className="text-xl font-bold text-foreground">Total: {formatEuro(total)}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold">Notes</label>
                  <textarea 
                    {...form.register("notes")}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl bg-secondary/50 border border-border focus:bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all text-sm resize-none"
                    placeholder="Payment terms or notes..."
                  />
                </div>
              </form>
            </div>
            
            <div className="p-4 border-t border-border bg-secondary/30 flex justify-end gap-3 rounded-b-2xl">
              <button 
                type="button" 
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
              <button 
                form="invoice-form"
                type="submit"
                disabled={createInvoice.isPending}
                className="px-6 py-2 rounded-xl text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {createInvoice.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Create Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
