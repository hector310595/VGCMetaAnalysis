<script lang="ts">
	import { usarMeta } from '#lib/contexto.ts';
	let { n }: { n: string } = $props();
	const src = $derived(usarMeta().itemSprite(n));
</script>

<img class="it" alt="" width="30" height="30" loading="lazy" decoding="async" src={src || undefined} style:visibility={src ? undefined : 'hidden'} />
