import { redirect } from '@sveltejs/kit'
import { buildPaths } from '@nano_kit/router'
import { routes } from '#src/stores/router'
import type { PageServerLoad } from './$types'

const paths = buildPaths(routes)

export const load: PageServerLoad = () => {
  // oxlint-disable-next-line eslint/no-magic-numbers
  redirect(301, paths.characters)
}
