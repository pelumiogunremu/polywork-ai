import { NextRequest, NextResponse } from "next/server";
import {
  isValidEmail,
  normalizeEmail,
  registerOrLookupUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "@/lib/store/auth-store";
import { ActivityStep } from "@/types/polywork";

function now24(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({ authenticated: true, user });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = normalizeEmail(body?.email || "");

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const { user, isNewUser } = registerOrLookupUser(email);
    const token = signSessionToken(user);

    const activitySteps: ActivityStep[] = [
      {
        id: `step_auth_in_${Date.now()}`,
        actor: "BACKEND",
        actionType: "LOCK",
        badge: isNewUser ? "LOCK · New Account Created" : "LOCK · Signed In",
        summary: isNewUser
          ? `Created private workspace vault for ${email} with a secure session cookie.`
          : `Verified session for ${email} and loaded your private job desks.`,
        timestamp: now24(),
      },
    ];

    const res = NextResponse.json({
      authenticated: true,
      user,
      isNewUser,
      activitySteps,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "Could not complete sign in." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const activitySteps: ActivityStep[] = [
    {
      id: `step_auth_out_${Date.now()}`,
      actor: "BACKEND",
      actionType: "LOCK",
      badge: "LOCK · Signed Out",
      summary: "Cleared your secure session cookie and locked all job workspaces.",
      timestamp: now24(),
    },
  ];

  const res = NextResponse.json({
    authenticated: false,
    user: null,
    activitySteps,
  });

  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return res;
}
