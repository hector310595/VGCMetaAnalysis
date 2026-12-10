<script lang="ts">
	import Sprite from '#lib/ui/Sprite.svelte';
	import Equipo from '#lib/ui/Equipo.svelte';
	import Fam from '#lib/ui/Fam.svelte';
	import Tarjeta from '#lib/ui/Tarjeta.svelte';
	import { ir, usarMeta } from '#lib/contexto.ts';
	import { arqName } from '#lib/meta/familias.ts';
	import { fmtDate, pct0 } from '#lib/meta/formato.ts';
	import { globalChallenge, type GC, type Pesa } from '#lib/meta/tendencias.ts';

	const M = usarMeta();
	const G = (M.gc2 || []) as GC[];
	const R = G.length ? globalChallenge(M, G) : null;
	const w = G[0];
</script>

{#snippet pesas(rows: Pesa[])}
	{@const mx = Math.max(...rows.map((r) => Math.max(r.t, r.g)), 0.05) * 1.05}
	{#each rows as r (r.n)}
		{@const a = (Math.min(r.t, r.g) / mx) * 100}
		{@const b = (Math.max(r.t, r.g) / mx) * 100}
		<div class="db" title={r.tip}>
			<span class="nm wi">{#if r.img}<Sprite n={r.img} />{/if}<span>{r.n}</span></span>
			<span class="dtrk"><i class="seg {r.g > r.t + 0.03 ? 'up' : r.g < r.t - 0.03 ? 'dn' : 'fl'}" style:left="{a}%" style:width="{b - a}%"></i><i class="dot s" style:left="{(r.t / mx) * 100}%"></i><i
					class="dot o" style:left="{(r.g / mx) * 100}%"></i></span>
			<span class="val">{pct0(r.t)} → <b>{pct0(r.g)}</b></span>
		</div>
	{/each}
{/snippet}

{#if R}
	<Tarjeta titulo="Global Challenge II" pestana="tend-gc">
		<p class="note" id="gc-n">30 oct – 2 nov · 214 075 jugadores en Masters · Bo1 por rating. {R.N} equipos publicados del Top 150; {R.conSets} con sets completos ({R.conSP} con stat points), leídos de las capturas de cada jugador. Comparado con {R.NT} equipos del Top 32 de torneos desde el {fmtDate(M.W2)}. Toca un equipo para ver sus sets.</p>
		<div class="gck" id="gc-k">
			{#each [['Campeón', w.player, w.rating + ' · ' + arqName(w.familia)], ['Equipos', R.N, 'de 150'], ['Con sets', R.conSets, R.conSP + ' con stat points']] as [l, v, sm] (l)}
				<div class="kpi"><small>{l}</small><b>{String(v)}</b>{#if sm}{' '}<span class="muted">{sm}</span>{/if}</div>
			{/each}
		</div>
	</Tarjeta>
	<div class="grid">
		<Tarjeta titulo="Familias" pestana="tend-gc">
			<p class="note"><span class="dkey"><span><i style="width:12px;height:12px;box-shadow:inset 0 0 0 2.5px var(--muted)"></i>Top 32 de torneos, últimas 2 semanas</span><span><i
							style="width:9px;height:9px;background:var(--accent)"></i>Global Challenge</span></span></p>
			<div id="gc-fam">{@render pesas(R.fams)}</div>
			<p class="note" id="gc-otros">{R.otros}</p>
		</Tarjeta>
		<Tarjeta titulo="Pokémon" pestana="tend-gc">
			<p class="note">Mismo par de puntos. Ordenado por la diferencia.</p>
			<div id="gc-pk">{@render pesas(R.pks)}</div>
		</Tarjeta>
	</div>
	<Tarjeta titulo="Equipos publicados" pestana="tend-gc">
		<div class="gct" id="gc-t">
			{#each G as r (r.place)}
				<div class="gcr"><span class="gcp">{r.place}.º</span><span class="gcn"><b>{r.player}</b><small>{(r.rating || '—') + (+r.sets ? ' · ' : '')}{#if +r.sets}<span class="gcs" title="Sets completos{+r.sp ? ' con stat points' : ''}">{+r.sp ? 'sets + SP' : 'sets'}</span>{/if}</small></span><Equipo mons={r.mons} core={R.nucleo(r.familia)} clic={() => ir.gc(r.place)} /><span class="gcf">{#if r.familia === 'Otros'}Sin familia{:else}<Fam a={r.familia} />{/if}</span><a href={r.post} target="_blank" rel="noopener" class="gcl">post ↗</a></div>
			{/each}
		</div>
	</Tarjeta>
{:else}
	<Tarjeta titulo="Global Challenge" pestana="tend-gc"><p class="note">Esta vista no tiene datos del Global Challenge.</p></Tarjeta>
{/if}
