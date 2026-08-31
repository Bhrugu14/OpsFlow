"use client";

import { useMemo, useState } from "react";
import { DndContext, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type TicketStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

export type TicketCard = {
  id: string;
  reference: string;
  title: string;
  status: TicketStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  customer: string;
  assignee: string;
};

const columns: Array<{ id: TicketStatus; label: string }> = [
  { id: "BACKLOG", label: "Backlog" },
  { id: "TODO", label: "Todo" },
  { id: "IN_PROGRESS", label: "In progress" },
  { id: "IN_REVIEW", label: "Review" },
  { id: "DONE", label: "Done" }
];

const priorityClass: Record<TicketCard["priority"], string> = {
  LOW: "priorityLow",
  MEDIUM: "priorityMedium",
  HIGH: "priorityHigh",
  URGENT: "priorityUrgent"
};

export function KanbanBoard({
  initialTickets,
  organizationId
}: {
  initialTickets: TicketCard[];
  organizationId: string;
}) {
  const [tickets, setTickets] = useState(initialTickets);

  const grouped = useMemo(() => {
    return columns.reduce<Record<TicketStatus, TicketCard[]>>(
      (acc, column) => {
        acc[column.id] = tickets.filter((ticket) => ticket.status === column.id);
        return acc;
      },
      { BACKLOG: [], TODO: [], IN_PROGRESS: [], IN_REVIEW: [], DONE: [] }
    );
  }, [tickets]);

  function handleDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over?.id ? String(event.over.id) : null;
    if (!overId) return;

    const nextStatus = columns.find((column) => column.id === overId)?.id;
    if (!nextStatus) return;

    const snapshot = tickets;
    const position = grouped[nextStatus].length;
    setTickets((current) =>
      current.map((ticket) => (ticket.id === activeId ? { ...ticket, status: nextStatus } : ticket))
    );

    fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationId, ticketId: activeId, status: nextStatus, position })
    })
      .then((response) => {
        if (!response.ok) setTickets(snapshot);
      })
      .catch(() => {
        setTickets(snapshot);
      });
  }

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="kanbanBoard">
        {columns.map((column) => (
          <KanbanColumn key={column.id} id={column.id} label={column.label} tickets={grouped[column.id]} />
        ))}
      </div>
    </DndContext>
  );
}

function KanbanColumn({ id, label, tickets }: { id: TicketStatus; label: string; tickets: TicketCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section ref={setNodeRef} className={`kanbanColumn ${isOver ? "columnOver" : ""}`}>
      <div className="columnHeader">
        <h2>{label}</h2>
        <span>{tickets.length}</span>
      </div>
      <SortableContext items={tickets.map((ticket) => ticket.id)} strategy={verticalListSortingStrategy}>
        <div className="ticketStack">
          {tickets.map((ticket) => (
            <SortableTicket key={ticket.id} ticket={ticket} />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}

function SortableTicket({ ticket }: { ticket: TicketCard }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: ticket.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`ticketCard ${isDragging ? "dragging" : ""}`}
      {...attributes}
      {...listeners}
    >
      <div className="ticketMeta">
        <span>{ticket.reference}</span>
        <span className={priorityClass[ticket.priority]}>{ticket.priority}</span>
      </div>
      <h3>{ticket.title}</h3>
      <div className="ticketFooter">
        <span>{ticket.customer}</span>
        <span>{ticket.assignee}</span>
      </div>
    </article>
  );
}
