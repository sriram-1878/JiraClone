import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IWorkspace extends Document {
  name: string;
  slug: string;
  description: string;
  members: Types.ObjectId[];
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  slug: { type: String, required: true, trim: true, lowercase: true },
  description: { type: String, default: '', maxlength: 300 },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

export const WorkspaceModel =
  mongoose.models.Workspace || mongoose.model<IWorkspace>('Workspace', workspaceSchema);
