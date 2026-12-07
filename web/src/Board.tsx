import { useState } from "react"
import type { ReactNode } from "react"

const doneLimit = 15

interface BoardProps<S extends string, T extends { id: number; status: S }> {
  columns: { status: S; title: string }[]
  items: T[]
  showEverything: boolean
  onMove: (item: T, status: S) => void
  onOpen: (item: T) => void
  card: (item: T) => ReactNode
  composer: (status: S, close: () => void) => ReactNode
}

export default function Board<S extends string, T extends { id: number; status: S }>(
  { columns, items, showEverything, onMove, onOpen, card, composer }: BoardProps<S, T>
) {
  const [addingTo, setAddingTo] = useState<S | null>(null)
  const [dragOver, setDragOver] = useState<S | null>(null)
  const [showAllDone, setShowAllDone] = useState(false)

  return (
    <main className="board">
      {columns.map(({ status, title }) => {
        const inColumn = items.filter((item) => item.status === status)
        if (status === "done") inColumn.reverse()
        const limited = status === "done" && !showAllDone && !showEverything
        const shown = limited ? inColumn.slice(0, doneLimit) : inColumn

        return (
          <section key={status} className={dragOver === status ? "column over" : "column"}
            onDragOver={(event) => { event.preventDefault(); setDragOver(status) }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragOver(null)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setDragOver(null)
              const id = Number(event.dataTransfer.getData("text/plain"))
              const item = items.find((candidate) => candidate.id === id)
              if (item && item.status !== status) onMove(item, status)
            }}>
            <h2>{title} <span>{inColumn.length}</span></h2>
            <div className="cards">
              {shown.map((item) => (
                <article key={item.id} className="card" draggable tabIndex={0} role="button"
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", String(item.id))}
                  onClick={() => onOpen(item)}
                  onKeyDown={(event) => { if (event.key === "Enter") onOpen(item) }}>
                  {card(item)}
                </article>
              ))}
              {limited && inColumn.length > doneLimit && (
                <button className="link" onClick={() => setShowAllDone(true)}>Show all {inColumn.length}</button>
              )}
            </div>
            {addingTo === status
              ? composer(status, () => setAddingTo(null))
              : <button className="link" onClick={() => setAddingTo(status)}>+ Add a card</button>}
          </section>
        )
      })}
    </main>
  )
}
