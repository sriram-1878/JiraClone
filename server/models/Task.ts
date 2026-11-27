import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskStatus = 'TO DO' | 'IN PROGRESS' | 'IN REVIEW' | 'DONE';

export interface ITask extends Document {
  title: string;
  description: string;
  taskKey: string;
  project: Types.ObjectId;
  workspace: Types.ObjectId;
  assignedTo: Types.ObjectId | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: Date | null;
  labels: string[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    taskKey: { type: String, required: true, uppercase: true, trim: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['TO DO', 'IN PROGRESS', 'IN REVIEW', 'DONE'],
      default: 'TO DO',
    },
    dueDate: { type: Date, default: null },
    labels: [{ type: String, trim: true, maxlength: 30 }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

taskSchema.index({ workspace: 1, project: 1, status: 1 });

export const TaskModel = mongoose.models.Task || mongoose.model<ITask>('Task', taskSchema);
