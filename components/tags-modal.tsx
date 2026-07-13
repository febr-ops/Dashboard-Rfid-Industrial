"use client"

import { useMemo, useState } from "react"
import {
  Search,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Tag,
} from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { cn } from "@/lib/utils"

import {
  STATUS_LABEL,
  type RfidRecord,
  type TagStatus,
} from "@/lib/rfid-types"

interface TagsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  records: RfidRecord[]
}

const PAGE_SIZE = 8

const STATUS_BADGE: Record<TagStatus, string> = {
  entering:
    "bg-flow-in/15 text-flow-in border-flow-in/30",
  entered:
    "bg-primary/15 text-primary border-primary/30",
  exited:
    "bg-status-online/15 text-status-online border-status-online/30",
  error:
    "bg-destructive/15 text-destructive border-destructive/30",
}

const STATUS_DOT: Record<TagStatus, string> = {
  entering: "bg-flow-in",
  entered: "bg-primary",
  exited: "bg-status-online",
  error: "bg-destructive",
}

export function TagsModal({
  open,
  onOpenChange,
  records,
}: TagsModalProps) {
  const [query, setQuery] = useState("")
  const [sortDesc, setSortDesc] = useState(true)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()

    const list = q
      ? records.filter((r) =>
          r.epc.toLowerCase().includes(q)
        )
      : records

    return [...list].sort((a, b) =>
      sortDesc
        ? b.timestamp - a.timestamp
        : a.timestamp - b.timestamp
    )
  }, [records, query, sortDesc])

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  )

  const currentPage = Math.min(page, totalPages)

  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-[1400px] overflow-hidden p-0 gap-0">
        <DialogHeader className="w-full border-b border-border p-6">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Tag className="h-5 w-5 text-primary" />
            Detalhamento das Tags RFID
          </DialogTitle>

          <DialogDescription>
            {filtered.length} registro(s)
            encontrados na esteira 01.
          </DialogDescription>
        </DialogHeader>

        <div className="w-full overflow-hidden p-6">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar por EPC..."
              className="pl-9"
            />
          </div>

          <div className="w-full overflow-hidden rounded-lg border border-border">
            <div className="max-h-[450px] overflow-y-auto">
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-20 bg-card">
                  <TableRow>
                    <TableHead className="w-[40%]">
                      ID da Tag (RFID)
                    </TableHead>

                    <TableHead className="w-[15%]">
                      Último Evento
                    </TableHead>

                    <TableHead className="w-[15%]">
                      <button
                        type="button"
                        onClick={() =>
                          setSortDesc((s) => !s)
                        }
                        className="flex items-center gap-1"
                      >
                        Horário

                        {sortDesc ? (
                          <ArrowDown className="h-4 w-4" />
                        ) : (
                          <ArrowUp className="h-4 w-4" />
                        )}
                      </button>
                    </TableHead>

                    <TableHead className="w-[15%]">
                      Leituras
                    </TableHead>

                    <TableHead className="w-[15%]">
                      Direção / Status
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-10 text-center text-muted-foreground"
                      >
                        Nenhuma tag encontrada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pageItems.map((r) => {
                      const count = r.readCount ?? 1

                      return (
                        <TableRow
                          key={`${r.epc}-${r.timestamp}`}
                        >
                          <TableCell className="font-mono text-sm font-medium">
                            {r.epc}
                          </TableCell>

                          <TableCell>
                            {r.lastAntenna}
                          </TableCell>

                          <TableCell className="font-mono">
                            {r.time}
                          </TableCell>

                          <TableCell>
                            {count > 1 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                                {count}×
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap",
                                STATUS_BADGE[r.status]
                              )}
                            >
                              <span
                                className={cn(
                                  "h-2 w-2 rounded-full",
                                  STATUS_DOT[r.status]
                                )}
                              />

                              {STATUS_LABEL[r.status]}
                            </span>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Página {currentPage} de {totalPages}
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage((p) =>
                    Math.max(1, p - 1)
                  )
                }
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Anterior
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  currentPage >= totalPages
                }
                onClick={() =>
                  setPage((p) =>
                    Math.min(totalPages, p + 1)
                  )
                }
              >
                Próxima
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}