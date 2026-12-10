<script lang="ts">
	/* Meta temprano (early.json, scripts/early.py): cores que crecen, cores que rinden, techs y combos con el compañero,
	   del campo completo. "Sobre lo esperado" descuenta el nivel de cada jugador; lo que puede ser azar (p ≥ 0,05) va en gris. */
	import Sprite from './Sprite.svelte';
	import Tarjeta from './Tarjeta.svelte';
	import Ayuda from './Ayuda.svelte';
	import { fmtDate, megaLabel, num, pct, sgn } from '#lib/meta/formato.ts';
	import type { Early, EarlyStat } from '#lib/meta/tipos.ts';

	let { E }: { E: Early } = $props();
	const N = 8;
	let ver = $state<Record<string, boolean>>({});
	const corta = <T,>(k: string, xs: T[]) => (ver[k] ? xs : xs.slice(0, N));
	const pts = (v: number) => sgn(v, 1) + ' pts';
	const clara = (p: number) => p < 0.05;
	const nombre = (f: string) => megaLabel(f);
	const reciente = (d: string) => d >= E.mitad;
	const CAT: Record<string, string> = { Movimiento: 'movimiento', Objeto: 'objeto', Habilidad: 'habilidad' };
	const muestra = (s: EarlyStat) => s.n + (s.n === 1 ? ' equipo' : ' equipos') + ' · ' + s.jug + (s.jug === 1 ? ' jugador' : ' jugadores');
	const ALC: Record<string, string> = { allAdjacent: 'golpea a todos', normal: 'a un objetivo', any: 'a un objetivo' };
	const suben = $derived(E.suben.filter((r) => r.ahora > r.antes));
	const techs = $derived(E.techs);
	const rinden = $derived(E.rinden);
	const combos = $derived(E.combos);
</script>

