import { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiRequest } from './api/client';
import { Layout } from './components/Layout';
import { TaskModal } from './components/TaskModal';
import { ProjectModal } from './components/ProjectModal';
import { MemberModal } from './components/MemberModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { TasksPage } from './pages/TasksPage';
import { KanbanBoardPage } from './pages/KanbanBoardPage';
import { CalendarPage } from './pages/CalendarPage';
import { TeamPage } from './pages/TeamPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  DashboardData,
  NavSection,
  Project,
  ReportsData,
  Task,
  TaskStatus,
  TeamMember,
} from './types';

function WorkspaceApp() {
  const { user, activeWorkspace, loading: authLoading } = useAuth();

  const [section, setSection] = useState<NavSection>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [boardProjectId, setBoardProjectId] = useState<string>('ALL');

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [reportsData, setReportsData] = useState<ReportsData | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  // Modal states
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskStatus, setDefaultTaskStatus] = useState<TaskStatus>('TO DO');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [memberModalOpen, setMemberModalOpen] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    if (!user || !activeWorkspace) return;
    setDataLoading(true);
    setDataError('');
    try {
      const [dashRes, projRes, taskRes, userRes, repRes] = await Promise.all([
        apiRequest<DashboardData>('/api/dashboard/stats'),
        apiRequest<{ projects: Project[] }>('/api/projects'),
        apiRequest<{ tasks: Task[] }>('/api/tasks'),
        apiRequest<{ users: TeamMember[] }>('/api/users'),
        apiRequest<ReportsData>('/api/reports'),
      ]);
      setDashboardData(dashRes);
      setProjects(projRes.projects);
      setTasks(taskRes.tasks);
      setMembers(userRes.users);
      setReportsData(repRes);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setDataLoading(false);
    }
  }, [user, activeWorkspace]);

  useEffect(() => {
    if (user && activeWorkspace) {
      setBoardProjectId('ALL');
      void loadWorkspaceData();
    }
  }, [user, activeWorkspace, loadWorkspaceData]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-lg bg-[#635BDB] mx-auto animate-pulse" />
          <p className="text-xs font-medium text-[#777D8C]">Loading Flowboard workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const openNewTask = (status: TaskStatus = 'TO DO') => {
    setEditingTask(null);
    setDefaultTaskStatus(status);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const openNewProject = () => {
    setEditingProject(null);
    setProjectModalOpen(true);
  };

  const openEditProject = (project: Project) => {
    setEditingProject(project);
    setProjectModalOpen(true);
  };

  const handleOpenBoardForProject = (projectId: string) => {
    setBoardProjectId(projectId);
    setSection('board');
  };

  const handleSeedSampleData = async () => {
    await apiRequest('/api/projects/seed', { method: 'POST' });
    await loadWorkspaceData();
  };

  const selectedBoardProject =
    section === 'board' && boardProjectId !== 'ALL'
      ? projects.find((p) => p._id === boardProjectId)?.projectKey
      : undefined;

  return (
    <>
      <Layout
        activeSection={section}
        onNavigate={setSection}
        breadcrumbSub={selectedBoardProject}
        globalSearch={globalSearch}
        onGlobalSearchChange={(val) => {
          setGlobalSearch(val);
          if (val.trim() && section === 'dashboard') {
            setSection('tasks');
          }
        }}
        onNewTaskClick={() => openNewTask('TO DO')}
        activities={dashboardData?.recentActivity || []}
      >
        {dataError && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-rose-700">{dataError}</span>
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="px-3 py-1 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {section === 'dashboard' && (
          <DashboardPage
            data={dashboardData}
            loading={dataLoading}
            onNavigate={setSection}
            onOpenProject={(proj) => handleOpenBoardForProject(proj._id)}
            onOpenTask={openEditTask}
            onCreateProject={openNewProject}
            onSeedSampleData={handleSeedSampleData}
          />
        )}

        {section === 'projects' && (
          <ProjectsPage
            projects={projects}
            tasks={tasks}
            searchQuery={globalSearch}
            onCreateProject={openNewProject}
            onEditProject={openEditProject}
            onOpenBoardForProject={handleOpenBoardForProject}
            onOpenTask={openEditTask}
            onRefresh={loadWorkspaceData}
          />
        )}

        {section === 'tasks' && (
          <TasksPage
            tasks={tasks}
            projects={projects}
            searchQuery={globalSearch}
            onSearchChange={setGlobalSearch}
            onCreateTask={() => openNewTask('TO DO')}
            onOpenTask={openEditTask}
            onTasksChange={setTasks}
            onRefresh={loadWorkspaceData}
          />
        )}

        {section === 'board' && (
          <KanbanBoardPage
            tasks={tasks}
            projects={projects}
            selectedProjectId={boardProjectId}
            onSelectProject={setBoardProjectId}
            searchQuery={globalSearch}
            onAddTaskInColumn={(status) => openNewTask(status)}
            onOpenTask={openEditTask}
            onTasksChange={setTasks}
            onRefresh={loadWorkspaceData}
          />
        )}

        {section === 'calendar' && (
          <CalendarPage tasks={tasks} projects={projects} onOpenTask={openEditTask} />
        )}

        {section === 'team' && (
          <TeamPage
            members={members}
            onAddMember={() => setMemberModalOpen(true)}
            onOpenTask={openEditTask}
          />
        )}

        {section === 'reports' && <ReportsPage data={reportsData} loading={dataLoading} />}

        {section === 'settings' && <SettingsPage />}
      </Layout>

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSaved={() => void loadWorkspaceData()}
        task={editingTask}
        defaultStatus={defaultTaskStatus}
        defaultProjectId={boardProjectId !== 'ALL' ? boardProjectId : projects[0]?._id}
        projects={projects}
        members={members}
      />

      <ProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSaved={() => void loadWorkspaceData()}
        project={editingProject}
        members={members}
      />

      <MemberModal
        isOpen={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        onAdded={() => void loadWorkspaceData()}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceApp />
    </AuthProvider>
  );
}
