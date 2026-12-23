import { useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  History,
  Layers,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  FactoryProductionMode,
  FactoryProject,
  WorkspaceId,
} from "../../types/factory.ts";
import { MODE_DEFINITIONS } from "../../utils/factoryPipeline.ts";

interface DashboardViewProps {
  projects: FactoryProject[];
  activeProject: FactoryProject | null;
  selectedMode: FactoryProductionMode;
  onSelectMode: (mode: FactoryProductionMode) => void;
  onNavigate: (workspace: WorkspaceId) => void;
  onOpenProject: (project: FactoryProject, target?: WorkspaceId) => void;
  onDeleteProject: (projectId: string) => void;
  onStartNew: () => void;
}

export function DashboardView({
  projects,
  activeProject,
  selectedMode,
  onSelectMode,
  onNavigate,
  onOpenProject,
  onDeleteProject,
  onStartNew,
}: DashboardViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const analyzedCount = projects.filter((p) => p.analysis !== null).length;
  const scoredProjects = projects.filter((p) => p.analysis?.hookScore !== undefined);
  const avgHookScore =
    scoredProjects.length > 0
      ? Math.round(
          scoredProjects.reduce((acc, p) => acc + (p.analysis?.hookScore ?? 0), 0) /
            scoredProjects.length,
        )
      : null;

  const activeModeMeta =
    MODE_DEFINITIONS.find((m) => m.id === selectedMode) ?? MODE_DEFINITIONS[0];

  return (
    <div data-testid="workspace-dashboard" className="space-y-7 animate-reveal">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-[12px] border border-[#FF1744]/22 bg-gradient-to-br from-[#120C0E] via-[#0D0D0F] to-[#1A080C] p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FF4569]">
              <Bot className="h-3.5 w-3.5" />
              3D AI Video Content Factory
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F5] leading-[1.15]">
              Direct your script inside an autonomous 3D robot studio
            </h1>
            <p className="text-[15px] leading-[1.6] text-neutral-300">
              Submit any script once. Watch the 3D AI robot receive it, read it live on its virtual monitor, and deliver a complete AI understanding report across Stages 01–03.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("robot-lab")}
              className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/15 bg-white/[0.05] px-4 text-[14px] font-medium text-[#F5F5F5] transition-colors hover:border-[#FF1744]/60 hover:bg-white/[0.08] cursor-pointer"
            >
              <Bot className="h-4 w-4 text-[#FF4569]" />
              Open 3D Lab
            </button>
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-gradient-to-r from-[#FF1744] to-[#8B0000] px-5 text-[14px] font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
            >
              New Script Production
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium">Saved Projects</span>
            <Layers className="h-4 w-4 text-[#FF1744]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5] tabular-nums">
            {projects.length}
          </p>
        </div>
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium">Analysed Scripts</span>
            <CheckCircle2 className="h-4 w-4 text-[#FF4569]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5] tabular-nums">
            {analyzedCount}
          </p>
        </div>
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium">Avg Hook Score</span>
            <Sparkles className="h-4 w-4 text-[#FF1744]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F5F5] tabular-nums">
            {avgHookScore !== null ? `${avgHookScore}/100` : "—"}
          </p>
        </div>
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/95 p-4">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium">Active Mode</span>
            <FileText className="h-4 w-4 text-[#FF4569]" />
          </div>
          <p className="mt-2 font-mono text-sm font-semibold text-[#F5F5F5]">
            {activeModeMeta.badge} ·{" "}
            {activeModeMeta.id === "autonomous"
              ? "Auto"
              : activeModeMeta.id === "manual"
                ? "Manual"
                : "Semi-Auto"}
          </p>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#F5F5F5]">
            Intelligent Analysis Modes
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {MODE_DEFINITIONS.map((mode) => {
            const active = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className={`rounded-[10px] border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[#FF1744]/75 bg-[#FF1744]/10"
                    : "border-white/[0.08] bg-[#111113]/85 hover:border-white/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF4569]">
                    {mode.badge}
                  </span>
                  {active && (
                    <span className="font-mono text-[10px] uppercase text-[#FF4569]">
                      Selected
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-[#F5F5F5]">
                  {mode.name}
                </h3>
                <p className="mt-1.5 text-[13px] leading-[1.5] text-neutral-300">
                  {mode.summary}
                </p>
                <p className="mt-3 font-mono text-[11px] text-neutral-400">
                  {mode.workflow}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Productions + Active Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/90 p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F5F5F5] flex items-center gap-2">
              <History className="h-4 w-4 text-[#FF1744]" />
              Recent Productions
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-white/15 bg-[#141214]/80 p-7 text-center space-y-3">
              <p className="text-sm text-neutral-300">
                No productions yet. Open Script Studio to launch your first 3-stage AI analysis run.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("script-studio")}
                className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[#FF1744] px-4 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
              >
                Open Script Studio →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {projects.slice(0, 5).map((proj) => (
                <div
                  key={proj.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F5F5F5]">
                      {proj.title}
                    </p>
                    <p className="font-mono text-[11px] text-neutral-400">
                      {proj.visualStyle} · {proj.mode} · {proj.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj, "script-studio")}
                      className="rounded-[6px] border border-white/12 px-2.5 py-1 text-xs font-medium text-neutral-200 hover:border-[#FF1744]/60 cursor-pointer"
                    >
                      Edit Script
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj, "robot-lab")}
                      className="rounded-[6px] bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-[#F5F5F5] hover:bg-[#FF1744] cursor-pointer"
                    >
                      Open Lab
                    </button>
                    {confirmDeleteId === proj.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-[6px] bg-[#FF1744] px-2 py-1 text-xs font-semibold text-white hover:bg-[#E0123A] cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-[6px] border border-white/15 px-2 py-1 text-xs text-neutral-300 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${proj.title}`}
                        onClick={() => setConfirmDeleteId(proj.id)}
                        className="rounded-[6px] border border-white/10 p-1.5 text-neutral-400 hover:border-[#FF1744]/60 hover:text-[#FF4569] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Workspace Quick Jump */}
        <div className="rounded-[10px] border border-white/[0.08] bg-[#111113]/90 p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F5F5F5]">
            Production Workspaces
          </h2>
          {activeProject ? (
            <div className="space-y-3">
              <div className="rounded-[8px] border border-white/[0.08] bg-[#161416] p-3.5 space-y-1">
                <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                  {activeProject.title}
                </p>
                <p className="font-mono text-[11px] text-[#FF4569]">
                  {activeProject.analysis ? `Hook ${activeProject.analysis.hookScore}/100` : "Draft"} ·{" "}
                  {activeProject.status}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("script-studio")}
                  className="rounded-[7px] border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-neutral-200 hover:border-[#FF1744]/55 hover:text-white cursor-pointer"
                >
                  Script Studio →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("robot-lab")}
                  className="rounded-[7px] border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-neutral-200 hover:border-[#FF1744]/55 hover:text-white cursor-pointer"
                >
                  AI Robot Lab (Stages 01–03) →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("generate")}
                  className="rounded-[7px] border border-[#FF1744]/35 bg-[#FF1744]/10 px-3 py-2 text-left text-xs font-medium text-[#F5F5F5] hover:bg-[#FF1744]/20 cursor-pointer"
                >
                  Generate Upgraded Scripts →
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                No active project loaded. Start in Script Studio or explore the 3D AI Robot Lab.
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("script-studio")}
                  className="rounded-[7px] border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-neutral-200 hover:border-[#FF1744]/55 hover:text-white cursor-pointer"
                >
                  Script Studio →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("robot-lab")}
                  className="rounded-[7px] border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-neutral-200 hover:border-[#FF1744]/55 hover:text-white cursor-pointer"
                >
                  AI Robot Lab →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("generate")}
                  className="rounded-[7px] border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs font-medium text-neutral-200 hover:border-[#FF1744]/55 hover:text-white cursor-pointer"
                >
                  Generate →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
