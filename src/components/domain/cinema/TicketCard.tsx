'use client';

import { QRCodeSVG } from 'qrcode.react';
import { FiCheck, FiCopy, FiStar } from 'react-icons/fi';
import { useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';
import type { Ticket, TicketStatus } from '@/interfaces';
import { formatDateTime, formatSeatLabel } from '@/lib';

export interface TicketCardProps {
  ticket: Ticket;
  movieTitle?: string;
  roomName?: string;
  startTime?: string;
}

const STATUS_BADGE: Record<TicketStatus, { label: string; variant: 'success' | 'info' | 'danger' }> =
  {
    VALID: { label: 'Vigente', variant: 'success' },
    USED: { label: 'Utilizada', variant: 'info' },
    CANCELLED: { label: 'Anulada', variant: 'danger' },
  };

export function TicketCard({ ticket, movieTitle, roomName, startTime }: TicketCardProps) {
  const [copied, setCopied] = useState(false);
  const statusInfo = STATUS_BADGE[ticket.status];
  const seatLabel = ticket.seat ? formatSeatLabel(ticket.seat.row, ticket.seat.column) : '—';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <Card className="overflow-hidden border-[var(--border-strong)]">
      <div className="flex flex-col sm:flex-row">
        {/* Left: Ticket info */}
        <div className="flex-1 space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-mono text-base font-bold text-rose-300">
                Asiento {seatLabel}
              </span>
              {ticket.seat?.type === 'VIP' && (
                <Badge variant="gold" size="sm">
                  <FiStar className="h-3 w-3" aria-hidden="true" />
                  VIP
                </Badge>
              )}
            </div>
            <Badge variant={statusInfo.variant} size="md" dot>
              {statusInfo.label}
            </Badge>
          </div>

          {movieTitle && (
            <p className="text-base font-semibold text-[var(--text-primary)]">{movieTitle}</p>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
            {roomName && <span>Sala: {roomName}</span>}
            {startTime && <span>Función: {formatDateTime(startTime)}</span>}
          </div>

          {ticket.usedAt && (
            <p className="text-xs text-sky-300">
              Ingreso registrado: {formatDateTime(ticket.usedAt)}
            </p>
          )}

          <div className="pt-2">
            <p className="mb-1 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Código único de boleta
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)]">
                {ticket.code}
              </code>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyCode}
                leftIcon={copied ? <FiCheck className="h-3.5 w-3.5" /> : <FiCopy className="h-3.5 w-3.5" />}
              >
                {copied ? 'Copiado' : 'Copiar'}
              </Button>
            </div>
          </div>
        </div>

        {/* Right: QR Code */}
        <div className="flex flex-col items-center justify-center border-t border-dashed border-[var(--border-strong)] bg-[var(--bg-primary)]/50 p-5 sm:w-44 sm:border-t-0 sm:border-l">
          <div className="rounded-xl bg-white p-2.5 shadow">
            <QRCodeSVG value={ticket.code} size={112} level="M" />
          </div>
          <span className="mt-2 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
            Presentar en sala
          </span>
        </div>
      </div>
    </Card>
  );
}
