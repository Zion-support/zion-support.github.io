function inferJsonType(value: unknown, indent: string): string {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    const itemTypes = [...new Set(value.map((item: unknown) => inferJsonType(item, indent)))];
    return itemTypes.length ? `Array<${itemTypes.join(' | ')}>` : 'unknown[]';
  }
  if (typeof value === 'object') {
    const properties = Object.entries(value).map(([key, item]) => {
      // Quoted property names preserve arbitrary JSON keys as data, including quotes and newlines.
      const property = JSON.stringify(key);
      return `${indent}  ${property}: ${inferJsonType(item, indent + '  ')};`;
    });
    return `{\n${properties.join('\n')}\n${indent}}`;
  }
  return typeof value;
}

export function jsonToTypeScript(json: string): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error('Invalid JSON input', { cause: error });
  }
  return `type Root = ${inferJsonType(parsed, '')};`;
}
