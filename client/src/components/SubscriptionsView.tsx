import React, { useState, useEffect } from 'react';
import { 
  Repeat, ShieldCheck, Clock, CheckCircle, 
  Users, Plus, ArrowRight, Zap, DollarSign
} from 'lucide-react';
import { Subscription, SubscriptionPlan } from '../types/index.js';
import { api } from '../services/api.js';

export const SubscriptionsView: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [pData, sData] = await Promise.all([
        api.getSubscriptionPlans(),
        api.getSubscriptions()
      ]);
      setPlans(pData);
      setSubscriptions(sData);
    } catch (e) {
      console.error('Error loading subscriptions:', e);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Repeat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Planes de Mantenimiento & Suscripciones Mensuales</h1>
            <p className="text-xs text-slate-400">
              Gestión de bolsas de horas de soporte remoto, visitas preventivas y cobro recurrente para empresas.
            </p>
          </div>
        </div>
      </div>

      {/* Available Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl space-y-4 shadow-xl relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded border border-cyan-500/20">
                {plan.code}
              </span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-black text-white font-mono">${plan.monthlyFee.toFixed(0)}</span>
                <span className="text-xs text-slate-400">USD/mes</span>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <p className="text-xs text-slate-400 mt-1">{plan.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-3 border-t border-slate-800">
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Horas Remotas:</span>
                <strong className="text-cyan-300">{plan.includedRemoteHours} hrs/mes</strong>
              </div>
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Visitas Campo FSM:</span>
                <strong className="text-emerald-300">{plan.includedOnsiteVisits} visita(s)</strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Active Subscriptions */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center space-x-2">
          <Users className="w-5 h-5 text-cyan-400" />
          <span>Suscripciones Activas de Clientes</span>
        </h2>

        <div className="space-y-3">
          {subscriptions.map((sub) => {
            const pct = (sub.remainingRemoteHours / sub.totalRemoteHours) * 100;
            return (
              <div
                key={sub.id}
                className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{sub.customerName}</h3>
                    <p className="text-xs text-slate-400">{sub.planName} • Facturación mensual ${sub.monthlyFee} USD</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold font-mono">
                    {sub.status}
                  </span>
                </div>

                {/* Progress bar of consumed remote hours */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Bolsa de Horas Remotas Disponibles:</span>
                    <strong className="text-cyan-400">{sub.remainingRemoteHours} / {sub.totalRemoteHours} hrs</strong>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-2 border-t border-slate-800/60">
                  <span>Período actual: {sub.currentPeriodStart} al {sub.currentPeriodEnd}</span>
                  <span>Visitas restantes: <strong className="text-emerald-400">{sub.remainingOnsiteVisits}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
