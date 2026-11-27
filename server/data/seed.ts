import bcrypt from 'bcryptjs';
import { dbStore } from './store.ts';

const AVATARS = {
  productLead: '/src/assets/images/avatar_product_lead_1795773822603.jpg',
  seniorEngineer: '/src/assets/images/avatar_senior_engineer_1795773823861.jpg',
  designLead: '/src/assets/images/avatar_design_lead_1795773823741.jpg',
  qaArchitect: '/src/assets/images/avatar_qa_architect_1795773824501.jpg',
};

function daysFromNow(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
}

/**
 * Populates a workspace with realistic engineering projects, sprint tasks,
 * and team members so new or demo workspaces are immediately productive.
 */
export async function seedWorkspaceData(workspaceId: string, ownerId: string): Promise<void> {
  const existingProjects = await dbStore.listProjects(workspaceId);
  if (existingProjects.length > 0) return;

  const existingMembers = await dbStore.listUsersByWorkspace(workspaceId);
  const memberIds = existingMembers.map((m) => m._id);

  // Add realistic teammates if workspace only has the owner
  const teammates = [
    {
      name: 'Liam Carter',
      email: `liam.carter.${workspaceId.slice(-5)}@flowboard.io`,
      role: 'Developer',
      avatar: AVATARS.seniorEngineer,
    },
    {
      name: 'Sora Takahashi',
      email: `sora.takahashi.${workspaceId.slice(-5)}@flowboard.io`,
      role: 'Designer',
      avatar: AVATARS.designLead,
    },
    {
      name: 'Marcus Vance',
      email: `marcus.vance.${workspaceId.slice(-5)}@flowboard.io`,
      role: 'QA Engineer',
      avatar: AVATARS.qaArchitect,
    },
  ];

  const defaultTeamHash = await bcrypt.hash('FlowboardTeam!2026', 10);

  for (const mate of teammates) {
    const existing = await dbStore.findUserByEmail(mate.email);
    if (!existing) {
      const created = await dbStore.createUser({
        name: mate.name,
        email: mate.email,
        password: defaultTeamHash,
        role: mate.role,
        avatar: mate.avatar,
        workspaces: [workspaceId],
      });
      await dbStore.addMemberToWorkspace(workspaceId, created._id);
      memberIds.push(created._id);
    } else {
      await dbStore.addMemberToWorkspace(workspaceId, existing._id);
      if (!memberIds.includes(existing._id)) memberIds.push(existing._id);
    }
  }

  const pickMember = (idx: number) => memberIds[idx % memberIds.length] || ownerId;

  // Create 3 realistic engineering & product projects
  const coreProject = await dbStore.createProject({
    name: 'Core Platform v3.2',
    description:
      'API gateway latency optimization, multi-region session replication, and workspace permission hardening.',
    projectKey: 'CORE',
    status: 'Active',
    startDate: daysFromNow(-18),
    deadline: daysFromNow(14),
    workspace: workspaceId,
    members: memberIds,
    createdBy: ownerId,
  });

  const designProject = await dbStore.createProject({
    name: 'Design System Refresh',
    description:
      'Unified typography scale, accessible keyboard navigation across boards, and component token alignment.',
    projectKey: 'DSGN',
    status: 'Active',
    startDate: daysFromNow(-12),
    deadline: daysFromNow(22),
    workspace: workspaceId,
    members: memberIds,
    createdBy: ownerId,
  });

  const mobileProject = await dbStore.createProject({
    name: 'Customer Portal Launch',
    description:
      'Self-serve billing portal, webhook audit logs, and automated onboarding checklist for enterprise workspaces.',
    projectKey: 'PORT',
    status: 'Planning',
    startDate: daysFromNow(-4),
    deadline: daysFromNow(35),
    workspace: workspaceId,
    members: memberIds,
    createdBy: ownerId,
  });

  const tasksToCreate = [
    {
      project: coreProject,
      title: 'Implement token rotation for refresh sessions',
      description: 'Add sliding expiry validation and revoke compromised refresh chains on anomaly detection.',
      assignedTo: pickMember(1),
      priority: 'Critical' as const,
      status: 'IN PROGRESS' as const,
      dueDate: daysFromNow(2),
      labels: ['Security', 'Backend'],
    },
    {
      project: coreProject,
      title: 'Optimize task aggregation pipeline indexes',
      description: 'Add compound workspace + status + dueDate index to reduce dashboard query latency under 18ms.',
      assignedTo: pickMember(0),
      priority: 'High' as const,
      status: 'DONE' as const,
      dueDate: daysFromNow(-2),
      labels: ['Database', 'Performance'],
    },
    {
      project: coreProject,
      title: 'Fix webhook retry backoff jitter calculation',
      description: 'Prevent thundering herd retries when downstream customer endpoints recover from 503 downtime.',
      assignedTo: pickMember(3),
      priority: 'High' as const,
      status: 'IN REVIEW' as const,
      dueDate: daysFromNow(-1),
      labels: ['Reliability'],
    },
    {
      project: coreProject,
      title: 'Add bulk CSV export for sprint velocity reports',
      description: 'Stream UTF-8 CSV rows directly from report aggregations with proper formula escaping.',
      assignedTo: pickMember(1),
      priority: 'Medium' as const,
      status: 'TO DO' as const,
      dueDate: daysFromNow(6),
      labels: ['Analytics'],
    },
    {
      project: designProject,
      title: 'Audit Kanban keyboard drag-and-drop focus rings',
      description: 'Ensure WCAG AA 3:1 focus indicators across all board columns and task cards.',
      assignedTo: pickMember(2),
      priority: 'High' as const,
      status: 'IN PROGRESS' as const,
      dueDate: daysFromNow(4),
      labels: ['Accessibility', 'UI'],
    },
    {
      project: designProject,
      title: 'Standardize tabular numerals across KPI grids',
      description: 'Apply JetBrains Mono and tabular-nums alignment to project completion and overdue counters.',
      assignedTo: pickMember(2),
      priority: 'Low' as const,
      status: 'DONE' as const,
      dueDate: daysFromNow(-5),
      labels: ['Typography'],
    },
    {
      project: designProject,
      title: 'Design empty states for Calendar and Reports',
      description: 'Create calm, actionable empty states with direct creation CTAs for first-time workspaces.',
      assignedTo: pickMember(0),
      priority: 'Medium' as const,
      status: 'IN REVIEW' as const,
      dueDate: daysFromNow(3),
      labels: ['UX'],
    },
    {
      project: mobileProject,
      title: 'Draft enterprise SSO SAML metadata endpoint',
      description: 'Expose workspace-scoped SP metadata XML and certificate rotation instructions.',
      assignedTo: pickMember(1),
      priority: 'Critical' as const,
      status: 'TO DO' as const,
      dueDate: daysFromNow(9),
      labels: ['Enterprise', 'Auth'],
    },
    {
      project: mobileProject,
      title: 'QA regression suite for project deadline calendar',
      description: 'Verify timezone boundary rendering across month transitions and leap years.',
      assignedTo: pickMember(3),
      priority: 'Medium' as const,
      status: 'TO DO' as const,
      dueDate: daysFromNow(12),
      labels: ['QA'],
    },
    {
      project: coreProject,
      title: 'Migrate legacy audit trail timestamps to UTC ISO',
      description: 'Normalize historical activity events so timeline sorting stays deterministic.',
      assignedTo: pickMember(3),
      priority: 'Low' as const,
      status: 'DONE' as const,
      dueDate: daysFromNow(-7),
      labels: ['Maintenance'],
    },
  ];

  let counters: Record<string, number> = {
    [coreProject._id]: 101,
    [designProject._id]: 101,
    [mobileProject._id]: 101,
  };

  for (const item of tasksToCreate) {
    const num = counters[item.project._id]++;
    const taskKey = `${item.project.projectKey}-${num}`;
    const createdTask = await dbStore.createTask({
      title: item.title,
      description: item.description,
      taskKey,
      project: item.project._id,
      workspace: workspaceId,
      assignedTo: item.assignedTo,
      priority: item.priority,
      status: item.status,
      dueDate: item.dueDate,
      labels: item.labels,
      createdBy: ownerId,
    });

    await dbStore.logActivity({
      user: item.assignedTo || ownerId,
      action: item.status === 'DONE' ? 'completed task' : 'created task',
      details: `${createdTask.taskKey} · ${createdTask.title}`,
      project: item.project._id,
      task: createdTask._id,
      workspace: workspaceId,
    });
  }

  await dbStore.logActivity({
    user: ownerId,
    action: 'created project',
    details: `${coreProject.projectKey} · ${coreProject.name}`,
    project: coreProject._id,
    workspace: workspaceId,
  });
}
