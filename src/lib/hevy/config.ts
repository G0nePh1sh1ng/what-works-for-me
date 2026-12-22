import "server-only";

const DEFAULT_HEVY_API_BASE_URL = "https://api.hevyapp.com";
const OAUTH_VARIABLES = [
  "APP_URL",
  "HEVY_CLIENT_ID",
  "HEVY_CLIENT_SECRET",
  "HEVY_AUTHORIZATION_URL",
  "HEVY_TOKEN_URL",
  "HEVY_OAUTH_SCOPES",
  "HEVY_TOKEN_AUTH_METHOD",
  "HEVY_OAUTH_PKCE",
  "SESSION_ENCRYPTION_KEY",
] as const;

export type TokenAuthMethod = "client_secret_post" | "client_secret_basic";

export interface HevyOAuthConfiguration {
  appUrl: URL;
  clientId: string;
  clientSecret: string;
  authorizationUrl: URL;
  tokenUrl: URL;
  scopes: string;
  tokenAuthMethod: TokenAuthMethod;
  pkceEnabled: boolean;
}

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE?.toLowerCase() !== "false";
}

export function getHevyApiBaseUrl(): URL {
  const configuredUrl = process.env.HEVY_API_BASE_URL?.trim();
  const url = new URL(configuredUrl || DEFAULT_HEVY_API_BASE_URL);

  if (url.protocol !== "https:" && !isLocalDevelopmentUrl(url)) {
    throw new Error("HEVY_API_BASE_URL must use HTTPS.");
  }

  if (url.username || url.password || url.search || url.hash) {
    throw new Error("HEVY_API_BASE_URL must be an origin or path without credentials.");
  }

  return url;
}

export function getMissingOAuthConfiguration(): string[] {
  const missing: string[] = OAUTH_VARIABLES.filter(
    (name) => !process.env[name]?.trim(),
  );
  const method = process.env.HEVY_TOKEN_AUTH_METHOD;
  const pkce = process.env.HEVY_OAUTH_PKCE;

  if (method && method !== "client_secret_post" && method !== "client_secret_basic") {
    missing.push("HEVY_TOKEN_AUTH_METHOD");
  }
  if (pkce && pkce !== "true" && pkce !== "false") {
    missing.push("HEVY_OAUTH_PKCE (must be true or false)");
  }

  const encryptionKey = process.env.SESSION_ENCRYPTION_KEY;
  if (encryptionKey && !isValidEncryptionKey(encryptionKey)) {
    missing.push("SESSION_ENCRYPTION_KEY (must be base64 for 32 bytes)");
  }

  for (const name of ["APP_URL", "HEVY_AUTHORIZATION_URL", "HEVY_TOKEN_URL"] as const) {
    const value = process.env[name];
    if (value && !isValidHttpsUrl(value)) {
      missing.push(`${name} (must be an absolute HTTPS URL)`);
    } else if (value && name === "APP_URL" && !isApplicationOrigin(value)) {
      missing.push("APP_URL (must not include a path, query, or fragment)");
    }
  }

  return [...new Set(missing)];
}

export function getOAuthConfiguration(): HevyOAuthConfiguration {
  const missing = getMissingOAuthConfiguration();
  if (missing.length > 0) {
    throw new Error(`OAuth configuration is incomplete: ${missing.join(", ")}.`);
  }

  const appUrl = new URL(requiredEnvironmentVariable("APP_URL"));
  if (appUrl.pathname !== "/" || appUrl.search || appUrl.hash) {
    throw new Error("APP_URL must be the application's origin without a path.");
  }

  const tokenAuthMethod = requiredEnvironmentVariable(
    "HEVY_TOKEN_AUTH_METHOD",
  ) as TokenAuthMethod;
  const pkceEnabled = requiredEnvironmentVariable("HEVY_OAUTH_PKCE") === "true";

  return {
    appUrl,
    clientId: requiredEnvironmentVariable("HEVY_CLIENT_ID"),
    clientSecret: requiredEnvironmentVariable("HEVY_CLIENT_SECRET"),
    authorizationUrl: new URL(requiredEnvironmentVariable("HEVY_AUTHORIZATION_URL")),
    tokenUrl: new URL(requiredEnvironmentVariable("HEVY_TOKEN_URL")),
    scopes: requiredEnvironmentVariable("HEVY_OAUTH_SCOPES"),
    tokenAuthMethod,
    pkceEnabled,
  };
}

export function getOAuthCallbackUrl(configuration: HevyOAuthConfiguration): URL {
  return new URL("/api/hevy/callback", configuration.appUrl);
}

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || isLocalDevelopmentUrl(url)) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function isApplicationOrigin(value: string): boolean {
  const url = new URL(value);
  return url.pathname === "/" && !url.search && !url.hash;
}

function isLocalDevelopmentUrl(url: URL): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
  );
}

function isValidEncryptionKey(value: string): boolean {
  try {
    return Buffer.from(value, "base64").byteLength === 32;
  } catch {
    return false;
  }
}
