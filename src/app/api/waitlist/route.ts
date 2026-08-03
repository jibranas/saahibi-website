import { NextResponse } from "next/server";
import { createBeehiivSubscription } from "@/lib/beehiiv";
import { connectToDatabase } from "@/lib/mongodb";
import { Waitlist } from "@/lib/models/waitlist";

function normalizeEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes("@")) return null;
  return trimmed;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = normalizeEmail(body?.email);

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await connectToDatabase();

    const existingEmail = await Waitlist.findOne({ email });
    if (existingEmail) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      );
    }

    const waitlistEntry = await Waitlist.create({ email });

    // Keep the lead even if Beehiiv is down; sync is best-effort after Mongo save.
    const beehiiv = await createBeehiivSubscription(email);
    if (!beehiiv.ok) {
      console.error("Beehiiv sync failed after Mongo save:", {
        email,
        status: beehiiv.status,
        error: beehiiv.error,
      });
    }

    return NextResponse.json(
      {
        message: "Successfully joined waitlist",
        data: waitlistEntry,
        beehiivSynced: beehiiv.ok,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Waitlist error:", error);

    const message =
      error instanceof Error && error.message.includes("Mongodb URI")
        ? "Server is missing MONGODB_URI. Add it to .env and restart."
        : "Error processing request";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
