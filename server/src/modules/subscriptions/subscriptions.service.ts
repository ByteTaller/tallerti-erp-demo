import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';

export class SubscriptionsService {
  getPlans() {
    return db.prepare(`
      SELECT 
        id, name, code, description, monthly_fee as monthlyFee,
        included_remote_hours as includedRemoteHours,
        included_onsite_visits as includedOnsiteVisits,
        parts_discount_pct as partsDiscountPct,
        priority_sla_hours as prioritySlaHours,
        is_active as isActive, created_at as createdAt
      FROM subscription_plans
      WHERE is_active = 1
      ORDER BY monthly_fee ASC
    `).all();
  }

  getSubscriptions(customerId?: string) {
    let sql = `
      SELECT 
        s.id, s.customer_id as customerId, c.name as customerName,
        c.email as customerEmail, c.phone as customerPhone,
        s.plan_id as planId, p.name as planName, p.monthly_fee as monthlyFee,
        p.included_remote_hours as totalRemoteHours,
        s.status, s.current_period_start as currentPeriodStart,
        s.current_period_end as currentPeriodEnd,
        s.remaining_remote_hours as remainingRemoteHours,
        s.remaining_onsite_visits as remainingOnsiteVisits,
        s.auto_renew as autoRenew, s.created_at as createdAt
      FROM subscriptions s
      JOIN customers c ON s.customer_id = c.id
      JOIN subscription_plans p ON s.plan_id = p.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (customerId) {
      sql += ` AND s.customer_id = ?`;
      params.push(customerId);
    }
    sql += ` ORDER BY s.created_at DESC`;

    return db.prepare(sql).all(...params);
  }

  createSubscription(data: {
    customerId: string;
    planId: string;
    startDate?: string;
  }) {
    const plan = db.prepare(`SELECT * FROM subscription_plans WHERE id = ?`).get(data.planId) as any;
    if (!plan) throw new Error('Plan de suscripción no encontrado.');

    const id = uuidv4();
    const start = data.startDate ? new Date(data.startDate) : new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    db.prepare(`
      INSERT INTO subscriptions (
        id, customer_id, plan_id, status,
        current_period_start, current_period_end,
        remaining_remote_hours, remaining_onsite_visits, auto_renew
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.customerId, data.planId, 'ACTIVE',
      start.toISOString().split('T')[0], end.toISOString().split('T')[0],
      plan.included_remote_hours, plan.included_onsite_visits, 1
    );

    return db.prepare(`SELECT * FROM subscriptions WHERE id = ?`).get(id);
  }

  consumeHours(subscriptionId: string, hours: number) {
    const sub = db.prepare(`SELECT * FROM subscriptions WHERE id = ?`).get(subscriptionId) as any;
    if (!sub) throw new Error('Suscripción no encontrada.');

    const newRemaining = Math.max(0, sub.remaining_remote_hours - hours);
    db.prepare(`
      UPDATE subscriptions
      SET remaining_remote_hours = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(newRemaining, subscriptionId);

    return db.prepare(`SELECT * FROM subscriptions WHERE id = ?`).get(subscriptionId);
  }
}

export const subscriptionsService = new SubscriptionsService();
