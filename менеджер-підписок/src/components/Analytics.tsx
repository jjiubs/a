import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Order } from '../types';
import { format, parseISO, subDays, isAfter, startOfDay } from 'date-fns';
import { uk } from 'date-fns/locale';

interface AnalyticsProps {
  orders: Order[];
}

const COLORS = ['#18181b', '#10b981', '#f43f5e', '#3b82f6', '#f59e0b'];

export function Analytics({ orders }: AnalyticsProps) {
  // Chart 1: Orders by Date (last 30 days)
  const ordersByDate = useMemo(() => {
    const thirtyDaysAgo = subDays(startOfDay(new Date()), 30);
    const recentOrders = orders.filter(o => {
      try {
        return isAfter(parseISO(o.orderDate), thirtyDaysAgo);
      } catch (e) {
        return false;
      }
    });

    const counts: Record<string, number> = {};
    recentOrders.forEach(o => {
      if (!counts[o.orderDate]) {
        counts[o.orderDate] = 0;
      }
      counts[o.orderDate]++;
    });

    return Object.entries(counts)
      .map(([date, count]) => ({
        date: format(parseISO(date), 'dd MMM', { locale: uk }),
        count,
        rawDate: date
      }))
      .sort((a, b) => a.rawDate.localeCompare(b.rawDate));
  }, [orders]);

  // Chart 2: Products Distribution
  const productsDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(o => {
      const name = o.productName.trim();
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // Top 5
  }, [orders]);

  // Chart 3: Active vs Completed
  const statusDistribution = useMemo(() => {
    let active = 0;
    let completed = 0;
    orders.forEach(o => {
      if (o.isCompleted) completed++;
      else active++;
    });
    return [
      { name: 'Активні', value: active },
      { name: 'Виконані', value: completed }
    ];
  }, [orders]);

  const totalRevenue = useMemo(() => {
    return orders
      .filter(o => o.status === 'paid' || o.status === 'active_subscription')
      .reduce((sum, o) => sum + (o.price || 0), 0);
  }, [orders]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Total stats card */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm col-span-1 md:col-span-2 flex flex-col md:flex-row gap-6 justify-between items-center">
          <div className="text-center md:text-left flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-1">Всього замовлень</h3>
              <p className="text-4xl font-bold text-zinc-900">{orders.length}</p>
            </div>
            {totalRevenue > 0 && (
              <div>
                <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-1">Загальний дохід</h3>
                <p className="text-3xl font-bold text-emerald-600">{totalRevenue.toLocaleString('uk-UA')} ₴</p>
              </div>
            )}
          </div>
          <div className="flex gap-4">
            <div className="bg-emerald-50 px-4 py-3 rounded-xl border border-emerald-100 flex flex-col items-center min-w-[120px]">
               <span className="text-emerald-600 font-bold text-2xl">{statusDistribution[1]?.value || 0}</span>
               <span className="text-emerald-700 text-xs font-medium uppercase tracking-wider mt-1">Виконано</span>
            </div>
            <div className="bg-blue-50 px-4 py-3 rounded-xl border border-blue-100 flex flex-col items-center min-w-[120px]">
               <span className="text-blue-600 font-bold text-2xl">{statusDistribution[0]?.value || 0}</span>
               <span className="text-blue-700 text-xs font-medium uppercase tracking-wider mt-1">Активні</span>
            </div>
          </div>
        </div>

        {/* Orders over time chart */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm col-span-1 md:col-span-2">
          <h3 className="text-lg font-bold text-zinc-900 mb-6">Динаміка замовлень (останні 30 днів)</h3>
          <div className="h-[300px] w-full">
            {ordersByDate.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minHeight={300}>
                <BarChart data={ordersByDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#71717a' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#71717a' }} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: '#f4f4f5' }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4e7', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="count" name="Кількість" fill="#18181b" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-400">Немає даних за цей період</div>
            )}
          </div>
        </div>

        {/* Status pie chart */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold text-zinc-900 mb-6">Статус замовлень</h3>
          <div className="h-[250px] w-full">
             <ResponsiveContainer width="100%" height="100%" minHeight={250}>
               <PieChart>
                 <Pie
                   data={statusDistribution}
                   cx="50%"
                   cy="50%"
                   innerRadius={60}
                   outerRadius={90}
                   paddingAngle={5}
                   dataKey="value"
                 >
                   <Cell fill="#3b82f6" /> {/* Active */}
                   <Cell fill="#10b981" /> {/* Completed */}
                 </Pie>
                 <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4e7' }} />
                 <Legend verticalAlign="bottom" height={36} iconType="circle" />
               </PieChart>
             </ResponsiveContainer>
          </div>
        </div>

        {/* Top products chart */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold text-zinc-900 mb-6">Популярні товари (Топ 5)</h3>
          <div className="h-[250px] w-full">
            {productsDistribution.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%" minHeight={250}>
                 <PieChart>
                   <Pie
                     data={productsDistribution}
                     cx="50%"
                     cy="50%"
                     outerRadius={90}
                     dataKey="value"
                   >
                     {productsDistribution.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4e7' }} />
                   <Legend verticalAlign="bottom" height={36} iconType="circle" />
                 </PieChart>
               </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-400">Немає даних</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
