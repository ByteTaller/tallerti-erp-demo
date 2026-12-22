export type UserRole = 'ADMIN' | 'DISPATCHER' | 'WORKSHOP_TECH' | 'FIELD_TECH' | 'BILLING' | 'CLIENT';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
}

export interface Customer {
  id: string;
  accountType: 'INDIVIDUAL' | 'COMPANY';
  taxId?: string;
  name: string;
  email: string;
  phone: string;
  whatsappId?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
  assetCount?: number;
  ticketCount?: number;
  subscriptionStatus?: string;
}

export interface CustomerAsset {
  id: string;
  customerId: string;
  customerName?: string;
  assetType: string;
  brand: string;
  model: string;
  serialNumber?: string;
  motherboardCode?: string;
  specs: Record<string, any>;
  hasBiosPassword?: boolean; // la clave BIOS nunca se devuelve al cliente
}

export type TicketStatus = 'OPEN' | 'AI_TRIAGE' | 'SCHEDULED' | 'IN_PROGRESS' | 'WAITING_CLIENT' | 'IN_WORKSHOP' | 'RESOLVED' | 'CLOSED' | 'CANCELLED';
export type ServiceMode = 'REMOTE' | 'ON_SITE' | 'WORKSHOP';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Ticket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  customerEmail?: string;
  customerAddress?: string;
  customerLat?: number;
  customerLng?: number;
  assetId?: string;
  assetBrand?: string;
  assetModel?: string;
  assetSerial?: string;
  motherboardCode?: string;
  assetSpecs?: Record<string, any>;
  serviceMode: ServiceMode;
  priority: TicketPriority;
  status: TicketStatus;
  title: string;
  description: string;
  aiClassification?: {
    category?: string;
    priority?: string;
    likelyRootCause?: string;
    estimatedHours?: number;
    suggestedSkills?: string[];
  };
  assignedTechId?: string;
  assignedTechName?: string;
  scheduledFor?: string;
  remoteSessionCode?: string;
  remoteSessionUrl?: string;
  slaResponseDue?: string;
  slaResolutionDue?: string;
  workOrderId?: string;
  trackingToken?: string;
  createdAt: string;
  updatedAt: string;
  messages?: TicketMessage[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderType: 'CUSTOMER' | 'AGENT' | 'SYSTEM' | 'AI_BOT';
  senderId?: string;
  message: string;
  attachments: any[];
  isInternal: boolean;
  createdAt: string;
}

export type WorkshopState = 
  | 'INTAKE_PENDING_TRIAGE'
  | 'DIAGNOSING'
  | 'WAITING_QUOTE_APPROVAL'
  | 'WAITING_PARTS'
  | 'IN_REPAIR'
  | 'QUALITY_TESTING'
  | 'READY_FOR_PICKUP'
  | 'DELIVERED';

export interface WorkshopWorkOrder {
  id: string;
  orderNumber: string;
  ticketId?: string;
  ticketNumber?: string;
  assetId: string;
  assetBrand: string;
  assetModel: string;
  assetSerial?: string;
  motherboardCode?: string;
  assetSpecs?: Record<string, any>;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  customerWhatsapp?: string;
  assignedTechnicianId?: string;
  technicianName?: string;
  trackingToken: string;
  initialSymptoms: string;
  aestheticCondition: {
    scratches?: boolean;
    dents?: boolean;
    screenCracked?: boolean;
    missingScrews?: string[];
    waterDamageObserved?: boolean;
    otherNotes?: string;
  };
  accessories: string[];
  customerSignatureData?: string;
  intakePhotos: string[];
  motherboardModel?: string;
  powerRails: Record<string, string>;
  shortCircuits: Array<{ component: string; rail: string; test: string }>;
  diagnosticSummary?: string;
  repairActionTaken?: string;
  testResults: Record<string, boolean>;
  currentState: WorkshopState;
  estimatedCompletionDate?: string;
  warrantyDays: number;
  createdAt: string;
  updatedAt: string;
  quotes?: Quote[];
}

export interface BoardviewElement {
  id: string;
  name: string;
  type: 'IC' | 'MOSFET' | 'COIL' | 'CAPACITOR' | 'RESISTOR' | 'CONNECTOR' | 'BGA';
  x: number;
  y: number;
  width: number;
  height: number;
  voltage: string;
  diodeDrop?: string;
  pins: number;
  side: 'TOP' | 'BOTTOM';
}

export interface MotherboardModel {
  id: string;
  codeName: string;
  brand: string;
  compatibleModels: string;
  powerRailsReference: Record<string, { expectedVolts: number; minDiodeDrop?: number; maxDiodeDrop?: number; coil?: string }>;
  boardviewElements: BoardviewElement[];
  faultCount?: number;
  faults?: HardwareFault[];
}

export interface HardwareFault {
  id: string;
  motherboardId?: string;
  motherboardCode?: string;
  brand?: string;
  symptomTitle: string;
  symptomDescription: string;
  faultyComponents: string;
  solutionSteps: string;
  verifiedBy?: string;
  createdAt?: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  salePrice: number;
  stockMain: number;
  stockWorkshop: number;
  stockVan1: number;
  stockVan2: number;
  totalStock: number;
  minStockAlert: number;
  locationBin?: string;
  compatibilityNotes?: string;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  workOrderId?: string;
  ticketId?: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'INVOICED';
  approvalToken: string;
  approvedAt?: string;
  notes?: string;
  validUntil: string;
  createdAt: string;
  items: QuoteItem[];
}

export interface QuoteItem {
  id?: string;
  itemType: 'LABOR' | 'PART' | 'SERVICE' | 'EQUIPMENT';
  description: string;
  inventoryItemId?: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description: string;
  monthlyFee: number;
  includedRemoteHours: number;
  includedOnsiteVisits: number;
  partsDiscountPct: number;
  prioritySlaHours: number;
}

export interface Subscription {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  planId: string;
  planName: string;
  monthlyFee: number;
  totalRemoteHours: number;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'PAUSED';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  remainingRemoteHours: number;
  remainingOnsiteVisits: number;
  autoRenew: boolean;
  createdAt: string;
}
