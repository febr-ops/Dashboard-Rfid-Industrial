import type { RfidRecord, TagStatus, AntennaName } from "./rfid-types"

const STATUS_POOL: TagStatus[] = [
  "entered",
  "exited",
  "exited",
  "exited",
  "entering",
  "error",
]

function pad(n: number): string {
  return n.toString().padStart(2, "0")
}

function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// ── Prefixos base de cada tipo de tag ──────────────────────────────────────
const TAG_PREFIXES = [
  "E2801190A503006127A8",
  "E28011B000000C400000",
  "3034000000000C400000",
  "3034000000000C400000",
] as const

const TAG_SUFFIX_BASES = ["8F66", "0075", "0074", "008B"] as const

function generateEpcsForPrefix(prefix: string, baseSuffix: string, count = 20): string[] {
  const epcs: string[] = []
  const baseNum = parseInt(baseSuffix, 16)
  for (let i = 0; i < count; i++) {
    const suffix = (baseNum + i).toString(16).toUpperCase().padStart(4, "0")
    epcs.push(`${prefix}${suffix}`)
  }
  return epcs
}

// Pool global com todos os 80 EPCs reais (4 tipos × 20)
export const ALL_EPCS: string[] = [
  ...generateEpcsForPrefix(TAG_PREFIXES[0], TAG_SUFFIX_BASES[0]),
  ...generateEpcsForPrefix(TAG_PREFIXES[1], TAG_SUFFIX_BASES[1]),
  ...generateEpcsForPrefix(TAG_PREFIXES[2], TAG_SUFFIX_BASES[2]),
  ...generateEpcsForPrefix(TAG_PREFIXES[3], TAG_SUFFIX_BASES[3]),
]

/**
 * Retorna um EPC aleatório do pool de tags reais.
 * Usado pelo runCycle do hook para gerar novos eventos.
 */
export function pickRandomEpc(): string {
  return ALL_EPCS[Math.floor(Math.random() * ALL_EPCS.length)]
}

/**
 * Gera registros RFID com EPCs reais no formato hexadecimal.
 * Por padrão usa todos os 80 EPCs do pool.
 */
export function generateMockRecords(count = ALL_EPCS.length): RfidRecord[] {
  const records: RfidRecord[] = []
  const now = Date.now()

  const epcsToUse = ALL_EPCS.slice(0, count)

  epcsToUse.forEach((epc, i) => {
    const offset = i * (7000 + Math.floor(Math.random() * 40000))
    const timestamp = now - offset
    const status = STATUS_POOL[Math.floor(Math.random() * STATUS_POOL.length)]
    const lastAntenna: AntennaName =
      status === "exited" || status === "error" ? "Antena B" : "Antena A"

    records.push({
      epc,
      lastAntenna,
      time: formatTime(new Date(timestamp)),
      timestamp,
      status,
    })
  })

  return records.sort((a, b) => b.timestamp - a.timestamp)
}

const HEX = "0123456789ABCDEF"

/** Gera um identificador curto no formato #65A89F */
export function randomShortId(): string {
  let id = "#"
  for (let i = 0; i < 6; i++) {
    id += HEX[Math.floor(Math.random() * HEX.length)]
  }
  return id
}