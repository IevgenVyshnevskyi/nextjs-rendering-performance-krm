import { NextRequest, NextResponse } from "next/server";
import { appendFile } from "fs/promises";
import path from "path";

// Локальний лог метрик Web Vitals для експерименту з розділу 2/4 КРМ -
// накопичує JSON Lines у файлі в корені проєкту (у .gitignore), звідки потім
// агрегуються середні/медіанні значення по кожній стратегії рендерингу.
const LOG_PATH = path.join(process.cwd(), "lab-metrics.jsonl");

export async function POST(request: NextRequest) {
  const body = await request.json();
  const line = JSON.stringify({ ...body, receivedAt: Date.now() }) + "\n";
  await appendFile(LOG_PATH, line, "utf8");
  return NextResponse.json({ ok: true });
}
