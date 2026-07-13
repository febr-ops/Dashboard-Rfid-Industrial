"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  type AntennaState,
  type RfidRecord,
  type SystemStatus,
  type AntennaReading,
} from "@/lib/rfid-types"

export interface ReaderStats {
  uniqueTags: number
  totalReads: number
  tagReadRate: number
  paTemperature: number | null
  paVCC: number | null
  inventoryRunning: boolean
  // por EPC: { rssi, rssiMin, rssiMax, reads }
  tagStats: Map<string, { rssi: number; rssiMin: number; rssiMax: number; reads: number }>
}

export interface RfidStreamState {
  status: SystemStatus
  total: number
  antennaA: AntennaState
  antennaB: AntennaState
  readingA: AntennaReading | null
  readingB: AntennaReading | null
  flowPhase: "idle" | "entering" | "exited"
  records: RfidRecord[]
  wsConnected: boolean
  readerStats: ReaderStats
  connectWs: () => void
  disconnectWs: () => void
  startInventory: () => Promise<void>
  stopInventory: () => Promise<void>
  clearStats: () => void
}

const WS_URL = "ws://192.168.4.1:8080/rfid"
const HTTP_BASE = "http://192.168.4.1"
const DEBOUNCE_MS = 2000

function shortIdFromEpc(epc: string): string {
  return `#${epc.slice(-6)}`
}

function nowTimeString(): string {
  const now = new Date()
  return `${now.getHours().toString().padStart(2, "0")}:${now
    .getMinutes()
    .toString()
    .padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`
}

const INITIAL_STATS: ReaderStats = {
  uniqueTags: 0,
  totalReads: 0,
  tagReadRate: 0,
  paTemperature: null,
  paVCC: null,
  inventoryRunning: false,
  tagStats: new Map(),
}

