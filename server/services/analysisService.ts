import { Analysis } from '../models/Analysis';

export class AnalysisService {
  async create(userId: string, data: {
    moduleName: string;
    fileName: string;
    technique: string;
    rmse: number;
    r2: number;
  }) {
    return Analysis.create({ userId, ...data });
  }

  async findByUser(userId: string) {
    return Analysis.find({ userId }).sort({ createdAt: -1 }).limit(50);
  }
}

export const analysisService = new AnalysisService();
