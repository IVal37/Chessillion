import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { serverConfig } from "@/lib/server/config";
import { serverSupabase } from "@/lib/server/context";

const otpType = z.enum(["email", "email_change", "magiclink", "signup", "recovery", "invite"]);

/** Finishes email links (token_hash) and OAuth sign-ins (code). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const failed = NextResponse.redirect(new URL("/auth?error=link", origin));
  try {
    const config = serverConfig();
    if (config.mode !== "supabase") return NextResponse.redirect(new URL("/", origin));
    const supabase = await serverSupabase(config);
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = otpType.safeParse(searchParams.get("type"));
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : tokenHash && type.success
        ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type.data })
        : { error: new Error("Missing credentials") };
    return error ? failed : NextResponse.redirect(new URL("/stats", origin));
  } catch (error) {
    console.error("Sign-in callback failed", error);
    return failed;
  }
}
