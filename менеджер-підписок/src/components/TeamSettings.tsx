import React, { useState } from 'react';
import { useTeam } from '../hooks/useTeam';
import { Users, UserPlus, UserMinus, ShieldAlert, Check } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { TeamMember } from '../types';

const MemberRow: React.FC<{ 
  member: TeamMember, 
  onRemove: (email: string) => Promise<void>,
  onUpdatePermissions: (email: string, permissions: TeamMember['permissions']) => Promise<void>
}> = ({ member, onRemove, onUpdatePermissions }) => {
  const perms = member.permissions || { canAddOrders: true, canEditOrders: true, canDeleteOrders: true };

  const togglePermission = (key: keyof typeof perms) => {
    onUpdatePermissions(member.email, { ...perms, [key]: !perms[key] });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white border border-zinc-200 shadow-sm rounded-xl transition-all hover:border-blue-200 gap-4">
      <div className="flex items-center gap-3 w-full pr-4 min-w-0">
        <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-bold shrink-0 uppercase">
          {member.email[0]}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-zinc-900 truncate">{member.email}</p>
          <p className="text-xs text-zinc-500 truncate">Додано: {format(parseISO(member.addedAt), 'dd.MM.yyyy')}</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 sm:gap-4 shrink-0 sm:ml-auto">
        <div className="flex items-center gap-2 border border-zinc-200 rounded-lg p-1 bg-zinc-50 sm:mr-2">
          <button 
            type="button" 
            title="Додавання"
            onClick={() => togglePermission('canAddOrders')}
            className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${perms.canAddOrders ? 'bg-zinc-900 text-white shadow-sm' : 'text-zinc-500 hover:bg-zinc-200'}`}
          >
            Дод.
          </button>
          <button 
            type="button" 
            title="Редагування"
            onClick={() => togglePermission('canEditOrders')}
            className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${perms.canEditOrders ? 'bg-zinc-900 text-white shadow-sm' : 'text-zinc-500 hover:bg-zinc-200'}`}
          >
            Ред.
          </button>
          <button 
            type="button" 
            title="Видалення"
            onClick={() => togglePermission('canDeleteOrders')}
            className={`text-xs px-2 py-1 rounded-md font-medium transition-colors ${perms.canDeleteOrders ? 'bg-zinc-900 text-white shadow-sm' : 'text-zinc-500 hover:bg-zinc-200'}`}
          >
            Вид.
          </button>
        </div>

        <button 
          onClick={() => {
            if(window.confirm(`Видалити доступ для ${member.email}?`)) onRemove(member.email);
          }}
          className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
          title="Видалити учасника"
        >
          <UserMinus size={18} />
        </button>
      </div>
    </div>
  );
}

export function TeamSettings() {
  const { members, addMember, removeMember, updateMemberPermissions, isAdmin } = useTeam();
  const [newEmail, setNewEmail] = useState('');

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500 bg-white border border-zinc-200 rounded-2xl shadow-sm">
        <ShieldAlert size={48} className="text-zinc-300 mb-4" />
        <p className="text-lg font-medium text-zinc-700">Доступ заборонено</p>
        <p className="text-sm mt-1">Тільки головний адміністратор може керувати командою.</p>
      </div>
    );
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newEmail.trim()) {
      addMember(newEmail);
      setNewEmail('');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Users size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900">Команда</h3>
            <p className="text-sm text-zinc-500">Додавайте та видаляйте доступ для інших користувачів.</p>
          </div>
        </div>

        <form onSubmit={handleAdd} className="flex gap-3 mb-8 flex-wrap sm:flex-nowrap">
          <input 
            type="email" 
            required
            placeholder="Введіть email (наприклад: john@gmail.com)"
            className="flex-1 min-w-[200px] px-4 py-2 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-shadow shadow-sm"
            value={newEmail}
            onChange={e => setNewEmail(e.target.value)}
          />
          <button 
            type="submit"
            className="bg-zinc-900 w-full sm:w-auto justify-center hover:bg-zinc-800 text-white px-5 py-2 rounded-xl font-medium transition-colors shadow-sm flex items-center gap-2 whitespace-nowrap"
          >
            <UserPlus size={18} />
            Додати
          </button>
        </form>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-zinc-900 tracking-wide uppercase">Активні учасники</h4>
          
          <div className="flex items-center justify-between p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold shrink-0">
                A
              </div>
              <div className="truncate">
                <p className="font-semibold text-zinc-900 truncate">ulickadmitricok@gmail.com</p>
                <p className="text-xs text-zinc-500 font-medium">Головний адміністратор</p>
              </div>
            </div>
          </div>

          {members.length === 0 ? (
             <p className="text-sm text-zinc-500 py-4 text-center border border-dashed border-zinc-200 rounded-xl mt-4">Більше нікого немає. Додайте учасників вище.</p>
          ) : (
            members.map(member => (
              <MemberRow 
                key={member.email} 
                member={member} 
                onRemove={removeMember} 
                onUpdatePermissions={updateMemberPermissions} 
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
