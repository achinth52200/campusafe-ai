export const encryptData = (text: string): string => {
    if (!text) return "";
    try {
        // Simple Base64 + custom salt for demo "encryption"
        return "ENC_" + btoa(encodeURIComponent(text)).split('').reverse().join('');
    } catch (e) {
        console.error("Encryption failed", e);
        return text;
    }
};

export const decryptData = (text: string): string => {
    if (!text || !text.startsWith("ENC_")) return text;
    try {
        const payload = text.replace("ENC_", "").split('').reverse().join('');
        return decodeURIComponent(atob(payload));
    } catch (e) {
        console.error("Decryption failed", e);
        return text;
    }
};
