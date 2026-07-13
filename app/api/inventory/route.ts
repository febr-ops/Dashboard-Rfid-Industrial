import { type NextRequest, NextResponse } from "next/server"

const READER_BASE = "http://192.168.4.1"

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const response = await fetch(`${READER_BASE}/rain-rfid/inventory`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const text = await response.text()
    return new NextResponse(text, { status: response.status })
  } catch {
    return NextResponse.json({ error: "Falha ao conectar com o leitor" }, { status: 502 })
  }
}