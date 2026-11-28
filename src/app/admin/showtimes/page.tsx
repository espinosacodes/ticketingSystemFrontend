'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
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
  Select,
  type DataTableColumn,
} from '@/components/ui';
import type { Movie, Room, Showtime } from '@/interfaces';
import {
  formatCurrency,
  formatDateTime,
  parseApiError,
  toDateTimeLocalInput,
  validatePositiveNumber,
} from '@/lib';
import { moviesService, roomsService, showtimesService } from '@/services';
import { useUiStore } from '@/store';

const PAGE_SIZE = 8;

export default function AdminShowtimesPage() {
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [showtimes, setShowtimes] = useState<Showtime[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState<Showtime | null>(null);
  const [movieId, setMovieId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startTimeLocal, setStartTimeLocal] = useState('');
  const [price, setPrice] = useState('15000');
  const [formErrors, setFormErrors] = useState<Record<string, string | undefined>>({});
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirm
  const [deletingShowtime, setDeletingShowtime] = useState<Showtime | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [showtimesData, moviesRes, roomsData] = await Promise.all([
          showtimesService.findAll(),
          moviesService.findAll({ limit: 100, offset: 0 }),
          roomsService.findAll(),
        ]);
        if (!cancelled) {
          setShowtimes(showtimesData);
          setMovies(moviesRes.data);
          setRooms(roomsData);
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
    setEditingShowtime(null);
    setMovieId(movies[0]?.id ?? '');
    setRoomId(rooms[0]?.id ?? '');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(19, 0, 0, 0);
    setStartTimeLocal(toDateTimeLocalInput(tomorrow.toISOString()));
    setPrice('15000');
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (showtime: Showtime) => {
    setEditingShowtime(showtime);
    setMovieId(showtime.movie?.id ?? '');
    setRoomId(showtime.room?.id ?? '');
    setStartTimeLocal(toDateTimeLocalInput(showtime.startTime));
    setPrice(String(Number(showtime.price)));
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormServerError(null);

    const priceNum = Number(price);
    const errors: Record<string, string | undefined> = {
      movieId: !movieId ? 'Selecciona una película.' : undefined,
      roomId: !roomId ? 'Selecciona una sala.' : undefined,
      startTimeLocal: !startTimeLocal ? 'Define la fecha y hora de inicio.' : undefined,
      price: validatePositiveNumber(priceNum, 'El precio') ?? undefined,
    };

    if (Object.values(errors).some(Boolean)) {
      setFormErrors(errors);
      return;
    }

    const isoStartTime = new Date(startTimeLocal).toISOString();
    const payload = {
      movieId,
      roomId,
      startTime: isoStartTime,
      price: priceNum,
    };

    setFormErrors({});
    setIsSaving(true);
    try {
      if (editingShowtime) {
        await showtimesService.update(editingShowtime.id, payload);
        successToast('Función actualizada correctamente.');
      } else {
        await showtimesService.create(payload);
        successToast('Función programada exitosamente.');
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
    if (!deletingShowtime) return;
    setIsDeleting(true);
    try {
      await showtimesService.remove(deletingShowtime.id);
      successToast('Función eliminada correctamente.');
      setDeletingShowtime(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      errorToast(parseApiError(err).message, 'No se pudo eliminar la función');
      setDeletingShowtime(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const paginated = showtimes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<Showtime>[] = [
    {
      key: 'movie',
      header: 'Película',
      render: (s) => <span className="font-semibold text-[var(--text-primary)]">{s.movie?.title ?? '—'}</span>,
    },
    {
      key: 'room',
      header: 'Sala',
      render: (s) => <Badge variant="info">{s.room?.name ?? '—'}</Badge>,
    },
    {
      key: 'startTime',
      header: 'Fecha y hora',
      render: (s) => <span className="text-xs">{formatDateTime(s.startTime)}</span>,
    },
    {
      key: 'price',
      header: 'Precio base',
      render: (s) => (
        <span className="font-semibold text-amber-400">{formatCurrency(s.price)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (s) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(s)}
            leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
          >
            Editar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeletingShowtime(s)}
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
        title="Gestión de funciones (RF5)"
        subtitle="Programa horarios asociando películas, salas y precio base de boletería."
        actions={
          <Button
            onClick={openCreateModal}
            disabled={movies.length === 0 || rooms.length === 0}
            leftIcon={<FiPlus className="h-4 w-4" />}
          >
            Nueva función
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={paginated}
        getRowKey={(s) => s.id}
        isLoading={isLoading}
        emptyTitle="No hay funciones programadas"
        emptyDescription="Programa una nueva función eligiendo película, sala y fecha."
        emptyAction={
          movies.length > 0 && rooms.length > 0 ? (
            <Button onClick={openCreateModal}>Programar función</Button>
          ) : undefined
        }
      />

      <Pagination
        currentPage={page}
        totalItems={showtimes.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editingShowtime ? 'Editar función' : 'Programar nueva función'}
        size="md"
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

          <Select
            label="Película"
            placeholder="Selecciona una película"
            value={movieId}
            onChange={(e) => setMovieId(e.target.value)}
            error={formErrors.movieId}
            options={movies.map((m) => ({ value: m.id, label: m.title }))}
            required
          />

          <Select
            label="Sala"
            placeholder="Selecciona una sala"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            error={formErrors.roomId}
            options={rooms.map((r) => ({
              value: r.id,
              label: `${r.name} (${r.capacity} sillas)`,
            }))}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Fecha y hora de inicio"
              type="datetime-local"
              value={startTimeLocal}
              onChange={(e) => setStartTimeLocal(e.target.value)}
              error={formErrors.startTimeLocal}
              required
            />
            <Input
              label="Precio base (COP)"
              type="number"
              min={1}
              step="100"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              error={formErrors.price}
              required
            />
          </div>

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
              {editingShowtime ? 'Guardar cambios' : 'Crear función'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingShowtime)}
        onClose={() => setDeletingShowtime(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar función"
        message={`¿Seguro que deseas eliminar la función de "${deletingShowtime?.movie?.title}"? Las funciones con reservas asociadas no pueden eliminarse.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
      />
    </div>
  );
}
