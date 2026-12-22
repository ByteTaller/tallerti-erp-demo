import { io, Socket } from 'socket.io-client';

const API_BASE = '/api/v1';

export const socket: Socket = io({
  autoConnect: true,
  transports: ['websocket', 'polling']
});

class ApiService {
  private token: string | null = localStorage.getItem('tallerti_token');

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('tallerti_token', token);
    } else {
      localStorage.removeItem('tallerti_token');
    }
  }

  getToken() {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Error de red en el servidor' }));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  private async uploadRequest<T>(endpoint: string, formData: FormData, method = 'POST'): Promise<T> {
    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers,
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Error al subir el archivo' }));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Auth & Users
  login(identifier: string, password: string) {
    return this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
  }

  demoLogin() { return this.request<{token:string;user:any}>('/auth/demo-login',{method:'POST'}); }
  getMe() {
    return this.request<{ user: any }>('/auth/me');
  }

  getUsers() {
    return this.request<any[]>('/auth/users');
  }

  createUser(data: { username: string; email: string; password: string; fullName: string; role: string; phone?: string; avatarUrl?: string }) {
    return this.request<{ message: string; user: any }>('/auth/users', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateUser(id: string, data: { fullName?: string; email?: string; role?: string; phone?: string; avatarUrl?: string; isActive?: boolean; password?: string }) {
    return this.request<{ message: string; user: any }>(`/auth/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  toggleUserStatus(id: string, isActive: boolean) {
    return this.request<{ message: string; user: any }>(`/auth/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive })
    });
  }

  uploadUserAvatar(userId: string, file: File) {
    const formData = new FormData();
    formData.append('avatar', file);
    return this.uploadRequest<{ message: string; avatarUrl: string; user: any }>(`/auth/users/${userId}/avatar`, formData);
  }

  deleteUser(id: string) {
    return this.request<{ success: boolean; deletedId?: string; deactivatedId?: string; message?: string }>(`/auth/users/${id}`, {
      method: 'DELETE'
    });
  }

  // Customers & Assets
  getCustomers() {
    return this.request<any[]>('/customers');
  }

  getCustomerById(id: string) {
    return this.request<any>(`/customers/${id}`);
  }

  createCustomer(data: any) {
    return this.request<any>('/customers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  getAssets() {
    return this.request<any[]>('/customers/assets');
  }

  createAsset(data: any) {
    return this.request<any>('/customers/assets', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Tickets & FSM
  getTickets(filters?: any) {
    const query = new URLSearchParams(filters || {}).toString();
    return this.request<any[]>(`/tickets${query ? `?${query}` : ''}`);
  }

  getTicketById(id: string) {
    return this.request<any>(`/tickets/${id}`);
  }

  createTicket(data: any) {
    return this.request<any>('/tickets', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateTicketStatus(id: string, status: string, techNotes?: string) {
    return this.request<any>(`/tickets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, techNotes })
    });
  }

  sendTicketMessage(ticketId: string, message: string, isInternal: boolean = false) {
    return this.request<any>(`/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message, isInternal })
    });
  }

  // Workshop
  getWorkshopOrders(filters?: any) {
    const query = new URLSearchParams(filters || {}).toString();
    return this.request<any[]>(`/workshop/orders${query ? `?${query}` : ''}`);
  }

  getWorkshopOrderById(id: string) {
    return this.request<any>(`/workshop/orders/${id}`);
  }

  workshopCheckIn(data: any) {
    return this.request<any>('/workshop/check-in', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  updateDiagnostics(orderId: string, data: any) {
    return this.request<any>(`/workshop/orders/${orderId}/diagnostics`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  // Schematics & Boardview
  getMotherboards() {
    return this.request<any[]>('/schematics/motherboards');
  }

  getMotherboardByCode(code: string) {
    return this.request<any>(`/schematics/motherboards/${code}`);
  }

  getFaults(query?: string) {
    return this.request<any[]>(`/schematics/faults${query ? `?query=${encodeURIComponent(query)}` : ''}`);
  }

  // Inventory
  getInventoryItems(category?: string) {
    return this.request<any[]>(`/inventory/items${category ? `?category=${category}` : ''}`);
  }

  createInventoryItem(data: any) {
    return this.request<any>('/inventory/items', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  transferStock(data: { itemId: string; fromLocation: string; toLocation: string; quantity: number }) {
    return this.request<any>('/inventory/transfer', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Billing & Quotes
  getQuotes(filters?: any) {
    const query = new URLSearchParams(filters || {}).toString();
    return this.request<any[]>(`/billing/quotes${query ? `?${query}` : ''}`);
  }

  createQuote(data: any) {
    return this.request<any>('/billing/quotes', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  getQuoteByToken(token: string) {
    return this.request<any>(`/billing/quotes/token/${token}`);
  }

  approveQuoteByToken(token: string) {
    return this.request<any>(`/billing/quotes/token/${token}/approve`, {
      method: 'POST'
    });
  }

  getInvoices(customerId?: string) {
    return this.request<any[]>(`/billing/invoices${customerId ? `?customerId=${customerId}` : ''}`);
  }

  // Subscriptions
  getSubscriptionPlans() {
    return this.request<any[]>('/subscriptions/plans');
  }

  getSubscriptions(customerId?: string) {
    return this.request<any[]>(`/subscriptions${customerId ? `?customerId=${customerId}` : ''}`);
  }

  createSubscription(data: any) {
    return this.request<any>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // AI
  aiTriage(data: { title: string; description: string; serviceMode: string }) {
    return this.request<any>('/ai/triage', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  aiDiagnose(data: { motherboardModel: string; symptoms: string; measurements?: Record<string, string> }) {
    return this.request<any>('/ai/diagnose', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  aiAutoQuote(data: { description: string; motherboardModel?: string; components?: string[] }) {
    return this.request<any>('/ai/auto-quote', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  aiChat(message: string, history?: any[], context?: any) {
    return this.request<any>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, context })
    });
  }

  // WhatsApp Simulator
  simulateWhatsApp(phoneNumber: string, content: string) {
    return this.request<any>('/whatsapp/simulate', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, content })
    });
  }

  getWhatsAppMessages(phoneNumber?: string) {
    return this.request<any[]>(`/whatsapp/messages${phoneNumber ? `?phoneNumber=${phoneNumber}` : ''}`);
  }

  // CRM Ventas
  getCrmLeads(stage?: string) { return this.request<any[]>(`/crm/leads${stage?`?stage=${stage}`:''}`); }
  createCrmLead(data:any) { return this.request<any>('/crm/leads',{method:'POST',body:JSON.stringify(data)}); }
  updateCrmLead(id:string,data:any) { return this.request<any>(`/crm/leads/${id}`,{method:'PUT',body:JSON.stringify(data)}); }
  convertCrmLead(id:string) { return this.request<any>(`/crm/leads/${id}/convert`,{method:'POST'}); }
  getCrmPipeline() { return this.request<any[]>('/crm/pipeline'); }
  getCrmReminders(days=14) { return this.request<any>(`/crm/reminders?days=${days}`); }
  addCrmActivity(leadId:string,data:any) { return this.request<any>(`/crm/leads/${leadId}/activities`,{method:'POST',body:JSON.stringify(data)}); }
  completeCrmActivity(id:string) { return this.request<any>(`/crm/activities/${id}/complete`,{method:'PATCH'}); }
  getCrmCampaigns() { return this.request<any[]>('/crm/campaigns'); }
  createCrmCampaign(data:any) { return this.request<any>('/crm/campaigns',{method:'POST',body:JSON.stringify(data)}); }
  generateCrmDrafts(campaignId:string) { return this.request<any[]>(`/crm/campaigns/${campaignId}/drafts`,{method:'POST'}); }
  getCrmDrafts(campaignId?:string) { return this.request<any[]>(`/crm/drafts${campaignId?`?campaignId=${campaignId}`:''}`); }
  updateCrmDraftStatus(id:string,status:string) { return this.request<any>(`/crm/drafts/${id}/status`,{method:'PATCH',body:JSON.stringify({status})}); }

  // Public Portal
  getPublicTracking(token: string) {
    return this.request<any>(`/portal/track/${token}`);
  }

  getPortalDownloads() {
    return this.request<any[]>('/portal/downloads');
  }

  getPortalFaqs() {
    return this.request<any[]>('/portal/faqs');
  }

  // Application Settings & Branding
  getSettings() {
    return this.request<any>('/settings');
  }

  updateSettings(data: any) {
    return this.request<any>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  uploadCompanyLogo(file: File) {
    const formData = new FormData();
    formData.append('logo', file);
    return this.uploadRequest<{ message: string; logoUrl: string; settings: any }>('/settings/logo', formData);
  }
}

export const api = new ApiService();
