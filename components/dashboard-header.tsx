"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Radio } from "lucide-react"

function useClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

function format(date: Date) {
  const d = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
  const t = date.toLocaleTimeString("pt-BR", { hour12: false })
  return { d, t }
}

export function DashboardHeader() {
  const now = useClock()
  const formatted = now ? format(now) : { d: "--/--/----", t: "--:--:--" }

  return (
    <header className="border-b border-border bg-card/60 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary">
            <Image
              src="/logo-rfid.png"
              alt="Logotipo da empresa"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
              priority
            />
          </div>
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="text-sm font-semibold tracking-wide text-foreground">
              LogiTrack
            </span>
            <span className="text-xs text-muted-foreground">
              Industrial RFID
            </span>
          </div>
        </div>

        {/* Título central */}
        <div className="flex items-center justify-center gap-2 text-center">
          <Radio className="h-5 w-5 text-primary" aria-hidden="true" />
          <h1 className="text-balance text-base font-bold tracking-wide text-foreground sm:text-lg">
            MONITORAMENTO RFID
            <span className="mx-2 text-muted-foreground">–</span>
            <span className="text-primary">ESTEIRA 01</span>
          </h1>
        </div>

        {/* Data e hora */}
        <div className="flex flex-col items-start font-mono md:items-end">
          <span className="text-xs text-muted-foreground">{formatted.d}</span>
          <span
            className="text-lg font-semibold tabular-nums text-foreground"
            aria-live="off"
          >
            {formatted.t}
          </span>
        </div>
      </div>
    </header>
  )
}
