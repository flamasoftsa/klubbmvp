"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { KlubbUser } from "@/types";

interface AuthContextValue {
  user: User | null;
  klubbUser: KlubbUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [klubbUser, setKlubbUser] = useState<KlubbUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchKlubbUser = useCallback(async (uid: string) => {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      setKlubbUser({ uid: snap.id, ...snap.data() } as KlubbUser);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchKlubbUser(firebaseUser.uid);
      } else {
        setKlubbUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [fetchKlubbUser]);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });

    // Create Firestore user doc
    const userRef = doc(db, "users", cred.user.uid);
    const userData: Omit<KlubbUser, "uid"> = {
      email,
      displayName,
      role: "user",
      wishlist: [],
      createdAt: serverTimestamp() as ReturnType<typeof serverTimestamp> as KlubbUser["createdAt"],
    };
    await setDoc(userRef, userData);
    setKlubbUser({ uid: cred.user.uid, ...userData });
  };

  const logout = async () => {
    await signOut(auth);
    setKlubbUser(null);
  };

  const isAdmin = klubbUser?.role === "admin";

  return (
    <AuthContext.Provider
      value={{ user, klubbUser, loading, login, register, logout, isAdmin }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
