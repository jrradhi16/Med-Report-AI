export function serializeDates<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value instanceof Date) {
      result[key] = value.toISOString();
    } else if (value === null || value === undefined) {
      result[key] = value;
    } else {
      result[key] = value;
    }
  }
  return result;
}

export function serializeDatesArray<T extends Record<string, unknown>>(arr: T[]): Record<string, unknown>[] {
  return arr.map(serializeDates);
}
