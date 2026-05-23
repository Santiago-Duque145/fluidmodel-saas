import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAnalysis extends Document {
  userId: Types.ObjectId;
  moduleName: string;
  fileName: string;
  technique: string;
  rmse: number;
  r2: number;
  createdAt: Date;
}

const AnalysisSchema = new Schema<IAnalysis>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    moduleName: { type: String, required: true },
    fileName: { type: String, required: true },
    technique: { type: String, required: true },
    rmse: { type: Number, required: true },
    r2: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Analysis = mongoose.model<IAnalysis>('Analysis', AnalysisSchema);
