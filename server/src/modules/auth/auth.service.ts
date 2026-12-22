import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { config } from '../../config/index.js';
import { AuthenticatedUser } from './auth.middleware.js';

export class AuthService {
  login(identifier: string, passwordPlain: string) {
    const user = db.prepare(`
      SELECT id, username, email, password_hash, full_name, role, phone, avatar_url, is_active
      FROM users
      WHERE (username = ? OR email = ?) AND is_active = 1
    `).get(identifier, identifier) as any;

    if (!user) {
      throw new Error('Credenciales incorrectas o usuario inactivo.');
    }

    const isValid = bcrypt.compareSync(passwordPlain, user.password_hash);
    if (!isValid) {
      throw new Error('Credenciales incorrectas.');
    }

    const payload: AuthenticatedUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.full_name
    };

    const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
        phone: user.phone,
        avatarUrl: user.avatar_url
      }
    };
  }

  demoLogin() {
    // Solo lo expone el controlador cuando DEMO_MODE=true (datos ficticios, solo lectura).
    const user = db.prepare(`SELECT id,username,email,full_name,role,phone,avatar_url FROM users WHERE role='ADMIN' AND is_active=1 ORDER BY created_at LIMIT 1`).get() as any;
    if (!user) throw new Error('Demo sin usuario sembrado.');
    const payload: AuthenticatedUser = { id:user.id, username:user.username, email:user.email, role:user.role, fullName:user.full_name };
    return { token: jwt.sign(payload, config.jwtSecret, { expiresIn:'2h' }),
      user:{ id:user.id, username:user.username, email:user.email, role:user.role, fullName:user.full_name, phone:user.phone, avatarUrl:user.avatar_url } };
  }

  getUsers() {
    return db.prepare(`
      SELECT id, username, email, full_name as fullName, role, phone, avatar_url as avatarUrl, is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM users
      ORDER BY full_name ASC
    `).all();
  }

  getUserById(id: string) {
    return db.prepare(`
      SELECT id, username, email, full_name as fullName, role, phone, avatar_url as avatarUrl, is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM users
      WHERE id = ?
    `).get(id) as any;
  }

  createUser(data: {
    username: string;
    email: string;
    passwordPlain: string;
    fullName: string;
    role: string;
    phone?: string;
    avatarUrl?: string;
  }) {
    const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(data.username, data.email);
    if (existing) {
      throw new Error('Ya existe un usuario con ese nombre de usuario o correo electrónico.');
    }

    const id = uuidv4();
    const hash = bcrypt.hashSync(data.passwordPlain, 10);
    db.prepare(`
      INSERT INTO users (id, username, email, password_hash, full_name, role, phone, avatar_url, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      id,
      data.username.trim(),
      data.email.trim().toLowerCase(),
      hash,
      data.fullName.trim(),
      data.role,
      data.phone?.trim() || null,
      data.avatarUrl?.trim() || null
    );

    return this.getUserById(id);
  }

  updateUser(
    id: string,
    data: {
      fullName?: string;
      email?: string;
      role?: string;
      phone?: string;
      avatarUrl?: string;
      isActive?: boolean | number;
      passwordPlain?: string;
    }
  ) {
    const user = this.getUserById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    if (data.email && data.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      const emailExists = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(data.email.trim().toLowerCase(), id);
      if (emailExists) {
        throw new Error('El correo electrónico ya está registrado por otro usuario.');
      }
    }

    const newFullName = data.fullName !== undefined ? data.fullName.trim() : user.fullName;
    const newEmail = data.email !== undefined ? data.email.trim().toLowerCase() : user.email;
    const newRole = data.role !== undefined ? data.role : user.role;
    const newPhone = data.phone !== undefined ? (data.phone.trim() || null) : user.phone;
    const newAvatar = data.avatarUrl !== undefined ? (data.avatarUrl.trim() || null) : user.avatarUrl;
    const newIsActive = data.isActive !== undefined ? (data.isActive ? 1 : 0) : user.isActive;

    if (data.passwordPlain && data.passwordPlain.trim().length > 0) {
      const hash = bcrypt.hashSync(data.passwordPlain, 10);
      db.prepare(`
        UPDATE users
        SET full_name = ?, email = ?, role = ?, phone = ?, avatar_url = ?, is_active = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(newFullName, newEmail, newRole, newPhone, newAvatar, newIsActive, hash, id);
    } else {
      db.prepare(`
        UPDATE users
        SET full_name = ?, email = ?, role = ?, phone = ?, avatar_url = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(newFullName, newEmail, newRole, newPhone, newAvatar, newIsActive, id);
    }

    return this.getUserById(id);
  }

  updateUserAvatar(id: string, avatarUrl: string) {
    const user = this.getUserById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    db.prepare(`
      UPDATE users
      SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(avatarUrl, id);
    return this.getUserById(id);
  }

  toggleUserStatus(id: string, isActive: boolean | number) {
    const user = this.getUserById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    const statusVal = isActive ? 1 : 0;
    db.prepare(`
      UPDATE users
      SET is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(statusVal, id);
    return this.getUserById(id);
  }

  deleteUser(id: string) {
    const user = this.getUserById(id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    
    // Check if this is the only ADMIN
    if (user.role === 'ADMIN') {
      const adminCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'ADMIN' AND is_active = 1").get() as any;
      if (adminCount.count <= 1) {
        throw new Error('No se puede eliminar el único Administrador activo del sistema.');
      }
    }

    try {
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
      return { success: true, deletedId: id };
    } catch (err: any) {
      // If foreign keys prevent deletion, deactivate user instead
      db.prepare('UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
      return { success: true, deactivatedId: id, message: 'Usuario desactivado por tener registros históricos asociados.' };
    }
  }
}

export const authService = new AuthService();
