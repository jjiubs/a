import React, { useState, useEffect } from 'react';
import { X, Tag, BellRing, Trash2, CheckCircle } from 'lucide-react';
import { Order, TRAFFIC_SOURCES, ORDER_TAGS, OrderTag, Client } from '../types';
import { cn } from '../utils/cn';

type OrderFormData = Omit<Order, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

interface OrderModalProps {
  onClose: () => void;
  onSave: (order: Order | Omit<Order, 'id'>) => void;
  initialData?: Order | null;
  clients?: Client[];
}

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

export function OrderModal({ onClose, onSave, initialData, clients = [] }: OrderModalProps) {
  const [formData, setFormData] = useState<OrderFormData>({
    productName: '',
    contact: '',
    orderDate: new Date().toISOString().split('T')[0],
    endDate: '',
    notes: '',
    source: '',
    tags: [],
    tasks: []
  });
  const [isSubscription, setIsSubscription] = useState(true);
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        productName: initialData.productName,
        contact: initialData.contact,
        orderDate: initialData.orderDate,
        endDate: initialData.endDate || '',
        notes: initialData.notes,
        price: initialData.price || 0,
        status: initialData.status || 'new_lead',
        isCompleted: initialData.isCompleted,
        source: initialData.source || '',
        tags: initialData.tags || [],
        tasks: initialData.tasks || []
      });
      setIsSubscription(!!initialData.endDate);
    } else {
      setFormData({
        productName: '',
        contact: '',
        orderDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: '',
        price: 0,
        status: 'new_lead',
        isCompleted: false,
        source: '',
        tags: [],
        tasks: []
      });
      setIsSubscription(true);
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalData = { ...formData };
    const mergedData = { ...initialData, ...finalData };
    if (!isSubscription) {
      delete mergedData.endDate;
    }

    if (initialData) {
      onSave(mergedData as Order);
    } else {
      onSave(mergedData as any);
    }
    onClose();
  };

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-zinc-100">
          <h2 className="text-xl font-semibold text-zinc-800">
            {initialData ? 'Редагувати замовлення' : 'Нове замовлення'}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto flex-1 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-sm font-medium text-zinc-700">Товар / Підписка</label>
              <input 
                required
                type="text" 
                placeholder="Наприклад: Premium підписка 1 міс."
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow"
                value={formData.productName}
                onChange={e => setFormData({ ...formData, productName: e.target.value })}
              />
            </div>

            <div className="space-y-1 relative">
              <label className="text-sm font-medium text-zinc-700">Клієнт (Telegram/Телефон/Ім'я)</label>
              <input 
                required
                type="text" 
                placeholder="@username або +38..."
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow"
                value={formData.contact}
                onFocus={() => setShowClientSuggestions(true)}
                onChange={e => {
                   setFormData({ ...formData, contact: e.target.value });
                   setShowClientSuggestions(true);
                }}
              />
              {showClientSuggestions && clients.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  <div className="p-2 border-b border-zinc-100 flex justify-between items-center text-xs text-zinc-500 bg-zinc-50">
                    <span>Збережені клієнти</span>
                    <button type="button" onClick={() => setShowClientSuggestions(false)}><X size={14}/></button>
                  </div>
                  {clients.filter(c => c.name.toLowerCase().includes(formData.contact.toLowerCase()) || c.phone?.includes(formData.contact) || c.instagram?.toLowerCase().includes(formData.contact.toLowerCase()) || c.telegram?.toLowerCase().includes(formData.contact.toLowerCase())).map(c => (
                    <div 
                      key={c.id} 
                      className="p-2 hover:bg-zinc-100 cursor-pointer text-sm flex flex-col"
                      onClick={() => {
                        setFormData({ 
                           ...formData, 
                           contact: c.name,
                           source: c.source || formData.source,
                           tags: c.tags as any || formData.tags 
                        });
                        setShowClientSuggestions(false);
                      }}
                    >
                      <span className="font-semibold text-zinc-800">{c.name}</span>
                      <span className="text-xs text-zinc-500 flex gap-2">
                        {c.phone && <span>{c.phone}</span>}
                        {c.instagram && <span>{c.instagram}</span>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-700">Вартість (₴)</label>
              <input 
                type="number"
                min="0"
                placeholder="500"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow"
                value={formData.price || ''}
                onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-700">Джерело</label>
              <select
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 transition-shadow"
                value={formData.source || ''}
                onChange={e => setFormData({ ...formData, source: e.target.value })}
              >
                <option value="">Оберіть джерело</option>
                {Object.entries(TRAFFIC_SOURCES).map(([key, label]) => (
                  <option key={key} value={label}>{label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-zinc-700">Дата замовлення</label>
              <input 
                required
                type="date" 
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 transition-shadow"
                value={formData.orderDate}
                onChange={e => setFormData({ ...formData, orderDate: e.target.value })}
              />
            </div>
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

          <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 mt-2">
            <input 
              type="checkbox" 
              id="isSubscription"
              className="w-4 h-4 text-zinc-900 rounded border-zinc-300 focus:ring-zinc-900 focus:ring-2"
              checked={isSubscription}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsSubscription(checked);
                if (checked && !formData.endDate) {
                   setFormData({ ...formData, endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] });
                }
              }}
            />
            <label htmlFor="isSubscription" className="text-sm font-medium text-zinc-700 cursor-pointer select-none">
              Це підписка (має дату завершення)
            </label>
          </div>

          {isSubscription && (
            <div className="space-y-1 animate-in fade-in slide-in-from-top-1 duration-200">
              <label className="text-sm font-medium text-zinc-700">Дата завершення</label>
              <input 
                required={isSubscription}
                type="date" 
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow"
                value={formData.endDate || ''}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-sm font-medium text-zinc-700">Примітки</label>
            <textarea 
              rows={3}
              placeholder="Додаткова інформація щодо замовлення..."
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 transition-shadow resize-none"
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-zinc-700 bg-zinc-100 hover:bg-zinc-200 font-medium rounded-lg transition-colors"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-white bg-zinc-900 hover:bg-zinc-800 font-medium rounded-lg transition-colors shadow-md"
            >
              Зберегти
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
