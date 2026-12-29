import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/modules/auth/server/email-verification";

/** The link in the confirmation email: verifies and sends the user to the login page. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  let result = "invalid";
  try {
    if (token) result = await verifyEmailToken(token);
  } catch (error) {
    console.error("Error verifying email:", error);
    result = "error";
  }
  return NextResponse.redirect(new URL(`/login?verify=${result}`, url.origin));
}
