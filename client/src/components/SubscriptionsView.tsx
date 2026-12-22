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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
            <Repeat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Planes de Mantenimiento & Suscripciones Mensuales</h1>
            <p className="text-xs text-gray-500">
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
            className="bg-white border border-gray-200 p-6 rounded-md space-y-4 shadow-sm relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#714B67] bg-[#f3eef1] px-2.5 py-0.5 rounded border border-[#714B67]/25">
                {plan.code}
              </span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-semibold text-gray-900 font-mono">${plan.monthlyFee.toFixed(0)}</span>
                <span className="text-xs text-gray-500">USD/mes</span>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
              <p className="text-xs text-gray-500 mt-1">{plan.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-3 border-t border-gray-200">
              <div className="bg-white p-2.5 rounded-lg border border-gray-200">
                <span className="text-gray-500 block text-[10px]">Horas Remotas:</span>
                <strong className="text-[#714B67]">{plan.includedRemoteHours} hrs/mes</strong>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-gray-200">
                <span className="text-gray-500 block text-[10px]">Visitas Campo FSM:</span>
                <strong className="text-emerald-600">{plan.includedOnsiteVisits} visita(s)</strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Active Subscriptions */}
      <div className="bg-white border border-gray-200 rounded-md p-6 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-gray-900 flex items-center space-x-2">
          <Users className="w-5 h-5 text-[#714B67]" />
          <span>Suscripciones Activas de Clientes</span>
        </h2>

        <div className="space-y-3">
          {subscriptions.map((sub) => {
            const pct = (sub.remainingRemoteHours / sub.totalRemoteHours) * 100;
            return (
              <div
                key={sub.id}
                className="p-5 bg-white/60 border border-gray-200 rounded-md space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{sub.customerName}</h3>
                    <p className="text-xs text-gray-500">{sub.planName} • Facturación mensual ${sub.monthlyFee} USD</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 font-bold font-mono">
                    {sub.status}
                  </span>
                </div>

                {/* Progress bar of consumed remote hours */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">Bolsa de Horas Remotas Disponibles:</span>
                    <strong className="text-[#714B67]">{sub.remainingRemoteHours} / {sub.totalRemoteHours} hrs</strong>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-gray-200">
                    <div
                      className="h-full bg-[#714B67] transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono pt-2 border-t border-gray-200">
                  <span>Período actual: {sub.currentPeriodStart} al {sub.currentPeriodEnd}</span>
                  <span>Visitas restantes: <strong className="text-emerald-600">{sub.remainingOnsiteVisits}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
