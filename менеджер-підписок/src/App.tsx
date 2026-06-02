import React, { useState, useMemo } from 'react';
import { useOrders } from './hooks/useOrders';
import { useClients } from './hooks/useClients';
import { OrderModal } from './components/OrderModal';
import { OrderCard } from './components/OrderCard';
import { Analytics } from './components/Analytics';
import { TeamSettings } from './components/TeamSettings';
import { ClientsList } from './components/ClientsList';
import { ActivityHistory } from './components/ActivityHistory';
import { getUrgency } from './utils/date';
import { Plus, Search, Layers, BellRing, BarChart2, ListTodo, LogOut, Users, Contact, History } from 'lucide-react';
import { Order, OrderStatus, STATUS_LABELS } from './types';
import { cn } from './utils/cn';
import { useAuth } from './components/AuthProvider';

export default function App() {
  const { orders, addOrder, updateOrder, deleteOrder, addOrderActivity, addOrderTask, toggleOrderTask } = useOrders();
  const { clients, updateClient } = useClients();
  const { signOut, user, permissions, isSuperAdmin } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orders' | 'analytics' | 'team' | 'clients' | 'history'>('orders');
  const [clientSearch, setClientSearch] = useState('');

  const confirmDelete = () => {
    if (orderToDelete) {
      deleteOrder(orderToDelete);
      setOrderToDelete(null);
    }
  };

  const handleOpenModal = (order?: Order) => {
    setEditingOrder(order || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingOrder(null);
  };

  const handleSaveOrder = (order: Order | Omit<Order, 'id'>) => {
    // Sync tags to client
    const contactStr = (order.contact || '').toLowerCase();
    const matchedClient = clients.find(c =>
       (c.name && contactStr === c.name.toLowerCase()) ||
       (c.phone && contactStr === c.phone.toLowerCase()) ||
       (c.email && contactStr === c.email.toLowerCase()) ||
       (c.instagram && contactStr.includes(c.instagram.toLowerCase().replace('@',''))) ||
       (c.telegram && contactStr.includes(c.telegram.toLowerCase().replace('@','')))
    );

    if (matchedClient) {
       const orderTags = order.tags || [];
       const clientTags = matchedClient.tags || [];
       if (JSON.stringify(orderTags) !== JSON.stringify(clientTags)) {
         updateClient({ ...matchedClient, tags: orderTags });
       }
    }

    if ('id' in order && !!(order as Order).id) {
      updateOrder(order as Order);
      if (user?.email) addOrderActivity((order as Order).id, `Змінено деталі замовлення`, user.email);
    } else {
      addOrder({ ...order, isCompleted: order.status === 'paid' || order.status === 'cancelled' });
    }
  };

  const handleToggleStatus = (order: Order) => {
    const newCompleted = !order.isCompleted;
    const newActivity = user?.email ? {
      id: crypto.randomUUID(),
      text: `Статус змінено на: ${newCompleted ? 'Виконано' : 'Активне'}`,
      date: new Date().toISOString(),
      userEmail: user.email,
    } : null;
    
    const activities = newActivity ? (order.activities ? [newActivity, ...order.activities] : [newActivity]) : order.activities;
    updateOrder({ ...order, isCompleted: newCompleted, activities });
  };

  const handleStatusChange = (order: Order, status: string) => {
    const newActivity = user?.email ? {
      id: crypto.randomUUID(),
      text: `Переведено на етап: ${STATUS_LABELS[status as OrderStatus]}`,
      date: new Date().toISOString(),
      userEmail: user.email,
    } : null;

    const activities = newActivity ? (order.activities ? [newActivity, ...order.activities] : [newActivity]) : order.activities;
    updateOrder({ ...order, status: status as any, isCompleted: status === 'paid' || status === 'cancelled', activities });
  };

  const handleAddTask = (orderId: string, text: string, dueDate: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    const newTask = {
      id: crypto.randomUUID(),
      text,
      isCompleted: false,
      dueDate,
      createdAt: new Date().toISOString(),
    };
    
    const newActivity = user?.email ? {
      id: crypto.randomUUID(),
      text: `Додано нагадування: ${text}`,
      date: new Date().toISOString(),
      userEmail: user.email,
    } : null;

    const tasks = order.tasks ? [...order.tasks, newTask] : [newTask];
    const activities = newActivity ? (order.activities ? [newActivity, ...order.activities] : [newActivity]) : order.activities;
    
    updateOrder({ ...order, tasks, activities });
  };

  const handleToggleTask = (orderId: string, taskId: string) => {
    toggleOrderTask(orderId, taskId);
    // Note: To be very precise we could add an activity here, but it might clutter.
  };

  const sortedAndFilteredOrders = useMemo(() => {
    const filtered = orders.filter(o => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const contactStr = o.contact || '';
      const productStr = o.productName || '';
      const matchSearch = contactStr.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          productStr.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });

    return filtered.sort((a, b) => {
      if (a.isCompleted && !b.isCompleted) return 1;
      if (!a.isCompleted && b.isCompleted) return -1;

      const urgencyA = getUrgency(a.endDate);
      const urgencyB = getUrgency(b.endDate);

      // Prioritize urgent orders
      if (urgencyA.isUrgent && !urgencyB.isUrgent) return -1;
      if (!urgencyA.isUrgent && urgencyB.isUrgent) return 1;

      if (a.endDate && b.endDate) {
        return urgencyA.daysLeft - urgencyB.daysLeft;
      }

      if (a.endDate && !b.endDate) return -1;
      if (!a.endDate && b.endDate) return 1;

      const dateDiff = new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime();
      if (dateDiff === 0) {
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        return timeB - timeA;
      }
      return dateDiff;
    });
  }, [orders, searchQuery, statusFilter]);

  const urgentCount = useMemo(() => {
    return orders.filter(o => !o.isCompleted && o.endDate && getUrgency(o.endDate).isUrgent).length;
  }, [orders]);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 selection:bg-rose-200">
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-zinc-900 text-white rounded-lg flex items-center justify-center shadow-md">
              <Layers size={18} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Замовлення</h1>
          </div>

          <div className="flex items-center gap-3">
            {!isSuperAdmin && !permissions.canAddOrders ? null : (
              <button 
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-lg font-medium text-sm transition-all shadow-md active:scale-95"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Нове замовлення</span>
              </button>
            )}
            <button 
              onClick={signOut}
              title="Вийти"
              className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Tabs */}
        <div className="flex bg-white rounded-xl p-1 border border-zinc-200 shadow-sm max-w-2xl overflow-x-auto">
          <button 
            onClick={() => setActiveTab('orders')}
            className={cn(
              "flex-1 flex px-3 items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === 'orders' ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
            )}
          >
            <ListTodo size={16} />
            Замовлення
          </button>
          <button 
            onClick={() => setActiveTab('clients')}
            className={cn(
              "flex-1 flex px-3 items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === 'clients' ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
            )}
          >
            <Contact size={16} />
            Клієнти
          </button>
          <button 
            onClick={() => setActiveTab('analytics')}
            className={cn(
              "flex-1 flex px-3 items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === 'analytics' ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
            )}
          >
            <BarChart2 size={16} />
            Аналітика
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={cn(
              "flex-1 flex px-3 items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === 'history' ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
            )}
          >
            <History size={16} />
            Історія дій
          </button>
          {isSuperAdmin && (
            <button 
              onClick={() => setActiveTab('team')}
              className={cn(
                "flex-1 flex px-3 items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                activeTab === 'team' ? "bg-zinc-100 text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
              )}
            >
              <Users size={16} />
              Команда
            </button>
          )}
        </div>

        {activeTab === 'analytics' ? (
          <Analytics orders={orders} />
        ) : activeTab === 'team' ? (
          <TeamSettings />
        ) : activeTab === 'clients' ? (
          <ClientsList orders={orders} search={clientSearch} setSearch={setClientSearch} />
        ) : activeTab === 'history' ? (
          <ActivityHistory orders={orders} />
        ) : (
          <>
            {/* Statistics & Search bar area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                 <div className="bg-white px-4 py-2.5 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-2.5 min-w-[120px]">
                   <div className="text-zinc-500 font-medium text-sm">Всього</div>
                   <div className="text-xl font-bold">{orders.length}</div>
                 </div>
                 
                 {urgentCount > 0 && (
                   <div className="bg-red-50 text-red-900 px-4 py-2.5 rounded-xl border border-red-200 shadow-sm shadow-red-100 flex items-center gap-2.5 animate-in slide-in-from-left-2">
                     <BellRing size={16} className="text-red-500 animate-pulse" />
                     <div className="font-semibold text-sm">
                       Треба написати: {urgentCount}
                     </div>
                   </div>
                 )}

                 <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2.5 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-sm text-sm outline-none cursor-pointer"
                 >
                    <option value="all">Всі статуси</option>
                    <option value="new_lead">Новий лід</option>
                    <option value="in_progress">В роботі</option>
                    <option value="waiting_payment">Очікує оплати</option>
                    <option value="active_subscription">Активна підписка</option>
                    <option value="paid">Оплата</option>
                    <option value="cancelled">Скасовано / Відхилено</option>
                 </select>
              </div>

              <div className="relative w-full md:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Пошук за клієнтом або товаром..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4 animate-in fade-in duration-300">
              {sortedAndFilteredOrders.length === 0 ? (
                <div className="text-center py-20 bg-white border border-zinc-200 border-dashed rounded-2xl flex flex-col items-center text-zinc-500">
                  <Layers size={48} className="text-zinc-300 mb-4" />
                  <p className="text-lg font-medium text-zinc-700">Немає замовлень</p>
                  <p className="text-sm mt-1 max-w-sm">
                    У вас ще немає доданих замовлень, або за вашим запитом нічого не знайдено.
                  </p>
                  <button 
                    onClick={() => handleOpenModal()}
                    className="mt-6 text-rose-600 bg-rose-50 px-5 py-2 rounded-lg font-medium hover:bg-rose-100 transition-colors"
                  >
                    Додати перше замовлення
                  </button>
                </div>
              ) : (
                sortedAndFilteredOrders.map(order => {
                  const oc = (order.contact || '').toLowerCase();
                  const matchedClient = clients.find(c =>
                    c.name && oc === c.name.toLowerCase() ||
                    (c.phone && oc === c.phone.toLowerCase()) ||
                    (c.email && oc === c.email.toLowerCase()) ||
                    (c.instagram && oc.includes(c.instagram.toLowerCase().replace('@',''))) ||
                    (c.telegram && oc.includes(c.telegram.toLowerCase().replace('@','')))
                  );
                  return (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    client={matchedClient}
                    onEdit={handleOpenModal}
                    onDelete={setOrderToDelete}
                    onToggleStatus={handleToggleStatus}
                    onChangeStatus={handleStatusChange}
                    onAddTask={handleAddTask}
                    onToggleTask={handleToggleTask}
                    onViewClient={(contact) => {
                       setClientSearch(contact);
                       setActiveTab('clients');
                    }}
                  />
                  );
                })
              )}
            </div>
          </>
        )}
      </main>

      {isModalOpen && (
        <OrderModal 
          onClose={handleCloseModal}
          onSave={handleSaveOrder}
          initialData={editingOrder}
          clients={clients}
        />
      )}

      {orderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <h3 className="text-xl font-bold mb-2">Видалити замовлення?</h3>
            <p className="text-zinc-500 mb-6 font-medium text-sm">Цю дію неможливо скасувати.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setOrderToDelete(null)}
                className="flex-1 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium rounded-lg transition-colors"
              >
                Скасувати
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors shadow-sm"
              >
                Видалити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
