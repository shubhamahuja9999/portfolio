import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(req: NextRequest) {
  try {
    const { name, email, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    // basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 }
      );
    }

    // The key lives in a private setting: .env.local on this computer, Environment Variables on the host.
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new Error("RESEND_API_KEY is not set.");

    // Resend reports problems (such as a deleted key) in `error` instead of throwing.
    const { error } = await new Resend(apiKey).emails.send({
      from: "Portfolio Contact <onboarding@resend.dev>",
      to: "shubhamahuja9999@gmail.com",
      subject: `New message from ${name}`,
      replyTo: email,
      html: `
        <div style="font-family: system-ui, sans-serif; max-width: 520px; margin: 0 auto;">
          <h2 style="color: #E53935; margin-bottom: 4px;">New Portfolio Message</h2>
          <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Message:</strong></p>
          <p style="white-space: pre-wrap; color: #333;">${message}</p>
        </div>
      `,
    });
    if (error) throw new Error(`${error.name}: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Resend error:", error);
    return NextResponse.json(
      { error: "Failed to send message. Please try again." },
      { status: 500 }
    );
  }
}
