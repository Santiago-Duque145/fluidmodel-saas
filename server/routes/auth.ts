import { Router, Request, Response } from 'express';
import { authService } from '../services/authService';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Nombre, correo y contraseña son requeridos' });
    }
    const result = await authService.register(name, email, password);
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error interno';
    return res.status(400).json({ success: false, error: msg });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Correo y contraseña requeridos' });
    }
    const result = await authService.login(email, password);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error interno';
    return res.status(401).json({ success: false, error: msg });
  }
});

export default router;
