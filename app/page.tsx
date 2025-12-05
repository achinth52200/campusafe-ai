"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { ShieldCheck, Loader2, UserCog, GraduationCap, ChevronRight, AlertTriangle } from "lucide-react";
import { auth } from "@/lib/firebase"; // Direct access to check if initialized

export default function Home() {
  const { user, signInWithGoogle, loginWithEmail, loading } = useAuth();
  const router = useRouter();

  // Role Switcher State
  const [role, setRole] = useState<'student' | 'warden'>('student');
  const [isRealAuth, setIsRealAuth] = useState(false);

  // Manual Login State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [manualLoading, setManualLoading] = useState(false);

  useEffect(() => {
    // Check if Firebase Auth is correctly initialized (keys present)
    if (auth) {
      setIsRealAuth(true);
    }
  }, []);

  useEffect(() => {
    if (user) {
      // Robust email extraction
      const email = (user.email || user.providerData?.[0]?.email || "").toLowerCase();

      // REAL AUTH ROUTING
      if (email.endsWith("@dsu.edu") || email.endsWith("@dsu.edu.in")) {
        // Simple logic: if email contains 'warden' -> Admin, else Student
        // Also explicitly allow 'eng24am0127@dsu.edu.in' as Admin for this user
        if (email.includes("warden") || email === "eng24am0127@dsu.edu.in") {
          router.push("/admin/dashboard");
        } else {
          router.push("/student/report");
        }
      } else if (!isRealAuth) {
        // MOCK MODE ROUTING
        if (role === 'warden') router.push("/admin/dashboard");
        else router.push("/student/report");
      }
    }
  }, [user, router, role, isRealAuth]);

  const handleGoogleLogin = async () => {
    await signInWithGoogle();
  };

  const handleWardenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualLoading(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      // Error already alerted in context
    }
    setManualLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">

      {/* Background Mesh Gradient */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950 to-slate-950 animate-pulse-slow"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
      </div>

      {/* Hero Card */}
      <div className="glass-panel p-1 border-white/10 rounded-3xl shadow-2xl z-10 w-full max-w-4xl flex flex-col md:flex-row overflow-hidden backdrop-blur-xl">

        {/* Left Side: Brand */}
        <div className="p-12 md:w-1/2 flex flex-col justify-between bg-gradient-to-br from-blue-600/10 to-transparent">
          <div>
            <div className="bg-white/10 w-fit p-3 rounded-2xl mb-8 backdrop-blur-md border border-white/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://upload.wikimedia.org/wikipedia/en/2/2c/Dayananda_Sagar_University_logo.png"
                alt="DSU Logo"
                className="h-16 w-auto object-contain brightness-0 invert opacity-90"
              />
            </div>
            <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-white tracking-tighter mb-4 neon-text">
              CampuSafe<br />AI
            </h1>
            <p className="text-blue-200 text-lg font-light leading-relaxed">
              Next-Gen Epidemic Tracking & <br /> Intelligent Health Monitoring System.
            </p>
          </div>

          <div className="mt-12 flex gap-4 text-xs text-blue-400/60 font-mono">
            <span>v3.0.0</span>
            <span>•</span>
            <span className={isRealAuth ? "text-green-400" : "text-yellow-400"}>
              {isRealAuth ? "SECURE CONNECTION" : "DEMO MODE"}
            </span>
          </div>
        </div>

        {/* Right Side: Login & Roles */}
        <div className="p-12 md:w-1/2 bg-slate-950/50 flex flex-col justify-center">

          {/* Role Check Toggles */}
          <div className="flex gap-2 p-1 bg-white/5 rounded-xl mb-8 border border-white/10">
            <button
              onClick={() => setRole('student')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${role === 'student' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
            >
              <GraduationCap className="w-4 h-4" /> Student
            </button>
            <button
              onClick={() => setRole('warden')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${role === 'warden' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                }`}
            >
              <UserCog className="w-4 h-4" /> Warden
            </button>
          </div>


          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : (
            <>
              {role === 'student' ? (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="mb-8">
                    <h2 className="text-xl font-bold text-white mb-2">Student Portal</h2>
                    <p className="text-sm text-slate-400">Please sign in with your official University Google Account (@dsu.edu).</p>
                  </div>
                  <button
                    onClick={handleGoogleLogin}
                    className="group w-full flex items-center justify-between bg-white text-slate-950 font-bold py-4 px-6 rounded-xl hover:bg-blue-50 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-xl"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-6 h-6 text-blue-600" />
                      <span>Sign in with Google</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleWardenLogin} className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-300">
                  <div className="mb-2">
                    <h2 className="text-xl font-bold text-white mb-2">Warden Access</h2>
                    <p className="text-sm text-slate-400">Restricted area. Please sign in manually.</p>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="email"
                      placeholder="Warden Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
                      required
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={manualLoading}
                    className="group w-full flex items-center justify-between bg-blue-600 text-white font-bold py-4 px-6 rounded-xl hover:bg-blue-500 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center gap-3">
                      {manualLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UserCog className="w-6 h-6" />}
                      <span>{manualLoading ? "Verifying..." : "Login to Command Center"}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-blue-200 group-hover:text-white group-hover:translate-x-1 transition-all" />
                  </button>
                </form>
              )}
            </>
          )}

          <p className="text-center text-[10px] text-slate-600 mt-6 uppercase tracking-widest">
            Protected by End-to-End Encryption
          </p>
        </div>

      </div>

    </div>
  );
}
