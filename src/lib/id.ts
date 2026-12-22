export const uid = (): string => crypto.randomUUID()
/** Small stable hash, used for generated colours and tilts. */
export const hash = (s: string): number => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
