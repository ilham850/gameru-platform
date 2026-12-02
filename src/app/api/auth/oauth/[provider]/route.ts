import { NextResponse } from "next/server";

type OAuthProvider = "google" | "steam" | "telegram" | "facebook";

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
  const p = provider.toLowerCase() as OAuthProvider;
  const origin = getOrigin(request);

  if (p === "google") {
    const clientId = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
    if (clientId) {
      const redirectUri = `${origin}/api/auth/callback/google`;
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        prompt: "select_account",
      });
      return NextResponse.redirect(
        `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
      );
    }
    // Direct redirect to official Google Sign-In when OAuth Client ID is not yet set
    return NextResponse.redirect("https://accounts.google.com/ServiceLogin");
  }

  if (p === "steam") {
    // Official Steam OpenID 2.0 flow (works immediately with Steam's real login page)
    const returnTo = `${origin}/api/auth/callback/steam`;
    const params = new URLSearchParams({
      "openid.ns": "http://specs.openid.net/auth/2.0",
      "openid.mode": "checkid_setup",
      "openid.return_to": returnTo,
      "openid.realm": origin,
      "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
      "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
    });
    return NextResponse.redirect(
      `https://steamcommunity.com/openid/login?${params.toString()}`
    );
  }

  if (p === "telegram") {
    const botToken = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
    const botId = botToken.includes(":") ? botToken.split(":")[0] : "";
    if (botId) {
      const returnTo = `${origin}/api/auth/callback/telegram`;
      const params = new URLSearchParams({
        bot_id: botId,
        origin,
        request_access: "write",
        return_to: returnTo,
      });
      return NextResponse.redirect(
        `https://oauth.telegram.org/auth?${params.toString()}`
      );
    }
    return NextResponse.redirect("https://t.me/");
  }

  if (p === "facebook") {
    const clientId = (process.env.FACEBOOK_CLIENT_ID ?? "").trim();
    if (clientId) {
      const redirectUri = `${origin}/api/auth/callback/facebook`;
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: "email,public_profile",
        response_type: "code",
      });
      return NextResponse.redirect(
        `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`
      );
    }
    // Direct redirect to official Facebook Login when App ID is not yet set
    return NextResponse.redirect("https://www.facebook.com/login/");
  }

  return NextResponse.redirect(`${origin}/?auth_error=unknown_provider`);
}
