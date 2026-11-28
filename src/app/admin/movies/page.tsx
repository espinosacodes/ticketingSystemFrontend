'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiEdit2, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';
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
  Textarea,
  type DataTableColumn,
} from '@/components/ui';
import { useDebounce } from '@/hooks';
import type { CreateMoviePayload, Movie } from '@/interfaces';
import { formatDuration, parseApiError } from '@/lib';
import { moviesService } from '@/services';
import { useUiStore } from '@/store';

const PAGE_SIZE = 8;

const RATING_OPTIONS = [
  { value: 'TP', label: 'TP (Todo Público)' },
  { value: '+7', label: '+7' },
  { value: '+12', label: '+12' },
  { value: '+15', label: '+15' },
  { value: '+18', label: '+18' },
];

export default function AdminMoviesPage() {
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [movies, setMovies] = useState<Movie[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const debouncedSearch = useDebounce(search, 350);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [genre, setGenre] = useState('');
  const [rating, setRating] = useState('TP');
  const [formErrors, setFormErrors] = useState<Record<string, string | undefined>>({});
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete state
  const [deletingMovie, setDeletingMovie] = useState<Movie | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await moviesService.findAll({
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          title: debouncedSearch || undefined,
        });
        if (!cancelled) {
          setMovies(res.data);
          setTotal(res.total);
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
  }, [page, debouncedSearch, refreshTick]);

  const openCreateModal = () => {
    setEditingMovie(null);
    setTitle('');
    setSynopsis('');
    setDurationMinutes('120');
    setGenre('');
    setRating('TP');
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (movie: Movie) => {
    setEditingMovie(movie);
    setTitle(movie.title);
    setSynopsis(movie.synopsis);
    setDurationMinutes(String(movie.durationMinutes));
    setGenre(movie.genre);
    setRating(movie.rating ?? 'TP');
    setFormErrors({});
    setFormServerError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormServerError(null);

    const durationNum = Number(durationMinutes);
    const errors: Record<string, string | undefined> = {
      title: !title.trim() ? 'El título es obligatorio.' : undefined,
      synopsis: !synopsis.trim() ? 'La sinopsis es obligatoria.' : undefined,
      genre: !genre.trim() ? 'El género es obligatorio.' : undefined,
      durationMinutes:
        !Number.isInteger(durationNum) || durationNum < 1
          ? 'La duración debe ser un entero mayor o igual a 1 minuto.'
          : undefined,
    };

    if (Object.values(errors).some(Boolean)) {
      setFormErrors(errors);
      return;
    }

    const payload: CreateMoviePayload = {
      title: title.trim(),
      synopsis: synopsis.trim(),
      durationMinutes: durationNum,
      genre: genre.trim(),
      rating: rating.trim() || 'TP',
    };

    setFormErrors({});
    setIsSaving(true);
    try {
      if (editingMovie) {
        await moviesService.update(editingMovie.id, payload);
        successToast(`Película "${payload.title}" actualizada.`);
      } else {
        await moviesService.create(payload);
        successToast(`Película "${payload.title}" creada.`);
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
    if (!deletingMovie) return;
    setIsDeleting(true);
    try {
      await moviesService.remove(deletingMovie.id);
      successToast(`Película "${deletingMovie.title}" eliminada.`);
      setDeletingMovie(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      errorToast(parseApiError(err).message, 'No se pudo eliminar la película');
      setDeletingMovie(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: DataTableColumn<Movie>[] = [
    {
      key: 'title',
      header: 'Película',
      render: (movie) => (
        <div className="max-w-xs">
          <p className="font-semibold text-[var(--text-primary)]">{movie.title}</p>
          <p className="truncate text-xs text-[var(--text-muted)]">{movie.synopsis}</p>
        </div>
      ),
    },
    {
      key: 'genre',
      header: 'Género',
      render: (movie) => <Badge variant="brand">{movie.genre}</Badge>,
    },
    {
      key: 'rating',
      header: 'Clasificación',
      render: (movie) => <Badge variant="default">{movie.rating ?? 'TP'}</Badge>,
    },
    {
      key: 'duration',
      header: 'Duración',
      render: (movie) => <span className="text-xs">{formatDuration(movie.durationMinutes)}</span>,
    },
    {
      key: 'actions',
      header: 'Acciones',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (movie) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(movie)}
            aria-label={`Editar ${movie.title}`}
            leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
          >
            Editar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeletingMovie(movie)}
            aria-label={`Eliminar ${movie.title}`}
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
        title="Gestión de películas (RF3)"
        subtitle="Crea, edita y administra el catálogo de películas en cartelera."
        actions={
          <Button onClick={openCreateModal} leftIcon={<FiPlus className="h-4 w-4" />}>
            Nueva película
          </Button>
        }
      />

      <div className="max-w-md">
        <Input
          placeholder="Buscar película por título..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
            setIsLoading(true);
          }}
          leftIcon={<FiSearch className="h-4 w-4" />}
        />
      </div>

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={movies}
        getRowKey={(m) => m.id}
        isLoading={isLoading}
        emptyTitle="No hay películas registradas"
        emptyDescription="Crea tu primera película para comenzar a programar funciones."
        emptyAction={<Button onClick={openCreateModal}>Crear película</Button>}
      />

      <Pagination
        currentPage={page}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setIsLoading(true);
        }}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editingMovie ? 'Editar película' : 'Nueva película'}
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

          <Input
            label="Título"
            placeholder="Ej. Dune: Parte Dos"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={formErrors.title}
            required
          />

          <Textarea
            label="Sinopsis"
            placeholder="Describe brevemente la trama de la película..."
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            error={formErrors.synopsis}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Género"
              placeholder="Sci-Fi"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              error={formErrors.genre}
              required
            />
            <Input
              label="Duración (min)"
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              error={formErrors.durationMinutes}
              required
            />
            <Select
              label="Clasificación"
              options={RATING_OPTIONS}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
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
              {editingMovie ? 'Guardar cambios' : 'Crear película'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingMovie)}
        onClose={() => setDeletingMovie(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar película"
        message={`¿Seguro que deseas eliminar "${deletingMovie?.title}"? Si tiene funciones asociadas el sistema impedirá la eliminación.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
      />
    </div>
  );
}
