import React from 'react';
import { Calendar, User, Clock, Edit2, Trash2, CheckCircle, Package, DollarSign, BellRing, ExternalLink, Instagram, Phone } from 'lucide-react';
import { Order, OrderStatus, STATUS_LABELS, ORDER_TAGS, OrderTag, Client } from '../types';
import { cn } from '../utils/cn';
import { getUrgency } from '../utils/date';
import { format, parseISO } from 'date-fns';
import { useAuth } from './AuthProvider';

interface OrderCardProps {
  order: Order;
  client?: Client;
  onEdit: (order: Order) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (order: Order) => void;
  onChangeStatus?: (order: Order, status: OrderStatus) => void;
  onAddTask?: (orderId: string, text: string, dueDate: string) => void;
  onToggleTask?: (orderId: string, taskId: string) => void;
  onViewClient?: (contact: string) => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({ order, client, onEdit, onDelete, onToggleStatus, onChangeStatus, onAddTask, onToggleTask, onViewClient }) => {
  const { isSuperAdmin, permissions } = useAuth();
  const { isUrgent, isOverdue, daysLeft } = getUrgency(order.endDate);
  const isCompleted = order.isCompleted;
  
  const [newTaskText, setNewTaskText] = React.useState('');
  const [newTaskDate, setNewTaskDate] = React.useState(new Date().toISOString().split('T')[0]);
  const [isAddingTask, setIsAddingTask] = React.useState(false);

  const canEdit = isSuperAdmin || permissions.canEditOrders;
  const canDelete = isSuperAdmin || permissions.canDeleteOrders;

  const formattedOrderDate = format(parseISO(order.orderDate), 'dd.MM.yyyy');
  const formattedEndDate = order.endDate ? format(parseISO(order.endDate), 'dd.MM.yyyy') : null;

  let statusText = '';
  if (order.endDate) {
    statusText = `${daysLeft} днів залишилось`;
    if (daysLeft === 0) statusText = 'Завершується сьогодні!';
    if (daysLeft === 1) statusText = 'Завершується завтра';
    if (isOverdue) statusText = `Прострочено на ${Math.abs(daysLeft)} днів!`;
  }

  return (
    <div 
      className={cn(
        "relative p-5 rounded-2xl border transition-all duration-200 group flex flex-col md:flex-row gap-4 justify-between items-start md:items-center",
        isCompleted 
          ? "bg-zinc-50 border-zinc-200 opacity-70 hover:opacity-100" 
          : isUrgent 
            ? "bg-red-50 border-red-200 shadow-sm shadow-red-100/50 hover:shadow-md hover:shadow-red-200/50" 
            : "bg-white border-zinc-200 shadow-sm hover:shadow-md"
      )}
    >
      {/* Decorative Urgent Glow */}
      {isUrgent && !isCompleted && (
        <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500 rounded-l-2xl animate-pulse" />
      )}

      <div className="flex-1 space-y-3 min-w-0 flex items-start gap-4 flex-row w-full">
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mt-1 mb-2">
             <h3 className={cn(
                "text-lg font-bold truncate pr-2",
                isCompleted ? "text-zinc-500 line-through" : isUrgent ? "text-red-900" : "text-zinc-900"
             )}>
               {order.productName}
             </h3>
             {order.price !== undefined && order.price > 0 && (
               <div className="flex items-center gap-1 font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md mt-1 sm:mt-0 self-start">
                 {order.price} ₴
               </div>
             )}
          </div>
          <div className="flex flex-wrap items-center text-sm font-medium gap-2 text-zinc-600 mt-0.5 max-w-full relative group/profile">
            <div className="flex items-center gap-1 truncate w-full sm:w-auto">
              <User size={14} className={isUrgent && !isCompleted ? "text-red-400" : "text-zinc-400"} />
              <span className={cn("truncate font-bold text-zinc-700 max-w-[150px] sm:max-w-[200px]", isUrgent && !isCompleted && "text-red-700")}>{order.contact}</span>
              {onViewClient && (
                <button 
                   onClick={(e) => { e.stopPropagation(); onViewClient(order.contact); }}
                   className="opacity-0 group-hover/profile:opacity-100 items-center justify-center bg-blue-50 text-blue-600 rounded p-1 hover:bg-blue-100 transition-opacity ml-1"
                   title="Профіль клієнта"
                >
                  <ExternalLink size={12} />
                </button>
              )}
            </div>

            {(order.tags?.length || order.source) ? (
              <div className="flex flex-wrap gap-1.5 items-center mt-1 sm:mt-0">
                {order.source && (
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-zinc-800 text-white rounded-full">
                    {order.source}
                  </span>
                )}
                {order.tags?.map((tag, i) => {
                   const tagConfig = Object.values(ORDER_TAGS).find(t => t.label === tag) || ORDER_TAGS[tag as OrderTag];
                   return (
                     <span key={i} className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border border-black/5 shadow-sm", tagConfig?.color || "bg-zinc-100 text-zinc-700")}>
                       {tagConfig?.label || tag}
                     </span>
                   );
                })}
              </div>
            ) : null}
            
            {client && (client.instagram || client.phone) && (
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-zinc-500 w-full">
                 {client.instagram && (
                   <span className="flex items-center gap-1 font-medium"><Instagram size={12} className="text-pink-600"/> {client.instagram}</span>
                 )}
                 {client.phone && (
                   <span className="flex items-center gap-1 font-medium"><Phone size={12} className="text-emerald-600"/> {client.phone}</span>
                 )}
              </div>
            )}
          </div>

          {order.tasks && order.tasks.length > 0 && (
            <div className="mt-3 bg-red-50/50 border border-red-100 rounded-xl p-3 w-full shadow-sm">
              <h4 className="text-[11px] font-bold text-red-800 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><BellRing size={13} className="text-red-600" /> Нагадування</span>
              </h4>

              <div className="space-y-1.5 mt-2">
                {order.tasks.map(task => {
                  const isTaskUrgent = !task.isCompleted && task.dueDate <= new Date().toISOString().split('T')[0];
                  return (
                    <div key={task.id} className={cn("flex items-start gap-2 group/task p-1.5 rounded-lg border transition-colors", isTaskUrgent ? "bg-red-50/80 border-red-200" : "bg-white/60 border-transparent hover:border-red-200/50")}>
                       <button 
                         onClick={(e) => { e.stopPropagation(); canEdit && onToggleTask?.(order.id, task.id); }}
                         disabled={!canEdit}
                         className={cn("mt-0.5 shrink-0 w-4 h-4 rounded border flex items-center justify-center transition-colors shadow-sm", task.isCompleted ? "bg-emerald-500 border-emerald-500" : isTaskUrgent ? "border-red-400 bg-white" : "border-red-200 bg-white", canEdit ? "cursor-pointer hover:border-emerald-500" : "cursor-not-allowed")}
                       >
                         {task.isCompleted && <CheckCircle size={12} className="text-white" />}
                       </button>
                       <div className="flex flex-col flex-1 min-w-0">
                         <span className={cn("text-xs font-medium truncate", task.isCompleted ? "text-zinc-400 line-through" : isTaskUrgent ? "text-red-900 font-bold" : "text-red-900")}>{task.text}</span>
                         <span className={cn("text-[10px] font-medium", isTaskUrgent ? "text-red-600" : "text-red-600/70")}>{format(parseISO(task.dueDate), 'dd.MM.yyyy')}</span>
                       </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4" onClick={(e) => e.stopPropagation()}>
             <select 
               value={order.status || 'new_lead'}
               onChange={(e) => canEdit && onChangeStatus?.(order, e.target.value as OrderStatus)}
               disabled={!canEdit}
               className={cn(
                 "text-xs font-bold px-3 py-1.5 rounded-full border border-transparent cursor-pointer transition-colors shadow-sm text-center appearance-none text-white",
                 !canEdit && "opacity-80 cursor-not-allowed",
                 order.status === 'new_lead' ? "bg-blue-500 hover:bg-blue-600 focus:ring-2 focus:ring-blue-300" :
                 order.status === 'in_progress' ? "bg-amber-500 hover:bg-amber-600 focus:ring-2 focus:ring-amber-300" :
                 order.status === 'waiting_payment' ? "bg-orange-500 hover:bg-orange-600 focus:ring-2 focus:ring-orange-300" :
                 order.status === 'active_subscription' ? "bg-emerald-500 hover:bg-emerald-600 focus:ring-2 focus:ring-emerald-300" :
                 order.status === 'paid' ? "bg-purple-600 hover:bg-purple-700 focus:ring-2 focus:ring-purple-300" :
                 "bg-zinc-500 text-white"
               )}
             >
               {Object.entries(STATUS_LABELS).map(([key, label]) => (
                 <option key={key} value={key} className="bg-white text-zinc-900 font-medium">{label}</option>
               ))}
             </select>
          </div>

          {order.notes && (
            <p className="text-sm text-zinc-500 line-clamp-2 md:pl-0 mt-3 border-t border-zinc-100 pt-3">
              {order.notes}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 md:gap-1.5 shrink-0 pl-11 md:pl-0 border-t md:border-none pt-3 md:pt-0 border-zinc-100">
        <div className="flex flex-col items-start md:items-end w-full">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-zinc-100/80 px-2.5 py-1 rounded-md mb-1.5">
              <Calendar size={13} />
              <span>Замовлено: {formattedOrderDate}</span>
            </div>
            
            {order.endDate ? (
              <>
                <div className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm transition-colors",
                  isCompleted 
                    ? "bg-zinc-200 text-zinc-600"
                    : isUrgent 
                      ? "bg-red-500 text-white animate-pulse" 
                      : "bg-zinc-900 text-zinc-50"
                )}>
                  <Clock size={16} />
                  <span>До {formattedEndDate}</span>
                </div>
                
                <p className={cn(
                  "text-xs font-semibold mt-2",
                  isCompleted ? "text-zinc-400" : isUrgent ? "text-red-600" : "text-zinc-500"
                )}>
                  {statusText}
                </p>
              </>
            ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-zinc-100 text-zinc-600">
                  <Package size={16} />
                  <span>Товар</span>
                </div>
            )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="absolute top-4 right-4 flex opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-md">
        {canEdit && (
          <button 
            onClick={() => onEdit(order)}
            className="p-1.5 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            title="Редагувати"
          >
            <Edit2 size={16} />
          </button>
        )}
        {canDelete && (
          <button 
            onClick={() => onDelete(order.id)}
            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors ml-1"
            title="Видалити"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {canEdit && isUrgent && !isCompleted && (
          <div className="md:hidden absolute top-4 right-4 flex opacity-100">
               <button 
                onClick={() => onEdit(order)}
                className="p-1.5 text-zinc-400 hover:text-blue-600 bg-white/50 rounded-md transition-colors shadow-sm"
              >
                <Edit2 size={16} />
              </button>
          </div>
      )}
    </div>
  );
}
