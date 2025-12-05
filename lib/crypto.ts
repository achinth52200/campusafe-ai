import { WARDEN_PUBLIC_KEY, WARDEN_PRIVATE_KEY } from './keys';

function str2ab(str: string) {
    const buf = new ArrayBuffer(str.length);
    const bufView = new Uint8Array(buf);
    for (let i = 0, strLen = str.length; i < strLen; i++) {
        bufView[i] = str.charCodeAt(i);
    }
    return buf;
}



function pemToArrayBuffer(pem: string) {
    const b64Lines = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    const str = atob(b64Lines);
    return str2ab(str);
}

// Import Public Key
async function importPublicKey(pem: string) {
    const binaryDer = pemToArrayBuffer(pem);
    return await window.crypto.subtle.importKey(
        "spki",
        binaryDer,
        {
            name: "RSA-OAEP",
            hash: "SHA-256"
        },
        true,
        ["encrypt"]
    );
}

// Import Private Key
async function importPrivateKey(pem: string) {
    const binaryDer = pemToArrayBuffer(pem);
    return await window.crypto.subtle.importKey(
        "pkcs8",
        binaryDer,
        {
            name: "RSA-OAEP",
            hash: "SHA-256"
        },
        true,
        ["decrypt"]
    );
}

// Generate AES Key
async function generateAesKey() {
    return await window.crypto.subtle.generateKey(
        {
            name: "AES-GCM",
            length: 256
        },
        true,
        ["encrypt", "decrypt"]
    );
}

// Export AES Key (Raw)
async function exportAesKey(key: CryptoKey) {
    return await window.crypto.subtle.exportKey("raw", key);
}

// Import AES Key (Raw)
async function importAesKey(raw: BufferSource) {
    return await window.crypto.subtle.importKey(
        "raw",
        raw,
        "AES-GCM",
        true,
        ["encrypt", "decrypt"]
    );
}

// ENCRYPT: Hybrid approaches
// 1. Generate AES Key
// 2. Encrypt Data with AES
// 3. Encrypt AES Key with RSA Public Key
// 4. Return { key: encKey, iv: iv, data: encData }
export async function encryptData(data: unknown): Promise<string> {
    try {
        const jsonString = JSON.stringify(data);
        const encodedData = new TextEncoder().encode(jsonString);

        // 1. AES Key
        const aesKey = await generateAesKey();
        const iv = window.crypto.getRandomValues(new Uint8Array(12));

        // 2. Encrypt Data
        const encryptedDataBuffer = await window.crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv: iv
            },
            aesKey,
            encodedData
        );

        // 3. Encrypt AES Key with RSA
        const publicKey = await importPublicKey(WARDEN_PUBLIC_KEY);
        const rawAesKey = await exportAesKey(aesKey);
        const encryptedKeyBuffer = await window.crypto.subtle.encrypt(
            {
                name: "RSA-OAEP"
            },
            publicKey,
            rawAesKey
        );

        // 4. Package
        // Convert buffers to base64 using a safer method for TS downlevel iteration
        const bundle = {
            iv: btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(iv)))),
            key: btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(encryptedKeyBuffer)))),
            data: btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(encryptedDataBuffer))))
        };

        return JSON.stringify(bundle);
    } catch (e) {
        console.error("Encryption failed:", e);
        throw e;
    }
}

// DECRYPT
export async function decryptData(bundleString: string): Promise<unknown> {
    try {
        const bundle = JSON.parse(bundleString);
        const iv = new Uint8Array(atob(bundle.iv).split("").map(c => c.charCodeAt(0)));
        const encryptedKey = new Uint8Array(atob(bundle.key).split("").map(c => c.charCodeAt(0)));
        const encryptedData = new Uint8Array(atob(bundle.data).split("").map(c => c.charCodeAt(0)));

        // 1. Decrypt AES Key
        const privateKey = await importPrivateKey(WARDEN_PRIVATE_KEY);
        const rawAesKey = await window.crypto.subtle.decrypt(
            {
                name: "RSA-OAEP"
            },
            privateKey,
            encryptedKey
        );

        // 2. Import AES Key
        const aesKey = await importAesKey(rawAesKey);

        // 3. Decrypt Data
        const decryptedDataBuffer = await window.crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: iv
            },
            aesKey,
            encryptedData
        );

        const decryptedString = new TextDecoder().decode(decryptedDataBuffer);
        return JSON.parse(decryptedString);

    } catch (e) {
        console.error("Decryption failed:", e);
        return null;
    }
}
