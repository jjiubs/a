import { differenceInDays, startOfDay, parseISO } from 'date-fns';

export function getUrgency(endDateStr?: string) {
  if (!endDateStr) return { isUrgent: false, isOverdue: false, daysLeft: Infinity };
  
  const today = startOfDay(new Date());
  const end = startOfDay(parseISO(endDateStr));
  const daysLeft = differenceInDays(end, today);

  return {
    isUrgent: daysLeft <= 1, // Today, Tomorrow, or Overdue
    isOverdue: daysLeft < 0,
    daysLeft
  };
}
