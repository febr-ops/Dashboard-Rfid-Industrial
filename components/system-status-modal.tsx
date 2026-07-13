"use client"

import { useState, useEffect } from "react"
import {
  Activity,
  Wifi,
  WifiOff,
  Play,
  Square,
  RefreshCw,
  Radio,
  Cpu,
  Thermometer,
  Zap,
  Trash2,
} from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SystemStatus } from "@/lib/rfid-types"
import type { ReaderStats } from "@/hooks/use-rfid-stream"

interface SystemStatusModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  status: SystemStatus
  wsConnected: boolean
  readerStats: ReaderStats
  onConnectWs: () => void
  onDisconnectWs: () => void
  onStartInventory: () => Promise<void>
  onStopInventory: () => Promise<void>
  onClearStats: () => void
}

function StatusDot({ active, color }: { active: boolean; color: string }) {
  return (
    <span className="relative flex h-3 w-3 items-center justify-center">
      {active && (
        <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", color)} />
      )}
      <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", color)} />
    </span>
  )
}

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-2.5">
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={cn("text-sm font-medium text-foreground", mono && "font-mono")}>{value}</span>
    </div>
  )
}

export function SystemStatusModal({
  open,
  onOpenChange,
  status,
  wsConnected,
  readerStats,
  onConnectWs,
  onDisconnectWs,
  onStartInventory,
  onStopInventory,
  onClearStats,
}: SystemStatusModalProps) {
  const [loadingInventory, setLoadingInventory] = useState(false)
  const [uptime, setUptime] = useState(0)

  useEffect(() => {
    if (!wsConnected) { setUptime(0); return }
    const i = setInterval(() => setUptime((s) => s + 1), 1000)
    return () => clearInterval(i)
  }, [wsConnected])

  function formatUptime(s: number) {
    const m = Math.floor(s / 60)
    const h = Math.floor(m / 60)
    if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`
    if (m > 0) return `${m}m ${s % 60}s`
    return `${s}s`
  }

  async function handleInventoryToggle() {
    setLoadingInventory(true)
    try {
      if (readerStats.inventoryRunning) await onStopInventory()
      else await onStartInventory()
    } finally {
      setLoadingInventory(false)
    }
  }

  // Monta rows da tabela de tags (top 5 por leituras)
  const tagRows = Array.from(readerStats.tagStats.entries())
    .sort((a, b) => b[1].reads - a[1].reads)
    .slice(0, 5)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border p-6">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-primary" />
            Status do Sistema
          </DialogTitle>
        </DialogHeader>

        <div className="max-h-[80vh] overflow-y-auto">
          <div className="space-y-5 p-6">

            {/* Informações do leitor */}
            <section>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Cpu className="h-3.5 w-3.5" />
                Informações do Leitor
              </div>
              <div className="space-y-2">
                <InfoRow label="Modelo" value="EZ700" />
                <InfoRow label="Firmware" value="0.8.70.0" mono />
                <InfoRow label="Região RFID" value="BRAZIL" />
                <InfoRow label="Endereço IP" value="192.168.4.1" mono />
              </div>
            </section>

            {/* Status WebSocket + Inventory */}
            <section>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Radio className="h-3.5 w-3.5" />
                Conexão
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <StatusDot active={wsConnected} color={wsConnected ? "bg-emerald-500" : "bg-red-500"} />
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">WebSocket</span>
                  </div>
                  <span className={cn("text-sm font-medium", wsConnected ? "text-emerald-500" : "text-red-500")}>
                    {status === "connecting" ? "Conectando…" : wsConnected ? "Conectado" : "Desconectado"}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <StatusDot
                      active={readerStats.inventoryRunning}
                      color={readerStats.inventoryRunning ? "bg-emerald-500" : "bg-zinc-500"}
                    />
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Inventory</span>
                  </div>
                  <span className={cn("text-sm font-medium", readerStats.inventoryRunning ? "text-emerald-500" : "text-muted-foreground")}>
                    {readerStats.inventoryRunning ? "Running" : "Parado"}
                  </span>
                </div>
              </div>
            </section>

            {/* Métricas em tempo real */}
            <section>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Thermometer className="h-3.5 w-3.5" />
                Métricas
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Uptime", value: wsConnected ? formatUptime(uptime) : "—" },
                  { label: "Temp. PA", value: readerStats.paTemperature != null ? `${readerStats.paTemperature.toFixed(1)} °C` : "—" },
                  { label: "VCC PA", value: readerStats.paVCC != null ? `${readerStats.paVCC.toFixed(2)} V` : "—" },
                  { label: "Read rate", value: `${readerStats.tagReadRate} /s` },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
                    <p className="mt-0.5 font-mono text-sm font-medium text-foreground">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Tags únicas</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-foreground">{readerStats.uniqueTags}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total de leituras</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-foreground">{readerStats.totalReads}</p>
                </div>
              </div>
            </section>

            {/* Tabela RSSI por tag */}
            <section>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Radio className="h-3.5 w-3.5" />
                Últimas Tags — RSSI
              </div>

              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      {["EPC", "Rd", "RSSI", "RSSI max", "RSSI min"].map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-medium uppercase tracking-wider text-muted-foreground">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tagRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-muted-foreground">
                          N/A
                        </td>
                      </tr>
                    ) : (
                      tagRows.map(([epc, s]) => (
                        <tr key={epc} className="border-b border-border/50 last:border-0">
                          <td className="px-3 py-2 font-mono text-foreground">{epc}</td>
                          <td className="px-3 py-2 text-foreground">{s.reads}</td>
                          <td className="px-3 py-2 font-mono text-foreground">{s.rssi.toFixed(2)}</td>
                          <td className="px-3 py-2 font-mono text-foreground">{s.rssiMax.toFixed(2)}</td>
                          <td className="px-3 py-2 font-mono text-foreground">{s.rssiMin.toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Controles */}
            <section>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Zap className="h-3.5 w-3.5" />
                Controles
              </div>
              <div className="grid grid-cols-3 gap-3">
                {/* WebSocket */}
                {wsConnected ? (
                  <Button
                    variant="outline"
                    className="gap-2 border-red-500/30 text-red-500 hover:border-red-500/60 hover:bg-red-500/10 hover:text-red-400"
                    onClick={onDisconnectWs}
                  >
                    <WifiOff className="h-4 w-4" />
                    Desconectar
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="gap-2 border-emerald-500/30 text-emerald-500 hover:border-emerald-500/60 hover:bg-emerald-500/10 hover:text-emerald-400"
                    onClick={onConnectWs}
                    disabled={status === "connecting"}
                  >
                    {status === "connecting"
                      ? <RefreshCw className="h-4 w-4 animate-spin" />
                      : <Wifi className="h-4 w-4" />
                    }
                    {status === "connecting" ? "Conectando…" : "Conectar"}
                  </Button>
                )}

                {/* Inventory start/stop */}
                <Button
                  variant="outline"
                  className={cn(
                    "gap-2",
                    readerStats.inventoryRunning
                      ? "border-amber-500/30 text-amber-500 hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-400"
                      : "border-primary/30 text-primary hover:border-primary/60 hover:bg-primary/10",
                  )}
                  onClick={handleInventoryToggle}
                  disabled={!wsConnected || loadingInventory}
                >
                  {loadingInventory
                    ? <RefreshCw className="h-4 w-4 animate-spin" />
                    : readerStats.inventoryRunning
                      ? <Square className="h-4 w-4" />
                      : <Play className="h-4 w-4" />
                  }
                  {readerStats.inventoryRunning ? "Stop" : "Start"}
                </Button>

                {/* Clear */}
                <Button
                  variant="outline"
                  className="gap-2 border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/60 hover:bg-muted/50"
                  onClick={onClearStats}
                >
                  <Trash2 className="h-4 w-4" />
                  Clear
                </Button>
              </div>
              {!wsConnected && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Conecte o WebSocket para controlar o inventory
                </p>
              )}
            </section>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}