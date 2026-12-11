import type { LayoutServerLoad } from './$types'

// the locale is picked in hooks.server.ts
export const load: LayoutServerLoad = ({ locals }) => ({ locale: locals.locale })
