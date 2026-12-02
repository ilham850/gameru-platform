import crypto from "crypto";
import { NextResponse } from "next/server";

function getOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const p = provider.toLowerCase();
  const url = new URL(request.url);
  const origin = getOrigin(request);

  // 1. Steam OpenID 2.0 Verification
  if (p === "steam") {
    const mode = url.searchParams.get("openid.mode");
    const claimedId = url.searchParams.get("openid.claimed_id") ?? "";
    if (mode !== "id_res" || !claimedId) {
      return NextResponse.redirect(`${origin}/?auth_error=steam_cancelled`);
    }

    const verifyParams = new URLSearchParams();
    url.searchParams.forEach((val, key) => {
      verifyParams.set(key, val);
    });
    verifyParams.set("openid.mode", "check_authentication");

    try {
      const verifyRes = await fetch("https://steamcommunity.com/openid/login", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyParams.toString(),
      });
      const verifyText = await verifyRes.text();
      if (!verifyText.includes("is_valid:true")) {
        return NextResponse.redirect(`${origin}/?auth_error=steam_invalid`);
      }

      const match = claimedId.match(/\/id\/(\d+)$/);
      const steamId = match?.[1] ?? claimedId.split("/").pop() ?? "";
      if (!steamId) {
        return NextResponse.redirect(`${origin}/?auth_error=steam_invalid`);
      }

      const out = new URLSearchParams({
        auth_verified: "1",
        provider: "steam",
        ext_id: steamId.slice(-6),
        name: `Steam_${steamId.slice(-4)}`,
        email: `steam_${steamId}@steamcommunity.com`,
      });
      return NextResponse.redirect(`${origin}/?${out.toString()}`);
    } catch {
      return NextResponse.redirect(`${origin}/?auth_error=steam_error`);
    }
  }

  // 2. Telegram OAuth HMAC Verification
  if (p === "telegram") {
    const botToken = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
    const hash = url.searchParams.get("hash") ?? "";
    const tgId = url.searchParams.get("id") ?? "";
    if (!botToken || !hash || !tgId) {
      return NextResponse.redirect(`${origin}/?auth_error=telegram_cancelled`);
    }

    const checkEntries: string[] = [];
    url.searchParams.forEach((val, key) => {
      if (key !== "hash") checkEntries.push(`${key}=${val}`);
    });
    checkEntries.sort();
    const secretKey = crypto.createHash("sha256").update(botToken).digest();
    const expectedHash = crypto
      .createHmac("sha256", secretKey)
      .update(checkEntries.join("\n"))
      .digest("hex");

    if (expectedHash !== hash) {
      return NextResponse.redirect(`${origin}/?auth_error=telegram_invalid`);
    }

    const username =
      url.searchParams.get("username") ||
      url.searchParams.get("first_name") ||
      `TG_${tgId.slice(-4)}`;

    const out = new URLSearchParams({
      auth_verified: "1",
      provider: "telegram",
      ext_id: tgId.slice(-6),
      name: username,
      email: `${username.toLowerCase()}@t.me`,
    });
    return NextResponse.redirect(`${origin}/?${out.toString()}`);
  }

  // 3. Google OAuth 2.0 Verification
  if (p === "google") {
    const code = url.searchParams.get("code");
    const clientId = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();

    if (!code || !clientId || !clientSecret) {
      return NextResponse.redirect(`${origin}/?auth_error=google_cancelled`);
    }

    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: `${origin}/api/auth/callback/google`,
          grant_type: "authorization_code",
        }).toString(),
      });
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        return NextResponse.redirect(`${origin}/?auth_error=google_invalid`);
      }

      const profileRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
      );
      const profile = (await profileRes.json()) as {
        sub?: string;
        name?: string;
        email?: string;
      };
      if (!profile.email) {
        return NextResponse.redirect(`${origin}/?auth_error=google_invalid`);
      }

      const out = new URLSearchParams({
        auth_verified: "1",
        provider: "google",
        ext_id: (profile.sub ?? "").slice(-6) || String(Date.now()).slice(-6),
        name: profile.name || profile.email.split("@")[0],
        email: profile.email,
      });
      return NextResponse.redirect(`${origin}/?${out.toString()}`);
    } catch {
      return NextResponse.redirect(`${origin}/?auth_error=google_error`);
    }
  }

  // 4. Facebook OAuth Verification
  if (p === "facebook") {
    const code = url.searchParams.get("code");
    const clientId = (process.env.FACEBOOK_CLIENT_ID ?? "").trim();
    const clientSecret = (process.env.FACEBOOK_CLIENT_SECRET ?? "").trim();

    if (!code || !clientId || !clientSecret) {
      return NextResponse.redirect(`${origin}/?auth_error=facebook_cancelled`);
    }

    try {
      const tokenUrl = new URL("https://graph.facebook.com/v19.0/oauth/access_token");
      tokenUrl.searchParams.set("client_id", clientId);
      tokenUrl.searchParams.set("redirect_uri", `${origin}/api/auth/callback/facebook`);
      tokenUrl.searchParams.set("client_secret", clientSecret);
      tokenUrl.searchParams.set("code", code);

      const tokenRes = await fetch(tokenUrl.toString());
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        return NextResponse.redirect(`${origin}/?auth_error=facebook_invalid`);
      }

      const profileRes = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(
          tokenData.access_token
        )}`
      );
      const profile = (await profileRes.json()) as {
        id?: string;
        name?: string;
        email?: string;
      };
      if (!profile.id) {
        return NextResponse.redirect(`${origin}/?auth_error=facebook_invalid`);
      }

      const out = new URLSearchParams({
        auth_verified: "1",
        provider: "facebook",
        ext_id: profile.id.slice(-6),
        name: profile.name || `FB_${profile.id.slice(-4)}`,
        email: profile.email || `fb_${profile.id}@facebook.com`,
      });
      return NextResponse.redirect(`${origin}/?${out.toString()}`);
    } catch {
      return NextResponse.redirect(`${origin}/?auth_error=facebook_error`);
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=unknown_provider`);
}
