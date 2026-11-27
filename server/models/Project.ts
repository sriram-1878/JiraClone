import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IProject extends Document {
  name: string;
  description: string;
  projectKey: string;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed';
  startDate: Date | null;
  deadline: Date | null;
  workspace: Types.ObjectId;
  members: Types.ObjectId[];
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const projectSchema = new Schema<IProject>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 2000 },
  projectKey: { type: String, required: true, uppercase: true, trim: true, maxlength: 10 },
  status: {
    type: String,
    enum: ['Planning', 'Active', 'On Hold', 'Completed'],
    default: 'Active',
  },
  startDate: { type: Date, default: null },
  deadline: { type: Date, default: null },
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

projectSchema.index({ workspace: 1, projectKey: 1 }, { unique: true });

export const ProjectModel =
  mongoose.models.Project || mongoose.model<IProject>('Project', projectSchema);
