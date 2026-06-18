"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  type AntennaState,
  type RfidRecord,
  type SystemStatus,
  type AntennaReading,
} from "@/lib/rfid-types"
import { randomShortId, pickRandomEpc } from "@/lib/mock-data"

export interface RfidStreamState {
  status: SystemStatus
  total: number
  antennaA: AntennaState
  antennaB: AntennaState
  readingA: AntennaReading | null
  readingB: AntennaReading | null
  flowPhase: "idle" | "entering" | "exited"
  records: RfidRecord[]
}

export function useRfidStream(): RfidStreamState {
  const [status, setStatus] = useState<SystemStatus>("connecting")
  // Começa em 0 — só incrementa quando uma Big Bag completa o fluxo (Antena B)
  const [total, setTotal] = useState(0)
  const [antennaA, setAntennaA] = useState<AntennaState>("idle")
  const [antennaB, setAntennaB] = useState<AntennaState>("idle")
  const [readingA, setReadingA] = useState<AntennaReading | null>(null)
  const [readingB, setReadingB] = useState<AntennaReading | null>(null)
  const [flowPhase, setFlowPhase] =
    useState<RfidStreamState["flowPhase"]>("idle")
  // Começa sem registros — tudo que aparecer foi lido nesta sessão
  const [records, setRecords] = useState<RfidRecord[]>([])

  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const schedule = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(fn, ms)
    timers.current.push(t)
    return t
  }, [])

  // Conexão inicial — sem dados históricos fictícios
  useEffect(() => {
    const t = setTimeout(() => setStatus("online"), 1500)
    return () => clearTimeout(t)
  }, [])

  // Incrementa "lida há Xs" das últimas leituras
  useEffect(() => {
    const interval = setInterval(() => {
      setReadingA((r) => (r ? { ...r, secondsAgo: r.secondsAgo + 1 } : r))
      setReadingB((r) => (r ? { ...r, secondsAgo: r.secondsAgo + 1 } : r))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Ciclo de simulação de uma Big Bag percorrendo a esteira
  const runCycle = useCallback(() => {
    if (status !== "online") return

    const shortId = randomShortId()
    const epc = pickRandomEpc()

    const now = new Date()
    const time = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`

    // --- Evento Antena A (entrada) ---
    setAntennaA("detecting")
    setFlowPhase("entering")

    schedule(() => {
      setAntennaA("confirmed")
      setReadingA({ shortId, secondsAgo: 0 })
      setRecords((prev) => [
        {
          epc,
          lastAntenna: "Antena A",
          time,
          timestamp: Date.now(),
          status: "entered",
        },
        ...prev,
      ])
    }, 700)

    schedule(() => setAntennaA("idle"), 1800)

    // --- Evento Antena B (saída) ---
    schedule(() => {
      setAntennaB("detecting")
    }, 2400)

    schedule(() => {
      setAntennaB("confirmed")
      setFlowPhase("exited")
      const outTime = new Date()
      const ot = `${outTime.getHours().toString().padStart(2, "0")}:${outTime
        .getMinutes()
        .toString()
        .padStart(2, "0")}:${outTime.getSeconds().toString().padStart(2, "0")}`
      setReadingB({ shortId, secondsAgo: 0 })
      setTotal((t) => t + 1)
      setRecords((prev) => {
        const updated = prev.map((r) =>
          r.epc === epc && r.status === "entered"
            ? { ...r, status: "exited" as const, lastAntenna: "Antena B" as const, time: ot }
            : r,
        )
        return updated
      })
    }, 3200)

    schedule(() => {
      setAntennaB("idle")
      setFlowPhase("idle")
    }, 4400)
  }, [status, schedule])

  // Dispara um novo ciclo periodicamente quando online
  useEffect(() => {
    if (status !== "online") return
    runCycle()
    const interval = setInterval(runCycle, 6000)
    return () => clearInterval(interval)
  }, [status, runCycle])

  // Limpa timers ao desmontar
  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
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
  }
}