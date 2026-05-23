import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import type { IUser } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'change_me_in_production';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

// ─── Auth Service (SRP + encapsulation) ──────────────────────────────────────
export class AuthService {
  signToken(userId: string): string {
    return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES } as jwt.SignOptions);
  }

  verifyToken(token: string): { id: string } {
    return jwt.verify(token, JWT_SECRET) as { id: string };
  }

  async register(name: string, email: string, password: string) {
    const existing = await User.findOne({ email });
    if (existing) throw new Error('Ya existe una cuenta con ese correo');
    const user = await User.create({ name, email, password });
    const token = this.signToken(user.id as string);
    return { user: this._sanitize(user), token };
  }

  async login(email: string, password: string) {
    const user = await User.findOne({ email });
    if (!user) throw new Error('Credenciales inválidas');
    const valid = await user.comparePassword(password);
    if (!valid) throw new Error('Credenciales inválidas');
    const token = this.signToken(user.id as string);
    return { user: this._sanitize(user), token };
  }

  private _sanitize(user: IUser) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}

export const authService = new AuthService();
