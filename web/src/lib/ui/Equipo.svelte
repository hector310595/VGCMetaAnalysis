<script lang="ts">
	/* Los seis de un equipo: brillo azul en las megas y dorado en el núcleo de la familia. */
	import Sprite from './Sprite.svelte';
	import { ir } from '#lib/contexto.ts';
	let { mons, core, tid, clic }: { mons: string; core?: Set<string>; tid?: string; clic?: () => void } = $props();

	const esCore = (m: string) => !!core && (core.has(m) || core.has(m.split('-Mega')[0]));
	const lista = $derived.by(() => {
		const ms = mons.split(' / ');
		return core ? ms.filter(esCore).concat(ms.filter((m) => !esCore(m))) : ms;
	});
	const abrir = (e: Event) => {
		e.stopPropagation();
		e.preventDefault();
		if (clic) clic();
		else if (tid) ir.equipo(tid);
	};
</script>

{#snippet sprites()}
	{#each lista as m (m)}
		<Sprite n={m} cls={[m.includes('-Mega') ? 'mega' : '', esCore(m) ? 'core' : ''].filter(Boolean).join(' ')} />
	{/each}
{/snippet}

{#if tid || clic}
	<div class="team clk" role="button" tabindex="0" title={clic ? 'Ver el equipo' : 'Ver equipo completo'} onclick={abrir}
		onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && abrir(e)}>{@render sprites()}</div>
{:else}
	<div class="team">{@render sprites()}</div>
{/if}
