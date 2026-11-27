import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Project, ProjectStatus, User } from '../types';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  project?: Project | null;
  members: User[];
}

export function ProjectModal({
  isOpen,
  onClose,
  onSaved,
  project,
  members,
}: ProjectModalProps) {
  const isEditing = Boolean(project);
  const [name, setName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Active');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [keyManuallyEdited, setKeyManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (project) {
      setName(project.name);
      setProjectKey(project.projectKey);
      setDescription(project.description || '');
      setStatus(project.status);
      setStartDate(project.startDate ? project.startDate.slice(0, 10) : '');
      setDeadline(project.deadline ? project.deadline.slice(0, 10) : '');
      setSelectedMembers(project.members || []);
      setKeyManuallyEdited(true);
    } else {
      setName('');
      setProjectKey('');
      setDescription('');
      setStatus('Active');
      setStartDate(new Date().toISOString().slice(0, 10));
      setDeadline('');
      setSelectedMembers(members.map((m) => m._id));
      setKeyManuallyEdited(false);
    }
  }, [isOpen, project, members]);

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!keyManuallyEdited && !isEditing) {
      const generated = val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .slice(0, 5);
      if (generated.length >= 2) {
        setProjectKey(generated);
      } else {
        setProjectKey(val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4));
      }
    }
  };

  const toggleMember = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    if (projectKey.trim().length < 2) {
      setError('Project key must be at least 2 alphanumeric characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        projectKey: projectKey.trim().toUpperCase(),
        description: description.trim(),
        status,
        startDate: startDate || null,
        deadline: deadline || null,
        members: selectedMembers,
      };

      if (isEditing && project) {
        await apiRequest(`/api/projects/${project._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171923]/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-xl border border-[#E8EAF0] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8EAF0]">
          <h2 className="text-base font-semibold text-[#20212B]">
            {isEditing ? 'Edit Project' : 'New Project'}
          </h2>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Project Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Billing API Migration"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Key <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                maxLength={8}
                value={projectKey}
                onChange={(e) => {
                  setKeyManuallyEdited(true);
                  setProjectKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                }}
                placeholder="BILL"
                className="w-full px-3.5 py-2 text-sm font-mono uppercase bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Deadline
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline project scope, milestones, and deliverables..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-2">
              Project Members
            </label>
            <div className="max-h-36 overflow-y-auto border border-[#E8EAF0] rounded-lg divide-y divide-[#E8EAF0] subtle-scroll">
              {members.map((m) => (
                <label
                  key={m._id}
                  className="flex items-center justify-between px-3 py-2 text-xs hover:bg-[#F7F8FA] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(m._id)}
                      onChange={() => toggleMember(m._id)}
                      className="rounded border-[#E8EAF0] text-[#635BDB] focus:ring-[#635BDB]"
                    />
                    <span className="font-medium text-[#20212B]">{m.name}</span>
                  </div>
                  <span className="text-[#777D8C]">{m.role}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E8EAF0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#777D8C] hover:text-[#20212B] bg-white border border-[#E8EAF0] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
