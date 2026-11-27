import React, { useState, useEffect } from 'react';
import { X, Trash2, Calendar, Tag } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Project, Task, TaskPriority, TaskStatus, User } from '../types';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  task?: Task | null;
  defaultStatus?: TaskStatus;
  defaultProjectId?: string;
  projects: Project[];
  members: User[];
}

export function TaskModal({
  isOpen,
  onClose,
  onSaved,
  task,
  defaultStatus = 'TO DO',
  defaultProjectId = '',
  projects,
  members,
}: TaskModalProps) {
  const isEditing = Boolean(task);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [dueDate, setDueDate] = useState('');
  const [labelsInput, setLabelsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmDelete(false);
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setProject(task.project);
      setAssignedTo(task.assignedTo || '');
      setPriority(task.priority);
      setStatus(task.status);
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '');
      setLabelsInput((task.labels || []).join(', '));
    } else {
      setTitle('');
      setDescription('');
      setProject(defaultProjectId || projects[0]?._id || '');
      setAssignedTo('');
      setPriority('Medium');
      setStatus(defaultStatus);
      setDueDate('');
      setLabelsInput('');
    }
  }, [isOpen, task, defaultStatus, defaultProjectId, projects]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }
    if (!project) {
      setError('Please select a project.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        project,
        assignedTo: assignedTo || null,
        priority,
        status,
        dueDate: dueDate || null,
        labels: labelsInput
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean),
      };

      if (isEditing && task) {
        await apiRequest(`/api/tasks/${task._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest(`/api/tasks/${task._id}`, { method: 'DELETE' });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171923]/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl border border-[#E8EAF0] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8EAF0]">
          <div className="flex items-center gap-3">
            {task && (
              <span className="font-mono text-xs font-medium text-[#777D8C] tabular-nums">
                {task.taskKey}
              </span>
            )}
            <h2 className="text-base font-semibold text-[#20212B]">
              {isEditing ? 'Task Details' : 'Create Task'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#777D8C] hover:text-[#20212B] hover:bg-[#F7F8FA] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto subtle-scroll">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Task Title <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Implement OAuth token refresh handler"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] placeholder:text-[#777D8C]/60 focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Project <span className="text-rose-600">*</span>
              </label>
              <select
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                required
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.projectKey} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Assignee
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              >
                <option value="TO DO">TO DO</option>
                <option value="IN PROGRESS">IN PROGRESS</option>
                <option value="IN REVIEW">IN REVIEW</option>
                <option value="DONE">DONE</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#20212B] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#777D8C]" />
                <span>Due Date</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#20212B] mb-1.5">
              <Tag className="w-3.5 h-3.5 text-[#777D8C]" />
              <span>Labels (comma-separated)</span>
            </label>
            <input
              type="text"
              value={labelsInput}
              onChange={(e) => setLabelsInput(e.target.value)}
              placeholder="Backend, Security, UI"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] placeholder:text-[#777D8C]/60 focus:border-[#635BDB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria, technical notes, or context..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] placeholder:text-[#777D8C]/60 focus:border-[#635BDB] focus:outline-none resize-y"
            />
          </div>

          {task && (
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-[#777D8C] tabular-nums">
              <span>Created {new Date(task.createdAt).toLocaleDateString()}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {new Date(task.updatedAt).toLocaleDateString()}</span>
            </div>
          )}

          <div className="pt-3 border-t border-[#E8EAF0] flex items-center justify-between gap-3">
            {isEditing ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#777D8C] hover:text-[#20212B]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#777D8C] hover:text-[#20212B] bg-white border border-[#E8EAF0] rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
