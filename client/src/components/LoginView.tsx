import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.js';

export const LoginView: React.FC = () => {
  const { login, demoLogin } = useAuth();
  const [isDemo,setIsDemo]=useState(false);
  useEffect(()=>{fetch('/api/health').then(r=>r.json()).then(h=>{setIsDemo(!!h.services?.demoMode); if(h.services?.demoMode && new URLSearchParams(location.search).get('demo')==='1') demoLogin().catch(()=>{});}).catch(()=>{});},[]);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await login(identifier.trim(), password); }
    catch (err:any) { setError(err.message || 'No se pudo iniciar sesión.'); }
    finally { setBusy(false); }
  };
  return (
    <div className="h-screen w-screen bg-gray-100 flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-gray-200 rounded-md p-6 space-y-4">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-md bg-[#714B67] flex items-center justify-center text-white font-semibold">BT</div>
          <h1 className="text-lg font-bold text-gray-900">TallerTI ERP</h1>
          <p className="text-xs text-gray-500">Inicia sesión con la cuenta que te entregó tu administrador. No hay cuentas ni contraseñas por defecto.</p>
        </div>
        <input required value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Usuario o correo" autoComplete="username"
          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
        <input required type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Contraseña" autoComplete="current-password"
          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900" />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button disabled={busy} className="w-full py-2 rounded-lg bg-[#714B67] text-white text-sm font-semibold disabled:opacity-50">
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      {isDemo && <button type="button" onClick={()=>demoLogin().catch((e:any)=>setError(e.message))}
          className="w-full py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold">Entrar a la demo (datos ficticios, solo lectura)</button>}
      </form>
    </div>
  );
};
