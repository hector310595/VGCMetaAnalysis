import type { Snippet } from 'svelte';

/** Columna de <Tabla>: clave, título, si es numérica y cómo se muestra (texto, clase o snippet). */
export interface Col<R> {
	k: keyof R & string;
	t: string;
	/** ayuda de la cabecera */
	ayuda?: string;
	n?: boolean;
	f?: (r: R) => string;
	cls?: (r: R) => string;
	celda?: Snippet<[R]>;
}
