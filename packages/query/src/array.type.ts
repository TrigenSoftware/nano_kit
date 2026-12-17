/** The item of an array-like cache value, `never` for an empty one. */
export type ArrayItem<T> = T extends (infer I)[] ? I : never
