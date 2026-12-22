import { Router, Request, Response } from 'express';
import { authService } from './auth.service.js';
import { authenticateJWT, requireRoles } from './auth.middleware.js';
import { config } from '../../config/index.js';
import { uploadImage } from '../../middleware/upload.middleware.js';

export const authRouter = Router();

authRouter.post('/login', (req: Request, res: Response) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Usuario/email y contraseña requeridos.' });
    }
    const result = authService.login(identifier, password);
    res.json(result);
  } catch (err: any) {
    res.status(401).json({ error: err.message });
  }
});

authRouter.post('/demo-login', (req: Request, res: Response) => {
  if (!config.demoMode) return res.status(404).json({ error:'Demo no habilitada.' });
  try { res.json(authService.demoLogin()); } catch(e:any){ res.status(400).json({error:e.message}); }
});

authRouter.get('/me', authenticateJWT, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

// Listar usuarios (ADMIN, DISPATCHER)
authRouter.get('/users', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER'), (req: Request, res: Response) => {
  try {
    const users = authService.getUsers();
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al obtener usuarios.' });
  }
});

// Crear nuevo usuario (ADMIN)
authRouter.post('/users', authenticateJWT, requireRoles('ADMIN'), (req: Request, res: Response) => {
  try {
    const { username, email, password, fullName, role, phone, avatarUrl } = req.body;
    if (!username || !email || !password || !fullName || !role) {
      return res.status(400).json({ error: 'Todos los campos obligatorios deben ser proporcionados.' });
    }
    const newUser = authService.createUser({
      username,
      email,
      passwordPlain: password,
      fullName,
      role,
      phone,
      avatarUrl
    });
    res.status(201).json({
      message: 'Usuario creado exitosamente.',
      user: newUser
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al crear el usuario.' });
  }
});

// Actualizar usuario (ADMIN)
authRouter.put('/users/:id', authenticateJWT, requireRoles('ADMIN'), (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { fullName, email, role, phone, avatarUrl, isActive, password } = req.body;
    const updated = authService.updateUser(id, {
      fullName,
      email,
      role,
      phone,
      avatarUrl,
      isActive,
      passwordPlain: password
    });
    res.json({
      message: 'Usuario actualizado con éxito.',
      user: updated
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al actualizar el usuario.' });
  }
});

// Cambiar estado activo/inactivo (ADMIN)
authRouter.patch('/users/:id/status', authenticateJWT, requireRoles('ADMIN'), (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const { isActive } = req.body;
    if (typeof isActive === 'undefined') {
      return res.status(400).json({ error: 'El estado isActive es requerido.' });
    }
    const updated = authService.toggleUserStatus(id, Boolean(isActive));
    res.json({
      message: `Usuario ${updated.isActive ? 'activado' : 'desactivado'} con éxito.`,
      user: updated
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al cambiar estado del usuario.' });
  }
});

// Subir imagen/avatar de usuario desde PC local
authRouter.post('/users/:id/avatar', authenticateJWT, uploadImage.single('avatar'), (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    // Permitir si es ADMIN o si es el propio usuario actualizando su perfil
    const currentUser = (req as any).user;
    if (currentUser.role !== 'ADMIN' && currentUser.id !== id) {
      return res.status(403).json({ error: 'No tienes permisos para modificar el avatar de este usuario.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No se ha proporcionado ninguna imagen.' });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const updated = authService.updateUserAvatar(id, avatarUrl);

    res.json({
      message: 'Foto de perfil / avatar actualizado exitosamente.',
      avatarUrl,
      user: updated
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al subir la imagen del usuario.' });
  }
});

// Eliminar o desactivar usuario (ADMIN)
authRouter.delete('/users/:id', authenticateJWT, requireRoles('ADMIN'), (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const result = authService.deleteUser(id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al eliminar usuario.' });
  }
});

