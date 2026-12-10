<script lang="ts">
	/* Enlace externo corto (dominio ↗ si es largo). */
	let { u }: { u: string } = $props();
	const t = $derived(u.replace(/^https:\/\/(www\.)?/, ''));
</script>

{#if u}<a href={u} target="_blank" rel="noopener" title={u}>{t.length > 24 ? t.split('/')[0] + ' ↗' : t}</a>{/if}
