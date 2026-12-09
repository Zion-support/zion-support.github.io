export function transformQuery(input: string, mode: 'encode' | 'decode'): string {
  const transform = mode === 'encode'
    ? encodeURIComponent
    : (value: string) => decodeURIComponent(value.replace(/\+/g, ' '));

  // Split separators before decoding so escaped delimiters remain part of a value.
  return input.split('\n').map(line => line.split('&').map(pair => {
    const separator = pair.indexOf('=');
    if (separator === -1) {
      return transform(pair);
    }

    const key = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    return `${transform(key)}=${transform(value)}`;
  }).join('&')).join('\n');
}
