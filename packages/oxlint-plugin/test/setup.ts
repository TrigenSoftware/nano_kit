import {
  describe,
  it
} from 'vitest'
import { RuleTester } from 'oxlint/plugins-dev'

// RuleTester groups and runs its cases with the primitives of Vitest
RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only
