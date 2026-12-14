import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/email";
import { connectToDatabase } from "@/lib/mongodb";
import { Waitlist } from "@/lib/models/waitlist";
import { addContact, sendWelcomeEmail } from "@/lib/resend";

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
        { message: "Already on the waitlist", alreadyRegistered: true },
        { status: 200 }
      );
    }

    const waitlistEntry = await Waitlist.create({ email });

    // Keep the lead even if Resend is down; sync is best-effort after Mongo save.
    const [contact, welcome] = await Promise.all([
      addContact(email),
      sendWelcomeEmail(email),
    ]);
    if (!contact.ok) {
      console.error("Resend contact sync failed after Mongo save:", {
        email,
        error: contact.error,
      });
    }
    if (!welcome.ok) {
      console.error("Welcome email failed:", { email, error: welcome.error });
    }

    return NextResponse.json(
      {
        message: "Successfully joined waitlist",
        data: waitlistEntry,
        resendSynced: contact.ok,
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
