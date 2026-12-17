import { NextResponse } from "next/server";
import { addSubscriber } from "@/lib/store";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const result = await addSubscriber(email);
  return NextResponse.json({
    ok: true,
    alreadySubscribed: result.alreadySubscribed,
    message: result.alreadySubscribed
      ? "You are already subscribed to ANJEWELS updates."
      : "Welcome to ANJEWELS! Use code WELCOME10 for 10% off your first order.",
  });
}
