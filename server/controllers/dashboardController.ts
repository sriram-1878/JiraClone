import type { Response } from 'express';
import { dbStore } from '../data/store.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

export async function getDashboardStats(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const [projects, tasks, users, activities] = await Promise.all([
      dbStore.listProjects(req.workspaceId),
      dbStore.listTasks(req.workspaceId),
      dbStore.listUsersByWorkspace(req.workspaceId),
      dbStore.listActivities(req.workspaceId, 15),
    ]);

    const now = Date.now();
    const userMap = new Map(users.map((u) => [u._id, u]));
    const projectMap = new Map(projects.map((p) => [p._id, p]));

    const totalProjects = projects.length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'DONE').length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate).getTime() < now
    ).length;

    const projectCompletionPct =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const recentProjects = projects.slice(0, 5).map((p) => {
      const pTasks = tasks.filter((t) => t.project === p._id);
      const pDone = pTasks.filter((t) => t.status === 'DONE').length;
      const pct = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;
      return {
        ...p,
        totalTasks: pTasks.length,
        completedTasks: pDone,
        progress: pct,
        memberDetails: p.members.map((id) => userMap.get(id)).filter(Boolean),
      };
    });

    const recentActivity = activities.map((a) => ({
      ...a,
      userDetails: userMap.get(a.user) || null,
      projectDetails: a.project ? projectMap.get(a.project) || null : null,
    }));

    const upcomingDeadlines = tasks
      .filter((t) => t.status !== 'DONE' && t.dueDate)
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 6)
      .map((t) => ({
        ...t,
        projectDetails: projectMap.get(t.project) || null,
        assignedUser: t.assignedTo ? userMap.get(t.assignedTo) || null : null,
        isOverdue: new Date(t.dueDate!).getTime() < now,
      }));

    const statusDistribution = {
      'TO DO': tasks.filter((t) => t.status === 'TO DO').length,
      'IN PROGRESS': tasks.filter((t) => t.status === 'IN PROGRESS').length,
      'IN REVIEW': tasks.filter((t) => t.status === 'IN REVIEW').length,
      DONE: completedTasks,
    };

    const priorityDistribution = {
      Low: tasks.filter((t) => t.priority === 'Low').length,
      Medium: tasks.filter((t) => t.priority === 'Medium').length,
      High: tasks.filter((t) => t.priority === 'High').length,
      Critical: tasks.filter((t) => t.priority === 'Critical').length,
    };

    res.json({
      stats: {
        totalProjects,
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        projectCompletionPct,
      },
      recentProjects,
      recentActivity,
      upcomingDeadlines,
      statusDistribution,
      priorityDistribution,
    });
  } catch (err) {
    console.error('[Dashboard Stats Error]', err);
    res.status(500).json({ message: 'Failed to load dashboard statistics.' });
  }
}

export async function getReports(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const [projects, tasks, users] = await Promise.all([
      dbStore.listProjects(req.workspaceId),
      dbStore.listTasks(req.workspaceId),
      dbStore.listUsersByWorkspace(req.workspaceId),
    ]);

    const now = Date.now();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'DONE').length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate).getTime() < now
    ).length;

    const projectCompletionRates = projects.map((p) => {
      const pTasks = tasks.filter((t) => t.project === p._id);
      const pDone = pTasks.filter((t) => t.status === 'DONE').length;
      return {
        projectId: p._id,
        projectKey: p.projectKey,
        name: p.name,
        status: p.status,
        totalTasks: pTasks.length,
        completedTasks: pDone,
        completionRate: pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0,
      };
    });

    const priorityDistribution = [
      { label: 'Critical', count: tasks.filter((t) => t.priority === 'Critical').length },
      { label: 'High', count: tasks.filter((t) => t.priority === 'High').length },
      { label: 'Medium', count: tasks.filter((t) => t.priority === 'Medium').length },
      { label: 'Low', count: tasks.filter((t) => t.priority === 'Low').length },
    ];

    const statusDistribution = [
      { label: 'TO DO', count: tasks.filter((t) => t.status === 'TO DO').length },
      { label: 'IN PROGRESS', count: tasks.filter((t) => t.status === 'IN PROGRESS').length },
      { label: 'IN REVIEW', count: tasks.filter((t) => t.status === 'IN REVIEW').length },
      { label: 'DONE', count: completedTasks },
    ];

    const workloadByMember = users.map((u) => {
      const mTasks = tasks.filter((t) => t.assignedTo === u._id);
      const mDone = mTasks.filter((t) => t.status === 'DONE').length;
      return {
        userId: u._id,
        name: u.name,
        role: u.role,
        assigned: mTasks.length,
        completed: mDone,
        pending: mTasks.length - mDone,
      };
    });

    res.json({
      summary: {
        totalProjects: projects.length,
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        overallCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      projectCompletionRates,
      priorityDistribution,
      statusDistribution,
      workloadByMember,
    });
  } catch (err) {
    console.error('[Reports Error]', err);
    res.status(500).json({ message: 'Failed to generate analytics report.' });
  }
}

export async function listWorkspaces(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const workspaces = await dbStore.listWorkspacesForUser(req.user._id);
    res.json({ workspaces });
  } catch (err) {
    console.error('[List Workspaces Error]', err);
    res.status(500).json({ message: 'Failed to load workspaces.' });
  }
}

export async function createWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const { name, description } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ message: 'Workspace name must be at least 2 characters.' });
      return;
    }

    const ws = await dbStore.createWorkspace({
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      createdBy: req.user._id,
      members: [req.user._id],
    });

    res.status(201).json({ workspace: ws, message: 'Workspace created.' });
  } catch (err) {
    console.error('[Create Workspace Error]', err);
    res.status(500).json({ message: 'Failed to create workspace.' });
  }
}

export async function updateCurrentWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const { name, description } = req.body ?? {};
    const patch: Partial<{ name: string; description: string }> = {};
    if (typeof name === 'string' && name.trim().length >= 2) patch.name = name.trim();
    if (typeof description === 'string') patch.description = description.trim();

    const updated = await dbStore.updateWorkspace(req.workspaceId, patch);
    res.json({ workspace: updated, message: 'Workspace settings saved.' });
  } catch (err) {
    console.error('[Update Workspace Error]', err);
    res.status(500).json({ message: 'Failed to update workspace.' });
  }
}
