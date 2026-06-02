import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, setDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { Client } from '../types';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'clients'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clientsData: Client[] = [];
      snapshot.forEach((doc) => {
        clientsData.push({ id: doc.id, ...doc.data() } as Client);
      });
      setClients(clientsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'clients');
    });

    return () => unsubscribe();
  }, [user]);

  const addClient = async (client: Client) => {
    if (!user?.uid) return;
    try {
      const newRef = doc(collection(db, 'clients'));
      const newClient = {
        ...client,
        id: newRef.id,
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(newRef, newClient);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'clients');
    }
  };

  const updateClient = async (client: Client) => {
    try {
      const updatedClient = {
        ...client,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'clients', client.id), updatedClient, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `clients/${client.id}`);
    }
  };

  const deleteClient = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'clients', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clients/${id}`);
    }
  };

  return { clients, addClient, updateClient, deleteClient };
}
