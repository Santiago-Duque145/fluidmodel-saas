import { Router } from 'express';
const router = Router();

// GET /api/health
router.get('/', (_req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString(), service: 'FluidModel API' });
});

export default router;
