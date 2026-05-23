import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { analysisService } from '../services/analysisService';

const router = Router();

// All analysis routes require auth
router.use(authMiddleware);

// GET /api/analysis — get user analysis history
router.get('/', async (req: Request, res: Response) => {
  try {
    const records = await analysisService.findByUser(req.userId!);
    const data = records.map(r => ({
      id: r.id,
      userId: r.userId,
      moduleName: r.moduleName,
      fileName: r.fileName,
      technique: r.technique,
      rmse: r.rmse,
      r2: r.r2,
      createdAt: r.createdAt,
    }));
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Error obteniendo historial' });
  }
});

// POST /api/analysis — save a new analysis record
router.post('/', async (req: Request, res: Response) => {
  try {
    const { moduleName, fileName, technique, rmse, r2 } = req.body;
    if (!moduleName || !fileName || !technique || rmse === undefined || r2 === undefined) {
      return res.status(400).json({ success: false, error: 'Campos incompletos' });
    }
    const record = await analysisService.create(req.userId!, { moduleName, fileName, technique, rmse, r2 });
    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Error guardando análisis' });
  }
});

export default router;
