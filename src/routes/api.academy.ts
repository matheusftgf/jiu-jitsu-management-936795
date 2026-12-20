import { createFileRoute } from '@tanstack/react-router'
import { academyApi } from '../server/academy.server'

export const Route = createFileRoute('/api/academy')({
  server: {
    handlers: {
      GET: ({ request }) => academyApi(request),
      POST: ({ request }) => academyApi(request),
    },
  },
})
