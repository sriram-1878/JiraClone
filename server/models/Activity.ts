import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IActivity extends Document {
  user: Types.ObjectId;
  action: string;
  details: string;
  project: Types.ObjectId | null;
  task: Types.ObjectId | null;
  workspace: Types.ObjectId;
  timestamp: Date;
}

const activitySchema = new Schema<IActivity>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true, trim: true },
  details: { type: String, default: '', trim: true },
  project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
  task: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
  workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  timestamp: { type: Date, default: Date.now },
});

activitySchema.index({ workspace: 1, timestamp: -1 });

export const ActivityModel =
  mongoose.models.Activity || mongoose.model<IActivity>('Activity', activitySchema);