{#snippet mas(k: string, total: number)}
	{#if total > N}<button type="button" class="more" onclick={() => (ver[k] = !ver[k])}>{ver[k] ? 'Ver menos' : 'Ver todos (' + total + ')'}</button>{/if}
{/snippet}
{#snippet stat(s: EarlyStat)}
	<span class="em-st"><b class={clara(s.p) ? (s.pts > 0 ? 'pos' : 'neg') : 'lowss'} title="Win rate {s.wr === null ? '–' : pct(s.wr)} en {num(s.g)} partidas; {clara(s.p) ? 'difícilmente es azar' : 'puede ser azar'} (p = {num(s.p, 3)})">{pts(s.pts)}</b><small>win rate {s.wr === null ? '–' : pct(s.wr)}{s.top8 ? ' · ' + s.top8 + ' en Top 8' : ''}</small></span>
{/snippet}
{#snippet sprites(ms: string[])}
	<span class="em-sp">{#each ms as m (m)}<Sprite n={m} cls={m.includes('-Mega') ? 'mega' : ''} />{/each}</span>
{/snippet}

<p class="note em-intro">Campo completo de {E.torneos} torneos ({num(E.equipos)} equipos de {num(E.jugadores)} jugadores, {fmtDate(E.desde)} – {fmtDate(E.hasta)}). <b>Sobre lo esperado</b>: puntos de win rate por encima de lo que tocaba por el nivel de cada jugador. En gris, lo que todavía puede ser azar. <Ayuda>Esperadas por partida: e = 0,5 + (mi − mo)/2, con mi y mo el récord de cada jugador sin esa partida (el mismo modelo de los cruces). "Puede ser azar": la diferencia con lo esperado tiene 5% o más de probabilidad de salir sola (prueba z de dos colas). Los jugadores se cuentan una vez aunque lleven el mismo equipo a varios torneos.</Ayuda></p>

<div class="duo">
	<Tarjeta titulo="Cores que se están formando" pestana="tend-uso" id="em-suben">
		<p class="note">Parejas y tríos que van juntos más de lo que tocaría por azar y cuya parte del campo sube: antes del {fmtDate(E.mitad)} ({num(E.na)} equipos) → desde entonces ({num(E.nb)}). <Ayuda>Solo grupos de 15+ equipos y 8+ jugadores que aparecen juntos al menos 1,2× lo que daría el azar. "Subida clara" si la diferencia entre las dos mitades difícilmente es azar (prueba de dos proporciones, p &lt; 0,05).</Ayuda></p>
		<div class="em-rows">
			{#each corta('suben', suben) as r (r.mons.join('|'))}
				<div class="em-r">
					{@render sprites(r.mons)}
					<span class="em-t"><b>{r.mons.map(nombre).join(' + ')}</b><small>{muestra(r)}</small></span>
					<span class="em-v"><b class={clara(r.p_cambio) ? 'pos' : 'lowss'} title={clara(r.p_cambio) ? 'Subida clara (p = ' + num(r.p_cambio, 3) + ')' : 'Puede ser azar (p = ' + num(r.p_cambio, 3) + ')'}>{pct(r.antes)} → {pct(r.ahora)}</b><small>del campo</small></span>
					{@render stat(r)}
				</div>
			{/each}
		</div>
		{@render mas('suben', suben.length)}
	</Tarjeta>

	<Tarjeta titulo="Lo que mejor rinde" pestana="tend-uso" id="em-rinden">
		<p class="note">Parejas y tríos con 30+ equipos y 15+ jugadores, por puntos sobre lo esperado. <Ayuda>Win rate de todas las partidas de esos equipos (suizo y top cut) frente a lo esperado por el nivel de cada jugador. Un Pokémon puede repetirse en varias filas.</Ayuda></p>
		<div class="em-rows">
			{#each corta('rinden', rinden) as r (r.mons.join('|'))}
				<div class="em-r">
					{@render sprites(r.mons)}
					<span class="em-t"><b>{r.mons.map(nombre).join(' + ')}</b><small>{muestra(r)} · {pct(r.n / E.equipos)} del campo</small></span>
					{@render stat(r)}
				</div>
			{/each}
		</div>
		{@render mas('rinden', rinden.length)}
	</Tarjeta>
</div>

<div class="duo">
	<Tarjeta titulo="Techs" pestana="tend-uso" id="em-techs">
		<p class="note">Opciones que lleva menos del 15% de un Pokémon y que rinden más que el resto de ese Pokémon. <Ayuda>Forma con 30+ equipos; la opción en 5+ jugadores. La diferencia es "sobre lo esperado" de los que la llevan menos el de los que no. En gris si puede ser azar (p ≥ 0,05). En las megas no se cuentan habilidades: la lista trae la de antes de megaevolucionar.</Ayuda></p>
		<div class="em-rows">
			{#each corta('techs', techs) as r (r.forma + r.cat + r.opcion)}
				<div class="em-r">
					{@render sprites([r.forma])}
					<span class="em-t"><b>{r.opcion}{#if reciente(r.desde)}<span class="em-new" title="Primera vez el {fmtDate(r.desde)}">nuevo</span>{/if}</b><small>{CAT[r.cat]} de {nombre(r.forma)} · {pct(r.uso)} de {num(r.nforma)} · {muestra(r)}</small></span>
					<span class="em-st"><b class={clara(r.p_dif) ? 'pos' : 'lowss'} title="{pts(r.pts)} con la opción frente a {pts(r.pts_resto)} sin ella; {clara(r.p_dif) ? 'difícilmente es azar' : 'puede ser azar'} (p = {num(r.p_dif, 3)})">{pts(r.dif)}</b><small>vs el resto · win rate {r.wr === null ? '–' : pct(r.wr)}{r.top8 ? ' · ' + r.top8 + ' en Top 8' : ''}</small></span>
				</div>
			{/each}
		</div>
		{@render mas('techs', techs.length)}
	</Tarjeta>

	<Tarjeta titulo="Combos con el compañero" pestana="tend-uso" id="em-combos">
		<p class="note">Un ataque que golpea al compañero para activarle algo, que no le hace nada, o que aprovecha el terreno o clima que pone.</p>
		<div class="em-rows">
			{#each corta('combos', combos) as r (r.atacante + r.ataque + r.comp + r.mec)}
				<div class="em-r">
					{@render sprites([r.atacante, r.comp])}
					<span class="em-t"><b>{nombre(r.atacante)}: {r.ataque} → {nombre(r.comp)}</b><small><span class="em-mec">{r.mec}</span> · {ALC[r.alcance] || ''} · con ese compañero {pct(r.con)}, sin él {pct(r.sin)} · {muestra(r)}</small></span>
					{@render stat(r)}
				</div>
			{/each}
		</div>
		{@render mas('combos', combos.length)}
	</Tarjeta>
</div>
