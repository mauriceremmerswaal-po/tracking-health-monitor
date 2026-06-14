export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`)
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

export function detailHash(detail: Record<string, unknown>): string {
  let hash = 5381;
  const input = stableStringify(detail);

  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 33) ^ input.charCodeAt(index);
  }

  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function withHash<T extends { detail: Record<string, unknown> }>(finding: T): T & { detailHash: string } {
  return {
    ...finding,
    detailHash: detailHash(finding.detail)
  };
}
