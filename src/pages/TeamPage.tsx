import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { StatusIndicator, PriorityIndicator } from '../components/StatusBadge';
import type { Task, TeamMember } from '../types';

interface TeamPageProps {
  members: TeamMember[];
  onAddMember: () => void;
  onOpenTask: (task: Task) => void;
}

export function TeamPage({ members, onAddMember, onOpenTask }: TeamPageProps) {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#20212B]">Team Members</h1>
          <p className="text-sm text-[#777D8C] mt-1">
            Inspect roles, assigned task load, and individual delivery progress.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddMember}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {members.map((member) => (
          <div
            key={member._id}
            onClick={() => setSelectedMember(member)}
            className="bg-white border border-[#E8EAF0] rounded-xl p-5 hover:border-[#8B83EA] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <Avatar src={member.avatar} name={member.name} size="lg" />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#20212B] truncate">{member.name}</h3>
                <p className="text-xs text-[#635BDB] font-medium mt-0.5">{member.role}</p>
                <p className="text-[11px] text-[#777D8C] truncate mt-0.5">{member.email}</p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E8EAF0] grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-base font-bold text-[#20212B] tabular-nums">
                  {member.stats?.totalAssigned ?? 0}
                </div>
                <div className="text-[11px] text-[#777D8C]">Assigned</div>
              </div>
              <div>
                <div className="text-base font-bold text-emerald-700 tabular-nums">
                  {member.stats?.completed ?? 0}
                </div>
                <div className="text-[11px] text-[#777D8C]">Completed</div>
              </div>
              <div>
                <div
                  className={`text-base font-bold tabular-nums ${
                    (member.stats?.overdue ?? 0) > 0 ? 'text-rose-600' : 'text-[#20212B]'
                  }`}
                >
                  {member.stats?.overdue ?? 0}
                </div>
                <div className="text-[11px] text-[#777D8C]">Overdue</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#777D8C]">Task Progress</span>
                <span className="font-mono font-semibold text-[#20212B] tabular-nums">
                  {member.stats?.completionRate ?? 0}%
                </span>
              </div>
              <div className="h-1.5 bg-[#F7F8FA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#635BDB] rounded-full transition-all"
                  style={{ width: `${member.stats?.completionRate ?? 0}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Member Tasks Slide-over */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#171923]/40"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full border-l border-[#E8EAF0] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E8EAF0] flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={selectedMember.avatar} name={selectedMember.name} size="md" />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#20212B] truncate">
                    {selectedMember.name}
                  </h2>
                  <p className="text-xs text-[#777D8C]">{selectedMember.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close panel"
                className="p-1.5 rounded-lg text-[#777D8C] hover:bg-[#F7F8FA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 subtle-scroll">
              <div className="text-xs font-semibold text-[#777D8C]">
                Assigned Tasks ({selectedMember.tasks?.length ?? 0})
              </div>

              {!selectedMember.tasks || selectedMember.tasks.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#777D8C] border border-[#E8EAF0] rounded-lg">
                  No tasks currently assigned to {selectedMember.name}.
                </div>
              ) : (
                <div className="border border-[#E8EAF0] rounded-lg divide-y divide-[#E8EAF0]">
                  {selectedMember.tasks.map((task) => (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => {
                        setSelectedMember(null);
                        onOpenTask(task);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-[#F7F8FA] transition-colors block"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium text-[#635BDB]">
                          {task.taskKey}
                        </span>
                        <PriorityIndicator priority={task.priority} />
                      </div>
                      <div className="mt-1 text-xs font-medium text-[#20212B]">
                        {task.title}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#777D8C]">
                        <StatusIndicator status={task.status} />
                        {task.dueDate && (
                          <span className="tabular-nums">
                            Due {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
