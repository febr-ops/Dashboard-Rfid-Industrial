"use client"

import { Package, ChevronRight, Activity } from "lucide-react"
import { Card } from "@/components/ui/card"
import type { SystemStatus } from "@/lib/rfid-types"
import { cn } from "@/lib/utils"

interface StatCardsProps {
  total: number
  status: SystemStatus
  onOpenDetails: () => void
  onOpenStatus: () => void
}

const STATUS_CONFIG: Record<
  SystemStatus,
  { label: string; dot: string; text: string; glow: string; desc: string }
> = {
  online: {
    label: "ONLINE",
    dot: "bg-status-online",
    text: "text-status-online",
    glow: "shadow-[0_0_12px_2px_var(--status-online)]",
    desc: "Recepção de eventos ativa",
  },
  offline: {
    label: "OFFLINE",
    dot: "bg-status-offline",
    text: "text-status-offline",
    glow: "",
    desc: "Sem comunicação com os leitores",
  },
  connecting: {
    label: "CONECTANDO",
    dot: "bg-status-connecting",
    text: "text-status-connecting",
    glow: "",
    desc: "Estabelecendo conexão com os leitores…",
  },
}

export function StatCards({
  total,
  status,
  onOpenDetails,
  onOpenStatus,
}: StatCardsProps) {
  const cfg = STATUS_CONFIG[status]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* Card 1 – Total de Big Bags */}
      <Card
        role="button"
        tabIndex={0}
        onClick={onOpenDetails}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpenDetails()
          }
        }}
        className="group cursor-pointer p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/10"
        aria-label="Total de Big Bags. Clique para visualizar detalhes."
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
            Total de Big Bags
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
        </div>
        <p className="mt-4 font-mono text-5xl font-bold tabular-nums tracking-tight text-primary sm:text-6xl">
          {total.toLocaleString("pt-BR")}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Clique para visualizar detalhes
        </p>
      </Card>

      {/* Card 2 – Status do Sistema (clicável) */}
      <Card
        role="button"
        tabIndex={0}
        onClick={onOpenStatus}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpenStatus()
          }
        }}
        className="group flex cursor-pointer flex-col p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/10"
        aria-label="Status do Sistema. Clique para gerenciar conexão."
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            Status do Sistema
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
        </div>

        <div className="flex flex-1 items-center gap-4 pt-6">
          <span className="relative flex h-5 w-5 items-center justify-center">
            {status === "online" && (
              <span className="absolute inline-flex h-full w-full rounded-full bg-status-online ring-ping" />
            )}
            <span
              className={cn(
                "relative inline-flex h-4 w-4 rounded-full",
                cfg.dot,
                cfg.glow,
              )}
            />
          </span>
          <span
            className={cn(
              "font-mono text-3xl font-bold tracking-wide sm:text-4xl",
              cfg.text,
            )}
            aria-live="polite"
          >
            {cfg.label}
          </span>
        </div>

        <p className="text-sm text-muted-foreground">{cfg.desc}</p>
      </Card>
    </div>
  )
}