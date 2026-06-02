import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { TeamMember } from '../types';

export function useTeam() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const { user } = useAuth();
  const isAdmin = user?.email === 'ulickadmitricok@gmail.com';

  useEffect(() => {
    if (!user || (!isAdmin && members.length > 0)) return; 

    const q = query(collection(db, 'team'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const membersData: TeamMember[] = [];
      snapshot.forEach((doc) => {
        membersData.push({ ...doc.data() } as TeamMember);
      });
      setMembers(membersData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'team');
    });

    return () => unsubscribe();
  }, [user, isAdmin]);

  const addMember = async (email: string) => {
    if (!isAdmin || !user?.email) return;
    const normalizedEmail = email.toLowerCase().trim();
    const newMember: TeamMember = {
      email: normalizedEmail,
      addedAt: new Date().toISOString(),
      addedBy: user.email,
      permissions: {
        canAddOrders: true,
        canEditOrders: true,
        canDeleteOrders: true,
      }
    };

    try {
      await setDoc(doc(db, 'team', normalizedEmail), newMember);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `team/${normalizedEmail}`);
    }
  };

  const removeMember = async (email: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'team', email));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `team/${email}`);
    }
  };

  const updateMemberPermissions = async (email: string, permissions: TeamMember['permissions']) => {
    if (!isAdmin) return;
    const normalizedEmail = email.toLowerCase().trim();
    try {
      await setDoc(doc(db, 'team', normalizedEmail), { permissions }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `team/${normalizedEmail}`);
    }
  };

  return { members, addMember, removeMember, updateMemberPermissions, isAdmin };
}
