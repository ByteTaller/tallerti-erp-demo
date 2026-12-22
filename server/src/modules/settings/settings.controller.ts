import { Router, Request, Response } from 'express';
import { settingsService } from './settings.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';
import { uploadImage } from '../../middleware/upload.middleware.js';

export const settingsRouter = Router();

// GET /api/v1/settings - Obtener configuración pública/global de la empresa y branding
settingsRouter.get('/', (req: Request, res: Response) => {
  try {
    const settings = settingsService.getSettings();
    res.json(settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al obtener la configuración de la empresa.' });
  }
});

// PUT /api/v1/settings - Actualizar configuración (requiere rol ADMIN)
settingsRouter.put('/', authenticateJWT, requireRoles('ADMIN'), (req: Request, res: Response) => {
  try {
    const updated = settingsService.saveSettings(req.body);
    res.json({
      message: 'Configuración de la empresa y tema actualizada con éxito.',
      settings: updated
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al guardar la configuración.' });
  }
});

// POST /api/v1/settings/logo - Subir logotipo de la empresa desde la PC local
settingsRouter.post('/logo', authenticateJWT, requireRoles('ADMIN'), uploadImage.single('logo'), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se ha proporcionado ningún archivo de imagen.' });
    }
    const logoUrl = `/uploads/${req.file.filename}`;
    const updated = settingsService.saveSettings({ logoUrl });
    res.json({
      message: 'Logotipo de la empresa actualizado con éxito.',
      logoUrl,
      settings: updated
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Error al procesar el archivo del logotipo.' });
  }
});
