export const applyOptimisticSetting = (
  current: Record<string, unknown>,
  key: string,
  value: unknown,
): Record<string, unknown> => ({ ...current, [key]: value })
