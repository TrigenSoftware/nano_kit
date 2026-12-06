import devOnlyRule from './rules/devtools/dev-only.ts'
import fieldPropsSpreadRule from './rules/form/field-props-spread.ts'
import abortSignalBeforeAwaitRule from './rules/query/abort-signal-before-await.ts'
import exhaustiveParamsRule from './rules/query/exhaustive-params.ts'
import mutateNeverRejectsRule from './rules/query/mutate-never-rejects.ts'
import previousNeedsDedupeRule from './rules/query/previous-needs-dedupe.ts'
import pureEntitiesRule from './rules/query/pure-entities.ts'
import requiredInParamsRule from './rules/query/required-in-params.ts'
import noStoreInRenderRule from './rules/react/no-store-in-render.ts'
import headUniqueRule from './rules/router/head-unique.ts'
import statusCodeReadsStoresRule from './rules/router/status-code-reads-stores.ts'
import statusCodeRule from './rules/router/status-code.ts'
import noModuleStoreRule from './rules/ssr/no-module-store.ts'
import noRawBrowserStateRule from './rules/ssr/no-raw-browser-state.ts'
import serverExportsRule from './rules/ssr/server-exports.ts'
import hydrationIdRule from './rules/store/hydration-id.ts'
import injectContextRule from './rules/store/inject-context.ts'
import noAsyncComputedRule from './rules/store/no-async-computed.ts'
import noLowLevelApiRule from './rules/store/no-low-level-api.ts'
import noMutateValueRule from './rules/store/no-mutate-value.ts'
import noTokenCallRule from './rules/store/no-token-call.ts'
import noUncalledSignalRule from './rules/store/no-uncalled-signal.ts'
import pureComputedRule from './rules/store/pure-computed.ts'
import reactiveNamingRule from './rules/store/reactive-naming.ts'
import requireActionRule from './rules/store/require-action.ts'
import resolvedReadsBeforeAwaitRule from './rules/store/resolved-reads-before-await.ts'
import tokenNamingRule from './rules/store/token-naming.ts'

/**
 * The plugin of the lint rules of Nano Kit, which oxlint names `nano_kit/<rule>`.
 * The name of a rule starts with the package of the kit it is about, as `store-no-mutate-value`.
 */
export default {
  meta: {
    name: 'nano_kit'
  },
  rules: {
    'devtools-dev-only': devOnlyRule,
    'form-field-props-spread': fieldPropsSpreadRule,
    'query-abort-signal-before-await': abortSignalBeforeAwaitRule,
    'query-exhaustive-params': exhaustiveParamsRule,
    'query-mutate-never-rejects': mutateNeverRejectsRule,
    'query-previous-needs-dedupe': previousNeedsDedupeRule,
    'query-pure-entities': pureEntitiesRule,
    'query-required-in-params': requiredInParamsRule,
    'react-no-store-in-render': noStoreInRenderRule,
    'router-head-unique': headUniqueRule,
    'router-status-code-reads-stores': statusCodeReadsStoresRule,
    'router-status-code': statusCodeRule,
    'ssr-no-module-store': noModuleStoreRule,
    'ssr-no-raw-browser-state': noRawBrowserStateRule,
    'ssr-server-exports': serverExportsRule,
    'store-hydration-id': hydrationIdRule,
    'store-inject-context': injectContextRule,
    'store-no-async-computed': noAsyncComputedRule,
    'store-no-low-level-api': noLowLevelApiRule,
    'store-no-mutate-value': noMutateValueRule,
    'store-no-token-call': noTokenCallRule,
    'store-no-uncalled-signal': noUncalledSignalRule,
    'store-pure-computed': pureComputedRule,
    'store-reactive-naming': reactiveNamingRule,
    'store-require-action': requireActionRule,
    'store-resolved-reads-before-await': resolvedReadsBeforeAwaitRule,
    'store-token-naming': tokenNamingRule
  }
}
