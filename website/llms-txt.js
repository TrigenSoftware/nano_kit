/**
 * Options of starlight-llms-txt: the site as plain text for language models.
 */
export const llmsTxtOptions = {
  description: 'Nano Kit is an ecosystem of small TypeScript libraries on signals for React, Preact and Svelte: state management, data fetching, forms, routing, internationalization, server-side rendering and testing.',
  details: [
    '- `@nano_kit/store` is the core every other package is built on. A signal is a function: `$count()` reads it and `$count(1)` writes it. `computed` derives values, `effect` reacts to changes, and a `mountable` store runs its setup only while something listens to it.',
    '- The packages meet in signals: a route parameter of `@nano_kit/router` goes straight into the parameters of a query of `@nano_kit/query`, and a field of `@nano_kit/form` is a writable signal.',
    '- Application logic lives in stores outside components. Views read them with `@nano_kit/react`, `@nano_kit/preact` or `@nano_kit/svelte`, and stores get their dependencies with `inject()`, which also gives every server request a state of its own.',
    '- For server-side rendering take `@nano_kit/react-ssr`, `@nano_kit/preact-ssr` or `@nano_kit/svelte-ssr` with Vite, `@nano_kit/svelte-kit` in SvelteKit, and `@nano_kit/react` with `@nano_kit/next-router` in Next.js.'
  ].join('\n'),
  customSets: [
    {
      label: 'Store',
      description: 'signals, computed values, effects, lifecycles, dependency injection, browser APIs as signals and the bindings for React, Preact and Svelte',
      paths: ['store/**', 'store-integrations/**', 'platform/**']
    },
    {
      label: 'Query',
      description: 'data fetching, cache keys, mutations, infinite queries and optimistic updates',
      paths: ['query/**']
    },
    {
      label: 'Forms',
      description: 'fields, validators, schemas, submit and the hooks for form controls',
      paths: ['form/**', 'form-integrations/**']
    },
    {
      label: 'Router',
      description: 'typed routes, layouts, lazy pages, head tags and the router of each framework',
      paths: ['router/**', 'router-integrations/**']
    },
    {
      label: 'Internationalization',
      description: 'translations, message formats and locales',
      paths: ['intl/**', 'ssr/locale']
    },
    {
      label: 'SSR',
      description: 'server-side rendering and hydration with Vite, Next.js and SvelteKit',
      paths: ['ssr/**', 'ssr-integrations/**', 'frameworks/**', '*/ssr']
    },
    {
      label: 'Testing',
      description: 'the virtual backend, and tests of stores, queries and routes',
      paths: ['testing/**', '*/testing']
    },
    {
      label: 'Linting',
      description: 'the Oxlint plugin, its presets and every rule',
      paths: ['lint', 'lint/**']
    }
  ],
  // The packages in the order of the sidebar, each from its first page to its API
  promote: [
    'index',
    'getting-started',
    ...['store', 'query', 'form', 'router', 'intl', 'ssr'].flatMap(section => [
      section,
      `${section}/core-concepts`,
      `${section}/**`,
      `${section}-integrations/**`
    ]),
    'platform/**',
    'frameworks/**',
    'testing/**'
  ],
  demote: ['lint', 'lint/**', 'tutorial', 'tutorial/**', 'examples', 'examples/**', 'articles/**', 'getting-started/agent-skills'],
  // The abridged set keeps the reference: examples are live previews, and the tutorial repeats it as a lesson
  exclude: ['articles/**', 'examples', 'examples/**', 'tutorial', 'tutorial/**', 'lint/**']
}
