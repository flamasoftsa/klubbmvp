"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { KlubbUser } from "@/types";

interface AuthContextValue {
  user: User | null;
  klubbUser: KlubbUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  canValidate: boolean;
  /** Firestore uid of the organizer this validator is assigned to (null for admins) */
  assignedOrgId: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [klubbUser, setKlubbUser] = useState<KlubbUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchKlubbUser = useCallback(async (uid: string) => {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) setKlubbUser({ uid: snap.id, ...snap.data() } as KlubbUser);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) await fetchKlubbUser(u.uid);
      else setKlubbUser(null);
      setLoading(false);
    });
    return unsub;
  }, [fetchKlubbUser]);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
    setKlubbUser(null);
  };

  const canValidate = klubbUser?.role === "validator" || klubbUser?.role === "admin";
  const assignedOrgId = (klubbUser as (KlubbUser & { organizerId?: string }) | null)?.organizerId ?? null;

  return (
    <AuthContext.Provider value={{ user, klubbUser, loading, login, logout, canValidate, assignedOrgId }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
