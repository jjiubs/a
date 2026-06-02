import React, { useState } from 'react';
import { useClients } from '../hooks/useClients';
import { useOrders } from '../hooks/useOrders';
import { Users, Plus, Mail, Phone, Instagram, MapPin, DollarSign, ListTodo, Trash2, Edit2, Tag, Send } from 'lucide-react';
import { Client, Order, ORDER_TAGS, OrderTag } from '../types';
import { cn } from '../utils/cn';

function ControlledTagInput({ onAddTag, tags }: { onAddTag: (val: string) => void, tags: string[] }) {
  const [val, setVal] = useState('');
  return (
    <input 
      type="text" 
      placeholder="+ свій тег..."
      className="text-xs px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-transparent text-zinc-900 outline-none focus:border-zinc-400 placeholder:text-zinc-400 w-28"
      value={val}
      onChange={e => setVal(e.target.value)}
      onKeyDown={(e) => {
         if (e.key === 'Enter') {
            e.preventDefault();
            const trimmed = val.trim();
            if (trimmed && !tags.includes(trimmed)) {
               onAddTag(trimmed);
               setVal('');
            }
         }
      }}
    />
  );
}

export function ClientsList({ orders, search, setSearch }: { orders: Order[], search: string, setSearch: (v: string) => void }) {
  const { clients, addClient, updateClient, deleteClient } = useClients();
  const { updateOrder, deleteOrder } = useOrders();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleteOrdersToo, setDeleteOrdersToo] = useState(false);

  const filtered = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    (c.email && c.email.toLowerCase().includes(search.toLowerCase())) ||
    (c.phone && c.phone.toLowerCase().includes(search.toLowerCase())) ||
    (c.instagram && c.instagram.toLowerCase().includes(search.toLowerCase())) ||
    (c.telegram && c.telegram.toLowerCase().includes(search.toLowerCase())) ||
    (c.source && c.source.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-zinc-200 shadow-sm">
        <div className="flex bg-zinc-100 rounded-lg px-3 py-2 w-full sm:max-w-xs items-center gap-2">
          <input 
            type="text" 
            placeholder="Пошук клієнта..."
            className="bg-transparent border-none outline-none w-full text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button 
          onClick={() => { setEditingClient(null); setIsModalOpen(true); }}
          className="bg-zinc-900 text-white w-full sm:w-auto px-4 py-2 rounded-lg font-medium text-sm flex items-center justify-center gap-2"
        >
          <Plus size={16} />
          Додати клієнта
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(client => {
          // Calculate LTV and total orders
          const clientOrders = orders.filter(o => {
            const oc = o.contact.toLowerCase();
            return (
               oc === client.name.toLowerCase() ||
               (client.phone && oc === client.phone.toLowerCase()) ||
               (client.email && oc === client.email.toLowerCase()) ||
               (client.instagram && oc.includes(client.instagram.toLowerCase().replace('@',''))) ||
               (client.telegram && oc.includes(client.telegram.toLowerCase().replace('@','')))
            );
          });
          const totalSpent = clientOrders.reduce((sum, o) => sum + (o.price || 0), 0);

          return (
          <div key={client.id} className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm flex flex-col gap-3 group relative">
             <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1">
                <button 
                  onClick={() => { setEditingClient(client); setIsModalOpen(true); }}
                  className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1.5 rounded-lg transition-colors"
                  title="Редагувати"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => {
                     setClientToDelete(client);
                     setDeleteOrdersToo(false);
                  }}
                  className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                  title="Видалити"
                >
                  <Trash2 size={16} />
                </button>
             </div>
             <div>
                <h3 className="font-bold text-lg text-zinc-900 pr-20">{client.name}</h3>
                <div className="flex flex-wrap gap-1 mt-1">
                  {client.source && <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-700 text-xs rounded-md shadow-sm border border-amber-100">{client.source}</span>}
                  {client.tags?.map((tag, i) => {
                     const tagConfig = Object.values(ORDER_TAGS).find(t => t.label === tag) || ORDER_TAGS[tag as OrderTag];
                     return (
                       <span key={i} className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border border-black/5 shadow-sm", tagConfig?.color || "bg-zinc-100 text-zinc-700")}>
                         {tagConfig?.label || tag}
                       </span>
                     );
                  })}
                </div>
             </div>
             
             <div className="flex items-center gap-4 py-2 border-y border-zinc-100 my-1">
               <div className="flex flex-col">
                 <span className="text-xs text-zinc-500 font-medium">LTV</span>
                 <span className="text-sm font-bold text-emerald-600">{totalSpent} ₴</span>
               </div>
               <div className="flex flex-col">
                 <span className="text-xs text-zinc-500 font-medium">Замовлень</span>
                 <span className="text-sm font-bold text-zinc-700">{clientOrders.length}</span>
               </div>
             </div>

             <div className="space-y-1.5 text-sm">
                {client.phone && (
                  <div className="flex items-center gap-2 text-zinc-600">
                    <Phone size={14} className="text-zinc-400" />
                    <span>{client.phone}</span>
                  </div>
                )}
                {client.email && (
                  <div className="flex items-center gap-2 text-zinc-600">
                    <Mail size={14} className="text-zinc-400" />
                    <span>{client.email}</span>
                  </div>
                )}
                {client.instagram && (
                  <div className="flex items-center gap-2 text-zinc-600">
                    <Instagram size={14} className="text-zinc-400" />
                    <span>{client.instagram}</span>
                  </div>
                )}
                {client.telegram && (
                  <div className="flex items-center gap-2 text-zinc-600">
                    <Send size={14} className="text-zinc-400" />
                    <span>{client.telegram}</span>
                  </div>
                )}
             </div>

             {client.notes && (
               <p className="text-sm text-zinc-500 bg-zinc-50 p-2 rounded-lg mt-auto border border-zinc-100">
                 {client.notes}
               </p>
             )}
          </div>
        )})}
        {filtered.length === 0 && (
          <div className="col-span-full py-10 text-center text-zinc-500 bg-white rounded-xl border border-zinc-200">
            Клієнтів не знайдено.
          </div>
        )}
      </div>

      {isModalOpen && (
        <ClientModal 
          client={editingClient}
          onClose={() => setIsModalOpen(false)}
          onSave={async (c) => {
            if (c.id) {
              await updateClient(c as Client);
              
              // Sync tags to all related orders
              const clientOrders = orders.filter(o => 
                (c.name && (o.contact || '').toLowerCase() === c.name.toLowerCase()) ||
                (c.phone && (o.contact || '').toLowerCase() === c.phone.toLowerCase()) ||
                (c.email && (o.contact || '').toLowerCase() === c.email.toLowerCase()) ||
                (c.instagram && (o.contact || '').toLowerCase().includes(c.instagram.toLowerCase().replace('@',''))) ||
                (c.telegram && (o.contact || '').toLowerCase().includes(c.telegram.toLowerCase().replace('@','')))
              );
              
              for (const order of clientOrders) {
                if (JSON.stringify(order.tags) !== JSON.stringify(c.tags)) {
                  updateOrder({ ...order, tags: c.tags });
                }
              }
            } else {
              await addClient(c as Client);
            }
            setIsModalOpen(false);
          }}
        />
      )}

      {clientToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <h3 className="text-xl font-bold mb-2">Видалити клієнта?</h3>
            <p className="text-zinc-500 mb-4 font-medium text-sm">Цю дію неможливо скасувати.</p>
            
            <label className="flex items-center gap-2 text-sm text-left mb-6 cursor-pointer bg-red-50 p-3 rounded-lg border border-red-100/50">
              <input 
                type="checkbox" 
                checked={deleteOrdersToo} 
                onChange={(e) => setDeleteOrdersToo(e.target.checked)}
                className="rounded border-red-300 text-red-600 focus:ring-red-500 h-4 w-4 bg-white"
              />
              <span className="text-red-900 font-medium leading-tight">
                Також видалити всі замовлення цього клієнта
              </span>
            </label>

            <div className="flex gap-3 w-full">
              <button 
                onClick={() => setClientToDelete(null)}
                className="flex-1 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium rounded-lg transition-colors"
              >
                Скасувати
              </button>
              <button 
                onClick={async () => {
                  if (deleteOrdersToo) {
                    const clientOrders = orders.filter(o => 
                      (clientToDelete.name && (o.contact || '').toLowerCase() === clientToDelete.name.toLowerCase()) ||
                      (clientToDelete.phone && (o.contact || '').toLowerCase() === clientToDelete.phone.toLowerCase()) ||
                      (clientToDelete.email && (o.contact || '').toLowerCase() === clientToDelete.email.toLowerCase()) ||
                      (clientToDelete.instagram && (o.contact || '').toLowerCase().includes(clientToDelete.instagram.toLowerCase().replace('@',''))) ||
                      (clientToDelete.telegram && (o.contact || '').toLowerCase().includes(clientToDelete.telegram.toLowerCase().replace('@','')))
                    );
                    for (const o of clientOrders) {
                      await deleteOrder(o.id);
                    }
                  }
                  await deleteClient(clientToDelete.id);
                  setClientToDelete(null);
                }}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 size={16} />
                Видалити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ClientModal({ client, onClose, onSave }: { client: Client | null, onClose: () => void, onSave: (c: Partial<Client>) => void }) {
  const [formData, setFormData] = useState<Partial<Client>>(client || { name: '', phone: '', email: '', instagram: '', telegram: '', source: '', notes: '', tags: [] });

  const handleTagToggle = (tag: string) => {
    setFormData(prev => {
      const tags = prev.tags || [];
      if (tags.includes(tag)) {
        return { ...prev, tags: tags.filter(t => t !== tag) };
      }
      return { ...prev, tags: [...tags, tag] };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
         <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }}>
           <div className="p-6 space-y-4">
             <h2 className="text-xl font-bold text-zinc-900">{client ? 'Редагувати' : 'Новий клієнт'}</h2>
             
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Ім'я *</label>
               <input required type="text" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Телефон</label>
               <input type="text" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Email</label>
               <input type="email" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Instagram</label>
               <input type="text" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.instagram || ''} onChange={e => setFormData({...formData, instagram: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Telegram</label>
               <input type="text" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.telegram || ''} onChange={e => setFormData({...formData, telegram: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Джерело</label>
               <input type="text" placeholder="Наприклад: Instagram, Сайт" className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.source || ''} onChange={e => setFormData({...formData, source: e.target.value})} 
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700 flex items-center gap-1"><Tag size={14}/> Теги</label>
               <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(ORDER_TAGS).map(([key, val]) => {
                    const isSelected = formData.tags?.includes(val.label);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleTagToggle(val.label)}
                        className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${isSelected ? val.color + ' border-transparent' : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100'}`}
                      >
                        {val.label}
                      </button>
                    );
                  })}
                  {formData.tags?.filter(t => !Object.values(ORDER_TAGS).find(ot => ot.label === t)).map(tag => (
                     <button
                       key={tag}
                       type="button"
                       onClick={() => handleTagToggle(tag)}
                       className="text-xs px-2.5 py-1.5 rounded-lg border border-transparent bg-zinc-800 text-white transition-colors"
                     >
                       {tag}
                     </button>
                  ))}
                  <ControlledTagInput onAddTag={handleTagToggle} tags={formData.tags || []} />
               </div>
             </div>
             <div className="space-y-1">
               <label className="text-sm font-medium text-zinc-700">Нотатки</label>
               <textarea className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-rose-500 outline-none" 
                 value={formData.notes || ''} onChange={e => setFormData({...formData, notes: e.target.value})} 
               />
             </div>
           </div>
           
           <div className="flex bg-zinc-50 p-4 justify-end gap-3 rounded-b-2xl border-t border-zinc-200">
              <button type="button" onClick={onClose} className="px-4 py-2 font-medium text-zinc-600 hover:bg-zinc-200 rounded-xl transition-colors">Скасувати</button>
              <button type="submit" className="px-5 py-2 font-medium text-white bg-zinc-900 rounded-xl hover:bg-zinc-800 transition-colors shadow-sm">Зберегти</button>
           </div>
         </form>
      </div>
    </div>
  );
}
