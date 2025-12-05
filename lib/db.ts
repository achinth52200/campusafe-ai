
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, orderBy, Timestamp, where } from "firebase/firestore";
import { encryptData, decryptData } from "./crypto";

export interface HealthLog {
    id: string;
    uid: string;
    symptoms: string[];
    temperature: number;
    timestamp: Timestamp;
    has_certificate: boolean;
}

/**
 * Adds a new health log to Firestore using encryption.
 */
export const addHealthLog = async (data: Omit<HealthLog, 'id' | 'timestamp'>) => {
    if (!db) throw new Error("Firestore not initialized");

    try {
        const encryptedSymptoms = await encryptData(data.symptoms.join(", "));
        await addDoc(collection(db, "health_logs"), {
            ...data,
            symptoms: encryptedSymptoms,
            timestamp: Timestamp.now(),
        });
    } catch (error) {
        console.error("Error adding health log:", error);
        throw error;
    }
};

/**
 * Fetches the complete health history for a specific student with decryption.
 */
export const getStudentHealthHistory = async (uid: string): Promise<HealthLog[]> => {
    if (!db) {
        console.warn("Firestore not initialized. Returning empty history.");
        return [];
    }

    try {
        const logsRef = collection(db, "health_logs");
        const q = query(
            logsRef,
            where("uid", "==", uid),
            orderBy("timestamp", "desc")
        );

        const querySnapshot = await getDocs(q);
        const logs = await Promise.all(querySnapshot.docs.map(async (doc) => {
            const data = doc.data();
            const decryptedSym = await decryptData(data.symptoms || "");
            return {
                id: doc.id,
                ...data,
                // Decrypt symptoms on retrieval
                symptoms: ((decryptedSym as string) || "").split(", "),
            } as HealthLog;
        }));

        return logs;
    } catch (error) {
        console.error("Error fetching student history:", error);
        throw new Error("Failed to retrieve health records.");
    }
};

/**
 * MOCK Function for Faculty Demo
 */
export const getMockHistory = () => {
    return [
        { id: '1', uid: 'mock', student_id: '1DS22CS001', symptoms: ['Fever'], temperature: 38.5, timestamp: Timestamp.now(), has_certificate: true },
        { id: '2', uid: 'mock', student_id: '1DS22CS001', symptoms: ['Cough'], temperature: 36.8, timestamp: Timestamp.now(), has_certificate: false },
    ];
};
