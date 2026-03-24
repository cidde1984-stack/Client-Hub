import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateProject, getListProjectsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  projectType: z.string().min(1, "Project type is required"),
  description: z.string().min(10, "Please provide more details about your request"),
  budget: z.string().optional(),
  deadline: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateProjectDialog({ 
  isOpen, 
  onClose 
}: { 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createProject = useCreateProject();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      projectType: "",
      description: "",
      budget: "",
      deadline: "",
    }
  });

  const onSubmit = (data: FormValues) => {
    createProject.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        toast({
          title: "Project created",
          description: "Your project request has been submitted successfully.",
        });
        form.reset();
        onClose();
      },
      onError: (err) => {
        toast({
          title: "Error",
          description: err.error?.error || "Failed to create project",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0 }}
              className="bg-card w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-border">
                <div>
                  <h2 className="text-2xl font-display font-bold">New Project Request</h2>
                  <p className="text-sm text-muted-foreground mt-1">Fill out the details below to start a new project.</p>
                </div>
                <button 
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-secondary transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                <form id="create-project-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Project Title</label>
                    <input 
                      {...form.register("title")}
                      placeholder="e.g. Acme Corp Rebranding"
                      className={cn(
                        "w-full px-4 py-3 rounded-xl bg-background border",
                        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all",
                        form.formState.errors.title ? "border-destructive" : "border-border"
                      )}
                    />
                    {form.formState.errors.title && (
                      <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Project Type</label>
                    <select 
                      {...form.register("projectType")}
                      className={cn(
                        "w-full px-4 py-3 rounded-xl bg-background border appearance-none",
                        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all",
                        form.formState.errors.projectType ? "border-destructive" : "border-border"
                      )}
                    >
                      <option value="" disabled>Select a type...</option>
                      <option value="Logo Design">Logo Design</option>
                      <option value="Brand Identity">Brand Identity</option>
                      <option value="Website Design">Website Design</option>
                      <option value="Social Media Graphics">Social Media Graphics</option>
                      <option value="Print Design">Print Design</option>
                      <option value="Other">Other</option>
                    </select>
                    {form.formState.errors.projectType && (
                      <p className="text-xs text-destructive">{form.formState.errors.projectType.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Description</label>
                    <textarea 
                      {...form.register("description")}
                      rows={5}
                      placeholder="Describe what you're looking for, target audience, preferred styles, etc."
                      className={cn(
                        "w-full px-4 py-3 rounded-xl bg-background border resize-none",
                        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all",
                        form.formState.errors.description ? "border-destructive" : "border-border"
                      )}
                    />
                    {form.formState.errors.description && (
                      <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Budget Range (Optional)</label>
                      <input 
                        {...form.register("budget")}
                        placeholder="e.g. $1,000 - $2,500"
                        className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Desired Deadline (Optional)</label>
                      <input 
                        type="date"
                        {...form.register("deadline")}
                        className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                      />
                    </div>
                  </div>

                </form>
              </div>

              <div className="p-6 border-t border-border bg-secondary/30 flex justify-end gap-3 mt-auto">
                <button 
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl font-medium text-foreground bg-background border border-border hover:bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button 
                  form="create-project-form"
                  type="submit"
                  disabled={createProject.isPending}
                  className="px-6 py-2.5 rounded-xl font-medium text-primary-foreground bg-primary shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center gap-2"
                >
                  {createProject.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
