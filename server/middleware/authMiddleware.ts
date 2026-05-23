import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { User } from '../models/User';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

// ─── Auth Middleware (Guard / Chain of Responsibility) ────────────────────────
export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'No autorizado: token requerido' });
  }
  try {
    const token = header.split(' ')[1];
    const payload = authService.verifyToken(token);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ success: false, error: 'Usuario no encontrado' });
    req.userId = payload.id;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Token inválido o expirado' });
  }
}
