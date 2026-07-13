export type SystemStatus = "online" | "offline" | "connecting"

export type AntennaName = "Antena A" | "Antena B"

export type AntennaState = "idle" | "detecting" | "confirmed"

// Status do fluxo de uma tag
export type TagStatus = "entering" | "entered" | "exited" | "error"

export interface RfidRecord {
  /** Código EPC único da tag RFID */
  epc: string
  /** Última antena que registrou a tag */
  lastAntenna: AntennaName
  /** Horário do último evento (HH:MM:SS) */
  time: string
  /** Timestamp em ms para ordenação */
  timestamp: number
  /** Status atual do fluxo */
  status: TagStatus
  /** Quantas vezes essa tag foi lida na sessão */
  readCount: number
}

export interface AntennaReading {
  /** Identificador curto exibido (#65A89F) */
  shortId: string
  /** Segundos desde a leitura */
  secondsAgo: number
}

export const STATUS_LABEL: Record<TagStatus, string> = {
  entering: "Entrando",
  entered: "Entrou (Aguardando Saída)",
  exited: "Saiu (Fluxo Completo)",
  error: "Erro de Leitura",
}