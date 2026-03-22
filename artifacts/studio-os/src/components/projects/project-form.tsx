import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useListBrands, useListProjectTypes, useCreateProject, useUpdateProject } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ALL_STATUSES, PRIORITY_CONFIG } from "@/lib/constants";
import type { Project } from "@workspace/api-client-react";

interface ProjectFormProps {
  open: boolean;
  onClose: () => void;
  project?: Project;
}

interface FormValues {
  name: string;
  shortTitle: string;
  summary: string;
  purpose: string;
  currentFocus: string;
  nextStep: string;
  status: string;
  priority: string;
  projectTypeId: string;
  brandId: string;
  dueDate: string;
}

export function ProjectForm({ open, onClose, project }: ProjectFormProps) {
  const qc = useQueryClient();
  const { data: brandsData } = useListBrands();
  const { data: typesData } = useListProjectTypes();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();

  const { register, handleSubmit, setValue, watch, reset, formState: { isSubmitting } } = useForm<FormValues>({
    defaultValues: {
      name: project?.name ?? "",
      shortTitle: project?.shortTitle ?? "",
      summary: project?.summary ?? "",
      purpose: project?.purpose ?? "",
      currentFocus: project?.currentFocus ?? "",
      nextStep: project?.nextStep ?? "",
      status: project?.status ?? "idea",
      priority: project?.priority ?? "medium",
      projectTypeId: project?.projectTypeId?.toString() ?? "",
      brandId: project?.brandId?.toString() ?? "",
      dueDate: project?.dueDate ? project.dueDate.substring(0, 10) : "",
    },
  });

  const isEdit = !!project;

  const onSubmit = async (values: FormValues) => {
    const body = {
      name: values.name,
      shortTitle: values.shortTitle || null,
      summary: values.summary || null,
      purpose: values.purpose || null,
      currentFocus: values.currentFocus || null,
      nextStep: values.nextStep || null,
      status: values.status,
      priority: values.priority,
      projectTypeId: values.projectTypeId ? parseInt(values.projectTypeId) : null,
      brandId: values.brandId ? parseInt(values.brandId) : null,
      dueDate: values.dueDate || null,
    };

    if (isEdit) {
      await updateProject.mutateAsync({ id: project!.id, data: body });
    } else {
      await createProject.mutateAsync({ data: body });
    }
    qc.invalidateQueries({ queryKey: ["/api/projects"] });
    reset();
    onClose();
  };

  const status = watch("status");
  const priority = watch("priority");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">
            {isEdit ? "Edit Project" : "New Project"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-zinc-300 text-xs">Project Name *</Label>
            <Input
              {...register("name", { required: true })}
              placeholder="e.g. Brand Identity Refresh"
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Short Title</Label>
              <Input
                {...register("shortTitle")}
                placeholder="Brief label"
                className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Due Date</Label>
              <Input
                {...register("dueDate")}
                type="date"
                className="bg-zinc-800 border-zinc-700 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Status</Label>
              <Select value={status} onValueChange={(v) => setValue("status", v)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700">
                  {ALL_STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="text-white focus:bg-zinc-700">
                      {s.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Priority</Label>
              <Select value={priority} onValueChange={(v) => setValue("priority", v)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700">
                  {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                    <SelectItem key={key} value={key} className="text-white focus:bg-zinc-700">
                      {cfg.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Brand</Label>
              <Select value={watch("brandId") || "__none__"} onValueChange={(v) => setValue("brandId", v === "__none__" ? "" : v)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700">
                  <SelectItem value="__none__" className="text-zinc-400 focus:bg-zinc-700">None</SelectItem>
                  {brandsData?.data.map((b) => (
                    <SelectItem key={b.id} value={b.id.toString()} className="text-white focus:bg-zinc-700">
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Project Type</Label>
              <Select value={watch("projectTypeId") || "__none__"} onValueChange={(v) => setValue("projectTypeId", v === "__none__" ? "" : v)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700">
                  <SelectItem value="__none__" className="text-zinc-400 focus:bg-zinc-700">None</SelectItem>
                  {typesData?.data.map((t) => (
                    <SelectItem key={t.id} value={t.id.toString()} className="text-white focus:bg-zinc-700">
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-zinc-300 text-xs">Summary</Label>
            <Textarea
              {...register("summary")}
              placeholder="One-paragraph overview..."
              rows={2}
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-zinc-300 text-xs">Purpose</Label>
            <Textarea
              {...register("purpose")}
              placeholder="Why this project exists..."
              rows={2}
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Current Focus</Label>
              <Input
                {...register("currentFocus")}
                placeholder="What's happening now"
                className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-zinc-300 text-xs">Next Step</Label>
              <Input
                {...register("nextStep")}
                placeholder="Immediate next action"
                className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-zinc-400 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-white text-zinc-900 hover:bg-zinc-100 font-semibold"
            >
              {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
