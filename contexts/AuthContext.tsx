"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
    User,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    Auth
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Loader2 } from "lucide-react";

interface UserProfile {
    studentId: string;
    hostelBlock: string;
    roomNumber: string;
}

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    signInWithGoogle: () => Promise<void>;
    loginWithEmail: (email: string, pass: string) => Promise<void>;
    logout: () => Promise<void>;
    updateProfile: (data: UserProfile) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

// Helper for Mock Mode
const MOCK_USER = {
    uid: "mock-student-001",
    email: "student@dsu.edu.in",
    displayName: "Jane Doe"
} as User;

const MOCK_PROFILE = {
    studentId: "1DS22CS001",
    hostelBlock: "Block A",
    roomNumber: "101"
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!auth) {
            // Mock Mode if keys missing
            console.warn("Auth not initialized. Using Mock User.");
            setUser(MOCK_USER);
            setProfile(MOCK_PROFILE);
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setLoading(true);
            if (currentUser) {
                // Domain Restriction
                const allowedDomains = ["@dsu.edu", "@dsu.edu.in"];
                // Robust extraction: check direct email, then providerData email
                const rawEmail = currentUser.email || currentUser.providerData[0]?.email || "";
                const email = rawEmail.toLowerCase();

                console.log("User Email Check:", email, currentUser);

                if (!allowedDomains.some(domain => email.endsWith(domain))) {
                    if (auth) await signOut(auth);

                    const debugInfo = JSON.stringify({
                        uid: currentUser.uid,
                        email: currentUser.email,
                        name: currentUser.displayName,
                        providerData: currentUser.providerData
                    }, null, 2);

                    alert(`Access Restricted: Only @dsu.edu or @dsu.edu.in emails are allowed.\n\nERROR DEBUG:\n${debugInfo}`);
                    setUser(null);
                    setProfile(null);
                    setLoading(false);
                    return;
                }

                setUser(currentUser);
                // Fetch Profile
                if (db) {
                    try {
                        const docRef = doc(db, "users", currentUser.uid);
                        const docSnap = await getDoc(docRef);
                        if (docSnap.exists()) {
                            setProfile(docSnap.data() as UserProfile);
                        } else {
                            setProfile(null); // Needs onboarding
                        }
                    } catch (err) {
                        console.error("Firestore Profile Fetch Failed (Offline?):", err);
                        // Don't crash, just let them be 'logged in' without profile (triggers onboarding or dashboard with limited data)
                        setProfile(null);
                    }
                }
            } else {
                setUser(null);
                setProfile(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const signInWithGoogle = async () => {
        if (!auth) {
            alert("Firebase not configured. Using Mock Login.");
            setUser(MOCK_USER);
            setProfile(MOCK_PROFILE);
            return;
        }
        console.log("Initializing Google Sign In...");
        const provider = new GoogleAuthProvider();
        provider.addScope('profile');
        provider.addScope('email');
        provider.setCustomParameters({ prompt: "select_account" });
        try {
            await signInWithPopup(auth, provider);
        } catch (error: any) {
            console.error("Login failed:", error);
            alert(`Login Failed: ${error.message}`);
        }
    };

    const loginWithEmail = async (email: string, pass: string) => {
        if (!auth) {
            alert("Firebase not configured.");
            return;
        }
        try {
            await signInWithEmailAndPassword(auth, email, pass);
        } catch (error: any) {
            console.error("Email Login failed:", error);
            alert(`Login Failed: ${error.message}`);
            throw error;
        }
    };

    const logout = async () => {
        if (!auth) {
            setUser(null);
            setProfile(null);
            return;
        }
        await signOut(auth);
    };

    const updateProfile = async (data: UserProfile) => {
        setProfile(data); // Optimistic update
        if (auth?.currentUser && db) {
            await setDoc(doc(db, "users", auth.currentUser.uid), data);
        }
    };

    return (
        <AuthContext.Provider value={{ user, profile, loading, signInWithGoogle, loginWithEmail, logout, updateProfile }}>
            {loading ? (
                <div className="min-h-screen flex items-center justify-center bg-slate-50">
                    <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
