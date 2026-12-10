"use client";

import React, { Component, createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import type { UserRole, VendorRecord } from "@/lib/candy-db";

export interface UserProfile {
  uid: string;
  name: string;
  role: UserRole;
  email: string;
}

interface FirebaseContextValue {
  user: User | null;
  profile: UserProfile | null;
  vendor: VendorRecord | null;
  isAdmin: boolean;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = "hustenisama@gmail.com";

class FirebaseErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container page">
          <div className="panel">
            <span className="eyebrow">SOMETHING WENT WRONG</span>
            <h1 style={{ fontSize: 28 }}>Unable to complete request</h1>
            <p className="notice">{this.state.message || "Unexpected application error."}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                this.setState({ hasError: false, message: "" });
                window.location.reload();
              }}
            >
              Reload page
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [vendor, setVendor] = useState<VendorRecord | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const loadUserRecords = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const displayName = (firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Shopper")
      .trim()
      .slice(0, 80);
    const email = (firebaseUser.email || "").trim().slice(0, 254);

    let role: UserRole = "CUSTOMER";
    const userPath = `users/${uid}`;
    try {
      const userSnap = await getDoc(doc(db, "users", uid));
      if (!userSnap.exists()) {
        await setDoc(doc(db, "users", uid), {
          uid,
          name: displayName,
          role: "CUSTOMER",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        role = ((userSnap.data() as { role?: UserRole }).role ?? "CUSTOMER") as UserRole;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }

    if (email) {
      const privatePath = `users/${uid}/private/info`;
      try {
        const privSnap = await getDoc(doc(db, "users", uid, "private", "info"));
        if (!privSnap.exists()) {
          await setDoc(doc(db, "users", uid, "private", "info"), {
            email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, privatePath);
      }
    }

    let adminFlag =
      Boolean(firebaseUser.emailVerified) &&
      email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    if (!adminFlag) {
      try {
        const adminSnap = await getDoc(doc(db, "admins", uid));
        adminFlag = adminSnap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `admins/${uid}`);
      }
    }
    if (adminFlag) role = "ADMIN";

    let vendorDoc: VendorRecord | null = null;
    try {
      const vSnap = await getDoc(doc(db, "vendors", uid));
      if (vSnap.exists()) {
        vendorDoc = { id: vSnap.id, ...(vSnap.data() as Omit<VendorRecord, "id">) };
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `vendors/${uid}`);
    }

    setProfile({ uid, name: displayName, role, email });
    setVendor(vendorDoc);
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadUserRecords(firebaseUser);
        } catch (err) {
          console.error(err);
        }
      } else {
        setProfile(null);
        setVendor(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserRecords(auth.currentUser);
    }
  }, [loadUserRecords]);

  return (
    <FirebaseErrorBoundary>
      <FirebaseContext.Provider
        value={{
          user,
          profile,
          vendor,
          isAdmin,
          authReady,
          signInWithGoogle,
          signOutUser,
          refreshProfile,
        }}
      >
        {children}
      </FirebaseContext.Provider>
    </FirebaseErrorBoundary>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error("useFirebase must be used inside FirebaseProvider");
  return ctx;
}
