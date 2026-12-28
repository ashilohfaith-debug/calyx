import { NextResponse } from "next/server";

interface NotifyPayload {
  title?: string;
  body?: string;
  tags?: string;
  priority?: "min" | "low" | "default" | "high" | "urgent";
  clickUrl?: string;
}

export async function POST(req: Request) {
  const topic = (process.env.NTFY_TOPIC || "").trim();
  if (!topic) {
    return NextResponse.json(
      { ok: false, error: "NTFY_TOPIC is not configured" },
      { status: 200 }
    );
  }

  let payload: NotifyPayload;
  try {
    payload = (await req.json()) as NotifyPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const title = (payload.title || "Calyx Update").trim().slice(0, 120);
  const body = (payload.body || "").trim().slice(0, 2000);
  if (!body) {
    return NextResponse.json(
      { ok: false, error: "Notification body is required" },
      { status: 400 }
    );
  }

  const server = (process.env.NTFY_SERVER || "https://ntfy.sh")
    .trim()
    .replace(/\/+$/, "");

  const headers: Record<string, string> = {
    Title: title,
    Priority: payload.priority || "default",
    Tags: payload.tags || "sparkles",
  };

  if (
    payload.clickUrl &&
    (payload.clickUrl.startsWith("https://") ||
      payload.clickUrl.startsWith("http://"))
  ) {
    headers.Click = payload.clickUrl;
  }

  try {
    const res = await fetch(`${server}/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers,
      body,
    });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `ntfy returned HTTP ${res.status}` },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to reach ntfy server" },
      { status: 502 }
    );
  }
}
