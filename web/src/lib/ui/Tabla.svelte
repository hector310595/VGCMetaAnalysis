<script lang="ts" generics="T extends Record<string, unknown>">
	/* Tabla ordenable (clic en la cabecera). Cada columna: clave, título, si es numérica y cómo se muestra. */
	import type { Col } from './tabla.ts';
	let { filas, cols, lim = 0, id }: { filas: T[]; cols: Col<T>[]; lim?: number; id?: string } = $props();

	let orden = $state<{ k: string; d: number } | null>(null);
	const vista = $derived.by(() => {
		let rs = filas;
		if (orden) {
			const { k, d } = orden;
			rs = filas.slice().sort((a, b) => {
				const x = a[k], y = b[k];
				return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * d;
			});
		}
		return lim ? rs.slice(0, lim) : rs;
	});
	const ordenar = (k: string) => (orden = orden && orden.k === k ? { k, d: -orden.d } : { k, d: -1 });
</script>

<div class="tbox">
	<table {id}>
		<thead>
			<tr>
				{#each cols as c (c.k)}
					<th class={c.n ? 'n' : undefined} data-f={c.k} title={c.ayuda} onclick={() => ordenar(c.k)}
						aria-sort={orden?.k === c.k ? (orden.d > 0 ? 'ascending' : 'descending') : undefined}>{c.t}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each vista as r, i (i)}
				<tr>
					{#each cols as c (c.k)}
						<td class={[c.n ? 'n' : '', c.cls?.(r) ?? ''].filter(Boolean).join(' ') || undefined} data-l={c.t}>
							{#if c.celda}{@render c.celda(r)}{:else if c.f}{c.f(r)}{:else}{String(r[c.k] ?? '')}{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
