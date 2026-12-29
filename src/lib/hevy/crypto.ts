import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** AES-256-GCM, so tampering is detected as well as reading prevented. */
export function seal(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Returns null when the value was not sealed by this app with this key. */
export function unseal(sealed: string): string | null {
  const key = encryptionKey();
  try {
    const bytes = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12), {
      authTagLength: 16,
    });
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([
      decipher.update(bytes.subarray(28)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

function encryptionKey(): Buffer {
  const key = Buffer.from(process.env.SESSION_ENCRYPTION_KEY ?? "", "base64");
  if (key.byteLength !== 32) {
    throw new Error("SESSION_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  }
  return key;
}
