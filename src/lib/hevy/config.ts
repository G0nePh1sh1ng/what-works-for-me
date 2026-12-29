import "server-only";

const DEFAULT_HEVY_API_BASE_URL = "https://api.hevyapp.com";
/** Published at https://developers.hevy.com/authentication */
const DEFAULT_AUTHORIZATION_URL = "https://hevy.com/oauth/authorize";
const DEFAULT_TOKEN_URL = "https://hevy.com/api/token";

const REQUIRED_VARIABLES = [
  "APP_URL",
  "HEVY_CLIENT_ID",
  "HEVY_CLIENT_SECRET",
  "SESSION_ENCRYPTION_KEY",
] as const;

export interface HevyOAuthConfiguration {
  appUrl: URL;
  clientId: string;
  clientSecret: string;
  authorizationUrl: URL;
  tokenUrl: URL;
}

/** Sample mode is the default, so the app runs without any credentials. */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE?.trim().toLowerCase() !== "false";
}

export function getHevyApiBaseUrl(): URL {
  return endpoint("HEVY_API_BASE_URL", DEFAULT_HEVY_API_BASE_URL);
}

/** Names of settings that are missing or unusable. Never includes their values. */
export function getMissingOAuthConfiguration(): string[] {
  const missing: string[] = REQUIRED_VARIABLES.filter(
    (name) => !process.env[name]?.trim(),
  );

  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && !isApplicationOrigin(appUrl)) {
    missing.push("APP_URL (must be an HTTPS origin without a path)");
  }
  const key = process.env.SESSION_ENCRYPTION_KEY?.trim();
  if (key && Buffer.from(key, "base64").byteLength !== 32) {
    missing.push("SESSION_ENCRYPTION_KEY (must be base64 for 32 bytes)");
  }
  return missing;
}

export function getOAuthConfiguration(): HevyOAuthConfiguration {
  const missing = getMissingOAuthConfiguration();
  if (missing.length > 0) {
    throw new Error(`Hevy login is not set up. Missing: ${missing.join(", ")}.`);
  }
  return {
    appUrl: new URL(process.env.APP_URL!.trim()),
    clientId: process.env.HEVY_CLIENT_ID!.trim(),
    clientSecret: process.env.HEVY_CLIENT_SECRET!.trim(),
    authorizationUrl: endpoint("HEVY_AUTHORIZATION_URL", DEFAULT_AUTHORIZATION_URL),
    tokenUrl: endpoint("HEVY_TOKEN_URL", DEFAULT_TOKEN_URL),
  };
}

export function getOAuthCallbackUrl(configuration: HevyOAuthConfiguration): URL {
  return new URL("/api/hevy/callback", configuration.appUrl);
}

function endpoint(name: string, fallback: string): URL {
  const url = new URL(process.env[name]?.trim() || fallback);
  if (url.protocol !== "https:" && !isLocalHttp(url)) {
    throw new Error(`${name} must use HTTPS.`);
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} must not contain credentials or a query.`);
  }
  return url;
}

function isApplicationOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || isLocalHttp(url)) &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash &&
      !url.username
    );
  } catch {
    return false;
  }
}

/** Plain HTTP is only ever fine on the developer's own machine. */
function isLocalHttp(url: URL): boolean {
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
  );
}
