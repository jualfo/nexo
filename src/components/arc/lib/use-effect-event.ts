import { useCallback, useInsertionEffect, useRef } from "react";

/**
 * Reemplazo de React.useEffectEvent (React 19.2) para la versión de React que trae Next 15.
 * Devuelve una función estable que siempre llama a la última versión de `fn`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useEffectEvent<T extends (...args: any[]) => any>(fn: T): T {
  const ref = useRef(fn);
  useInsertionEffect(() => {
    ref.current = fn;
  });
  return useCallback(((...args: Parameters<T>) => ref.current(...args)) as T, []);
}
