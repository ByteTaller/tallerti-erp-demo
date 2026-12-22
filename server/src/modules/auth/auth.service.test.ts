import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { initializeDatabase } from '../../database/schema.js';
import { seedDatabase } from '../../database/seed.js';
import { authService } from './auth.service.js';
import { config } from '../../config/index.js';

describe('AuthService Suite', () => {
  before(() => {
    initializeDatabase();
    seedDatabase({ forceDemo:true, demoPassword:'T-'+Math.random().toString(36).slice(2)+Date.now() });
  });

  test('debe autenticar exitosamente a un usuario creado (sin cuentas por defecto)', () => {
    const u = 'admin_test_' + Date.now();
    const pw = 'T-' + Math.random().toString(36).slice(2) + Date.now();
    authService.createUser({ username:u, email:u+'@example.invalid', passwordPlain:pw, fullName:'Admin Prueba', role:'ADMIN' });
    const result = authService.login(u, pw);
    assert.ok(result.token); assert.equal(result.user.role,'ADMIN');
    const decoded = jwt.verify(result.token, config.jwtSecret) as any;
    assert.equal(decoded.username, u);
    const byEmail = authService.login(u+'@example.invalid', pw);
    assert.ok(byEmail.token);
  });

  test('debe lanzar un error ante una contraseña incorrecta', () => {
    assert.throws(
      () => authService.login('usuario_inexistente_xyz', 'password_invalido'),
      /Credenciales incorrectas/
    );
  });

  test('debe lanzar un error ante un usuario inexistente', () => {
    assert.throws(
      () => authService.login('usuario_fantasma', 'cualquiercosa'),
      /Credenciales incorrectas o usuario inactivo/
    );
  });

  test('debe permitir crear un nuevo usuario y listarlo', () => {
    const testUser = {
      username: `test_tech_${Date.now()}`,
      email: `tech_${Date.now()}@tallerti.io`,
      passwordPlain: 'superTech2026',
      fullName: 'Técnico de Prueba Automatizada',
      role: 'WORKSHOP_TECH',
      phone: '+1 555 010 0199'
    };

    const created = authService.createUser(testUser);
    assert.ok(created.id);
    assert.equal(created.username, testUser.username);

    // Intentar login con el nuevo usuario
    const loginResult = authService.login(testUser.username, testUser.passwordPlain);
    assert.equal(loginResult.user.username, testUser.username);
    assert.equal(loginResult.user.role, 'WORKSHOP_TECH');

    const allUsers = authService.getUsers();
    assert.ok(allUsers.length > 0);
    assert.ok(allUsers.some((u: any) => u.username === testUser.username));
  });

  test('debe permitir actualizar información de usuario, avatar y estado activo', () => {
    const username = `test_update_${Date.now()}`;
    const created = authService.createUser({
      username,
      email: `${username}@tallerti.io`,
      passwordPlain: 'initialPass123',
      fullName: 'Usuario Para Modificar',
      role: 'FIELD_TECH',
      phone: '+1234567890'
    });

    // Actualizar datos
    const updated = authService.updateUser(created.id, {
      fullName: 'Usuario Nombre Actualizado',
      role: 'DISPATCHER',
      phone: '+9876543210'
    });
    assert.equal(updated.fullName, 'Usuario Nombre Actualizado');
    assert.equal(updated.role, 'DISPATCHER');
    assert.equal(updated.phone, '+9876543210');

    // Actualizar avatar
    const withAvatar = authService.updateUserAvatar(created.id, '/uploads/test-avatar.png');
    assert.equal(withAvatar.avatarUrl, '/uploads/test-avatar.png');

    // Desactivar usuario
    const deactivated = authService.toggleUserStatus(created.id, false);
    assert.equal(deactivated.isActive, 0);

    // No debe permitir login si está inactivo
    assert.throws(
      () => authService.login(username, 'initialPass123'),
      /Credenciales incorrectas o usuario inactivo/
    );

    // Reactivar usuario
    const reactivated = authService.toggleUserStatus(created.id, true);
    assert.equal(reactivated.isActive, 1);

    // Eliminar usuario
    const deleteRes = authService.deleteUser(created.id);
    assert.ok(deleteRes.success);
    assert.equal(authService.getUserById(created.id), undefined);
  });
});

