export type Movie = {
  id: number
  title: string
  year: number
  runtime: string
  genres: string[]
  version: number
}

export type MovieInput = Pick<Movie, 'title' | 'year' | 'runtime' | 'genres'>

export type MoviePage = {
  movies: Movie[] | null
  can_write_movies: boolean
  metadata: {
    current_page?: number
    last_page?: number
    total_records?: number
  }
}

export type Session = { token: string; expiry: string }

type RequestOptions = {
  method?: string
  body?: object
  token?: string
  signal?: AbortSignal
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)
  if (options.body) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${baseUrl}/v1${path}`, {
      method: options.method ?? 'GET',
      body: options.body ? JSON.stringify(options.body) : undefined,
      headers,
      signal: options.signal,
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ApiError(0, 'Could not reach the Greenlight API. Check that the server is running and try again.')
  }

  const payload = await response.json().catch(() => null)
  if (response.ok && payload !== null) return payload as T

  const details: unknown = payload?.error
  if (typeof details === 'string') throw new ApiError(response.status, details)
  if (details && typeof details === 'object') {
    const fields = Object.entries(details).map(([field, message]) => `${field.replaceAll('_', ' ')} ${message}`)
    throw new ApiError(response.status, fields.join('. '))
  }
  const message = response.status >= 500
    ? 'The Greenlight API is unavailable. Check that the server is running and try again.'
    : `The API returned an unexpected response (${response.status}).`
  throw new ApiError(response.status, message)
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
