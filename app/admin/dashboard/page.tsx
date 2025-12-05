"use client";

import { useState, useEffect } from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { AlertTriangle, Activity, Users, Settings, LogOut, FileText, Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

/* eslint-disable @next/next/no-img-element */



export default function AdminDashboardPage() {
    const { logout } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'monitoring' | 'reports' | 'settings'>('monitoring');
    const [lockdown, setLockdown] = useState(false);

    const handleLogout = async () => {
        await logout();
        router.push("/");
    };

    // Simulate AI Analysis


    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [realLogs, setRealLogs] = useState<any[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [stats, setStats] = useState<any[]>([]);
    // const [loadingLogs, setLoadingLogs] = useState(true);

    // Fetch Health Logs
    useEffect(() => {
        if (!db) return;

        const q = query(collection(db, "health_logs"), orderBy("timestamp", "desc"), limit(50));
        const unsubscribe = onSnapshot(q, async (snapshot) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const logs: any[] = [];
            const hostelCounts: Record<string, number> = {};

            for (const doc of snapshot.docs) {
                const data = doc.data();
                let decryptedPayload: { symptoms: string[], temperature: number, has_certificate: boolean } = { symptoms: [], temperature: 0, has_certificate: false };

                // Decrypt if encrypted
                if (data.is_encrypted && data.encrypted_data) {
                    try {
                        const { decryptData } = await import('@/lib/crypto');
                        const decrypted = await decryptData(data.encrypted_data);
                        if (decrypted) decryptedPayload = decrypted as { symptoms: string[], temperature: number, has_certificate: boolean };
                    } catch (e) {
                        console.error("Decryption error for doc", doc.id, e);
                    }
                } else {
                    // Fallback for legacy unencrypted data
                    decryptedPayload = {
                        symptoms: data.symptoms || [],
                        temperature: data.temperature || 0,
                        has_certificate: data.has_certificate || false
                    };
                }

                // Format Time
                let timeStr = "Just now";
                if (data.timestamp) {
                    const diff = (Date.now() - data.timestamp.toMillis()) / 1000 / 60; // mins
                    if (diff < 60) timeStr = `${Math.floor(diff)} min ago`;
                    else if (diff < 1440) timeStr = `${Math.floor(diff / 60)} hours ago`;
                    else timeStr = `${Math.floor(diff / 1440)} days ago`;
                }

                const logEntry = {
                    id: doc.id,
                    studentId: data.student_id,
                    hostel: data.hostel,
                    room: data.room,
                    symptoms: decryptedPayload.symptoms,
                    temperature: decryptedPayload.temperature,
                    has_certificate: decryptedPayload.has_certificate,
                    time: timeStr,
                    raw_symptom_string: decryptedPayload.symptoms.join(", ") // Convenience
                };

                logs.push(logEntry);

                // Stats Aggregation
                const hostel = data.hostel || "Unknown";
                hostelCounts[hostel] = (hostelCounts[hostel] || 0) + 1;
            }

            setRealLogs(logs);

            // Format Stats for Chart
            const chartData = Object.keys(hostelCounts).map(key => ({
                hostel: key,
                cases: hostelCounts[key]
            }));
            setStats(chartData);
            // setLoadingLogs(false);
        });

        return () => unsubscribe();
    }, []);

    const aiAlerts = getAIAlerts();

    // Helper to calculate alerts from REAL data
    function getAIAlerts() {
        if (realLogs.length === 0) return [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const alerts: any[] = [];
        const counts: Record<string, number> = {};

        realLogs.forEach(log => {
            if (!log.symptoms) return;
            log.symptoms.forEach((sym: string) => {
                const key = `${log.hostel}-${sym}`;
                counts[key] = (counts[key] || 0) + 1;
            });
        });

        for (const [key, count] of Object.entries(counts)) {
            if (count >= 3) {
                const [hostel, symptom] = key.split('-');
                alerts.push({
                    hostel,
                    symptom,
                    level: 'CRITICAL',
                    message: `Possible ${symptom} Outbreak detected in ${hostel}. ${count} cases in last 24h.`
                });
            }
        }
        return alerts;
    }

    return (
        <div className={`min-h-screen font-sans text-slate-100 transition-all duration-700 ${lockdown ? 'bg-red-950' : 'bg-[#0b1121]'}`}>

            {/* Lockdown Overlay */}
            {lockdown && (
                <div className="fixed inset-0 z-[60] pointer-events-none border-[20px] border-red-600/50 animate-pulse mix-blend-overlay"></div>
            )}

            {/* Navbar */}
            <nav className={`glass-panel border-0 border-b border-white/5 sticky top-0 z-50`}>
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="p-2 backdrop-blur-3xl bg-white/5 rounded-xl border border-white/10 shadow-inner">
                            <img
                                src="https://upload.wikimedia.org/wikipedia/en/2/2c/Dayananda_Sagar_University_logo.png"
                                alt="DSU Logo"
                                className="h-10 w-auto object-contain brightness-0 invert opacity-80"
                            />
                        </div>
                        <div>
                            <h1 className="font-extrabold text-xl tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 neon-text">
                                COMMAND CENTER
                            </h1>
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${lockdown ? 'bg-red-500 animate-ping' : 'bg-green-500 animate-pulse'}`}></span>
                                <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                                    {lockdown ? 'LOCKDOWN PROTOCOL ACTIVE' : 'SYSTEM ONLINE'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5 backdrop-blur-md">
                        {(['monitoring', 'reports', 'settings'] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all duration-300 ${activeTab === tab
                                    ? 'bg-blue-600/20 text-blue-400 shadow-[0_0_15px_rgba(37,99,235,0.3)] border border-blue-500/30'
                                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <button onClick={handleLogout} className="p-3 hover:bg-red-500/10 rounded-xl text-slate-400 hover:text-red-400 hover:border-red-500/20 border border-transparent transition-all">
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto p-8 space-y-8 relative z-10">

                {/* AI Alerts Section (Always Visible) */}
                {aiAlerts.length > 0 && (
                    <section className="animate-pulse">
                        {aiAlerts.map((alert, idx) => (
                            <div key={idx} className="bg-red-950/40 backdrop-blur-xl border border-red-500/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(220,38,38,0.2)] flex items-center justify-between">
                                <div className="flex items-center gap-6">
                                    <div className="bg-red-500/10 p-4 rounded-full border border-red-500/20 danger-glow">
                                        <AlertTriangle className="w-10 h-10 text-red-500" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-white tracking-widest uppercase neon-text flex items-center gap-3">
                                            <ShieldAlert className="w-6 h-6" /> {alert.level} ALERT
                                        </h2>
                                        <p className="font-mono text-red-200 mt-1">{alert.message}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                {/* TAB CONTENT: MONITORING */}
                {activeTab === 'monitoring' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

                        {/* Daily Cases */}
                        <div className="col-span-2 glass-card rounded-2xl p-6 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Activity className="w-24 h-24 text-blue-500" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
                                <Activity className="w-5 h-5 text-blue-400" /> Case Analytics (24h)
                            </h3>
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={stats}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                                        <XAxis dataKey="hostel" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                        <Tooltip
                                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                            contentStyle={{
                                                backgroundColor: '#0f172a',
                                                borderRadius: '12px',
                                                border: '1px solid rgba(255,255,255,0.1)',
                                                color: '#fff'
                                            }}
                                        />
                                        <Bar dataKey="cases" radius={[4, 4, 0, 0]}>
                                            {stats.map((entry, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={entry.cases > 10 ? '#ef4444' : '#3b82f6'}
                                                    className="transition-all hover:opacity-80 cursor-pointer"
                                                />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Recent Feed */}
                        <div className="glass-card rounded-2xl p-6">
                            <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
                                <Users className="w-5 h-5 text-blue-400" /> Global Feed
                            </h3>
                            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {realLogs.map(log => (
                                    <div key={log.id} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/5 hover:border-blue-500/30 transition-colors group">
                                        <div className="w-2 h-2 mt-2 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.5)] group-hover:scale-125 transition-transform" />
                                        <div>
                                            <p className="text-sm font-bold text-slate-200">{log.studentId} <span className="text-slate-500 font-normal ml-1 text-xs">[{log.hostel}]</span></p>
                                            <p className="text-sm text-blue-200 font-mono mt-0.5">{log.symptom}</p>
                                            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider">{log.time}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB CONTENT: REPORTS */}
                {activeTab === 'reports' && (
                    <div className="glass-card rounded-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                            <h2 className="text-lg font-bold text-white flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400" /> Encrypted Reports Database</h2>
                            <button className="text-xs bg-blue-600/20 text-blue-400 hover:bg-blue-600/40 px-3 py-1.5 rounded border border-blue-500/30 transition-all">Export CSV</button>
                        </div>
                        <table className="w-full text-left text-sm text-slate-400">
                            <thead className="bg-black/20 text-slate-500 font-mono uppercase text-xs">
                                <tr>
                                    <th className="p-4">Student ID</th>
                                    <th className="p-4">Hostel</th>
                                    <th className="p-4">Symptom</th>
                                    <th className="p-4">Timestamp</th>
                                    <th className="p-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {realLogs.map(log => (
                                    <tr key={log.id} className="hover:bg-white/5 transition-colors">
                                        <td className="p-4 font-bold text-white font-mono">{log.studentId}</td>
                                        <td className="p-4">{log.hostel}</td>
                                        <td className="p-4 text-blue-300">{log.symptom}</td>
                                        <td className="p-4 text-slate-500 font-mono text-xs">{log.time}</td>
                                        <td className="p-4"><span className="bg-green-500/10 text-green-400 px-2 py-1 rounded text-[10px] font-bold border border-green-500/20">LOGGED</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* TAB CONTENT: SETTINGS */}
                {activeTab === 'settings' && (
                    <div className="glass-card rounded-2xl p-10 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-500">
                        <div className="flex items-center gap-6 mb-10">
                            <div className="p-4 bg-slate-800 rounded-full border border-slate-700">
                                <Settings className="w-8 h-8 text-slate-400" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white">System Protocol</h2>
                                <p className="text-slate-400">Configure automated responses and emergency overrides.</p>
                            </div>
                        </div>

                        <div className="space-y-8">
                            <div className="flex items-center justify-between p-6 bg-white/5 rounded-xl border border-white/5">
                                <div>
                                    <p className="font-bold text-white text-lg">Guardian SMS Link</p>
                                    <p className="text-xs text-slate-400 mt-1">Automatically notify parents for critical vector cases.</p>
                                </div>
                                <div className="w-14 h-8 bg-blue-600 rounded-full relative cursor-pointer shadow-lg shadow-blue-900/50">
                                    <div className="absolute right-1 top-1 w-6 h-6 bg-white rounded-full shadow-md"></div>
                                </div>
                            </div>

                            <div className="border-t border-white/10 pt-8">
                                <div className={`p-8 rounded-2xl border-2 transition-all duration-500 ${lockdown ? 'bg-red-950/50 border-red-500 shadow-[0_0_50px_rgba(220,38,38,0.3)]' : 'bg-red-900/10 border-red-900/30 hover:border-red-800'}`}>
                                    <h3 className="text-red-500 font-black text-xl flex items-center gap-3 mb-4 uppercase tracking-wider">
                                        <Lock className="w-6 h-6" /> DEFCON 1: Override
                                    </h3>
                                    <p className="text-sm text-red-300/70 mb-8 font-mono leading-relaxed">
                                        WARNING: Initiating lockdown will trigger campus-wide alarms, disable all smart-locks, and notify local authorities. This action is logged.
                                    </p>

                                    <button
                                        onClick={() => setLockdown(!lockdown)}
                                        className={`w-full py-5 rounded-lg font-black uppercase tracking-[0.2em] text-lg transition-all shadow-2xl relative overflow-hidden group ${lockdown
                                            ? 'bg-slate-900 text-red-500 border border-red-500/50'
                                            : 'bg-red-600 text-white hover:bg-red-500 danger-glow'
                                            }`}
                                    >
                                        <span className="relative z-10">{lockdown ? 'DEACTIVATE PROTOCOL' : 'INITIATE LOCKDOWN'}</span>
                                        {!lockdown && <div className="absolute inset-0 bg-red-400 opacity-0 group-hover:opacity-20 animate-pulse transition-opacity"></div>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}
