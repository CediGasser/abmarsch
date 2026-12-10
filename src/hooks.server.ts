import type { Handle } from '@sveltejs/kit/hooks'
import { dev } from '$app/env'

export const handle: Handle = async ({ event, resolve }) => {
  // redirect to canonical domain
  if (event.url.hostname !== 'abmarsch.ch' && !dev) {
    // Same URL on the canonical origin; path and query (shared links carry their dates in it) stay
    const location = new URL(event.url.href)
    location.protocol = 'https:'
    location.hostname = 'abmarsch.ch'
    location.port = ''

    return new Response(null, {
      status: 301,
      headers: {
        Location: location.toString(),
      },
    })
  }

  const response = await resolve(event)
  return response
}
