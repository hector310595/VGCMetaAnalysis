<script lang="ts">
	import '../app.css';
	import Dashboard from '#lib/Dashboard.svelte';
	import regs from '#lib/generated/regs.json';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
	/* el Dashboard vive en el layout: al pasar de sección no se recargan los datos */
	const reg = $derived(page.params.reg ?? regs.portada);
</script>

{#if page.error}{@render children()}{:else}{#key reg}<Dashboard {reg} portada={!page.params.reg} />{/key}
{@render children()}{/if}
