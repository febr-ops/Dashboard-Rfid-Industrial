"use client"

import { useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { StatCards } from "@/components/stat-cards"
import { RealtimeFlow } from "@/components/realtime-flow"
import { TagsModal } from "@/components/tags-modal"
import { SystemStatusModal } from "@/components/system-status-modal"
import { useRfidStream } from "@/hooks/use-rfid-stream"

export default function Page() {
  const [modalOpen, setModalOpen] = useState(false)
  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const stream = useRfidStream()

  return (
    <main className="min-h-dvh bg-background">
      <DashboardHeader />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
        <StatCards
          total={stream.total}
          status={stream.status}
          onOpenDetails={() => setModalOpen(true)}
          onOpenStatus={() => setStatusModalOpen(true)}
        />

        <RealtimeFlow
          antennaA={stream.antennaA}
          antennaB={stream.antennaB}
          readingA={stream.readingA}
          readingB={stream.readingB}
          flowPhase={stream.flowPhase}
          paused={modalOpen || statusModalOpen}
        />
      </div>

      <TagsModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        records={stream.records}
      />

      <SystemStatusModal
        open={statusModalOpen}
        onOpenChange={setStatusModalOpen}
        status={stream.status}
        wsConnected={stream.wsConnected}
        readerStats={stream.readerStats}
        onConnectWs={stream.connectWs}
        onDisconnectWs={stream.disconnectWs}
        onStartInventory={stream.startInventory}
        onStopInventory={stream.stopInventory}
        onClearStats={stream.clearStats}
      />
    </main>
  )
}