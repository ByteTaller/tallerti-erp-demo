import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, UserPlus, Shield, Mail, Phone, Lock, Check, X, 
  Edit3, Trash2, Upload, RefreshCw, Search, Filter, ShieldCheck, 
  Camera, CheckCircle2, XCircle, AlertCircle, User, Sparkles, KeyRound
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';

interface UserData {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'WORKSHOP_TECH' | 'FIELD_TECH' | 'DISPATCHER' | 'BILLING' | 'CLIENT';
  phone?: string;
  avatarUrl?: string;
  isActive: number | boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const UsersManagementView: React.FC = () => {
  const toast = useToast();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Avatar upload for a specific user row
  const [uploadingAvatarUserId, setUploadingAvatarUserId] = useState<string | null>(null);
  const rowAvatarInputRef = useRef<HTMLInputElement>(null);
  const selectedUserForAvatarRef = useRef<string | null>(null);

  // Create Form State
  const [createForm, setCreateForm] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    role: 'WORKSHOP_TECH' as UserData['role'],
    phone: '',
    avatarFile: null as File | null,
    avatarPreview: ''
  });

  // Edit Form State
  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    role: 'WORKSHOP_TECH' as UserData['role'],
    phone: '',
    password: '',
    isActive: true,
    avatarFile: null as File | null,
    avatarPreview: ''
  });

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const data = await api.getUsers();
      setUsers(data);
    } catch (err: any) {
      toast.error(err.message || 'Error al cargar usuarios.', 'Error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Filtered Users
  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.phone && u.phone.includes(searchQuery));
    
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const isActive = Boolean(u.isActive);
    const matchesStatus = 
      statusFilter === 'ALL' || 
      (statusFilter === 'ACTIVE' && isActive) || 
      (statusFilter === 'INACTIVE' && !isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Role metadata helper
  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return {
          label: 'Administrador',
          color: 'bg-rose-500/15 text-rose-400 border-rose-500/30'
        };
      case 'WORKSHOP_TECH':
        return {
          label: 'Técnico Taller',
          color: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
        };
      case 'FIELD_TECH':
        return {
          label: 'Técnico Campo',
          color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        };
      case 'DISPATCHER':
        return {
          label: 'Despachador / Mesa',
          color: 'bg-purple-500/15 text-purple-400 border-purple-500/30'
        };
      case 'BILLING':
        return {
          label: 'Facturación',
          color: 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        };
      case 'CLIENT':
        return {
          label: 'Cliente',
          color: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
        };
      default:
        return {
          label: role,
          color: 'bg-slate-500/15 text-slate-400 border-slate-500/30'
        };
    }
  };

  // Toggle user status
  const handleToggleStatus = async (user: UserData) => {
    const newStatus = !Boolean(user.isActive);
    try {
      const res = await api.toggleUserStatus(user.id, newStatus);
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, isActive: res.user.isActive } : u));
      toast.success(
        `Usuario ${user.fullName} ${newStatus ? 'activado' : 'suspendido'} exitosamente.`,
        'Estado Actualizado'
      );
    } catch (err: any) {
      toast.error(err.message || 'Error al cambiar estado.', 'Error');
    }
  };

  // Trigger file input for avatar in table row
  const handleTriggerRowAvatarUpload = (userId: string) => {
    selectedUserForAvatarRef.current = userId;
    rowAvatarInputRef.current?.click();
  };

  const handleRowAvatarFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const userId = selectedUserForAvatarRef.current;
    if (!file || !userId) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Solo se admiten imágenes (PNG, JPG, WebP, SVG).', 'Formato Inválido');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('La imagen no puede pesar más de 10 MB.', 'Archivo muy grande');
      return;
    }

    try {
      setUploadingAvatarUserId(userId);
      const res = await api.uploadUserAvatar(userId, file);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, avatarUrl: res.avatarUrl } : u));
      toast.success('Foto de perfil actualizada exitosamente desde tu PC.', 'Avatar Guardado');
    } catch (err: any) {
      toast.error(err.message || 'Error al subir la foto de perfil.', 'Error');
    } finally {
      setUploadingAvatarUserId(null);
      selectedUserForAvatarRef.current = null;
      if (rowAvatarInputRef.current) {
        rowAvatarInputRef.current.value = '';
      }
    }
  };

  // Handle Create User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingUser(true);
    try {
      const res = await api.createUser({
        username: createForm.username,
        email: createForm.email,
        password: createForm.password,
        fullName: createForm.fullName,
        role: createForm.role,
        phone: createForm.phone
      });

      let newUser = res.user;

      // If an avatar was selected during create, upload it now
      if (createForm.avatarFile && newUser?.id) {
        try {
          const avatarRes = await api.uploadUserAvatar(newUser.id, createForm.avatarFile);
          newUser = { ...newUser, avatarUrl: avatarRes.avatarUrl };
        } catch (avatarErr) {
          console.warn('Could not upload avatar immediately:', avatarErr);
        }
      }

      setUsers((prev) => [newUser, ...prev]);
      toast.success(`Usuario ${newUser.fullName} creado con éxito.`, 'Usuario Creado');
      setIsCreateModalOpen(false);
      setCreateForm({
        username: '',
        email: '',
        password: '',
        fullName: '',
        role: 'WORKSHOP_TECH',
        phone: '',
        avatarFile: null,
        avatarPreview: ''
      });
    } catch (err: any) {
      toast.error(err.message || 'Error al crear usuario.', 'Error');
    } finally {
      setIsSavingUser(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (user: UserData) => {
    setEditingUser(user);
    setEditForm({
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      password: '',
      isActive: Boolean(user.isActive),
      avatarFile: null,
      avatarPreview: user.avatarUrl || ''
    });
  };

  // Handle Update User
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingUser(true);
    try {
      const payload: any = {
        fullName: editForm.fullName,
        email: editForm.email,
        role: editForm.role,
        phone: editForm.phone,
        isActive: editForm.isActive
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }

      const res = await api.updateUser(editingUser.id, payload);
      let updatedUser = res.user;

      // If a new avatar file was chosen
      if (editForm.avatarFile) {
        try {
          const avatarRes = await api.uploadUserAvatar(editingUser.id, editForm.avatarFile);
          updatedUser = { ...updatedUser, avatarUrl: avatarRes.avatarUrl };
        } catch (avatarErr) {
          console.warn('Could not upload avatar update:', avatarErr);
        }
      }

      setUsers((prev) => prev.map((u) => u.id === editingUser.id ? updatedUser : u));
      toast.success(`Datos del usuario ${updatedUser.fullName} actualizados.`, 'Usuario Modificado');
      setEditingUser(null);
    } catch (err: any) {
      toast.error(err.message || 'Error al actualizar usuario.', 'Error');
    } finally {
      setIsSavingUser(false);
    }
  };

  // Delete User
  const handleDeleteUser = async (user: UserData) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar o desactivar al usuario "${user.fullName}"?`)) {
      return;
    }
    try {
      const res = await api.deleteUser(user.id);
      if (res.deletedId) {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        toast.success(`Usuario ${user.fullName} eliminado permanentemente.`, 'Eliminado');
      } else {
        setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, isActive: 0 } : u));
        toast.info(res.message || 'El usuario fue desactivado por tener registros asociados.', 'Desactivado');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error al eliminar usuario.', 'Error');
    }
  };

  // Stats
  const totalUsers = users.length;
  const activeCount = users.filter((u) => Boolean(u.isActive)).length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const techCount = users.filter((u) => u.role === 'WORKSHOP_TECH' || u.role === 'FIELD_TECH').length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Hidden File Input for Row Quick Upload */}
      <input
        type="file"
        ref={rowAvatarInputRef}
        onChange={handleRowAvatarFileSelected}
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        className="hidden"
      />

      {/* Header Banner - Windows 11 Fluent Acrylic */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-gradient p-0.5 shadow-xl glow-brand shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-white">
                <Users className="w-7 h-7 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl md:text-3xl font-black text-white font-brand tracking-wide">
                  Administración de Usuarios & Accesos
                </h1>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold font-mono">
                  Seguridad RBAC
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Control de credenciales, roles, técnicos de taller/campo y fotos de perfil subidas desde este equipo.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center justify-center space-x-2 bg-brand-gradient hover:opacity-95 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-lg glow-brand hover:scale-[1.02] shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Nuevo Usuario</span>
          </button>
        </div>

        {/* Quick KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <span className="text-xs text-slate-400 block font-medium">Total Usuarios</span>
            <span className="text-2xl font-black text-white font-mono mt-1 block">{totalUsers}</span>
          </div>
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <span className="text-xs text-emerald-400 block font-medium">Usuarios Activos</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-1 block">{activeCount}</span>
          </div>
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <span className="text-xs text-rose-400 block font-medium">Administradores</span>
            <span className="text-2xl font-black text-rose-400 font-mono mt-1 block">{adminCount}</span>
          </div>
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
            <span className="text-xs text-cyan-400 block font-medium">Técnicos de Taller / Campo</span>
            <span className="text-2xl font-black text-cyan-400 font-mono mt-1 block">{techCount}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, usuario, correo electrónico o teléfono..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          {/* Role Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-medium"
            >
              <option value="ALL">Todos los Roles</option>
              <option value="ADMIN">Administradores</option>
              <option value="WORKSHOP_TECH">Técnicos Taller</option>
              <option value="FIELD_TECH">Técnicos Campo</option>
              <option value="DISPATCHER">Despachadores</option>
              <option value="BILLING">Facturación</option>
              <option value="CLIENT">Clientes</option>
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-medium"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="ACTIVE">Solo Activos</option>
            <option value="INACTIVE">Solo Inactivos</option>
          </select>

          <button
            onClick={loadUsers}
            disabled={isLoading}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition-colors"
            title="Recargar usuarios"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Users Table / List */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Cargando directorio de usuarios...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">No se encontraron usuarios</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || roleFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Prueba modificando los filtros de búsqueda o restableciendo los criterios.'
                : 'Empieza creando el primer usuario en la plataforma con el botón superior.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-950/50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-4 px-6">Usuario & Foto</th>
                  <th className="py-4 px-4">Nombre Completo</th>
                  <th className="py-4 px-4">Contacto</th>
                  <th className="py-4 px-4">Rol & Permisos</th>
                  <th className="py-4 px-4">Estado</th>
                  <th className="py-4 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredUsers.map((user) => {
                  const roleBadge = getRoleBadge(user.role);
                  const isActive = Boolean(user.isActive);
                  const isUploadingThis = uploadingAvatarUserId === user.id;

                  return (
                    <tr 
                      key={user.id} 
                      className={`hover:bg-slate-800/40 transition-colors group ${!isActive ? 'opacity-60 bg-slate-950/20' : ''}`}
                    >
                      {/* Avatar & Username */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="relative group/avatar shrink-0">
                            <div className="w-11 h-11 rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 flex items-center justify-center shadow-md">
                              {user.avatarUrl ? (
                                <img
                                  src={user.avatarUrl}
                                  alt={user.fullName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center text-white font-bold text-sm">
                                  {user.fullName.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>

                            {/* Quick upload overlay on avatar */}
                            <button
                              type="button"
                              onClick={() => handleTriggerRowAvatarUpload(user.id)}
                              disabled={isUploadingThis}
                              className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center text-white transition-opacity shadow-sm"
                              title="Subir foto desde tu PC"
                            >
                              {isUploadingThis ? (
                                <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                              ) : (
                                <Camera className="w-4 h-4 text-cyan-300" />
                              )}
                            </button>
                          </div>

                          <div>
                            <span className="font-mono font-bold text-white block">
                              @{user.username}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              ID: {user.id.substring(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Full Name */}
                      <td className="py-4 px-4">
                        <span className="font-bold text-slate-200 block text-sm">
                          {user.fullName}
                        </span>
                      </td>

                      {/* Contact Info */}
                      <td className="py-4 px-4 space-y-1">
                        <div className="flex items-center space-x-1.5 text-slate-300">
                          <Mail className="w-3.5 h-3.5 text-slate-500" />
                          <span className="font-mono text-[11px]">{user.email}</span>
                        </div>
                        {user.phone && (
                          <div className="flex items-center space-x-1.5 text-slate-400">
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-mono text-[11px]">{user.phone}</span>
                          </div>
                        )}
                      </td>

                      {/* Role Badge */}
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${roleBadge.color}`}>
                          <Shield className="w-3 h-3" />
                          <span>{roleBadge.label}</span>
                        </span>
                      </td>

                      {/* Status Toggle */}
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user)}
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                            isActive
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/30 hover:bg-rose-500/25'
                          }`}
                          title="Haga clic para alternar estado activo/inactivo"
                        >
                          {isActive ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Activo</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" />
                              <span>Inactivo</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right space-x-2">
                        {/* Quick Avatar Upload Button */}
                        <button
                          type="button"
                          onClick={() => handleTriggerRowAvatarUpload(user.id)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg border border-slate-700 transition-colors"
                          title="Cambiar foto de perfil desde PC"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit User Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(user)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-colors"
                          title="Editar usuario"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete/Deactivate Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user)}
                          className="p-1.5 bg-slate-800 hover:bg-rose-900/40 text-rose-400 rounded-lg border border-slate-700 hover:border-rose-500/40 transition-colors"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: CREATE USER */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Registrar Nuevo Usuario</h3>
                  <p className="text-xs text-slate-400">Acceso a la plataforma y credenciales</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 mt-5">
              {/* Avatar Selection from PC */}
              <div className="flex items-center space-x-4 p-3 bg-slate-950/70 rounded-2xl border border-slate-800">
                <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {createForm.avatarPreview ? (
                    <img src={createForm.avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-slate-500" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-slate-200 block">Foto de Perfil (Opcional)</label>
                  <p className="text-[11px] text-slate-400 mb-2">Sube una imagen desde tu PC local</p>
                  <label className="cursor-pointer inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-700">
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Seleccionar Archivo...</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setCreateForm((prev) => ({
                            ...prev,
                            avatarFile: file,
                            avatarPreview: URL.createObjectURL(file)
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Full Name & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={createForm.fullName}
                    onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                    placeholder="Ej: Carlos Mendoza"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Usuario (Username) *</label>
                  <input
                    type="text"
                    required
                    value={createForm.username}
                    onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                    placeholder="Ej: cmendoza"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    placeholder="carlos@bytetaller.com"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Teléfono Móvil</label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    placeholder="+58 412 1234567"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              {/* Password & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Contraseña Inicial *</label>
                  <input
                    type="password"
                    required
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Rol de Usuario *</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="WORKSHOP_TECH">Técnico de Taller</option>
                    <option value="FIELD_TECH">Técnico de Campo</option>
                    <option value="DISPATCHER">Despachador / Mesa de Ayuda</option>
                    <option value="BILLING">Facturación y Cobranzas</option>
                    <option value="ADMIN">Administrador Completo</option>
                    <option value="CLIENT">Cliente (Portal)</option>
                  </select>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="flex items-center space-x-2 bg-brand-gradient hover:opacity-90 text-white px-5 py-2 rounded-xl text-xs font-bold transition-all shadow-lg glow-brand"
                >
                  {isSavingUser ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Guardar Usuario</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT USER */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Editar Usuario @{editingUser.username}</h3>
                  <p className="text-xs text-slate-400">Modificar permisos, foto o restablecer contraseña</p>
                </div>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-4 mt-5">
              {/* Avatar Update from PC */}
              <div className="flex items-center space-x-4 p-3 bg-slate-950/70 rounded-2xl border border-slate-800">
                <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {editForm.avatarPreview ? (
                    <img src={editForm.avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-slate-500" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-slate-200 block">Actualizar Foto de Perfil</label>
                  <p className="text-[11px] text-slate-400 mb-2">Selecciona un archivo desde tu PC</p>
                  <label className="cursor-pointer inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-700">
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Examinar nueva foto...</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setEditForm((prev) => ({
                            ...prev,
                            avatarFile: file,
                            avatarPreview: URL.createObjectURL(file)
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Full Name & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Phone & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Rol en el Sistema</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="WORKSHOP_TECH">Técnico de Taller</option>
                    <option value="FIELD_TECH">Técnico de Campo</option>
                    <option value="DISPATCHER">Despachador / Mesa de Ayuda</option>
                    <option value="BILLING">Facturación y Cobranzas</option>
                    <option value="ADMIN">Administrador Completo</option>
                    <option value="CLIENT">Cliente (Portal)</option>
                  </select>
                </div>
              </div>

              {/* Password (Optional reset) */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1 flex items-center space-x-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Restablecer Contraseña (Opcional)</span>
                </label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Dejar en blanco para mantener la contraseña actual"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              {/* Status Switch */}
              <div className="flex items-center justify-between p-3 bg-slate-950/70 rounded-xl border border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Estado del Usuario</span>
                  <span className="text-[11px] text-slate-400">
                    {editForm.isActive ? 'Usuario habilitado para iniciar sesión' : 'Acceso bloqueado'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, isActive: !editForm.isActive })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    editForm.isActive
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  }`}
                >
                  {editForm.isActive ? 'Activo' : 'Suspendido'}
                </button>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="flex items-center space-x-2 bg-brand-gradient hover:opacity-90 text-white px-5 py-2 rounded-xl text-xs font-bold transition-all shadow-lg glow-brand"
                >
                  {isSavingUser ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
