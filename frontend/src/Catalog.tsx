import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Clock3,
  Film,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { SubmitEvent, useEffect, useRef, useState } from "react";
import { AdminAccess } from "./AdminAccess";
import {
  ApiError,
  api,
  errorMessage,
  type Movie,
  type MovieInput,
  type MoviePage,
} from "./api";

const pageSize = 12;
const sorts = [
  ["-id", "Recently added"],
  ["title", "Title A–Z"],
  ["-title", "Title Z–A"],
  ["-year", "Newest release"],
  ["year", "Oldest release"],
  ["runtime", "Shortest runtime"],
  ["-runtime", "Longest runtime"],
];

type MovieSelection = { kind: "new" } | { kind: "detail"; id: number };

export function Catalog({
  token,
  onUnauthorized,
  onActivationRequired,
}: {
  token: string;
  onUnauthorized: () => void;
  onActivationRequired: () => void;
}) {
  const [filters, setFilters] = useState({
    title: "",
    genres: "",
    sort: "-id",
    page: 1,
  });
  const [data, setData] = useState<MoviePage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<MovieSelection | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      sort: filters.sort,
      page: String(filters.page),
      page_size: String(pageSize),
    });
    if (filters.title) params.set("title", filters.title);
    if (filters.genres) params.set("genres", filters.genres);

    setLoading(true);
    setError("");
    api<MoviePage>(`/movies?${params}`, { token, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setLoading(false);
      })
      .catch((failure) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401) {
          onUnauthorized();
          return;
        }
        if (
          failure instanceof ApiError &&
          failure.status === 403 &&
          failure.message ===
            "your user account must be activated to access this resource"
        ) {
          onActivationRequired();
          return;
        }
        setError(errorMessage(failure));
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, onActivationRequired, onUnauthorized, refresh, token]);

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFilters({
      ...filters,
      title: String(form.get("title") ?? "").trim(),
      genres: String(form.get("genres") ?? "")
        .split(",")
        .map((genre) => genre.trim())
        .filter(Boolean)
        .join(","),
      page: 1,
    });
  }

  function clearSearch(form: HTMLFormElement | null) {
    form?.reset();
    setFilters({ ...filters, title: "", genres: "", page: 1 });
  }

  function movieChanged(deleted: boolean) {
    setSelected(null);
    if (deleted && filters.page > 1 && data?.movies?.length === 1) {
      setFilters({ ...filters, page: filters.page - 1 });
    } else {
      setRefresh((previous) => previous + 1);
    }
  }

  function adminGranted() {
    setData((current) => current && { ...current, can_write_movies: true });
    if (loading) setRefresh((previous) => previous + 1);
  }

  const movies = data?.movies ?? [];
  const total = data?.metadata.total_records ?? 0;
  const lastPage = data?.metadata.last_page ?? 1;
  const canWrite = data?.can_write_movies === true;
  const hasFilters = Boolean(filters.title || filters.genres);
  const filterForm = useRef<HTMLFormElement>(null);

  return (
    <main className="catalog-main">
      <div className="catalog-heading">
        <div>
          <h1 className="display-heading">
            Film catalog<span className="brand-period">.</span>
          </h1>
          <p className="auth-intro">
            {canWrite
              ? "Browse and manage the Greenlight collection."
              : "Browse the Greenlight collection."}
          </p>
        </div>
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            {canWrite ? (
              <>
                <span
                  role="status"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-green-800"
                >
                  <ShieldCheck size={17} aria-hidden="true" /> Admin access
                  enabled
                </span>
                <button
                  className="primary-button"
                  onClick={() => setSelected({ kind: "new" })}
                >
                  <Plus size={17} aria-hidden="true" /> Add movie
                </button>
              </>
            ) : (
              <AdminAccess
                token={token}
                onUnauthorized={onUnauthorized}
                onGranted={adminGranted}
              />
            )}
          </div>
        )}
      </div>
      <form ref={filterForm} onSubmit={search} className="filter-bar">
        <label className="field-label">
          Title
          <span className="input-wrap">
            <Search size={17} className="input-icon" aria-hidden="true" />
            <input
              name="title"
              className="field with-icon"
              placeholder="Search by title"
            />
          </span>
        </label>
        <label className="field-label">
          Genres
          <input
            name="genres"
            className="field"
            placeholder="e.g. drama, comedy"
          />
        </label>
        <label className="field-label">
          Sort by
          <span className="input-wrap">
            <ArrowDownUp size={15} className="input-icon" aria-hidden="true" />
            <select
              className="field with-icon"
              value={filters.sort}
              onChange={(event) =>
                setFilters({ ...filters, sort: event.target.value, page: 1 })
              }
            >
              {sorts.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </span>
        </label>
        <button className="secondary-button filter-button">Search</button>
      </form>
      <div className="results-bar">
        <p aria-live="polite">
          {loading
            ? "Loading films…"
            : error
              ? "Catalog unavailable"
              : `${total} ${total === 1 ? "film" : "films"}`}
        </p>
        {hasFilters && (
          <button
            className="text-button"
            onClick={() => clearSearch(filterForm.current)}
          >
            Clear filters
          </button>
        )}
      </div>
      {error ? (
        <div className="empty-state">
          <p className="error" role="alert">
            {error}
          </p>
          <button
            className="secondary-button"
            onClick={() => setRefresh((previous) => previous + 1)}
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="movie-grid" aria-hidden="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="movie-skeleton" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="empty-state">
          <Clapperboard size={30} aria-hidden="true" />
          <h2>
            {hasFilters ? "No matching films" : "No films in the catalog yet"}
          </h2>
          {hasFilters && <p>Try another title or genre.</p>}
        </div>
      ) : (
        <div className="movie-grid">
          {movies.map((movie) => (
            <button
              key={movie.id}
              className="movie-card"
              onClick={() => setSelected({ kind: "detail", id: movie.id })}
            >
              <span className="movie-icon">
                <Film size={21} aria-hidden="true" />
              </span>
              <span className="movie-title">{movie.title}</span>
              <span className="movie-meta">
                {movie.year} <span aria-hidden="true">·</span>{" "}
                <Clock3 size={13} aria-hidden="true" /> {movie.runtime}
              </span>
              <span className="genre-list">
                {(movie.genres ?? []).map((genre) => (
                  <span className="genre" key={genre}>
                    {genre}
                  </span>
                ))}
              </span>
              <ArrowRight
                size={17}
                className="movie-arrow"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}
      {!loading && !error && (lastPage > 1 || filters.page > 1) && (
        <nav className="pagination" aria-label="Catalog pages">
          <button
            className="secondary-button"
            disabled={filters.page === 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span>
            Page {filters.page}
            {lastPage >= filters.page && ` of ${lastPage}`}
          </span>
          <button
            className="secondary-button"
            disabled={filters.page >= lastPage}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
          >
            Next <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
      {selected && (
        <MovieDialog
          selection={selected}
          token={token}
          canWrite={canWrite}
          onClose={() => setSelected(null)}
          onChanged={movieChanged}
          onUnauthorized={onUnauthorized}
        />
      )}
    </main>
  );
}

function MovieDialog({
  selection,
  token,
  canWrite,
  onClose,
  onChanged,
  onUnauthorized,
}: {
  selection: MovieSelection;
  token: string;
  canWrite: boolean;
  onClose: () => void;
  onChanged: (deleted: boolean) => void;
  onUnauthorized: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [movie, setMovie] = useState<Movie | null>(null);
  const [mode, setMode] = useState<"detail" | "edit" | "delete">(
    selection.kind === "new" ? "edit" : "detail",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = selection.kind === "detail" ? selection.id : undefined;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    api<{ movie: Movie }>(`/movies/${id}`, { token, signal: controller.signal })
      .then(({ movie }) => setMovie(movie))
      .catch((failure) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401)
          onUnauthorized();
        else setError(errorMessage(failure));
      });
    return () => controller.abort();
  }, [id, onUnauthorized, token]);

  async function changeMovie(
    method: "POST" | "PATCH" | "DELETE",
    body?: MovieInput,
  ) {
    setBusy(true);
    setError("");
    try {
      await api(id === undefined ? "/movies" : `/movies/${id}`, {
        method,
        token,
        body,
      });
      onChanged(method === "DELETE");
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401)
        onUnauthorized();
      else if (failure instanceof ApiError && failure.status === 403)
        setError(
          "Your account needs movie write permission to make this change.",
        );
      else setError(errorMessage(failure));
      setBusy(false);
    }
  }

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void changeMovie(id === undefined ? "POST" : "PATCH", {
      title: String(form.get("title") ?? "").trim(),
      year: Number(form.get("year")),
      runtime: `${Number(form.get("runtime"))} mins`,
      genres: String(form.get("genres") ?? "")
        .split(",")
        .map((genre) => genre.trim())
        .filter(Boolean),
    });
  }

  function backToDetails() {
    setError("");
    setMode("detail");
  }

  const heading =
    mode === "delete"
      ? "Delete movie?"
      : mode === "edit"
        ? movie
          ? "Edit movie"
          : "Add movie"
        : (movie?.title ?? "Movie details");

  return (
    <dialog
      ref={dialog}
      className="movie-dialog"
      aria-labelledby="dialog-title"
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
    >
      <div className="dialog-heading">
        <h2 id="dialog-title" className="display-heading">
          {heading}
        </h2>
        <button
          className="icon-button"
          aria-label="Close movie dialog"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {mode === "detail" &&
        (movie ? (
          <>
            <dl className="movie-facts">
              <div>
                <dt>Release year</dt>
                <dd>{movie.year}</dd>
              </div>
              <div>
                <dt>Runtime</dt>
                <dd>{movie.runtime}</dd>
              </div>
              <div>
                <dt>Genres</dt>
                <dd>{movie.genres.join(", ")}</dd>
              </div>
            </dl>
            {canWrite && (
              <div className="dialog-actions">
                <button
                  className="text-button danger-text"
                  onClick={() => setMode("delete")}
                >
                  Delete movie
                </button>
                <button
                  className="primary-button"
                  onClick={() => setMode("edit")}
                >
                  Edit movie
                </button>
              </div>
            )}
          </>
        ) : (
          !error && <p role="status">Loading movie…</p>
        ))}
      {mode === "edit" && (
        <form onSubmit={save} className="auth-form">
          <label className="field-label">
            Title
            <input
              className="field"
              name="title"
              defaultValue={movie?.title}
              required
              maxLength={500}
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="field-label">
              Release year
              <input
                className="field"
                name="year"
                type="number"
                min={1888}
                max={new Date().getFullYear()}
                defaultValue={movie?.year}
                required
              />
            </label>
            <label className="field-label">
              Runtime (minutes)
              <input
                className="field"
                name="runtime"
                type="number"
                min={1}
                defaultValue={
                  movie ? Number.parseInt(movie.runtime, 10) : undefined
                }
                required
              />
            </label>
          </div>
          <label className="field-label">
            Genres
            <input
              className="field"
              name="genres"
              defaultValue={movie?.genres.join(", ")}
              placeholder="Separate genres with commas"
              required
            />
          </label>
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() =>
                movie ? backToDetails() : dialog.current?.close()
              }
            >
              Cancel
            </button>
            <button className="primary-button" disabled={busy}>
              {busy ? "Saving…" : "Save movie"}
            </button>
          </div>
        </form>
      )}
      {mode === "delete" && (
        <>
          <p className="auth-intro">
            Remove <strong>{movie?.title}</strong> from the catalog?
          </p>
          <div className="dialog-actions mt-6">
            <button
              className="secondary-button"
              disabled={busy}
              onClick={backToDetails}
            >
              Cancel
            </button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={() => void changeMovie("DELETE")}
            >
              {busy ? "Deleting…" : "Delete movie"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