export function useRfidStream(): RfidStreamState {
  const [status, setStatus] = useState<SystemStatus>("connecting")
  const [wsConnected, setWsConnected] = useState(false)
  const [total, setTotal] = useState(0)
  const [antennaA, setAntennaA] = useState<AntennaState>("idle")
  const [antennaB, setAntennaB] = useState<AntennaState>("idle")
  const [readingA, setReadingA] = useState<AntennaReading | null>(null)
  const [readingB, setReadingB] = useState<AntennaReading | null>(null)
  const [flowPhase, setFlowPhase] = useState<RfidStreamState["flowPhase"]>("idle")
  const [records, setRecords] = useState<RfidRecord[]>([])
  const [readerStats, setReaderStats] = useState<ReaderStats>(INITIAL_STATS)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const manualDisconnect = useRef(false)
  const lastReadRef = useRef<Record<string, number>>({})
  const antennaTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  const countedEpcsRef = useRef<Set<string>>(new Set())

  const scheduleAntennaIdle = useCallback((which: "A" | "B", ms: number) => {
    const t = setTimeout(() => {
      if (which === "A") setAntennaA("idle")
      else setAntennaB("idle")
    }, ms)
    antennaTimers.current.push(t)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setReadingA((r) => (r ? { ...r, secondsAgo: r.secondsAgo + 1 } : r))
      setReadingB((r) => (r ? { ...r, secondsAgo: r.secondsAgo + 1 } : r))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const handleTagRead = useCallback(
    (epc: string, antenna: number, rssiRaw: number) => {
      const key = `${epc}-${antenna}`
      const now = Date.now()
      const lastTime = lastReadRef.current[key]
      if (lastTime && now - lastTime < DEBOUNCE_MS) return
      lastReadRef.current[key] = now

      // RSSI vem em centésimos de dBm (ex: -6232 = -62.32 dBm)
      const rssi = rssiRaw / 100

      const shortId = shortIdFromEpc(epc)
      const time = nowTimeString()
      const antennaName = antenna === 1 ? "Antena A" : "Antena B"

      // Atualiza stats por tag (rssi, min, max, reads)
      setReaderStats((prev) => {
        const next = new Map(prev.tagStats)
        const existing = next.get(epc)
        if (existing) {
          next.set(epc, {
            rssi,
            rssiMin: Math.min(existing.rssiMin, rssi),
            rssiMax: Math.max(existing.rssiMax, rssi),
            reads: existing.reads + 1,
          })
        } else {
          next.set(epc, { rssi, rssiMin: rssi, rssiMax: rssi, reads: 1 })
        }
        return {
          ...prev,
          uniqueTags: next.size,
          totalReads: prev.totalReads + 1,
          tagStats: next,
        }
      })

      if (antenna === 1) {
        setAntennaA("detecting")
        setFlowPhase("entering")
        scheduleAntennaIdle("A", 1500)
        setAntennaA("confirmed")
        setReadingA({ shortId, secondsAgo: 0 })

        setRecords((prev) => {
          const existing = prev.find((r) => r.epc === epc)
          if (existing) {
            return prev.map((r) =>
              r.epc === epc
                ? { ...r, lastAntenna: antennaName, time, timestamp: now, status: "entered" as const, readCount: r.readCount + 1 }
                : r,
            )
          }
          return [{ epc, lastAntenna: antennaName, time, timestamp: now, status: "entered" as const, readCount: 1 }, ...prev]
        })
      } else if (antenna === 2) {
        setAntennaB("detecting")
        scheduleAntennaIdle("B", 1500)
        setAntennaB("confirmed")
        setFlowPhase("exited")
        setReadingB({ shortId, secondsAgo: 0 })

        setRecords((prev) => {
          const existing = prev.find((r) => r.epc === epc)
          if (existing) {
            if (!countedEpcsRef.current.has(epc)) {
              countedEpcsRef.current.add(epc)
              setTotal((t) => t + 1)
            }
            return prev.map((r) =>
              r.epc === epc
                ? { ...r, lastAntenna: antennaName, time, timestamp: now, status: "exited" as const, readCount: r.readCount + 1 }
                : r,
            )
          }
          if (!countedEpcsRef.current.has(epc)) {
            countedEpcsRef.current.add(epc)
            setTotal((t) => t + 1)
          }
          return [{ epc, lastAntenna: antennaName, time, timestamp: now, status: "exited" as const, readCount: 1 }, ...prev]
        })

        setTimeout(() => setFlowPhase("idle"), 1500)
      }
    },
    [scheduleAntennaIdle],
  )

  const handleStatusMessage = useCallback((data: Record<string, unknown>) => {
    setReaderStats((prev) => ({
      ...prev,
      tagReadRate: typeof data.tagReadRate === "number" ? data.tagReadRate : prev.tagReadRate,
      paTemperature: typeof data.paTemperature === "number" ? data.paTemperature : prev.paTemperature,
      paVCC: typeof data.paVCC === "number" ? data.paVCC / 1000 : prev.paVCC, // mV → V
      inventoryRunning: typeof data.inventoryRunning === "number"
        ? data.inventoryRunning === 1
        : prev.inventoryRunning,
    }))
  }, [])

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        setStatus("online")
        setWsConnected(true)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as Record<string, unknown>
          if (typeof data.epc === "string" && typeof data.antenna === "number") {
            // Mensagem de tag
            handleTagRead(data.epc, data.antenna, typeof data.rssi === "number" ? data.rssi : 0)
          } else if ("inventoryRunning" in data || "paTemperature" in data) {
            // Mensagem de status do leitor
            handleStatusMessage(data)
          }
        } catch {
          // ignora mensagens não-JSON
        }
      }

      ws.onerror = () => {
        setStatus("offline")
        setWsConnected(false)
      }

      ws.onclose = () => {
        setStatus("offline")
        setWsConnected(false)
        if (!manualDisconnect.current) {
          reconnectTimer.current = setTimeout(connect, 3000)
        }
      }
    } catch {
      setStatus("offline")
      setWsConnected(false)
      if (!manualDisconnect.current) {
        reconnectTimer.current = setTimeout(connect, 3000)
      }
    }
  }, [handleTagRead, handleStatusMessage])

  useEffect(() => {
    manualDisconnect.current = false
    connect()
    return () => {
      wsRef.current?.close()
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
      antennaTimers.current.forEach(clearTimeout)
      antennaTimers.current = []
    }
  }, [connect])

  const connectWs = useCallback(() => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    manualDisconnect.current = false
    setStatus("connecting")
    connect()
  }, [connect])

  const disconnectWs = useCallback(() => {
    manualDisconnect.current = true
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    wsRef.current?.close()
    setStatus("offline")
    setWsConnected(false)
  }, [])

  const startInventory = useCallback(async () => {
    try {
      await fetch(`/api/inventory`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configuration: { running: true } }),
      })
      setReaderStats((prev) => ({ ...prev, inventoryRunning: true }))
    } catch {
      // falha silenciosa
    }
  }, [])

  const stopInventory = useCallback(async () => {
    try {
      await fetch(`/api/inventory`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configuration: { running: false } }),
      })
      setReaderStats((prev) => ({ ...prev, inventoryRunning: false }))
    } catch {
      // falha silenciosa
    }
  }, [])

  const clearStats = useCallback(() => {
    setReaderStats((prev) => ({
      ...INITIAL_STATS,
      // mantém temp e vcc que vêm do leitor
      paTemperature: prev.paTemperature,
      paVCC: prev.paVCC,
      inventoryRunning: prev.inventoryRunning,
    }))
    lastReadRef.current = {}
  }, [])

  return {
    status,
    total,
    antennaA,
    antennaB,
    readingA,
    readingB,
    flowPhase,
    records,
    wsConnected,
    readerStats,
    connectWs,
    disconnectWs,
    startInventory,
    stopInventory,
    clearStats,
  }
}