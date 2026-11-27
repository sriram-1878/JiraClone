import type { Response } from 'express';
import { dbStore } from '../data/store.ts';
import type { TaskPriority, TaskStatus } from '../models/Task.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

const VALID_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const VALID_STATUSES: TaskStatus[] = ['TO DO', 'IN PROGRESS', 'IN REVIEW', 'DONE'];

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export async function listTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const [tasks, projects, users] = await Promise.all([
      dbStore.listTasks(req.workspaceId),
      dbStore.listProjects(req.workspaceId),
      dbStore.listUsersByWorkspace(req.workspaceId),
    ]);

    const projectMap = new Map(projects.map((p) => [p._id, p]));
    const userMap = new Map(users.map((u) => [u._id, u]));

    const projectFilter = typeof req.query.project === 'string' ? req.query.project.trim() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const priorityFilter = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
    const assigneeFilter = typeof req.query.assignedTo === 'string' ? req.query.assignedTo.trim() : '';
    const searchQuery = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'createdAt';

    let filtered = tasks.filter((t) => {
      if (projectFilter && projectFilter !== 'ALL' && t.project !== projectFilter) return false;
      if (statusFilter && statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter && priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (assigneeFilter === 'ME' && t.assignedTo !== req.user?._id) return false;
      if (assigneeFilter && assigneeFilter !== 'ALL' && assigneeFilter !== 'ME' && t.assignedTo !== assigneeFilter) {
        return false;
      }
      if (searchQuery) {
        const hay = `${t.taskKey} ${t.title} ${t.description} ${t.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    if (sortBy === 'deadline') {
      filtered.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    } else if (sortBy === 'priority') {
      filtered.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const enriched = filtered.map((t) => ({
      ...t,
      projectDetails: projectMap.get(t.project) || null,
      assignedUser: t.assignedTo ? userMap.get(t.assignedTo) || null : null,
    }));

    res.json({ tasks: enriched });
  } catch (err) {
    console.error('[List Tasks Error]', err);
    res.status(500).json({ message: 'Failed to load tasks.' });
  }
}

export async function createTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }

    const { title, description, project, assignedTo, priority, status, dueDate, labels } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ message: 'Task title must be at least 2 characters.' });
      return;
    }
    if (typeof project !== 'string' || !project.trim()) {
      res.status(400).json({ message: 'Please select a project for this task.' });
      return;
    }

    const targetProject = await dbStore.findProjectById(project.trim());
    if (!targetProject || targetProject.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Selected project was not found in this workspace.' });
      return;
    }

    const nextNum = await dbStore.getNextTaskNumber(targetProject._id);
    const taskKey = `${targetProject.projectKey}-${nextNum}`;

    const validPriority =
      typeof priority === 'string' && VALID_PRIORITIES.includes(priority as TaskPriority)
        ? (priority as TaskPriority)
        : 'Medium';

    const validStatus =
      typeof status === 'string' && VALID_STATUSES.includes(status as TaskStatus)
        ? (status as TaskStatus)
        : 'TO DO';

    const cleanLabels = Array.isArray(labels)
      ? labels.filter((l): l is string => typeof l === 'string').slice(0, 6)
      : typeof labels === 'string'
        ? labels
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 6)
        : [];

    const created = await dbStore.createTask({
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      taskKey,
      project: targetProject._id,
      workspace: req.workspaceId,
      assignedTo: typeof assignedTo === 'string' && assignedTo.trim() ? assignedTo.trim() : null,
      priority: validPriority,
      status: validStatus,
      dueDate: typeof dueDate === 'string' && dueDate ? dueDate : null,
      labels: cleanLabels,
      createdBy: req.user._id,
    });

    await dbStore.logActivity({
      user: req.user._id,
      action: 'created task',
      details: `${created.taskKey} · ${created.title}`,
      project: targetProject._id,
      task: created._id,
      workspace: req.workspaceId,
    });

    const assignedUser = created.assignedTo ? await dbStore.findUserById(created.assignedTo) : null;

    res.status(201).json({
      task: {
        ...created,
        projectDetails: targetProject,
        assignedUser,
      },
      message: `Task ${created.taskKey} created.`,
    });
  } catch (err) {
    console.error('[Create Task Error]', err);
    res.status(500).json({ message: 'Failed to create task.' });
  }
}

export async function getTaskById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const task = await dbStore.findTaskById(id);
    if (!task || task.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Task not found.' });
      return;
    }

    const [projectDetails, assignedUser] = await Promise.all([
      dbStore.findProjectById(task.project),
      task.assignedTo ? dbStore.findUserById(task.assignedTo) : Promise.resolve(null),
    ]);

    res.json({
      task: {
        ...task,
        projectDetails,
        assignedUser,
      },
    });
  } catch (err) {
    console.error('[Get Task Error]', err);
    res.status(500).json({ message: 'Failed to load task.' });
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const existing = await dbStore.findTaskById(id);
    if (!existing || existing.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Task not found.' });
      return;
    }

    const { title, description, project, assignedTo, priority, status, dueDate, labels } = req.body ?? {};
    const patch: Parameters<typeof dbStore.updateTask>[1] = {};

    if (typeof title === 'string' && title.trim().length >= 2) patch.title = title.trim();
    if (typeof description === 'string') patch.description = description.trim();
    if (typeof project === 'string' && project.trim()) {
      const targetProj = await dbStore.findProjectById(project.trim());
      if (targetProj && targetProj.workspace === req.workspaceId) {
        patch.project = targetProj._id;
      }
    }
    if (assignedTo !== undefined) {
      patch.assignedTo = typeof assignedTo === 'string' && assignedTo.trim() ? assignedTo.trim() : null;
    }
    if (typeof priority === 'string' && VALID_PRIORITIES.includes(priority as TaskPriority)) {
      patch.priority = priority as TaskPriority;
    }
    if (typeof status === 'string' && VALID_STATUSES.includes(status as TaskStatus)) {
      patch.status = status as TaskStatus;
    }
    if (dueDate !== undefined) {
      patch.dueDate = typeof dueDate === 'string' && dueDate ? dueDate : null;
    }
    if (Array.isArray(labels)) {
      patch.labels = labels.filter((l): l is string => typeof l === 'string').slice(0, 6);
    } else if (typeof labels === 'string') {
      patch.labels = labels
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 6);
    }

    const updated = await dbStore.updateTask(id, patch);
    if (!updated) {
      res.status(404).json({ message: 'Task not found.' });
      return;
    }

    const actionText =
      patch.status && patch.status !== existing.status
        ? `moved task to ${patch.status}`
        : 'updated task';

    await dbStore.logActivity({
      user: req.user._id,
      action: actionText,
      details: `${updated.taskKey} · ${updated.title}`,
      project: updated.project,
      task: updated._id,
      workspace: req.workspaceId,
    });

    const [projectDetails, assignedUser] = await Promise.all([
      dbStore.findProjectById(updated.project),
      updated.assignedTo ? dbStore.findUserById(updated.assignedTo) : Promise.resolve(null),
    ]);

    res.json({
      task: {
        ...updated,
        projectDetails,
        assignedUser,
      },
      message: 'Task updated.',
    });
  } catch (err) {
    console.error('[Update Task Error]', err);
    res.status(500).json({ message: 'Failed to update task.' });
  }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user || !req.workspaceId) {
      res.status(401).json({ message: 'Unauthorized.' });
      return;
    }
    const id = String(req.params.id || '');
    const existing = await dbStore.findTaskById(id);
    if (!existing || existing.workspace !== req.workspaceId) {
      res.status(404).json({ message: 'Task not found.' });
      return;
    }

    await dbStore.deleteTask(id);
    await dbStore.logActivity({
      user: req.user._id,
      action: 'deleted task',
      details: `${existing.taskKey} · ${existing.title}`,
      project: existing.project,
      workspace: req.workspaceId,
    });

    res.json({ message: `Task ${existing.taskKey} deleted.` });
  } catch (err) {
    console.error('[Delete Task Error]', err);
    res.status(500).json({ message: 'Failed to delete task.' });
  }
}
