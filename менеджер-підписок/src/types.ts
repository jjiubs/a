export interface TeamMemberPermissions {
  canAddOrders: boolean;
  canEditOrders: boolean;
  canDeleteOrders: boolean;
}

export interface TeamMember {
  email: string;
  addedAt: string;
  addedBy: string;
  permissions?: TeamMemberPermissions;
}

export type OrderStatus = 'new_lead' | 'in_progress' | 'waiting_payment' | 'active_subscription' | 'paid' | 'cancelled';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new_lead: 'Новий лід',
  in_progress: 'В роботі',
  waiting_payment: 'Очікує оплати',
  active_subscription: 'Активна підписка',
  paid: 'Оплата',
  cancelled: 'Скасовано'
};

export type TrafficSource = 'Instagram' | 'Telegram' | 'Facebook' | 'Website' | 'Recommendation' | 'Other';
export const TRAFFIC_SOURCES: Record<TrafficSource, string> = {
  Instagram: 'Instagram',
  Telegram: 'Telegram',
  Facebook: 'Facebook',
  Website: 'Сайт',
  Recommendation: 'Рекомендація',
  Other: 'Інше'
};

export type OrderTag = 'VIP' | 'B2B' | 'Problematic' | 'New' | 'Return' | 'WaitingForReply' | 'Urgent' | 'Discount';
export const ORDER_TAGS: Record<OrderTag, { label: string, color: string }> = {
  VIP: { label: 'VIP', color: 'bg-purple-100 text-purple-700' },
  B2B: { label: 'B2B', color: 'bg-blue-100 text-blue-700' },
  Problematic: { label: 'Проблемний', color: 'bg-red-100 text-red-700' },
  New: { label: 'Новий', color: 'bg-emerald-100 text-emerald-700' },
  Return: { label: 'Повернення', color: 'bg-amber-100 text-amber-700' },
  WaitingForReply: { label: 'Чекаю відповідь', color: 'bg-orange-100 text-orange-700' },
  Urgent: { label: 'Терміново', color: 'bg-rose-100 text-rose-700' },
  Discount: { label: 'Знижка', color: 'bg-pink-100 text-pink-700' }
};

export interface OrderActivity {
  id: string;
  text: string;
  date: string;
  userEmail: string;
}

export interface OrderTask {
  id: string;
  text: string;
  dueDate: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  instagram?: string;
  telegram?: string;
  notes?: string;
  tags?: string[];
  source?: string;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Order {
  id: string;
  orderDate: string; // YYYY-MM-DD
  productName: string;
  contact: string;
  endDate?: string; // YYYY-MM-DD
  notes: string;
  isCompleted?: boolean;
  status?: OrderStatus;
  price?: number;
  clientId?: string;
  source?: TrafficSource | string;
  tags?: OrderTag[] | string[];
  activities?: OrderActivity[];
  tasks?: OrderTask[];
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}
