import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "hevy_session";
const OAUTH_STATE_COOKIE_NAME = "hevy_oauth_state";
const OAUTH_VERIFIER_COOKIE_NAME = "hevy_oauth_verifier";
const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;

export interface HevySession {
  accessToken: string;
  expiresAt?: number;
}

export async function getHevySession(): Promise<HevySession | null> {
  const cookieStore = await cookies();
  const encrypted = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!encrypted) {
    return null;
  }

  const session = decryptSession(encrypted);
  if (session.expiresAt !== undefined && session.expiresAt <= Date.now()) {
    throw new Error("The Hevy session has expired. Connect your account again.");
  }
  return session;
}

export async function saveHevySession(session: HevySession): Promise<void> {
  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(session.expiresAt ? { expires: new Date(session.expiresAt) } : {}),
  };

  cookieStore.set(SESSION_COOKIE_NAME, encryptSession(session), options);
}

export async function saveOAuthState(
  state: string,
  codeVerifier?: string,
): Promise<void> {
  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  };
  cookieStore.set(OAUTH_STATE_COOKIE_NAME, state, options);
  if (codeVerifier) {
    cookieStore.set(OAUTH_VERIFIER_COOKIE_NAME, codeVerifier, options);
  }
}

export async function consumeOAuthState(): Promise<{
  state: string | undefined;
  codeVerifier: string | undefined;
}> {
  const cookieStore = await cookies();
  const state = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  const codeVerifier = cookieStore.get(OAUTH_VERIFIER_COOKIE_NAME)?.value;
  cookieStore.delete(OAUTH_STATE_COOKIE_NAME);
  cookieStore.delete(OAUTH_VERIFIER_COOKIE_NAME);
  return { state, codeVerifier };
}

export async function clearHevySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(OAUTH_STATE_COOKIE_NAME);
  cookieStore.delete(OAUTH_VERIFIER_COOKIE_NAME);
}

function encryptSession(session: HevySession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const plaintext = Buffer.from(JSON.stringify(session), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64url");
}

function decryptSession(value: string): HevySession {
  const key = getEncryptionKey();
  try {
    const encrypted = Buffer.from(value, "base64url");
    if (encrypted.byteLength < 29) {
      throw new Error("Invalid encrypted session.");
    }

    const iv = encrypted.subarray(0, 12);
    const tag = encrypted.subarray(12, 28);
    const ciphertext = encrypted.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const parsed: unknown = JSON.parse(plaintext.toString("utf8"));
    if (!isHevySession(parsed)) {
      throw new Error("Invalid encrypted session.");
    }

    return parsed;
  } catch {
    throw new Error("The saved Hevy session is invalid. Disconnect and connect again.");
  }
}

function isHevySession(value: unknown): value is HevySession {
  if (
    typeof value !== "object" ||
    value === null ||
    typeof (value as Record<string, unknown>).accessToken !== "string"
  ) {
    return false;
  }

  const session = value as Record<string, unknown>;
  return (
    session.expiresAt === undefined ||
    (typeof session.expiresAt === "number" && Number.isFinite(session.expiresAt))
  );
}

function getEncryptionKey(): Buffer {
  const encoded = process.env.SESSION_ENCRYPTION_KEY;
  if (!encoded) {
    throw new Error("SESSION_ENCRYPTION_KEY is required for OAuth sessions.");
  }
  const key = Buffer.from(encoded, "base64");
  if (key.byteLength !== 32) {
    throw new Error("SESSION_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  }
  return key;
}
