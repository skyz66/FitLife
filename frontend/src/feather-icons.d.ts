declare module 'feather-icons' {
  export function replace(options?: Record<string, string>): void;
  export const icons: Record<string, { toSvg: (options?: Record<string, string>) => string }>;
}
