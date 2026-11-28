'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiEdit2, FiPlus, FiStar, FiTrash2 } from 'react-icons/fi';
import {
  RoomLayoutEditor,
  seatPositionKey,
  vipKeysToSpecialSeats,
} from '@/components/domain/admin';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  Pagination,
  type DataTableColumn,
} from '@/components/ui';
import type { Room } from '@/interfaces';
import { parseApiError, validateRoomDimensions } from '@/lib';
import { roomsService } from '@/services';
import { useUiStore } from '@/store';

const PAGE_SIZE = 8;

export default function AdminRoomsPage() {
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [name, setName] = useState('');
  const [rows, setRows] = useState('8');
  const [columns, setColumns] = useState('10');
  const [vipKeys, setVipKeys] = useState<string[]>([]);
  const [formErrors, setFormErrors] = useState<Record<string, string | undefined>>({});
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirm
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await roomsService.findAll();
        if (!cancelled) {
          setRooms(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const openCreateModal = () => {
    setEditingRoom(null);
    setName('');
    setRows('6');
    setColumns('8');
    setVipKeys([]);
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (room: Room) => {
    setEditingRoom(room);
    setName(room.name);
    setRows(String(room.rows));
    setColumns(String(room.columns));
    const existingVip = (room.seats ?? [])
      .filter((s) => s.type === 'VIP')
      .map((s) => seatPositionKey(s.row, s.column));
    setVipKeys(existingVip);
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormServerError(null);

    const rowsNum = Number(rows);
    const colsNum = Number(columns);
    const dimError = validateRoomDimensions(rowsNum, colsNum);

    const errors: Record<string, string | undefined> = {
      name: !name.trim() ? 'El nombre de la sala es obligatorio.' : undefined,
      dimensions: dimError ?? undefined,
    };

    if (Object.values(errors).some(Boolean)) {
      setFormErrors(errors);
      return;
    }

    const specialSeats = vipKeysToSpecialSeats(vipKeys, rowsNum, colsNum);
    const hadVipBefore = Boolean(editingRoom?.seats?.some((s) => s.type === 'VIP'));
    const specialSeatsPayload =
      specialSeats.length > 0
        ? { specialSeats }
        : editingRoom && hadVipBefore
          ? { specialSeats: [{ row: 1, column: 1, type: 'NORMAL' as const }] }
          : {};

    const payload = {
      name: name.trim(),
      rows: rowsNum,
      columns: colsNum,
      ...specialSeatsPayload,
    };

    setFormErrors({});
    setIsSaving(true);
    try {
      if (editingRoom) {
        await roomsService.update(editingRoom.id, payload);
        successToast(`Sala "${payload.name}" actualizada.`);
      } else {
        await roomsService.create(payload);
        successToast(`Sala "${payload.name}" creada con ${rowsNum * colsNum} asientos.`);
      }
      setModalOpen(false);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFormServerError(parseApiError(err).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRoom) return;
    setIsDeleting(true);
    try {
      await roomsService.remove(deletingRoom.id);
      successToast(`Sala "${deletingRoom.name}" eliminada.`);
      setDeletingRoom(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      errorToast(parseApiError(err).message, 'No se pudo eliminar la sala');
      setDeletingRoom(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const paginated = rooms.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const tableColumns: DataTableColumn<Room>[] = [
    {
      key: 'name',
      header: 'Nombre de sala',
      render: (room) => <span className="font-semibold text-[var(--text-primary)]">{room.name}</span>,
    },
    {
      key: 'layout',
      header: 'Distribución',
      render: (room) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {room.rows} filas × {room.columns} cols
        </span>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacidad',
      render: (room) => <Badge variant="info">{room.capacity} asientos</Badge>,
    },
    {
      key: 'vip',
      header: 'Asientos VIP',
      render: (room) => {
        const vipCount = (room.seats ?? []).filter((s) => s.type === 'VIP').length;
        return (
          <Badge variant={vipCount > 0 ? 'gold' : 'muted'}>
            <FiStar className="h-3 w-3" aria-hidden="true" />
            {vipCount} VIP
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (room) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(room)}
            leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
          >
            Editar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeletingRoom(room)}
            leftIcon={<FiTrash2 className="h-3.5 w-3.5" />}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de salas y asientos (RF4)"
        subtitle="Configura salas, capacidad y marca interactivamente los asientos VIP."
        actions={
          <Button onClick={openCreateModal} leftIcon={<FiPlus className="h-4 w-4" />}>
            Nueva sala
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={tableColumns}
        data={paginated}
        getRowKey={(r) => r.id}
        isLoading={isLoading}
        emptyTitle="No hay salas registradas"
        emptyDescription="Crea la primera sala con su distribución de asientos."
        emptyAction={<Button onClick={openCreateModal}>Crear sala</Button>}
      />

      <Pagination
        currentPage={page}
        totalItems={rooms.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editingRoom ? `Editar ${editingRoom.name}` : 'Nueva sala de cine'}
        description={
          editingRoom
            ? 'Al modificar filas, columnas o asientos VIP se regenerará el mapa de asientos de la sala.'
            : undefined
        }
        size="lg"
        closeOnBackdrop={!isSaving}
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {formServerError && (
            <AlertBanner
              variant="error"
              message={formServerError}
              onDismiss={() => setFormServerError(null)}
            />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <Input
                label="Nombre de sala"
                placeholder="Sala IMAX 2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={formErrors.name}
                required
              />
            </div>
            <Input
              label="Filas (1–50)"
              type="number"
              min={1}
              max={50}
              value={rows}
              onChange={(e) => setRows(e.target.value)}
              required
            />
            <Input
              label="Columnas (1–50)"
              type="number"
              min={1}
              max={50}
              value={columns}
              onChange={(e) => setColumns(e.target.value)}
              required
            />
          </div>

          {formErrors.dimensions && (
            <AlertBanner variant="error" message={formErrors.dimensions} />
          )}

          <RoomLayoutEditor
            rows={Number(rows) || 0}
            columns={Number(columns) || 0}
            vipKeys={vipKeys}
            onChangeVipKeys={setVipKeys}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving}>
              {editingRoom ? 'Guardar cambios' : 'Crear sala'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingRoom)}
        onClose={() => setDeletingRoom(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar sala"
        message={`¿Deseas eliminar "${deletingRoom?.name}"? Las salas con funciones activas no pueden eliminarse.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
      />
    </div>
  );
}
