import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { Order } from '../types';

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const { user } = useAuth();
  const userId = user?.uid;

  useEffect(() => {
    if (!userId) return;

    const q = query(collection(db, 'orders'));
    
    // We fetch all orders the user has access to. The rule restricts list to isOwner(resource.data)
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData: Order[] = [];
      snapshot.forEach((doc) => {
        ordersData.push({ id: doc.id, ...doc.data() } as Order);
      });
      setOrders(ordersData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    });

    return () => unsubscribe();
  }, [userId]);

  const addOrder = async (order: Omit<Order, 'id'>) => {
    if (!userId) return;
    
    const newId = doc(collection(db, 'orders')).id;
    const now = new Date().toISOString();
    
    const newOrder = {
      ...order,
      ownerId: userId,
      createdAt: now,
      updatedAt: now
    };
    
    // Firestore does not support undefined values
    Object.keys(newOrder).forEach(key => {
      if ((newOrder as any)[key] === undefined) {
        delete (newOrder as any)[key];
      }
    });

    try {
      await setDoc(doc(db, 'orders', newId), newOrder);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${newId}`);
    }
  };

  const updateOrder = async (updatedOrder: Order) => {
    if (!userId) return;
    
    const { id, ...dataToUpdate } = updatedOrder;
    const now = new Date().toISOString();

    Object.keys(dataToUpdate).forEach(key => {
      if ((dataToUpdate as any)[key] === undefined) {
        delete (dataToUpdate as any)[key];
      }
    });

    try {
      await setDoc(doc(db, 'orders', id), {
        ...dataToUpdate,
        updatedAt: now
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${id}`);
    }
  };

  const addOrderActivity = async (orderId: string, text: string, userEmail: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const newActivity = {
      id: crypto.randomUUID(),
      text,
      date: new Date().toISOString(),
      userEmail,
    };
    const activities = order.activities ? [newActivity, ...order.activities] : [newActivity];
    await updateOrder({ ...order, activities });
  };

  const addOrderTask = async (orderId: string, task: Omit<import('../types').OrderTask, 'id' | 'createdAt'>) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const newTask = {
      ...task,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const tasks = order.tasks ? [...order.tasks, newTask] : [newTask];
    await updateOrder({ ...order, tasks });
  };

  const toggleOrderTask = async (orderId: string, taskId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !order.tasks) return;
    const tasks = order.tasks.map(t => 
      t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t
    );
    await updateOrder({ ...order, tasks });
  };

  const deleteOrder = async (id: string) => {
    if (!userId) return;
    try {
      await deleteDoc(doc(db, 'orders', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `orders/${id}`);
    }
  };

  return { orders, addOrder, updateOrder, deleteOrder, addOrderActivity, addOrderTask, toggleOrderTask };
}
