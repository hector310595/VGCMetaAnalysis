<script lang="ts">
	/* Cuadro del corte final de un torneo. */
	import Sprite from './Sprite.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { cuadro } from '#lib/meta/torneos.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import type { Equipo } from '#lib/meta/tipos.ts';
	let { br, ts }: { br: [number, number, number][]; ts: Equipo[] } = $props();
	const M = usarMeta();
	const C = $derived(cuadro(br));
</script>

{#snippet jugador(k: number, win: boolean)}
	{@const r = ts.find((x) => +x.place === k)}
	{@const a = r ? M.AQA[r.team_id] : ''}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="bkt-p" class:w={win} title={r ? k + '.º ' + r.player + (a && !a.startsWith('Otros') ? ' · ' + arqName(a) : '') + ' · ' + r.mons : undefined}
		onclick={() => r && ir.equipo(r.team_id)}>
		<span class="sd">{k}</span><span class="nm">{r ? r.player : '—'}</span><span class="mg">{#if r}{#each [r.mega1, r.mega2].filter(Boolean) as m (m)}<Sprite n={m} />{/each}{/if}</span>
	</div>
{/snippet}

<div class="bkt" style:width="{C.W}px" style:height="{C.H}px">
	<svg width={C.W} height={C.H} class="bkt-ln">{#each C.lineas as d, i (i)}<path {d} />{/each}</svg>
	{#each C.cabeceras as h, i (i)}<div class="bkt-h" style:left="{h.x}px" style:width="{C.CW}px">{h.t}</div>{/each}
	{#each C.nodes as n, i (i)}
		<div class="bkt-m" class:bye={n.bye} class:fin={n.ri === C.nR - 1} style:left="{C.X(n.ri)}px" style:top="{C.PAD + n.y}px" style:width="{C.CW}px" style:height="{C.BH}px">
			{#if n.bye}{@render jugador(n.bye, true)}<div class="bkt-bye">pasa directo</div>{:else if n.m}{@render jugador(n.m[1], true)}{@render jugador(n.m[2], false)}{/if}
		</div>
	{/each}
</div>
<p class="note">El número es el puesto final. Toca un jugador para ver su equipo.</p>
