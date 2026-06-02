import React, { useState, useMemo } from 'react';
import { Order } from '../types';
import { format, parseISO } from 'date-fns';
import { Search } from 'lucide-react';

export function ActivityHistory({ orders }: { orders: Order[] }) {
  const [search, setSearch] = useState('');

  const allActivities = useMemo(() => {
    const list: (import('../types').OrderActivity & { orderId: string, contact: string, productName: string })[] = [];
    orders.forEach(o => {
      if (o.activities) {
        o.activities.forEach(a => {
          list.push({ ...a, orderId: o.id, contact: o.contact, productName: o.productName });
        });
      }
    });
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [orders]);

  const filtered = allActivities.filter(a => 
    a.text.toLowerCase().includes(search.toLowerCase()) ||
    a.userEmail.toLowerCase().includes(search.toLowerCase()) ||
    a.contact.toLowerCase().includes(search.toLowerCase()) ||
    a.productName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-2">
         <Search size={18} className="text-zinc-400" />
         <input 
           type="text"
           value={search}
           onChange={(e) => setSearch(e.target.value)}
           placeholder="Пошук за клієнтом, учасником, або дією..."
           className="w-full bg-transparent outline-none text-sm"
         />
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        {filtered.length > 0 ? (
          <div className="divide-y divide-zinc-100">
            {filtered.map(act => (
              <div key={act.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-zinc-900">{act.text}</span>
                  <div className="flex items-center gap-2 mt-1 text-xs text-zinc-500">
                    <span className="font-semibold">{act.contact}</span>
                    <span>•</span>
                    <span className="truncate max-w-[200px]">{act.productName}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-500 shrink-0">
                  <div className="flex items-center gap-1.5 bg-zinc-100 px-2 py-1 rounded-md">
                     <span className="font-medium text-zinc-700">{act.userEmail.split('@')[0]}</span>
                  </div>
                  <span>{format(parseISO(act.date), 'dd.MM.yyyy HH:mm')}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-zinc-500">
             Дій не знайдено.
          </div>
        )}
      </div>
    </div>
  );
}
