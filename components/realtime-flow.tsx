"use client"

import { RadioTower, ArrowDownToLine, ArrowUpFromLine, Rss } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { AntennaState, AntennaReading } from "@/lib/rfid-types"

type FlowPhase = "idle" | "entering" | "exited"

interface RealtimeFlowProps {
  antennaA: AntennaState
  antennaB: AntennaState
  readingA: AntennaReading | null
  readingB: AntennaReading | null
  flowPhase: FlowPhase
  paused?: boolean
}

const STATE_STYLES: Record<
  AntennaState,
  { ring: string; bg: string; label: string; pulse: boolean }
> = {
  idle: {
    ring: "border-border",
    bg: "bg-secondary text-muted-foreground",
    label: "Ocioso",
    pulse: false,
  },
  detecting: {
    ring: "border-status-connecting",
    bg: "bg-status-connecting/15 text-status-connecting",
    label: "Detectando",
    pulse: true,
  },
  confirmed: {
    ring: "border-status-online",
    bg: "bg-status-online/15 text-status-online",
    label: "Confirmado",
    pulse: false,
  },
}

function Antenna({
  name,
  subtitle,
  Icon,
  state,
}: {
  name: string
  subtitle: string
  Icon: typeof ArrowDownToLine
  state: AntennaState
}) {
  const s = STATE_STYLES[state]
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="relative flex h-20 w-20 items-center justify-center">
        {s.pulse && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-status-connecting/40 ring-ping" />
        )}
        <span
          className={cn(
            "relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-colors duration-300",
            s.ring,
            s.bg,
          )}
        >
          <RadioTower className="h-8 w-8" aria-hidden="true" />
        </span>
      </span>
      <div className="text-center">
        <p className="text-sm font-bold tracking-wide text-foreground">
          {name}
        </p>
        <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
          <Icon className="h-3 w-3" aria-hidden="true" />
          {subtitle}
        </p>
        <span
          className={cn(
            "mt-1 inline-block text-[11px] font-medium uppercase tracking-wider",
            state === "idle"
              ? "text-muted-foreground"
              : state === "detecting"
                ? "text-status-connecting"
                : "text-status-online",
          )}
        >
          {s.label}
        </span>
      </div>
    </div>
  )
}

function ReadingCard({
  title,
  reading,
}: {
  title: string
  reading: AntennaReading | null
}) {
  return (
    <Card className="flex items-center justify-between gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 text-primary">
          <Rss className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {title} · Última Tag
          </p>
          <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
            {reading ? reading.shortId : "—"}
          </p>
        </div>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {reading
          ? reading.secondsAgo <= 0
            ? "agora"
            : `lida há ${reading.secondsAgo}s`
          : "aguardando"}
      </span>
    </Card>
  )
}

export function RealtimeFlow({
  antennaA,
  antennaB,
  readingA,
  readingB,
  flowPhase,
}: RealtimeFlowProps) {
  const badge =
    flowPhase === "entering"
      ? { label: "Entrando", cls: "bg-flow-in/15 text-flow-in border-flow-in/30", dot: "bg-flow-in" }
      : flowPhase === "exited"
        ? { label: "Saiu", cls: "bg-flow-out/15 text-flow-out border-flow-out/30", dot: "bg-flow-out" }
        : null

  return (
    <section aria-labelledby="flow-title">
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="flow-title"
          className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-foreground"
        >
          <span className="h-4 w-1 rounded-full bg-primary" />
          Fluxo em Tempo Real
        </h2>
        <div className="h-5">
          {badge && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                badge.cls,
              )}
            >
              <span className={cn("h-2 w-2 rounded-full", badge.dot)} />
              {badge.label}
            </span>
          )}
        </div>
      </div>

      <Card className="p-6">
        {/* Esteira com antenas */}
        <div className="flex items-center justify-between gap-2 sm:gap-6">
          <Antenna
            name="Antena A"
            subtitle="Entrada"
            Icon={ArrowDownToLine}
            state={antennaA}
          />

          {/* Esteira central */}
          <div className="relative flex-1">
            <div className="relative h-10 overflow-hidden rounded-md border border-border bg-secondary">
              <div className="conveyor-belt absolute inset-0 opacity-70" />
              {/* Big bag em trânsito */}
              {flowPhase !== "idle" && (
                <span className="flow-dot absolute top-1/2 h-6 w-6 rounded-sm border border-primary/60 bg-primary/80 shadow-[0_0_10px_2px_var(--primary)]" />
              )}
            </div>
            <p className="mt-2 text-center text-[11px] uppercase tracking-widest text-muted-foreground">
              Esteira Transportadora
            </p>
          </div>

          <Antenna
            name="Antena B"
            subtitle="Saída"
            Icon={ArrowUpFromLine}
            state={antennaB}
          />
        </div>

        {/* Cards de última leitura */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ReadingCard title="Antena A" reading={readingA} />
          <ReadingCard title="Antena B" reading={readingB} />
        </div>
      </Card>
    </section>
  )
}
