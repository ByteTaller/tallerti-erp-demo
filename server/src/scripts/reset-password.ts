// Uso (en la máquina del servidor, sin escribir la clave en git ni en chat):
//   RESET_USERNAME=admin RESET_PASSWORD='...' npm run reset-password --prefix server
import bcrypt from 'bcryptjs';
import { db } from '../database/db.js';
import { initializeDatabase } from '../database/schema.js';
initializeDatabase();
const username = process.env.RESET_USERNAME || '';
const password = process.env.RESET_PASSWORD || '';
if (!username || password.length < 12) {
  console.error('Define RESET_USERNAME y RESET_PASSWORD (mín. 12 caracteres).');
  process.exit(1);
}
const r = db.prepare('UPDATE users SET password_hash=?, is_active=1, updated_at=CURRENT_TIMESTAMP WHERE username=? OR email=?')
  .run(bcrypt.hashSync(password, 10), username, username) as any;
console.log(r.changes ? `Contraseña actualizada para ${username}.` : 'Usuario no encontrado.');
process.exit(r.changes ? 0 : 1);
