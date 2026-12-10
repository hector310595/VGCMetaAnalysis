<script lang="ts">
	/* Glosario (mismo texto que la app vieja). */
	import { dlg } from '#lib/dialogos.svelte.ts';
	let el = $state<HTMLDialogElement>();
	$effect(() => {
		if (!el) return;
		if (dlg.glosario && !el.open) el.showModal();
		else if (!dlg.glosario && el.open) el.close();
	});
	const fuera = (e: MouseEvent) => {
		const t = e.target as HTMLElement;
		if (t === el || t.closest('[data-close]')) el?.close();
	};
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="dlg" id="gl-dlg" aria-labelledby="gl-t" bind:this={el} onclick={fuera} onclose={() => (dlg.glosario = false)}><div class="dlgh"><h3 id="gl-t">Glosario</h3><button type="button" class="dlgx" data-close aria-label="Cerrar">×</button></div><dl class="gloss"><dt>Top 32</dt><dd>Los 32 mejores equipos de cada torneo. Es la base de uso, megas, sets y familias.</dd><dt>Campo completo</dt><dd>Todos los inscritos: VR Challenges, regionales y LAIC (pokedata). Es la base de win rates y enfrentamientos.</dd><dt>Familia</dt><dd>Equipos con el mismo plan aunque cambien piezas. Se agrupan por los Pokémon que comparten.</dd><dt>Núcleo</dt><dd>Pokémon que van en el 85% o más de los equipos de una familia. Se marcan con brillo dorado.</dd><dt>Variante</dt><dd>Versión de una familia que cambia piezas, por ejemplo Big 6 con Salamence en lugar de Garchomp. Sigue siendo la misma familia.</dd><dt>Mega</dt><dd>Brillo azul. Un equipo puede llevar dos megapiedras, pero solo megaevoluciona una por partida.</dd><dt>Win rate</dt><dd>Partidas ganadas contra otras familias, sin contar espejos.</dd><dt>Sobre lo esperado (pts)</dt><dd>Win rate menos lo que se esperaba por el récord de los jugadores, en puntos: +3 pts = gana 3 de cada 100 partidas más de lo esperado. Descuenta que los buenos jugadores ganan más con cualquier equipo.</dd><dt>pp</dt><dd>Puntos porcentuales: diferencia entre dos porcentajes. Pasar de 44% a 56% de uso son +12 pp.</dd><dt>Llega al Top 32</dt><dd>Cuántos equipos de la familia entraron al Top 32 de los regionales frente a lo esperado por el tamaño de cada torneo, comparado con la media de las familias (1,0× = la media).</dd><dt>Índice</dt><dd>Puntos por puesto × tamaño del torneo × recencia. Ordena las familias. Se muestra como % del total: qué parte de los buenos resultados de la regulación se lleva cada familia.</dd><dt>Dato sólido · probable · puede ser azar</dt><dd>Sólido: menos de 1% de probabilidad de ser casualidad y visto en 3+ torneos. Probable: menos de 5%. El resto puede ser azar.</dd><dt>Atenuado</dt><dd>Un número en gris claro tiene pocos datos detrás: tómalo con cuidado.</dd></dl></dialog>
