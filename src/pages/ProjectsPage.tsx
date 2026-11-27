import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Columns3,
  Calendar,
  Users,
  X,
  FolderOpen,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { Avatar } from '../components/Avatar';
import { ProjectStatusText, StatusIndicator, PriorityIndicator } from '../components/StatusBadge';
import type { Project, ProjectStatus, Task } from '../types';

interface ProjectsPageProps {
  projects: Project[];
  tasks: Task[];
  searchQuery: string;
  onCreateProject: () => void;
  onEditProject: (project: Project) => void;
  onOpenBoardForProject: (projectId: string) => void;
  onOpenTask: (task: Task) => void;
  onRefresh: () => Promise<void>;
}

export function ProjectsPage({
  projects,
  tasks,
  searchQuery,
  onCreateProject,
  onEditProject,
  onOpenBoardForProject,
  onOpenTask,
  onRefresh,
}: ProjectsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !p.name.toLowerCase().includes(q) &&
        !p.projectKey.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await apiRequest(`/api/projects/${id}`, { method: 'DELETE' });
      if (selectedProject?._id === id) setSelectedProject(null);
      setConfirmDeleteId(null);
      await onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  const selectedProjectTasks = selectedProject
    ? tasks.filter((t) => t.project === selectedProject._id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">Projects</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Manage roadmaps, timelines, team members, and sprint progress.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateProject}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#E8EAF0] rounded-lg w-fit">
        {(['ALL', 'Active', 'Planning', 'On Hold', 'Completed'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === status
                ? 'bg-[#635BDB] text-white'
                : 'text-[#777D8C] hover:text-[#20212B] hover:bg-[#F7F8FA]'
            }`}
          >
            {status === 'ALL' ? 'All Projects' : status}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E8EAF0] rounded-xl p-12 text-center">
          <FolderOpen className="w-8 h-8 text-[#777D8C] mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-[#20212B]">No matching projects</h3>
          <p className="text-xs text-[#777D8C] mt-1">
            Create a new project or adjust your status filter.
          </p>
          <button
            type="button"
            onClick={onCreateProject}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg"
          >
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((project) => (
            <div
              key={project._id}
              className="bg-white border border-[#E8EAF0] rounded-xl p-5 flex flex-col justify-between hover:border-[#8B83EA] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="text-left min-w-0 group"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#777D8C]">
                      <span className="font-mono font-semibold text-[#635BDB]">
                        {project.projectKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <ProjectStatusText status={project.status} />
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#20212B] group-hover:text-[#635BDB] transition-colors truncate">
                      {project.name}
                    </h3>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      aria-label={`Edit ${project.name}`}
                      className="p-1.5 rounded-lg text-[#777D8C] hover:text-[#20212B] hover:bg-[#F7F8FA]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === project._id ? (
                      <button
                        type="button"
                        disabled={deletingId === project._id}
                        onClick={() => void handleDelete(project._id)}
                        className="px-2 py-1 text-[11px] font-semibold bg-rose-600 text-white rounded hover:bg-rose-700"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project._id)}
                        aria-label={`Delete ${project.name}`}
                        className="p-1.5 rounded-lg text-[#777D8C] hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-[#777D8C] line-clamp-2 min-h-[32px]">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E8EAF0] space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#777D8C]">Completion</span>
                    <span className="font-mono font-semibold text-[#20212B] tabular-nums">
                      {project.progress ?? 0}% ({project.completedTasks ?? 0}/{project.totalTasks ?? 0})
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#F7F8FA] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#635BDB] rounded-full transition-all"
                      style={{ width: `${project.progress ?? 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-[#777D8C]">
                  <div className="flex -space-x-1.5">
                    {(project.memberDetails || []).slice(0, 4).map((m) => (
                      <Avatar
                        key={m._id}
                        src={m.avatar}
                        name={m.name}
                        size="xs"
                        className="ring-2 ring-white"
                      />
                    ))}
                    {(project.memberDetails?.length || 0) > 4 && (
                      <span className="w-5 h-5 rounded-full bg-[#F7F8FA] border border-[#E8EAF0] text-[10px] font-semibold flex items-center justify-center text-[#777D8C]">
                        +{(project.memberDetails?.length || 0) - 4}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {project.deadline && (
                      <span className="inline-flex items-center gap-1 tabular-nums text-[11px]">
                        <Calendar className="w-3 h-3" />
                        {new Date(project.deadline).toLocaleDateString()}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenBoardForProject(project._id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#635BDB] hover:underline"
                    >
                      <Columns3 className="w-3.5 h-3.5" />
                      <span>Board</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Detail Slide-over Drawer */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#171923]/40"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full border-l border-[#E8EAF0] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E8EAF0] flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-[#635BDB]">
                  {selectedProject.projectKey}
                </span>
                <h2 className="text-base font-semibold text-[#20212B] truncate">
                  {selectedProject.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="p-1.5 rounded-lg text-[#777D8C] hover:bg-[#F7F8FA]"
                aria-label="Close detail panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 subtle-scroll">
              <div>
                <div className="flex items-center gap-3 text-xs text-[#777D8C]">
                  <ProjectStatusText status={selectedProject.status} />
                  {selectedProject.startDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Started {new Date(selectedProject.startDate).toLocaleDateString()}</span>
                    </>
                  )}
                  {selectedProject.deadline && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Due {new Date(selectedProject.deadline).toLocaleDateString()}</span>
                    </>
                  )}
                </div>
                <p className="mt-3 text-sm text-[#20212B] leading-relaxed">
                  {selectedProject.description || 'No project summary added.'}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#777D8C] mb-2.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Assigned Members ({selectedProject.memberDetails?.length || 0})</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(selectedProject.memberDetails || []).map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center gap-2 px-2.5 py-1.5 bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg text-xs"
                    >
                      <Avatar src={m.avatar} name={m.name} size="xs" />
                      <span className="font-medium text-[#20212B]">{m.name}</span>
                      <span className="text-[#777D8C]">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-[#777D8C]">
                    Project Tasks ({selectedProjectTasks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onOpenBoardForProject(selectedProject._id)}
                    className="text-xs font-semibold text-[#635BDB] hover:underline"
                  >
                    Open in Kanban Board
                  </button>
                </div>
                <div className="border border-[#E8EAF0] rounded-lg divide-y divide-[#E8EAF0]">
                  {selectedProjectTasks.length === 0 ? (
                    <div className="p-4 text-xs text-[#777D8C] text-center">
                      No tasks in this project yet.
                    </div>
                  ) : (
                    selectedProjectTasks.map((t) => (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => onOpenTask(t)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#F7F8FA] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-[#777D8C]">
                              {t.taskKey}
                            </span>
                            <span className="text-xs font-medium text-[#20212B] truncate">
                              {t.title}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <PriorityIndicator priority={t.priority} />
                          <StatusIndicator status={t.status} />
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
