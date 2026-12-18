import crypto from "crypto";

export const SESSION_COOKIE_NAME = "polywork_session";
export const DEMO_EMAIL = "alex@polywork.example";

const SESSION_SECRET =
  process.env.SESSION_SECRET || "polywork-hackathon-hmac-key-2026";

export interface AuthUser {
  email: string;
  isDemo: boolean;
  isNewUser: boolean;
  signedInAt: string;
}

const globalForUsers = globalThis as unknown as {
  __polyworkUsers?: Set<string>;
};

function getRegisteredUsers(): Set<string> {
  if (!globalForUsers.__polyworkUsers) {
    globalForUsers.__polyworkUsers = new Set<string>([DEMO_EMAIL]);
  }
  return globalForUsers.__polyworkUsers;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function registerOrLookupUser(email: string): {
  user: AuthUser;
  isNewUser: boolean;
} {
  const clean = normalizeEmail(email);
  const users = getRegisteredUsers();
  const existed = users.has(clean);
  if (!existed) {
    users.add(clean);
  }
  return {
    isNewUser: !existed,
    user: {
      email: clean,
      isDemo: clean === DEMO_EMAIL,
      isNewUser: !existed,
      signedInAt: new Date().toISOString(),
    },
  };
}

export function signSessionToken(user: AuthUser): string {
  const payload = Buffer.from(JSON.stringify(user), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string): AuthUser | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as AuthUser;
    if (!decoded?.email) return null;
    return decoded;
  } catch {
    return null;
  }
}
