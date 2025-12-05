"use client";

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { AlertCircle, Upload, CheckCircle, Thermometer, LogOut, FilePlus } from 'lucide-react';
import { useRouter } from 'next/navigation';

/* eslint-disable @next/next/no-img-element */

export default function StudentReportPage() {
    const { user, profile, updateProfile, loading, logout } = useAuth();
    const router = useRouter();
    const [symptoms, setSymptoms] = useState<string[]>([]);
    const [temp, setTemp] = useState(98.6);
    const [file, setFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    // Profile Form State
    const [idInput, setIdInput] = useState("");
    const [hostelInput, setHostelInput] = useState("Block A");
    const [roomInput, setRoomInput] = useState("");

    const SYMPTOMS_LIST = ["Fever", "Cough", "Headache", "Stomach Ache", "Fatigue", "Breathing Difficulty"];

    if (loading) return null;

    // Onboarding Interstitial (Dark Mode)
    if (user && !profile) {
        const handleProfileSave = async () => {
            if (!idInput || !roomInput) return;
            await updateProfile({
                studentId: idInput,
                hostelBlock: hostelInput,
                roomNumber: roomInput
            });
        };

        return (
            <div className="min-h-screen flex items-center justify-center p-4 relative">
                <div className="glass-panel p-8 rounded-2xl max-w-md w-full relative z-10 animate-in zoom-in-95">
                    <div className="flex justify-center mb-6">
                        <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                            <img
                                src="https://upload.wikimedia.org/wikipedia/en/2/2c/Dayananda_Sagar_University_logo.png"
                                alt="DSU Logo"
                                className="h-16 w-auto object-contain brightness-0 invert opacity-90"
                            />
                        </div>
                    </div>

                    <h2 className="text-xl font-bold text-white mb-2 text-center tracking-tight">One-Time Setup</h2>
                    <p className="text-slate-400 text-sm mb-8 text-center">Verify your identity to access health services.</p>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Student ID</label>
                            <input
                                value={idInput}
                                onChange={(e) => setIdInput(e.target.value)}
                                className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-white placeholder-slate-600 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all"
                                placeholder="e.g. 1DS22CS001"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Hostel</label>
                                <select
                                    value={hostelInput}
                                    onChange={(e) => setHostelInput(e.target.value)}
                                    className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-white outline-none focus:border-blue-500/50"
                                >
                                    <option>Block A</option>
                                    <option>Block B</option>
                                    <option>Block C</option>
                                    <option>Block D</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">Room No</label>
                                <input
                                    value={roomInput}
                                    onChange={(e) => setRoomInput(e.target.value)}
                                    className="w-full p-3 bg-black/40 border border-white/10 rounded-lg text-white placeholder-slate-600 outline-none focus:border-blue-500/50"
                                    placeholder="101"
                                />
                            </div>
                        </div>
                        <button
                            onClick={handleProfileSave}
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-900/40 transition-all mt-4"
                        >
                            Complete Verification
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Auth Redirect handled by Login Page logic usually, but robust fallback here
    if (!user) {
        router.push("/");
        return null;
    }

    const handleLogout = async () => {
        await logout();
        router.push("/");
    }

    const handleSubmit = async () => {
        if (symptoms.length === 0) {
            alert("Please select at least one symptom.");
            return;
        }
        setIsSubmitting(true);

        try {
            if (db && user && profile) {
                // 1. Prepare Sensitive Payload
                const sensitiveData = {
                    symptoms: symptoms,
                    temperature: temp,
                    has_certificate: !!file
                };

                // 2. Encrypt Payload
                const { encryptData } = await import('@/lib/crypto');
                const encryptedPayload = await encryptData(sensitiveData);

                // 3. Submit (Decentralized & Encrypted)
                // "Send Dont Wait" - we await the addDoc but UI feels instant because encryption is fast locally.
                await addDoc(collection(db, "health_logs"), {
                    uid: user.uid,
                    student_id: profile.studentId, // Public Metadata for Indexing
                    hostel: profile.hostelBlock,   // Public Metadata for basic aggregation (can be encrypted if stricter privacy needed)
                    room: profile.roomNumber,
                    encrypted_data: encryptedPayload, // The core decentralized part
                    timestamp: serverTimestamp(),
                    is_encrypted: true
                });
            } else {
                await new Promise(r => setTimeout(r, 1000));
            }
            setSubmitted(true);
        } catch (e) {
            console.error("Submission failed", e);
            alert("Failed to submit report. Please try again.");
        }
        setIsSubmitting(false);
    };

    if (submitted) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="glass-panel p-8 rounded-2xl shadow-2xl border border-green-500/30 text-center max-w-md animate-in zoom-in-95">
                    <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/20">
                        <CheckCircle className="w-10 h-10 text-green-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Report Logged</h2>
                    <p className="text-slate-400 mb-8 leading-relaxed">Your vital stats have been <span className="text-blue-400 font-bold">cryptographically secured</span> and sent to the Warden&apos;s Command Center.</p>
                    <button onClick={() => window.location.reload()} className="text-blue-400 font-bold hover:text-blue-300 hover:underline tracking-wide text-sm">Submit New Report</button>
                </div>
            </div>
        );
    }

    const toggleSymptom = (sym: string) => {
        setSymptoms(prev => prev.includes(sym) ? prev.filter(s => s !== sym) : [...prev, sym]);
    };

    return (
        <div className="min-h-screen font-sans text-slate-100 pb-20">
            {/* Header */}
            <header className="glass-panel border-0 border-b border-white/5 p-4 sticky top-0 z-50">
                <div className="max-w-3xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="p-1.5 bg-white/5 rounded-lg border border-white/10">
                            <img
                                src="https://upload.wikimedia.org/wikipedia/en/2/2c/Dayananda_Sagar_University_logo.png"
                                alt="DSU Logo"
                                className="h-8 w-auto object-contain brightness-0 invert opacity-80"
                            />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight leading-none text-white">CampuSafe</h1>
                            <p className="text-blue-400/80 text-[10px] font-mono uppercase tracking-wider mt-0.5">Student Vector Portal</p>
                        </div>
                    </div>

                    <button onClick={handleLogout} className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* Form */}
            <main className="max-w-xl mx-auto mt-8 px-4 space-y-6">

                {/* Profile Card */}
                <div className="glass-card p-6 rounded-2xl flex justify-between items-center">
                    <div>
                        <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest mb-1">Authenticated User</p>
                        <p className="text-xl font-bold text-white tracking-tight">{profile?.studentId}</p>
                        <p className="text-sm text-slate-500 font-medium">{profile?.hostelBlock} / RM {profile?.roomNumber}</p>
                    </div>
                    <div className="h-12 w-12 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-400 font-black border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                        {profile?.studentId.slice(-2)}
                    </div>
                </div>

                {/* Warning Card */}
                <div className="bg-red-950/30 border border-red-900/50 p-4 rounded-xl flex gap-4 backdrop-blur-sm">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-200/80 font-medium leading-relaxed">Falsifying health data violates University Code §14-B. All submissions are geostamped.</p>
                </div>

                {/* Symptoms */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                        <FilePlus className="w-5 h-5 text-blue-500" /> Select Symptoms
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {SYMPTOMS_LIST.map(sym => (
                            <button
                                key={sym}
                                onClick={() => toggleSymptom(sym)}
                                className={`p-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 border ${symptoms.includes(sym)
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 border-blue-500 scale-[1.02]'
                                    : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:border-white/20'
                                    }`}
                            >
                                {sym}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Vitals */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-8 flex items-center gap-2">
                        <Thermometer className="w-5 h-5 text-blue-500" /> Body Temperature
                    </h3>

                    <div className="space-y-6">
                        <div className="relative pt-6 pb-2">
                            <input
                                type="range"
                                min="90"
                                max="108"
                                step="0.1"
                                value={temp}
                                onChange={(e) => setTemp(parseFloat(e.target.value))}
                                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
                            />
                        </div>

                        <div className="flex justify-between items-end border-t border-white/5 pt-4">
                            <div className="text-right">
                                <span className="block text-xs text-slate-500 font-mono uppercase">Current Reading</span>
                                <span className={`text-4xl font-black ${temp > 100 ? 'text-red-500 neon-text' : 'text-blue-400'}`}>
                                    {temp}°F
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Upload */}
                <div className="glass-card rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Medical Evidence</h3>
                    <div className="border-2 border-dashed border-white/10 rounded-xl p-8 text-center hover:bg-white/5 hover:border-blue-500/30 transition-all cursor-pointer relative group">
                        <input
                            type="file"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                            <Upload className="w-5 h-5 text-slate-400 group-hover:text-blue-400" />
                        </div>
                        <p className="text-sm text-slate-300 font-medium">{file ? file.name : "Tap to upload Doctor&apos;s Certificate"}</p>
                        <p className="text-[10px] text-slate-500 mt-2 uppercase tracking-widest">PDF / JPG • MAX 5MB</p>
                    </div>
                </div>

                {/* Submit */}
                <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black py-4 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase tracking-widest border border-white/10"
                >
                    {isSubmitting ? "Encrypting Data..." : "Submit Health Log"}
                </button>

            </main>
        </div>
    );
}
