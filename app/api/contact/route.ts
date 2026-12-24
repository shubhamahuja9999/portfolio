import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

// Same limits as the form in app/page.tsx.
const LIMITS = { name: 100, email: 200, message: 4000 };

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const read = (key: keyof typeof LIMITS) =>
      typeof body?.[key] === "string" ? body[key].trim() : "";

    // Name and email go into the email's headers, so they must stay on one line.
    const name = read("name").replace(/\s+/g, " ");
    const email = read("email");
    const message = read("message");

    if (!name || !email || !message) return bad("All fields are required.");
    if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message)
      return bad("That message is too long.");
    if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return bad("Invalid email address.");

    // The key lives in a private setting: .env.local on this computer, Environment Variables on the host.
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new Error("RESEND_API_KEY is not set.");

    // Plain text only: whatever a visitor types can never become formatting, images or disguised links.
    // Resend reports problems (such as a deleted key) in `error` instead of throwing.
    const { error } = await new Resend(apiKey).emails.send({
      from: "Portfolio Contact <onboarding@resend.dev>",
      to: "shubhamahuja9999@gmail.com",
      subject: `New message from ${name}`,
      replyTo: email,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}\n`,
    });
    if (error) throw new Error(`${error.name}: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again." },
      { status: 500 }
    );
  }
}
