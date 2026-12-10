<script lang="ts">
	import { usarMeta } from '#lib/contexto.ts';
	let { n, cls = '', size = 40 }: { n: string; cls?: string; size?: number } = $props();
	const M = usarMeta();
	const src = $derived(M.sprite(n));
</script>

<img {src} alt={n} title={n} class={cls || undefined} width={size} height={size} loading="lazy" decoding="async" />
