
window.__app=(function(){
const D=window.__DATA__;Object.keys(D).forEach(k=>{const v=D[k];if(v&&v._c&&v._r)D[k]=v._r.map(r=>{const o={};v._c.forEach((c,i)=>o[c]=r[i]);return o;});});const SPR=D.sprites||{}, ISPR=D.items_spr||{};
function itemImg(n){const i=document.createElement('img');i.className='it';i.alt='';i.width=30;i.height=30;const s=ISPR[n];if(s)i.src=s;else i.style.visibility='hidden';return i;}
const pct=v=>v==null||isNaN(v)?'—':(v*100).toFixed(1)+'%', pct0=v=>v==null||isNaN(v)?'—':Math.round(v*100)+'%';
const spp=v=>(v>0?'+':'')+(v*100).toFixed(1)+' pts', f1=v=>v.toFixed(1), f0=v=>Math.round(v).toLocaleString('es');
const baseOf=m=>{const b=m.split('-Mega')[0];return b==='Floette'?'Floette-Eternal':b;};
const DISP={'Floette-Eternal':'Floette','Indeedee':'Indeedee ♂','Indeedee-F':'Indeedee ♀','Basculegion':'Basculegion ♂','Basculegion-F':'Basculegion ♀','Meowstic':'Meowstic ♂','Meowstic-F':'Meowstic ♀'};
const disp=n=>DISP[n]||n;
const megaLabel=m=>m.includes('-Mega')?'Mega '+m.replace(/-Mega-?/,' ').replace('Floette','Floette').replace('-F ',' ♀ ').trim():disp(m);
const E0=D.equipos, S0=D.sets, WR0=D.winrates, AQ=D.arquetipos_eq, SPd0=D.spreads;
/* prioridad de resultados: internacionales > regionales > VR > resto; luego puesto, tamaño y fecha */
const tierRank=(tier,ev)=>{const t=(tier||'')+' '+(ev||'');return /internacional|international|world|mundial|\b(NA|EU|LA|OC)IC\b/i.test(t)?0:/regional|special/i.test(t)?1:/VR Challenge|victory road|^ ?VR /i.test(t)?2:3;};
const ETI={};E0.forEach(r=>ETI[r.team_id]=r);
const resKey=r=>{const e=ETI[r.team_id]||r;return [tierRank(e.tier,e.event),+(r.place||e.place),-(+e.attendance||0),-(Date.parse(e.date)||0)];};
const cmpRes=(a,b)=>{const x=resKey(a),y=resKey(b);for(let i=0;i<4;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;};
const isOct=d=>d>='2026-10-01';
const weekKey=d=>{const t=new Date(d+'T00:00:00Z');const add=(7-t.getUTCDay())%7;t.setUTCDate(t.getUTCDate()+add);return t.toISOString().slice(0,10);};
const REF=E0.reduce((m,r)=>r.date>m?r.date:m,'');
/* regulación de esta página (build.py la pone en window.__REG) */
const REG=window.__REG||'mc',INI=E0.reduce((m,r)=>!m||r.date<m?r.date:m,'');
const WKS0=[...new Set(E0.map(r=>weekKey(r.date)))].sort();
/* corte medio de la regulación: periodo "desde…" y tendencias temprano/tardío de la anatomía (en M-C, fijos) */
const MID=REG==='mc'?'2026-10-01':(WKS0[Math.floor(WKS0.length/2)]||INI),CORTE_ANAT=REG==='mc'?'2026-10-18':(WKS0[Math.floor(WKS0.length/2)]||INI);
/* Periodo: filtra los datos del Top 32, de win rates y de spreads; Tendencias y Herramientas usan siempre todo */
const PER=(()=>{let v='';try{v=localStorage.getItem('vgc-'+REG+'-periodo')||'';}catch(e){}if(!v&&(window.name||'').startsWith('periodo='))v=window.name.slice(8);return ['oct','2w'].includes(v)?v:'';})();
const PCUT=(()=>{if(PER==='oct')return MID;if(PER==='2w'){const ws=WKS0;if(ws.length<2)return '';const t=new Date(ws[ws.length-2]+'T00:00:00Z');t.setUTCDate(t.getUTCDate()-6);return t.toISOString().slice(0,10);}return '';})();
const SPM={Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12'};
const spISO=r=>{const m=(r.date||'').match(/(\d+) (\w{3}) (\d{4})/);return m?m[3]+'-'+SPM[m[2]]+'-'+m[1].padStart(2,'0'):'';};
const inP=d=>!PCUT||d>=PCUT;
/* Stat points: solo los de las últimas 4 semanas (el meta cambia rápido). Tendencias y noticias usan todo el histórico (SPd0). */
/* Ventanas: últimas 2 semanas; si no alcanza, 4 semanas; si tampoco, todo (y se indica). */
const daysBack=(d,ref)=>{const t=new Date((ref||REF)+'T00:00:00Z');t.setUTCDate(t.getUTCDate()-d);return t.toISOString().slice(0,10);};
/* las ventanas de spreads se cuentan desde el último spread publicado (puede ir atrasado respecto al último torneo) */
const SPREF=SPd0.map(spISO).filter(d=>d&&d<=REF).sort().pop()||REF;
const W2=daysBack(14,SPREF),SPCUT=daysBack(28,SPREF);
const WLAB=c=>(c===W2?'últimas 2 semanas':c===SPCUT?'últimas 4 semanas':'desde el '+fmtDate(INI))+(c!==W2&&c!==SPCUT||SPREF>=REF?'':' hasta el '+fmtDate(SPREF));
const SPRC=SPd0.filter(r=>spISO(r)>=SPCUT);
/* por forma: 2 semanas si hay 5+ spreads, si no 4 semanas */
const SPW=(()=>{const n2={};SPRC.forEach(r=>{if(spISO(r)>=W2)n2[r.forma]=(n2[r.forma]||0)+1;});return SPRC.filter(r=>spISO(r)>=W2||(n2[r.forma]||0)<5);})();
const E=E0.filter(r=>inP(r.date)), S=S0.filter(r=>inP(r.date)), WR=WR0.filter(r=>inP(r.date)), SPd=SPW.filter(r=>inP(spISO(r)));
/* Ladder in-game (pokemon-zone): por especie, sin separar formas */
const LAD={};(D.ladder||[]).forEach(r=>LAD[r.pokemon]=r);
const ladKey=f=>{let k=String(f).replace(/-Mega.*$/,'');if(k==='Floette')k='Floette-Eternal';return k;};
/* La ladder junta las formas de cada especie. Donde la inversión las distingue (física vs especial), a cada forma
   solo se le asignan los repartos de su lado; en el resto se avisa qué % lleva la mega. */
const LADRULE={'Charizard-Mega-X':['phys'],'Charizard-Mega-Y':['spec','bulk'],'Raichu-Mega-X':['phys'],'Raichu-Mega-Y':['spec','bulk'],
  'Garchomp-Mega-Z':['spec'],'Garchomp':['phys','bulk'],'Garchomp-Mega':['phys'],'Dragonite-Mega':['spec','bulk'],'Dragonite':['phys']};
const spKind=v=>{const at=v[1],sa=v[3];if(at>=20&&at>sa)return 'phys';if(sa>=20&&sa>at)return 'spec';return 'bulk';};
function ladFor(f){const r=LAD[ladKey(f)];if(!r)return null;const all=r.stat_points.split(';').filter(Boolean).map(x=>{const [p,...v]=x.split(',');return {p,v:v.map(Number)};});
  const it=(r.objetos||'').split(';').map(x=>x.split(':'));const mega=it.filter(([n])=>/ite( [XYZ])?$/.test(n||'')&&n!=='Eviolite').reduce((a,[,q])=>a+parseFloat(q),0);
  const rule=LADRULE[f];const K={phys:'físicos',spec:'especiales',bulk:'bulky'};
  const nat0=r.naturalezas.split(';').filter(Boolean).map(x=>x.split(':'));
  if(rule){const rows=all.filter(o=>rule.includes(spKind(o.v))).slice(0,3);const okN=n=>{const x=NATX[n];if(!x)return true;return rule.includes('phys')&&!rule.includes('spec')?(x[0]==='Atk'||x[1]==='SpA'):(x[0]==='SpA'||x[1]==='Atk'||rule.includes('bulk'));};
    const nats=nat0.filter(([n])=>okN(n)).slice(0,2).map(([n,q])=>n+' '+q).join(', ');return {r,rows,nats,tag:'Forma probable',note:'Solo repartos '+rule.map(k=>K[k]).join(' o ')+': la ladder no separa las formas de '+disp(ladKey(f))+' y se asignan por la inversión.'};}
  return {r,rows:all.slice(0,3),nats:nat0.slice(0,2).map(([n,q])=>n+' '+q).join(', '),tag:mega>2&&mega<95?'Mezcla formas':'',note:mega>2&&mega<95?'La ladder junta todas las formas de '+disp(ladKey(f))+': el '+Math.round(mega)+'% lleva megapiedra.':''};}
window.__ladFor=ladFor;
function ladEl(f){const L=ladFor(f);if(!L||!L.rows.length)return null;const r=L.r;const d=document.createElement('div');d.className='blsp ldr';
  L.rows.forEach(o=>{const p=o.p,v=o.v;const row=document.createElement('div');row.className='ladr';const q=document.createElement('small');q.className='mono';q.textContent=p;row.appendChild(q);row.appendChild(spChips(v.join('/')));d.appendChild(row);});
  const na=document.createElement('small');na.className='muted';na.textContent=L.nats;d.appendChild(na);
  if(L.tag){const t=document.createElement('small');t.className='ladtag';t.textContent=L.tag;t.title=L.note;d.appendChild(t);}
  d.title='Ladder in-game, temporada '+r.temporada+' (#'+r.rango+' en uso), actualizado '+fmtDate(r.actualizado)+'. '+(L.note||'')+' No dice con qué naturaleza va cada reparto.';return d;}
const fmtDate=d=>{const t=new Date(d+'T00:00:00Z');return t.getUTCDate()+' '+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][t.getUTCMonth()];};

/* --- sprites: forma más común de cada especie base --- */
const formCount={};E.forEach(r=>r.mons.split(' / ').forEach(m=>{const b=baseOf(m);(formCount[b]=formCount[b]||{})[m]=(formCount[b][m]||0)+1;}));
const FORM={};Object.entries(formCount).forEach(([b,c])=>FORM[b]=Object.entries(c).sort((x,y)=>y[1]-x[1])[0][0]);
function sprite(n){if(!n)return '';return SPR[n]||SPR[FORM[n]]||SPR[n.replace(/-Eternal$|-F$/,'')]||SPR[baseOf(n)]||'';}
function img(n,cls){const i=document.createElement('img');const s=sprite(n);if(s)i.src=s;i.alt=n;i.title=n;i.loading='lazy';i.width=40;i.height=40;if(cls)i.className=cls;return i;}
function teamEl(mons,core,tid){const d=document.createElement('div');d.className='team';if(tid&&window.openTeam){d.classList.add('clk');d.tabIndex=0;d.setAttribute('role','button');d.title='Ver equipo completo';const go=e=>{e.stopPropagation();e.preventDefault();window.openTeam(tid);};d.addEventListener('click',go);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e);});}let ms=mons.split(' / ');const isC=m=>core&&(core.has(m)||core.has(m.split('-Mega')[0]));if(core)ms=ms.filter(isC).concat(ms.filter(m=>!isC(m)));ms.forEach(m=>{const c=[m.includes('-Mega')?'mega':'',isC(m)?'core':''].filter(Boolean).join(' ');d.appendChild(img(m,c));});return d;}
const CORE={};(window.__DATA__.anatomia||[]).forEach(o=>{CORE[o.a]=new Set(o.fixed.flatMap(x=>[x.f].concat(x.alt||[])));});
function pk(n,label){const s=document.createElement('span');s.className='pk';s.appendChild(img(n));s.appendChild(document.createTextNode(label&&label!==n?label:disp(n)));return s;}

/* ---------------- cálculos ---------------- */
const C={};
C.uso=(()=>{const n=E.length,n8=E.filter(r=>+r.place<=8).length,c={},c8={};
  E.forEach(r=>new Set(r.mons.split(' / ').map(baseOf)).forEach(b=>{c[b]=(c[b]||0)+1;if(+r.place<=8)c8[b]=(c8[b]||0)+1;}));
  return Object.keys(c).map(k=>({pokemon:k,equipos:c[k],pct:c[k]/n,top8:c8[k]||0,pct_top8:(c8[k]||0)/n8,delta:(c8[k]||0)/n8-c[k]/n})).sort((a,b)=>b.equipos-a.equipos);})();
C.megas=(()=>{const n=E.length,c={};
  E.forEach(r=>{const ms=[r.mega1,r.mega2].filter(Boolean);ms.forEach(m=>{const o=c[m]=c[m]||{mega:m,equipos:0,sola:0,con_otra:0,top8:0,campeon:0,ganados:[],parejas:{}};
    o.equipos++;if(ms.length===1)o.sola++;else{o.con_otra++;const p=ms.find(x=>x!==m);o.parejas[p]=(o.parejas[p]||0)+1;}
    if(+r.place<=8)o.top8++;if(+r.place===1){o.campeon++;o.ganados.push(r.event);}});});
  return Object.values(c).map(o=>{const top=Object.entries(o.parejas).sort((a,b)=>b[1]-a[1])[0];
    return {mega:o.mega,equipos:o.equipos,pct:o.equipos/n,pct_sola:o.sola/n,sola:o.sola,con_otra:o.con_otra,companera:top?top[0]+' ('+top[1]+')':'—',top8:o.top8,conv_top8:o.top8/o.equipos,campeon:o.campeon,ganados:o.ganados.join(', ')||'—'};}).sort((a,b)=>b.equipos-a.equipos);})();
C.pares=(()=>{const c={};E.forEach(r=>{const ms=[r.mega1,r.mega2].filter(Boolean).sort();const k=ms.join(' + ')||'(sin mega)';
    c[k]=c[k]||{pareja:k,ms,tipo:ms.length===2?'Doble mega':'Única mega',equipos:0,top8:0,campeon:0,g:[]};c[k].equipos++;if(+r.place<=8)c[k].top8++;if(+r.place===1){c[k].campeon++;c[k].g.push(r.event);}});
  return Object.values(c).map(o=>({...o,ganados:o.g.join(', ')||'—'})).sort((a,b)=>b.equipos-a.equipos||b.top8-a.top8);})();
C.ident=(()=>{const c={};E.forEach(r=>{const k=r.mons.split(' / ').map(baseOf).sort().join(' · ');
    if(!c[k])c[k]={arquetipo:k,mons:r.mons,equipos:0,mejor:999,ejemplo:'',paste:'',br:null};c[k].equipos++;
    if(!c[k].br||cmpRes(r,c[k].br)<0){c[k].br=r;c[k].mejor=+r.place;c[k].mons=r.mons;c[k].ejemplo=r.player+' ('+r.event+')';c[k].paste=r.paste;}});
  return Object.values(c).filter(o=>o.equipos>=2).sort((a,b)=>b.equipos-a.equipos||a.mejor-b.mejor);})();
C.indice=(()=>{const a={};AQ.forEach(r=>a[r.team_id]=r.arquetipo);const ref=Date.parse(REF);
  return E.map(r=>{const p=+r.place,pts=p===1?100:p===2?75:p<=4?55:p<=8?40:p<=16?22:10,tam=Math.sqrt(+r.attendance/256),dias=(ref-Date.parse(r.date))/864e5,rec=Math.pow(0.5,dias/21);
    return {team_id:r.team_id,event:r.event,date:r.date,place:p,player:r.player,mons:r.mons,paste:r.paste,arquetipo:a[r.team_id]||'Otros (menos de 5 equipos)',indice:pts*tam*rec};}).sort((x,y)=>y.indice-x.indice);})();
C.rank=(()=>{const info={};(D.anatomia||[]).forEach(o=>info[o.a]={nucleo:o.fixed.map(x=>x.f).join(' / '),flex:''});AQ.forEach(r=>{if(!info[r.arquetipo])info[r.arquetipo]={nucleo:r.nucleo,flex:r.flex};});
  const tot={sep:0,oct:0},c={};C.indice.forEach(r=>{const m=isOct(r.date)?'oct':'sep';tot[m]++;
    const o=c[r.arquetipo]=c[r.arquetipo]||{arquetipo:r.arquetipo,equipos:0,top8:0,titulos:0,indice:0,sep:0,oct:0,best:null};
    o.equipos++;o[m]++;if(r.place<=8)o.top8++;if(r.place===1)o.titulos++;o.indice+=r.indice;if(!o.best||cmpRes(r,o.best)<0)o.best=r;});
  return Object.values(c).map(o=>({arquetipo:o.arquetipo,nucleo:(info[o.arquetipo]||{}).nucleo||'—',flex:(info[o.arquetipo]||{}).flex||'—',equipos:o.equipos,top8:o.top8,titulos:o.titulos,
    indice:o.indice,indice_medio:o.indice/o.equipos,cuota_sep:o.sep/tot.sep,cuota_oct:o.oct/tot.oct,mejor:o.best.place+'.º '+o.best.event+' ('+o.best.player+')',paste:o.best.paste,bestMons:o.best.mons,bestId:o.best.team_id,
    otros:o.arquetipo.startsWith('Otros')})).sort((x,y)=>(x.otros-y.otros)||(y.indice-x.indice));})();
C.semana=(()=>{const byW={},out=[];E0.forEach(r=>{(byW[weekKey(r.date)]=byW[weekKey(r.date)]||[]).push(r);});
  Object.keys(byW).sort().forEach(w=>{const t=byW[w],c={};t.forEach(r=>{new Set(r.mons.split(' / ').map(baseOf)).forEach(b=>{c['P|'+b]=(c['P|'+b]||0)+1;});[r.mega1,r.mega2].filter(Boolean).forEach(m=>{c['M|'+m]=(c['M|'+m]||0)+1;});});
    Object.keys(c).forEach(k=>out.push({semana:w,tipo:k[0]==='P'?'pokemon':'mega',nombre:k.slice(2),equipos:c[k],total:t.length,pct:c[k]/t.length}));});
  return out;})();
const WEEKS=[...new Set(C.semana.map(r=>r.semana))].sort(), LAST=WEEKS[WEEKS.length-1], PREV=WEEKS[WEEKS.length-2];
C.tend=(()=>{const sepT={};C.semana.forEach(r=>{if(r.semana<'2026-10-01')sepT[r.semana]=r.total;});const sepTotal=Object.values(sepT).reduce((a,b)=>a+b,0);
  const g={};C.semana.forEach(r=>{const k=r.tipo+'|'+r.nombre;g[k]=g[k]||{nombre:r.nombre,tipo:r.tipo,sep_e:0,prev:0,last:0};
    if(r.semana<'2026-10-01')g[k].sep_e+=r.equipos;if(r.semana===PREV)g[k].prev=r.pct;if(r.semana===LAST)g[k].last=r.pct;});
  return Object.values(g).map(o=>{const sep=o.sep_e/sepTotal,rec=(o.prev+o.last)/2;return {nombre:o.nombre,tipo:o.tipo,septiembre:sep,prev:o.prev,last:o.last,reciente:rec,cambio:rec-sep};}).filter(o=>Math.max(o.septiembre,o.reciente)>=0.06);})();
const WR_EV=[...new Set(WR.map(r=>r.event))];
C.wr=(()=>{const g={};WR.forEach(r=>{g[r.pokemon]=g[r.pokemon]||{pokemon:r.pokemon,wins:0,losses:0};g[r.pokemon].wins+= +r.wins;g[r.pokemon].losses+= +r.losses;});
  return Object.values(g).map(o=>({...o,partidas:o.wins+o.losses,winrate:o.wins/(o.wins+o.losses)})).filter(o=>o.partidas>=200).sort((a,b)=>b.winrate-a.winrate);})();
C.conv=(()=>{const g={},teams={};WR.forEach(r=>{g[r.pokemon]=g[r.pokemon]||{pokemon:r.pokemon,w:0,l:0,usados:0};g[r.pokemon].w+= +r.wins;g[r.pokemon].l+= +r.losses;g[r.pokemon].usados+= +r.usage* +r.teams;teams[r.event]= +r.teams;});
  const N=Object.values(teams).reduce((a,b)=>a+b,0),n=E.length,n8=E.filter(r=>+r.place<=8).length,u={};C.uso.forEach(o=>u[o.pokemon]=o);
  return Object.values(g).filter(o=>o.w+o.l>=200).map(o=>{const x=u[o.pokemon]||{equipos:0,top8:0};return {pokemon:o.pokemon,uso_campo:o.usados/N,partidas:o.w+o.l,winrate:o.w/(o.w+o.l),pct_top32:x.equipos/n,pct_top8:x.top8/n8,ratio_top8:x.equipos?(x.top8/n8)/(x.equipos/n):0};}).sort((a,b)=>b.uso_campo-a.uso_campo);})();
C.comp=(()=>{const n={},p={};E.forEach(r=>{const s=[...new Set(r.mons.split(' / ').map(baseOf))];
    s.forEach(a=>{n[a]=(n[a]||0)+1;s.forEach(b=>{if(a===b)return;const k=a+'|'+b;p[k]=p[k]||{pokemon:a,companero:b,juntos:0,top8:0};p[k].juntos++;if(+r.place<=8)p[k].top8++;});});});
  return {n,rows:Object.values(p).map(o=>({...o,pct:o.juntos/n[o.pokemon]})).sort((a,b)=>b.juntos-a.juntos)};})();
const isStone=it=>/(ite|ite [XYZ])$/.test(it)&&!['White Herb','Light Clay'].includes(it);
C.objp=(()=>{const n={},n8={},c={};S.forEach(r=>{const t8=+r.place<=8;n[r.pokemon]=(n[r.pokemon]||0)+1;if(t8)n8[r.pokemon]=(n8[r.pokemon]||0)+1;const k=r.pokemon+'|'+r.item;c[k]=c[k]||{pokemon:r.pokemon,item:r.item,veces:0,v8:0};c[k].veces++;if(t8)c[k].v8++;});
  return {n,rows:Object.values(c).map(o=>({...o,pct:o.veces/n[o.pokemon],pct_top8:n8[o.pokemon]?o.v8/n8[o.pokemon]:null})).sort((a,b)=>b.veces-a.veces)};})();
C.objt=(()=>{const c={};S.filter(r=>!isStone(r.item)).forEach(r=>{c[r.item]=c[r.item]||{item:r.item,veces:0,por:{}};c[r.item].veces++;c[r.item].por[r.pokemon]=(c[r.item].por[r.pokemon]||0)+1;});
  return Object.values(c).map(o=>{const e=Object.entries(o.por).sort((a,b)=>b[1]-a[1]);return {item:o.item,veces:o.veces,por:e.slice(0,4),resto:e.slice(4).reduce((a,x)=>a+x[1],0),portadores:Object.entries(o.por).sort((a,b)=>b[1]-a[1]).slice(0,4).map(e=>e[0]+' ('+e[1]+')').join(', ')};}).sort((a,b)=>b.veces-a.veces);})();
C.setd=(()=>{const n={},n8={},c={};
  S.forEach(r=>{const t8=+r.place<=8;n[r.pokemon]=(n[r.pokemon]||0)+1;if(t8)n8[r.pokemon]=(n8[r.pokemon]||0)+1;
    const add=(cat,v)=>{if(!v)return;const k=r.pokemon+'|'+cat+'|'+v;c[k]=c[k]||{pokemon:r.pokemon,cat,opcion:v,veces:0,v8:0};c[k].veces++;if(t8)c[k].v8++;};
    [r.move1,r.move2,r.move3,r.move4].forEach(m=>add('Movimiento',m));add('Objeto',r.item);add('Habilidad',r.ability);add('Naturaleza',r.nature);});
  return {n,n8,rows:Object.values(c).map(o=>({...o,pct:o.veces/n[o.pokemon],pct_top8:n8[o.pokemon]?o.v8/n8[o.pokemon]:null})).sort((a,b)=>b.veces-a.veces)};})();
C.setc=(()=>{const c={};S.forEach(r=>{const mv=[r.move1,r.move2,r.move3,r.move4].filter(Boolean).sort();const key=r.pokemon+'|'+r.item+'|'+r.nature+'|'+mv.join(', ');
    const o=c[key]=c[key]||{pokemon:r.pokemon,item:r.item,nature:r.nature,moves:mv.join(', '),veces:0,top8:0,best:999,ejemplo:''};
    o.veces++;if(+r.place<=8)o.top8++;if(!o.br||cmpRes(r,o.br)<0){o.br=r;o.best=+r.place;o.ejemplo=r.place+'.º '+r.event+' ('+r.player+')';}});
  return Object.values(c).sort((a,b)=>b.veces-a.veces||b.top8-a.top8);})();
const PRIO=['Sucker Punch','Grassy Glide','Aqua Jet','Extreme Speed','Ice Shard','Bullet Punch','Shadow Sneak','Jet Punch','Quick Attack','Accelerock','Vacuum Wave'];
C.tools=(()=>{const T=[
  ['Velocidad','Tailwind','Tailwind',r=>r.mv.has('Tailwind')],['Velocidad','Trick Room','Trick Room',r=>r.mv.has('Trick Room')],
  ['Velocidad','Icy Wind / Electroweb','Icy Wind o Electroweb',r=>r.mv.has('Icy Wind')||r.mv.has('Electroweb')],
  ['Clima y terreno','Lluvia','Drizzle o Rain Dance',r=>r.ab.has('Drizzle')||r.mv.has('Rain Dance')],
  ['Clima y terreno','Sol','Drought, Charizardite Y o Sunny Day',r=>r.ab.has('Drought')||r.it.has('Charizardite Y')||r.mv.has('Sunny Day')],
  ['Clima y terreno','Arena','Sand Stream o Tyranitarite',r=>r.ab.has('Sand Stream')||r.it.has('Tyranitarite')],
  ['Clima y terreno','Nieve','Snow Warning o Froslassite',r=>r.ab.has('Snow Warning')||r.it.has('Froslassite')],
  ['Clima y terreno','Grassy Terrain','Grassy Surge',r=>r.ab.has('Grassy Surge')],['Clima y terreno','Psychic Terrain','Psychic Surge',r=>r.ab.has('Psychic Surge')],
  ['Clima y terreno','Electric Terrain','Electric Surge o Raichunite X',r=>r.ab.has('Electric Surge')||r.it.has('Raichunite X')],
  ['Protección','Wide Guard','Wide Guard',r=>r.mv.has('Wide Guard')],['Protección','Quick Guard','Quick Guard',r=>r.mv.has('Quick Guard')],
  ['Protección','Armor Tail','Armor Tail (Farigiraf); Psychic Terrain va en su propia fila',r=>r.ab.has('Armor Tail')],
  ['Protección','Pantallas','Reflect, Light Screen o Aurora Veil',r=>r.mv.has('Reflect')||r.mv.has('Light Screen')||r.mv.has('Aurora Veil')],
  ['Soporte','Intimidate','Intimidate',r=>r.ab.has('Intimidate')],['Soporte','Fake Out','Fake Out',r=>r.mv.has('Fake Out')],
  ['Soporte','Redirección','Follow Me o Rage Powder',r=>r.mv.has('Follow Me')||r.mv.has('Rage Powder')],['Soporte','Helping Hand','Helping Hand',r=>r.mv.has('Helping Hand')],
  ['Disrupción','Encore','Encore',r=>r.mv.has('Encore')],['Disrupción','Taunt','Taunt',r=>r.mv.has('Taunt')],
  ['Disrupción','Sueño','Sleep Powder, Spore, Yawn, Hypnosis o Sing',r=>['Sleep Powder','Spore','Yawn','Hypnosis','Sing'].some(m=>r.mv.has(m))],
  ['Disrupción','Perish Song','Perish Song',r=>r.mv.has('Perish Song')],['Disrupción','Snarl','Snarl',r=>r.mv.has('Snarl')],['Disrupción','Imprison','Imprison',r=>r.mv.has('Imprison')],
  ['Prioridad','Prioridad ofensiva','Cualquier ataque con prioridad (desglose en la columna de la derecha)',r=>PRIO.some(m=>r.mv.has(m))]];
  const tm={};E0.forEach(r=>tm[r.team_id]={place:+r.place,mes:isOct(r.date)?'oct':'sep',mv:new Set(),ab:new Set(),it:new Set()});
  S0.forEach(r=>{const t=tm[r.team_id];if(!t)return;[r.move1,r.move2,r.move3,r.move4].forEach(m=>m&&t.mv.add(m));t.ab.add(r.ability);t.it.add(r.item);});
  const teams=Object.values(tm),n=teams.length,n8=teams.filter(t=>t.place<=8).length,ns=teams.filter(t=>t.mes==='sep').length,no=n-ns;
  return T.map(([grupo,herramienta,como,f])=>{const h=teams.filter(f);const s=h.filter(t=>t.mes==='sep').length/ns,o=h.filter(t=>t.mes==='oct').length/no;
    let como2=como;if(herramienta==='Prioridad ofensiva'){como2=PRIO.map(m=>[m,teams.filter(t=>t.mv.has(m)).length]).filter(e=>e[1]).sort((a,b)=>b[1]-a[1]).map(e=>e[0]+' '+Math.round(e[1]/n*100)+'%').join(', ');}
    return {grupo,herramienta,como:como2,pct:h.length/n,pct_top8:h.filter(t=>t.place<=8).length/n8,pct_sep:s,pct_oct:o,cambio:o-s};});})();
function techsOf(g){const out=[];
  Object.entries(g).forEach(([p,rs])=>{const t8=rs.filter(r=>+r.place<=8),re=rs.filter(r=>+r.place>8);if(rs.length<15||t8.length<5||re.length<5)return;
    const c={};const add=(cat,v,top,i)=>{if(!v)return;const k=cat+'|'+v;c[k]=c[k]||{cat,opcion:v,a:0,b:0,m:new Set()};top?c[k].a++:c[k].b++;c[k].m.add(i);};
    rs.forEach((r,i)=>{const top=+r.place<=8;[r.move1,r.move2,r.move3,r.move4].forEach(m=>add('Movimiento',m,top,i));add('Objeto',r.item,top,i);add('Naturaleza',r.nature,top,i);add('Habilidad',r.ability,top,i);});
    const loc=[];
    Object.values(c).forEach(o=>{if(o.a+o.b<3)return;const p1=o.a/t8.length,p2=o.b/re.length,pp=(o.a+o.b)/rs.length,se=Math.sqrt(pp*(1-pp)*(1/t8.length+1/re.length));const z=se>0?(p1-p2)/se:0;
      if(Math.abs(p1-p2)<0.08)return;if(o.cat!=='Movimiento'&&p1<p2)return;if(p1>0.97&&p2>0.97)return;
      loc.push({pokemon:p,cat:o.cat,opcion:o.opcion,m:o.m,dir:p1>p2?'Más en Top 8':'Menos en Top 8',pct_top8:p1,pct_resto:p2,dif:p1-p2,z,senal:Math.abs(z)>=1.96?'Fuerte':Math.abs(z)>=1.28?'Moderada':'Débil'});});
    /* fusiona opciones que van casi siempre juntas (mismo set): una fila por idea */
    loc.sort((x,y)=>Math.abs(y.z)-Math.abs(x.z));const kept=[];
    loc.forEach(o=>{const j=(a,b)=>{let i=0;a.forEach(v=>{if(b.has(v))i++;});return i/(a.size+b.size-i);};const k=kept.find(x=>(x.dif>0)===(o.dif>0)&&j(x.m,o.m)>=0.75);
      if(k){k.opcion+=' + '+o.opcion;if(k.cat!==o.cat&&!k.cat.includes(o.cat))k.cat+=' + '+o.cat;}else kept.push(o);});
    kept.forEach(o=>{delete o.m;out.push(o);});});
  return out.sort((x,y)=>Math.abs(y.z)-Math.abs(x.z));}
C.techs=(()=>{const g={};S.forEach(r=>{(g[r.pokemon]=g[r.pokemon]||[]).push(r);});return techsOf(g);})();
C.vel=(()=>{const ND={Brave:1,Relaxed:1,Quiet:1,Sassy:1},g={};SPd.forEach(r=>{if(r.spe_f==='')return;(g[r.forma]=g[r.forma]||[]).push(r);});
  return Object.entries(g).map(([f,rs])=>{const v=rs.map(r=>+r.spe_f),c={};v.forEach(x=>c[x]=(c[x]||0)+1);const top=Object.entries(c).sort((a,b)=>b[1]-a[1]);
    return {forma:f,n:rs.length,base:+rs[0].spe_base,min:Math.min(...v),moda:+top[0][0],max:Math.max(...v),pct_max:rs.filter(r=>+r.spe>=30).length/rs.length,pct_tr:rs.filter(r=>+r.spe===0&&ND[r.nature]).length/rs.length,
      comunes:top.slice(0,5).map(e=>e[0]+' ('+e[1]+')').join(', '),dist:Object.entries(c).map(([k,v])=>({vel:+k,sets:v})).sort((a,b)=>a.vel-b.vel),rs};}).filter(r=>r.n>=3).sort((a,b)=>b.moda-a.moda);})();
C.sptop=(()=>{const c={};SPd.forEach(r=>{const k=r.forma+'|'+r.nature+'|'+r.spread;const o=c[k]=c[k]||{forma:r.forma,nature:r.nature,sp:r.spread,stats:r.hp_f===''?'—':[r.hp_f,r.atk_f,r.def_f,r.spa_f,r.spd_f,r.spe_f].join(' / '),veces:0,it:{},best:null};
    o.veces++;o.it[r.item]=(o.it[r.item]||0)+1;if(!o.best||tierRank('',r.event)<tierRank('',o.best.event)||(tierRank('',r.event)===tierRank('',o.best.event)&&+r.puesto<+o.best.puesto))o.best=r;});
  return Object.values(c).map(o=>({forma:o.forma,nature:o.nature,sp:o.sp,stats:o.stats,veces:o.veces,items:Object.entries(o.it).sort((a,b)=>b[1]-a[1]).map(e=>e[0]+(e[1]>1?' ('+e[1]+')':'')).join(', '),
    mejor:o.best.tipo==='Referencia'?o.best.event+' (equipo de referencia, '+fmtDate(spISO(o.best))+')':o.best.resultado+' · '+o.best.event+(o.best.owner?' ('+o.best.owner+')':''),paste:o.best.paste,best:o.best})).sort((a,b)=>b.veces-a.veces);})();
C.torneo=(()=>{const top=C.megas.slice(0,8).map(o=>o.mega),c={};
  E.forEach(r=>{const o=c[r.event]=c[r.event]||{torneo:r.event,fecha:r.date,tier:r.tier,att:+r.attendance,campeon:null,...Object.fromEntries(top.map(m=>[m,0]))};[r.mega1,r.mega2].forEach(m=>{if(top.includes(m))o[m]++;});if(+r.place===1)o.campeon=r;});
  return {top,rows:Object.values(c).sort((a,b)=>a.fecha<b.fecha?-1:a.fecha>b.fecha?1:b.att-a.att)};})();

/* ---------------- render helpers ---------------- */
const sorts={};
function sortable(id,draw){document.querySelectorAll('#'+id+' th').forEach(th=>th.addEventListener('click',()=>{const f=th.dataset.f;const s=sorts[id]=sorts[id]&&sorts[id].f===f?{f,d:-sorts[id].d}:{f,d:-1};
  document.querySelectorAll('#'+id+' th').forEach(x=>x.removeAttribute('aria-sort'));th.setAttribute('aria-sort',s.d>0?'ascending':'descending');draw();}));}
const order=(id,rows)=>{const s=sorts[id];if(!s)return rows;return rows.slice().sort((a,b)=>{const x=a[s.f],y=b[s.f];return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*s.d;});};
function link(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';const t=u.replace(/^https:\/\/(www\.)?/,'');a.textContent=t.length>24?t.split('/')[0]+' ↗':t;a.title=u;return a;}
/* cols: [key, {n, f, pk, team, link, chip}] */
function table(id,rows,cols,lim){const tb=document.querySelector('#'+id+' tbody');tb.textContent='';const HL=[...document.querySelectorAll('#'+id+' thead th')].map(h=>h.textContent.trim());
  order(id,rows).slice(0,lim||1e9).forEach(r=>{const tr=tb.insertRow();cols.forEach(([k,o],ci)=>{o=o||{};const td=tr.insertCell();if(HL[ci])td.dataset.l=HL[ci];if(o.n)td.className='n';const v=r[k];
    if(o.pk)td.appendChild(pk(o.pkName?o.pkName(r):v,v));else if(o.team)td.appendChild(teamEl(v,null,r.team_id));else if(o.link){if(v)td.appendChild(link(v));}
    else if(o.html)o.html(td,r);else td.textContent=o.f?o.f(v):v;});});}
function rowEl(name,label,widths,valHTML,opt){const d=document.createElement('div');d.className='row';if(name&&sprite(name))d.appendChild(img(name));else{const ph=document.createElement('span');ph.className='ph';d.appendChild(ph);}
  const nm=document.createElement('div');nm.className='nm';nm.textContent=label&&label!==name?label:disp(name);d.appendChild(nm);
  const t=document.createElement('div');t.className='trk'+(opt&&opt.dv?' dv':'');fillTrk(t,widths);d.appendChild(t);
  const v=document.createElement('div');v.className='val';v.innerHTML=valHTML;d.appendChild(v);if(opt&&opt.title)d.title=opt.title;return d;}
function fillTrk(t,widths){widths.forEach(([w,c])=>{if(w==null)return;const x=Math.max(0,Math.min(100,w));if(c&&c.startsWith('m8')){const m=document.createElement('b');m.className=c;m.style.left='calc('+x+'% - 2px)';t.appendChild(m);return;}const i=document.createElement('i');if(c)i.className=c;i.style.width=x+'%';t.appendChild(i);});}
const t8dir=(a,b)=>{if(b==null)return 'eq';const th=Math.max(0.02,a*0.15);return b-a>=th?'up':a-b>=th?'down':'eq';};
const t8val=(a,b,f)=>{const d=t8dir(a,b);return '<b>'+f(a)+'</b> · <span class="v8 '+d+'">'+(b==null?'—':(d==='up'?'▲':d==='down'?'▼':'')+f(b))+'</span>';};
const T8LEG='<div class="legend"><span><i></i>Top 32</span><span><i class="lm up"></i>Top 8, más presente</span><span><i class="lm down"></i>Top 8, menos presente</span><span><i class="lm eq"></i>Top 8, parecido</span></div>';
function fillSel(sel,opts,label){if(sel.options.length===opts.length&&sel.dataset.ok)return;const cur=sel.value;sel.textContent='';opts.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=label?label(v):v;sel.appendChild(o);});if(opts.includes(cur))sel.value=cur;sel.dataset.ok=1;}
const tip=document.getElementById('tip');
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
const FAMINFO={
 'Y-Chu Balance':{face:'Raichu-Mega-Y',tag:'',src:'comunidad',desc:'Raichu Y y Rillaboom con Fake Out, más una pieza que se potencia.'},
 'Rain':{face:'Pelipper',tag:'Lluvia',src:'comunidad',desc:'Lluvia de Pelipper o Politoed sin Charizard; la variante la define la mega (Golisopod, Swampert, Raichu…).'},
 'Psyspam':{face:'Indeedee-F',tag:'',src:'comunidad',desc:'Indeedee con Psychic Surge y Expanding Force de Gardevoir o Armarouge.'},
 'Sun Rain':{face:'Charizard-Mega-Y',tag:'Sol y lluvia',src:'comunidad',desc:'Charizard Y y Pelipper: sol y lluvia se alternan en la misma partida.'},
 'Zard Sun (Venusaur)':{face:'Venusaur',tag:'Sol',src:'descriptivo',desc:'Charizard Y con Venusaur (Chlorophyll y Sleep Powder).'},
 'Big 6':{face:'Whimsicott',tag:'Sol',src:'comunidad',desc:'Charizard Y, Whimsicott, Garchomp, Kingambit y Basculegion, más Floette (Big 6) o Sneasler (New Big 6).'},
 'Zard Glimmora':{face:'Glimmora',tag:'Sol',src:'descriptivo',desc:'Charizard Y y Glimmora con Indeedee, Whimsicott y Garchomp; Mega Staraptor como opción.'},
 'Zard Aero':{face:'Aerodactyl-Mega',tag:'Sol',src:'descriptivo',desc:'Charizard Y con Mega Aerodactyl: Tailwind y Trick Room.'},
 'Torkoal Sun':{face:'Torkoal',tag:'Sol',src:'descriptivo',desc:'Sol de Torkoal con Garchomp Z bajo Trick Room.'},
 'Delphox Balance':{face:'Delphox-Mega',tag:'',src:'comunidad',desc:'Delphox con Kingambit y Sneasler; Floette, Dragonite o Blastoise de segunda mega.'},
 'Floette Balance':{face:'Floette-Mega',tag:'',src:'descriptivo',desc:'Floette con Sneasler y Rillaboom; Salamence o Dragonite de segunda mega.'},
 'Gengar Perish':{face:'Gengar-Mega',tag:'',src:'comunidad',desc:'Gengar atrapa con Shadow Tag y Perish Song remata. Los Gengar con Substitute y sin Perish Song van en Otros.'},
 'Sand':{face:'Tyranitar-Mega',tag:'Arena',src:'descriptivo',desc:'Tyranitar con Excadrill (Sand Rush); Salamence o Staraptor de segunda mega.'},
 'Scovillain Froslass':{face:'Scovillain-Mega',tag:'',src:'descriptivo',desc:'Mega Scovillain, normalmente con Froslass.'},
 'Froslass Balance':{face:'Froslass-Mega',tag:'',src:'descriptivo',desc:'Froslass con Kingambit y Sneasler; Salamence, Garchomp Z o Dragonite de segunda mega.'},
 'Glimmora Salamence':{face:'Glimmora-Mega',tag:'',src:'descriptivo',desc:'Glimmora o Salamence con Kingambit, Rillaboom y Volcarona.'}};
function tagClass(a){if(FAMINFO[a]){const t=FAMINFO[a].tag;return t==='Sol y lluvia'||t==='Sol'?'sol':t==='Lluvia'?'lluvia':t==='Arena'?'arena':'';}return /^Sol y lluvia/.test(a)?'sol':/^Sol/.test(a)?'sol':/^Lluvia/.test(a)?'lluvia':/^Arena/.test(a)?'arena':/^Trick Room/.test(a)?'tr':/Froslass|Nieve/.test(a)?'nieve':'';}

/* ---------------- cabecera ---------------- */
const nEv=new Set(E.map(r=>r.event)).size, m0=C.megas[0], p0=C.uso[0];
const ra=C.rank.filter(r=>!r.otros);
document.getElementById('lede').innerHTML='<strong>'+E.length+' equipos</strong> del Top 32 de <strong>'+nEv+(nEv===1?' torneo':' torneos')+'</strong>, '+((PCUT||INI)===REF?'el '+fmtDate(REF):'del '+fmtDate(PCUT||INI)+' al '+fmtDate(REF))+'.';document.getElementById('upd').textContent='Actualizado al '+fmtDate(REF);
(()=>{const ps=document.getElementById('f-per');const ds=E0.map(r=>r.date).sort();if(ds.length)ps.options[0].textContent='Todo ('+fmtDate(ds[0])+' – '+fmtDate(ds[ds.length-1])+')';ps.options[1].textContent='Desde el '+fmtDate(MID);if(WKS0.length<3){ps.options[1].hidden=ps.options[2].hidden=true;}ps.value=PER;ps.addEventListener('change',()=>{const v=ps.value;try{localStorage.setItem('vgc-'+REG+'-periodo',v);}catch(e){}window.name='periodo='+v;location.reload();});
  if(PER){const b=document.getElementById('per-badge');b.hidden=false;b.textContent='Filtrado desde el '+fmtDate(PCUT)+' · '+E.length+' equipos';document.body.classList.add('filtered');}})();
const statsEl=document.getElementById('stats');
[['Equipos',E.length,'Top 32',null],['Torneos',nEv,PCUT?'desde el '+fmtDate(PCUT):[...new Set([INI,REF].map(d=>fmtDate(d).split(' ')[1]))].join('–'),null],['Mega más usada',megaLabel(m0.mega).replace('Mega ',''),pct0(m0.pct),m0.mega],['Pokémon más usado',p0.pokemon,pct0(p0.pct),p0.pokemon]].forEach(([k,v,s,n])=>{
  const d=document.createElement('div');d.className='stat';if(n)d.appendChild(img(n));const t=document.createElement('div');t.style.minWidth='0';
  t.innerHTML='<div class="k">'+k+'</div><div class="v">'+esc(v)+'<small>'+esc(s)+'</small></div>';d.appendChild(t);statsEl.appendChild(d);});
document.getElementById('ref-date').textContent=fmtDate(REF);
document.getElementById('orb-img').src=sprite(m0.mega);
window.__orb=(function orb(){const cv=document.getElementById('orb'),x=cv.getContext('2d'),N=cv.width,B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const css=getComputedStyle(document.documentElement);const hex=h=>{h=h.trim().replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));};
  const A=hex(css.getPropertyValue('--accent')),P=hex(css.getPropertyValue('--panel-2')),S=hex(css.getPropertyValue('--sun'));
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const dx=(i-N*0.38)/N,dy=(j-N*0.3)/N,r=Math.sqrt(dx*dx+dy*dy);const t=Math.max(0,Math.min(1,1-r*1.5));const th=B[j%4][i%4]/16;
    const c=t>th+0.35?S:t>th?A:P;x.fillStyle='rgb('+c.join(',')+')';x.fillRect(i,j,1,1);}});window.__orb();

/* ---------------- pestañas ---------------- */
const draws={};
const tabsEl=document.getElementById('tabs'),tl=document.getElementById('tab-l'),tr_=document.getElementById('tab-r');
function tabArrows(){const max=tabsEl.scrollWidth-tabsEl.clientWidth;tl.hidden=tabsEl.scrollLeft<=4;tr_.hidden=tabsEl.scrollLeft>=max-4;}
tabsEl.addEventListener('scroll',tabArrows,{passive:true});window.addEventListener('resize',tabArrows);
tl.addEventListener('click',()=>tabsEl.scrollBy({left:-tabsEl.clientWidth*0.7}));tr_.addEventListener('click',()=>tabsEl.scrollBy({left:tabsEl.clientWidth*0.7}));
tabsEl.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&tabsEl.scrollWidth>tabsEl.clientWidth){tabsEl.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
tabsEl.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const bs=[...tabsEl.querySelectorAll('button')];const i=bs.indexOf(document.activeElement);if(i<0)return;const n=bs[(i+(e.key==='ArrowRight'?1:-1)+bs.length)%bs.length];n.focus();n.click();e.preventDefault();});
const GROUPS=[{g:'resumen',p:[['resumen','Resumen']]},{g:'meta',p:[['uso','Uso'],['megas','Megas'],['herramientas','Herramientas'],['rendimiento','Rendimiento']]},
  {g:'equipos',p:[['arquetipos','Familias'],['matchups','Matchups'],['equipos','Torneos']]},{g:'pokemon',p:[['sets','Ficha'],['stat-points','Velocidad y stats']]},{g:'tendencias',p:[['tendencias','Noticias'],['tend-uso','Uso'],['tend-sets','Sets'],['tend-gc','Global Challenge']]}];
window.__pages=GROUPS.flatMap(x=>x.p.map(y=>y[0]));const LASTP={};let CUR=null;
const grpOf=id=>GROUPS.find(x=>x.p.some(y=>y[0]===id));const subEl=document.getElementById('subtabs');
function show(id){const G=grpOf(id);if(!G)return;CUR=id;LASTP[G.g]=id;document.body.classList.toggle('home',id==='resumen');
  tabsEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.group===G.g));
  subEl.textContent='';subEl.hidden=G.p.length<2;if(G.p.length>1)G.p.forEach(([pid,lab])=>{const b=document.createElement('button');b.type='button';b.dataset.tab=pid;b.textContent=lab;b.setAttribute('aria-selected',pid===id);b.addEventListener('click',()=>nav(pid));subEl.appendChild(b);});
  setTimeout(tabArrows,0);
  document.querySelectorAll('.pg').forEach(p=>p.hidden=p.id!=='p-'+id);if(draws[id])draws[id]();}
function nav(id){show(id);try{history.replaceState(null,'','#'+id);}catch(e){}}
function setDeep(sub){if(!CUR)return;try{history.replaceState(null,'','#'+CUR+(sub!=null&&sub!==''?'/'+encodeURIComponent(sub):''));}catch(e){}}
function applySub(page,sub){if(!sub)return;const pick=(sel,fn)=>{if([...sel.options].some(o=>o.value===sub)){sel.value=sub;fn();}};
  if(page==='sets')pick(setSel,()=>draws.sets());else if(page==='arquetipos')pick(varSel,()=>draws.arquetipos());else if(page==='matchups')pick(mxSel,()=>draws.matchups());
  else if(page==='tendencias'){const n=+sub;if(n>0)setTimeout(()=>{if(window.arGo)window.arGo(n-1);},60);}}
function applyHash(){const parts=location.hash.slice(1).split('/');const pg=parts[0];const sub=decodeURIComponent(parts.slice(1).join('/'));const page=draws[pg]?pg:'resumen';if(page!==CUR)show(page);applySub(page,sub);}
tabsEl.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const G=GROUPS.find(x=>x.g===b.dataset.group);nav(LASTP[G.g]||G.p[0][0]);}));
window.addEventListener('hashchange',applyHash);

/* ---------- helpers de gráficas ---------- */
const NS='http://www.w3.org/2000/svg';
function svgEl(W,H){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);return s;}
function add(svg,t,a){const e=document.createElementNS(NS,t);Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v));svg.appendChild(e);return e;}
function showTip(e,txt){tip.style.display='block';tip.textContent=txt;tip.style.left=Math.min(e.pageX+12,document.body.clientWidth-280)+'px';tip.style.top=(e.pageY+14)+'px';}
function hideTip(){tip.style.display='none';}
if(matchMedia('(hover: none)').matches){document.addEventListener('click',e=>{const el=e.target.closest('[title]');if(!el||el.tagName==='IMG'||el.closest('a,button,select,input,summary,.tabbar'))return;const t=el.getAttribute('title');if(!t)return;showTip(e,t);clearTimeout(window.__tt);window.__tt=setTimeout(hideTip,4000);});window.addEventListener('scroll',hideTip,{passive:true});}
function barRow(label,widths,valHTML,opt){const d=document.createElement('div');d.className='row nosp';
  const nm=document.createElement('div');nm.className='nm';if(opt&&opt.item){nm.classList.add('wi');nm.appendChild(itemImg(label));const t=document.createElement('span');t.textContent=label;nm.appendChild(t);}else nm.textContent=label;d.appendChild(nm);
  const t=document.createElement('div');t.className='trk'+(opt&&opt.dv?' dv':'');fillTrk(t,widths);
  if(opt&&opt.mark!=null){const m=document.createElement('b');m.className='mark';m.style.left=opt.mark+'%';t.appendChild(m);}
  d.appendChild(t);const v=document.createElement('div');v.className='val';v.innerHTML=valHTML;d.appendChild(v);if(opt&&opt.title)d.title=opt.title;return d;}
function arqTag(a){if(FAMINFO[a])return FAMINFO[a].tag;const m=a.match(/^(Sol y lluvia|Sol|Lluvia|Arena|Trick Room) · /);return m?m[1]:'';}
function arqName(a){if(FAMINFO[a])return a;if(!a||a.startsWith('Otros'))return a==='Otros'?'Otros (fuera de las familias)':a;return a.replace(/^(Sol y lluvia|Sol|Lluvia|Arena|Trick Room) · /,'').replace(/ · /g,' + ').replace(/, /g,' + ');}
function arqLabel(el,a){const t=arqTag(a);if(t){const c=document.createElement('span');c.className='chip '+tagClass(a);c.textContent=t;el.appendChild(c);el.appendChild(document.createTextNode(' '));}el.appendChild(document.createTextNode(arqName(a)));return el;}
const arqTeam=a=>{const r=C.rank.find(x=>x.arquetipo===a);return r?r.bestMons:'';};
const FORM_A=a=>{if(FAMINFO[a]&&FAMINFO[a].face)return FAMINFO[a].face;const t=arqTeam(a);const megas=t?t.split(' / ').filter(x=>x.includes('-Mega')):[];return megas[0]||(t?t.split(' / ')[0]:'');};

/* Uso */
function drawObjTot(){  const ot=document.getElementById('r-objtot');if(!ot.childElementCount){const mx=C.objt[0].veces,N=S.length;
    const hd=document.createElement('div');hd.className='ihd';hd.innerHTML='<span></span><span>Objeto</span><span>Pokémon que lo llevan</span><span>Quién lo lleva (nº de veces)</span>';ot.appendChild(hd);
    C.objt.slice(0,16).forEach(r=>{const d=document.createElement('div');d.className='irow';d.title=r.item+': '+r.veces+' de '+N+' Pokémon del Top 32 ('+pct(r.veces/N)+')';
      d.appendChild(itemImg(r.item));const nm=document.createElement('div');nm.className='inm';nm.textContent=r.item;d.appendChild(nm);
      const tr=document.createElement('div');tr.className='itrk';tr.innerHTML='<span class="bar"><i style="width:'+(r.veces/mx*100).toFixed(1)+'%"></i></span><span class="iv"><b>'+r.veces+'</b> · '+pct0(r.veces/N)+'</span>';d.appendChild(tr);
      const cr=document.createElement('div');cr.className='icar';r.por.forEach(([p,k])=>{const c=document.createElement('span');c.title=disp(p)+': '+k;c.appendChild(img(setFormName(p)));const b=document.createElement('b');b.textContent=k;c.appendChild(b);cr.appendChild(c);});
      if(r.resto>0){const m=document.createElement('span');m.className='mas';m.textContent='+'+r.resto;m.title=r.resto+' más entre otros Pokémon';cr.appendChild(m);}d.appendChild(cr);ot.appendChild(d);});}}
draws.uso=()=>{drawObjTot();const el=document.getElementById('r-uso');el.textContent='';const mx=C.uso[0].pct;
  C.uso.slice(0,24).forEach(r=>el.appendChild(rowEl(r.pokemon,r.pokemon,[[r.pct/mx*100],[r.pct_top8/mx*100,'m8 '+t8dir(r.pct,r.pct_top8)]],t8val(r.pct,r.pct_top8,pct),{title:disp(r.pokemon)+': '+r.equipos+' equipos, '+r.top8+' en Top 8'})));
  table('t-uso',C.uso,[['pokemon',{pk:1}],['equipos',{n:1}],['pct',{n:1,f:pct}],['top8',{n:1}],['pct_top8',{n:1,f:pct}],['delta',{n:1,html:(td,r)=>{td.textContent=spp(r.delta);td.className='n '+(r.delta>0.02?'pos':r.delta<-0.02?'neg':'');}}]]);};
sortable('t-uso',draws.uso);

/* Arquetipos */
const ARQW=(()=>{const tot={},c={},am={};AQ.forEach(r=>am[r.team_id]=r.arquetipo);E0.forEach(r=>{const w=weekKey(r.date);tot[w]=(tot[w]||0)+1;const k=am[r.team_id]+'|'+w;c[k]=(c[k]||0)+1;});return a=>WEEKS.map(w=>(c[a+'|'+w]||0)/(tot[w]||1));})();
function spark(vals,fmx){const W=120,H=30,s=svgEl(W,H);s.classList.add('spark');if(!vals.length)return s;const mx=fmx||Math.max(0.12,...vals);const xs=i=>3+(W-6)*(vals.length>1?i/(vals.length-1):0.5),ys=v=>H-3-(H-6)*v/mx;
  add(s,'path',{d:vals.map((v,i)=>(i?'L':'M')+xs(i).toFixed(1)+' '+ys(v).toFixed(1)).join(' ')+' L'+xs(vals.length-1)+' '+(H-3)+' L'+xs(0)+' '+(H-3)+' Z',fill:'var(--accent)','fill-opacity':.15,stroke:'none'});
  add(s,'path',{d:vals.map((v,i)=>(i?'L':'M')+xs(i).toFixed(1)+' '+ys(v).toFixed(1)).join(' '),fill:'none',stroke:'var(--accent)','stroke-width':1.8,'stroke-linejoin':'round'});
  add(s,'circle',{cx:xs(vals.length-1),cy:ys(vals[vals.length-1]),r:2.8,fill:'var(--accent)'});return s;}
const varSel=document.getElementById('f-var');varSel.addEventListener('change',()=>{draws.arquetipos();setDeep(varSel.value);});
C.topg=(()=>{const SS={};S.forEach(r=>(SS[r.team_id]=SS[r.team_id]||{})[r.pokemon]=r);
  const sig=r=>[r.item,r.nature,r.ability,[r.move1,r.move2,r.move3,r.move4].sort().join('/')].join('|');
  const g={};C.indice.forEach(r=>{const k=r.mons.split(' / ').map(baseOf).sort().join('|');(g[k]=g[k]||[]).push(r);});
  return Object.values(g).map(rs=>{rs.sort(cmpRes);const b=rs[0];const bs=SS[b.team_id]||{};
    const dd=[[]];const difs=[];rs.slice(1).forEach(r=>{const o=SS[r.team_id];if(!o){difs.push('sin sets de '+r.event);dd.push(null);return;}const d=[];const ds=[];
      Object.keys(bs).forEach(pk=>{const x=bs[pk],y=o[pk];if(!y){return;}if(sig(x)===sig(y))return;const mx=[x.move1,x.move2,x.move3,x.move4],my=[y.move1,y.move2,y.move3,y.move4];
        const add=my.filter(m=>m&&!mx.includes(m)),rem=mx.filter(m=>m&&!my.includes(m));const parts=[];if(add.length)parts.push(add.join(', ')+' en vez de '+rem.join(', '));if(x.item!==y.item)parts.push(y.item+' en vez de '+x.item);if(x.nature!==y.nature)parts.push(y.nature+' en vez de '+x.nature);
        d.push(disp(pk)+': '+parts.join('; '));const stn=it=>/ite( [XYZ])?$/.test(it||'')&&it!=='Eviolite'?it:'';if(stn(x.item)!==stn(y.item)){const fm=(r0,st)=>st?(r0.pokemon.replace(/-Eternal$/,'')+'-Mega'+((st.match(/ ([XYZ])$/)||[])[1]?'-'+st.match(/ ([XYZ])$/)[1]:'')):r0.pokemon;ds.push({pk,add:[],rem:[],fc:[fm(y,stn(y.item)),fm(x,stn(x.item)),y.item,x.item]});}else ds.push({pk,add:add.slice().sort(),rem:rem.slice().sort(),it:x.item!==y.item?[y.item,x.item]:null,na:x.nature!==y.nature?[y.nature,x.nature]:null});});dd.push(ds);
      difs.push(d.length?r.place+'.º '+r.event+' — '+d.join(' · '):r.place+'.º '+r.event+' — idéntico');});
    return {dd,mons:b.mons,arquetipo:b.arquetipo,indice:b.indice,n:rs.length,paste:b.paste,res:rs.map(r=>r.place+'.º '+r.event+' ('+r.player+')').join(' · '),rs,
      dif:rs.length===1?'—':(difs.every(x=>x.endsWith('idéntico'))?'Todos idénticos':difs.join(' | '))};}).sort((a,b)=>cmpRes(a.rs[0],b.rs[0])).slice(0,30);})();
let topN=12;document.getElementById('top-more').addEventListener('click',()=>{topN=topN===12?30:12;drawTops();});
function drawTops(){const g=document.getElementById('g-top');g.textContent='';
  C.topg.slice(0,topN).forEach((r,i)=>{const c=document.createElement('article');c.className='tcard';
    const hd=document.createElement('div');hd.className='thd';hd.innerHTML='<span class="rk">#'+(i+1)+'</span>';const fl=document.createElement('span');fl.className='tfam';arqLabel(fl,r.arquetipo);hd.appendChild(fl);c.appendChild(hd);
    c.appendChild(teamEl(r.mons,CORE[r.arquetipo],r.rs[0].team_id));
    const b=r.rs[0];const res=document.createElement('div');res.className='tres';res.innerHTML='<b>'+b.place+'.º '+esc(b.event)+'</b><span>'+esc(b.player)+'</span>';c.appendChild(res);
    const ft=document.createElement('div');ft.className='tft';
    if(r.n>1){const tg=document.createElement('span');const same=r.dif==='Todos idénticos';tg.className='pill '+(same?'up':'flat');tg.textContent=same?'Mismo equipo ×'+r.n:r.n+' resultados · con cambios';ft.appendChild(tg);}
    const ix=document.createElement('span');ix.className='mono muted';ix.textContent='índice '+f1(r.indice);ft.appendChild(ix);
    if(r.paste){const a=document.createElement('a');a.href=r.paste;a.target='_blank';a.rel='noopener';a.textContent='Paste ↗';ft.appendChild(a);}c.appendChild(ft);
    if(r.n>1){const sb=document.createElement('button');sb.type='button';sb.className='tmore-b';sb.textContent='Ver los '+r.n+' resultados';sb.addEventListener('click',()=>openTg(r,i));c.appendChild(sb);}
    g.appendChild(c);});
  const btn=document.getElementById('top-more');btn.textContent=topN===12?'Ver más equipos (30)':'Ver menos';btn.hidden=C.topg.length<=12;}
function openTg(r,i){const dl=document.getElementById('tg-dlg');document.getElementById('tg-t').textContent='#'+(i+1)+' '+arqName(r.arquetipo)+' · '+r.n+' resultados';
  const tb=document.getElementById('tg-b');tb.textContent='';tb.appendChild(teamEl(r.mons,CORE[r.arquetipo],r.rs[0].team_id));const d=tb;
  {
      const key=x=>x===null?'?':x.map(o=>o.pk+':'+o.add.join(',')+'/'+o.rem.join(',')+'/'+(o.it||'')+'/'+(o.na||'')+'/'+(o.fc||'')).sort().join('|');
      const grp=[];r.rs.forEach((x,k)=>{const kk=key(r.dd[k]);let gg=grp.find(q=>q.k===kk);if(!gg){gg={k:kk,d:r.dd[k],rs:[]};grp.push(gg);}gg.rs.push(x);});
      const box=document.createElement('div');box.className='tgrp';
      grp.forEach((gg,gi)=>{const row=document.createElement('div');row.className='tg';
        const hd=document.createElement('div');hd.className='tg-h';
        if(gi===0&&gg.k===''){hd.innerHTML='<span class="tg-base">Este equipo</span>';}
        else if(gg.d===null){hd.innerHTML='<span class="tg-na">Sin sets publicados</span>';}
        else gg.d.forEach(o=>{const pc=document.createElement('span');pc.className='tg-pk';pc.appendChild(img(o.fc?o.fc[0]:o.pk));
          if(o.fc){const a=document.createElement('span');a.className='ad it';a.appendChild(itemImg(o.fc[2]));a.appendChild(document.createTextNode(megaLabel(o.fc[0])+(o.fc[2]&&!/ite( [XYZ])?$/.test(o.fc[2])?' · '+o.fc[2]:'')));pc.appendChild(a);const b2=document.createElement('span');b2.className='rm';b2.textContent=megaLabel(o.fc[1])+(o.fc[3]&&!/ite( [XYZ])?$/.test(o.fc[3])?' · '+o.fc[3]:'');pc.appendChild(b2);}
          o.add.forEach(m=>{const e=document.createElement('span');e.className='ad';e.textContent=m;pc.appendChild(e);});
          o.rem.forEach(m=>{const e=document.createElement('span');e.className='rm';e.textContent=m;pc.appendChild(e);});
          if(o.it){const a=document.createElement('span');a.className='ad it';a.appendChild(itemImg(o.it[0]));a.appendChild(document.createTextNode(o.it[0]));pc.appendChild(a);const b2=document.createElement('span');b2.className='rm';b2.textContent=o.it[1];pc.appendChild(b2);}
          if(o.na){const a=document.createElement('span');a.className='ad';a.textContent=o.na[0];pc.appendChild(a);const b2=document.createElement('span');b2.className='rm';b2.textContent=o.na[1];pc.appendChild(b2);}
          hd.appendChild(pc);});
        row.appendChild(hd);const ls=document.createElement('div');ls.className='tg-r';
        gg.rs.forEach(x=>{const e=document.createElement('button');e.type='button';e.innerHTML='<b>'+x.place+'.º '+esc(x.event)+'</b> '+esc(x.player);e.addEventListener('click',()=>window.openTeam&&window.openTeam(x.team_id));ls.appendChild(e);});
        row.appendChild(ls);box.appendChild(row);});
      const lg=document.createElement('p');lg.className='tg-lg';lg.innerHTML='<span class="ad">verde</span> lo que lleva ese equipo · <span class="rm">tachado</span> lo que cambia del primero';box.appendChild(lg);
      d.appendChild(box);}
  if(dl.showModal)dl.showModal();else dl.setAttribute('open','');}
draws.arquetipos=()=>{const g=document.getElementById('g-arq');g.textContent='';const FMX=Math.max(0.05,...ra.slice(0,12).map(r=>Math.max(...ARQW(r.arquetipo))));
  ra.slice(0,12).forEach((r,i)=>{const d=document.createElement('article');d.className='arq';
    const top=document.createElement('div');top.className='top';top.innerHTML='<span class="rk">#'+(i+1)+'</span>';const tg=arqTag(r.arquetipo);if(tg){const c=document.createElement('span');c.className='chip '+tagClass(r.arquetipo);c.textContent=tg;top.appendChild(c);}d.appendChild(top);
    const h=document.createElement('h3');h.textContent=arqName(r.arquetipo);d.appendChild(h);
    d.appendChild(teamEl(r.bestMons,CORE[r.arquetipo],r.bestId));d.tabIndex=0;d.setAttribute('role','link');d.setAttribute('aria-label','Abrir la ficha de '+arqName(r.arquetipo));d.addEventListener('click',()=>goFam(r.arquetipo));d.addEventListener('keydown',e=>{if(e.key==='Enter')goFam(r.arquetipo);});
    const m=document.createElement('div');m.className='meta';m.innerHTML='<span>índice <b>'+f0(r.indice)+'</b></span><span><b>'+r.equipos+'</b> eq.</span><span><b>'+r.top8+'</b> Top 8</span><span><b>'+r.titulos+'</b> '+(r.titulos===1?'título':'títulos')+'</span>'+(CONV[r.arquetipo]?'<span title="En los regionales con campo completo: '+CONV[r.arquetipo].t32+' de '+CONV[r.arquetipo].field+' equipos llegaron al Top 32, frente a la media de las familias"'+(CONV[r.arquetipo].field<40?' class="lowss"':'')+'>Top 32 <b class="'+(CONV[r.arquetipo].rel>=1.25?'pos':CONV[r.arquetipo].rel<=0.8?'neg':'')+'">'+CONV[r.arquetipo].rel.toFixed(1).replace('.',',')+'×</b></span>':'');d.appendChild(m);
    const sp=document.createElement('div');sp.className='sprow';const lab=document.createElement('span');lab.className='muted';lab.textContent='% del Top 32';lab.title='Misma escala para todas las familias: de 0% a '+pct0(FMX)+' del Top 32 de cada fin de semana';sp.appendChild(lab);const vals=ARQW(r.arquetipo);const sk=spark(vals,FMX);sk.setAttribute('aria-label','Escala 0–'+pct0(FMX));sp.appendChild(sk);
    const last=document.createElement('b');last.className='mono';last.textContent=pct0(vals[vals.length-1]);sp.appendChild(last);d.appendChild(sp);
    g.appendChild(d);});
  table('t-rank',C.rank,[['arquetipo',{html:(td,r)=>arqLabel(td,r.arquetipo)}],['nucleo'],['equipos',{n:1}],['top8',{n:1}],['titulos',{n:1}],['indice',{n:1,f:f0}],['indice_medio',{n:1,f:f1}],['cuota_sep',{n:1,f:pct}],['cuota_oct',{n:1,f:pct}],['mejor'],['paste',{link:1}]]);
  drawTops();
  const ANm={};(D.anatomia||[]).forEach(o=>ANm[o.a]=o);
  const arqs=ra.map(r=>r.arquetipo).filter(a=>ANm[a]);fillSel(varSel,arqs,arqName);const ar=varSel.value;
  drawAnat(ANm[ar]);famFicha(ar);
  drawBuild(ar);};
const adjOf=o=>o&&o.g?(o.w-o.e)/o.g:0;
function optName(f,slot,fixed){if(f.includes('-Mega'))return megaLabel(f);
  const sp=f;const hasMega=slot.ops.some(x=>x.f.startsWith(sp+'-Mega'))||fixed.some(x=>x.f.startsWith(sp+'-Mega'));return disp(f)+(hasMega?' (sin mega)':'');}
function slotLabel(slot,fixed){const tot=slot.ops.reduce((a,x)=>a+x.k,0)||1,mk=slot.ops.filter(x=>x.mega).reduce((a,x)=>a+x.k,0)/tot;
  const fm=fixed.some(x=>x.f.includes('-Mega'));return mk>=0.6?(fm?'Segunda mega':'Mega'):mk>0.2?'Mega o apoyo':'Apoyo';}
const pD=(a,b)=>{if(!a.g||!b.g)return 1;const d=adjOf(a)-adjOf(b),se=Math.sqrt(0.375/a.g+0.375/b.g),z=Math.abs(d)/se,t=1/(1+0.3275911*z/Math.SQRT2),y=t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))));return y*Math.exp(-z*z/2);};
const pTxt=p=>p<0.001?'p<0.1%':'p='+(p<0.1?(p*100).toFixed(1):Math.round(p*100))+'%';
const solid=(p,k)=>p<0.01&&k>=10?'sólida':p<0.05?'probable':'débil';
const comboName=fs=>!fs.length?'Sin mega':fs.length===1?'Solo '+megaLabel(fs[0]):fs.map(megaLabel).join(' + ');
const relName=f=>f.includes('-Mega')?megaLabel(f):disp(f);
const CLIMA={sol:'sol',nieve:'nieve',lluvia:'lluvia',arena:'arena'};
function notSec(o){const L=o.notables||[];if(!L.length)return null;
  const sec=document.createElement('section');sec.className='slot notables';
  const hd=document.createElement('header');hd.innerHTML='<h3>Casos excepcionales</h3><span class="muted" style="font-size:.88rem">megas casi sin uso que llegaron al Top 8 · anécdota, no tendencia</span>';sec.appendChild(hd);
  const g=document.createElement('div');g.className='nots';
  L.forEach(x=>{const c=document.createElement('article');c.className='notc'+(x.place===1?' win':'');
    const top=document.createElement('div');top.className='nhd';top.innerHTML='<b>'+x.t+'</b><span>'+x.pl+(x.att?' · '+x.att.toLocaleString('es')+' jug.':'')+'</span>';c.appendChild(top);
    c.appendChild(teamEl(x.m));
    const ul=document.createElement('ul');
    const li=h=>{const e=document.createElement('li');e.innerHTML=h;ul.appendChild(e);};
    li('<b>'+comboName(x.fs)+'</b>: '+(x.n_glob<=1?'único equipo así':x.n_glob+' equipos así'+(x.oth&&x.oth.length?' (también '+x.oth.join(', ')+')':'')));
    if(x.anade.length||x.falta.length)li((x.anade.length?'Añade <b>'+x.anade.map(relName).join(', ')+'</b>':'')+(x.anade.length&&x.falta.length?'; ':'')+(x.falta.length?(x.anade.length?'quita':'Quita')+' <b>'+x.falta.map(relName).join(', ')+'</b>':''));
    const cm=x.clima_mega||[],cb=x.clima_base||[],cl=new Set([...cm,...cb].map(z=>z[1]));
    if(cm.length>=2&&new Set(cm.map(z=>z[1])).size>=2)li('<b>'+[...new Set(cm.map(z=>CLIMA[z[1]]))].join(' o ')+', nunca ambos</b>: las dos megas ponen clima y solo una megaevoluciona por partida.');
    else if(cl.size>=2)li('<b>'+[...cl].join(' y ')+'</b> en la misma partida: '+cb.map(z=>disp(z[0])).join(', ')+' pone clima sin megaevolucionar.');
    if(x.dep&&x.dep.length)li('Dependen del clima: '+x.dep.map(d=>'<b>'+disp(d.p)+'</b>: '+d.mv.join(', ')).join(' · '));
    c.appendChild(ul);
    const tag=document.createElement('span');tag.className='pill few';
    if(x.u){const a=document.createElement('a');a.href=x.u;a.target='_blank';a.rel='noopener';a.textContent=/pokedata/.test(x.u)?'Ver lista ↗':'Ver paste ↗';c.appendChild(a);}
    g.appendChild(c);});
  sec.appendChild(g);return sec;}
function drawAnat(o){const box=document.getElementById('anat'),sum=document.getElementById('anat-sum');box.textContent='';sum.textContent='';if(!o)return;
  const A=o.all;sum.innerHTML='<span><b>'+A.k+'</b> equipos</span><span><b>'+A.g+'</b> partidas</span><span>win rate <b>'+pct(A.w/A.g)+'</b></span><span>vs esperado <b class="'+(adjOf(A)>=0?'pos':'neg')+'">'+spp(adjOf(A))+'</b></span><span><b>'+A.t8+'</b> Top 8</span>';
  const core=document.createElement('div');core.className='anat-core';core.innerHTML='<span class="lbl">Núcleo fijo · siempre van</span>';
  const cc=document.createElement('div');cc.className='corechips';
  o.fixed.forEach(x=>{const c=document.createElement('span');c.className='cchip';c.appendChild(img(x.f,x.f.includes('-Mega')?'mega':''));
    const t=document.createElement('span');t.textContent=x.f.includes('-Mega')?megaLabel(x.f):disp(x.f);c.appendChild(t);
    const sm=document.createElement('small');sm.textContent=pct0(x.p)+(x.rol&&x.rol.length?' · '+x.rol.join(', '):'')+(x.alt&&x.alt.length?' · a veces '+x.alt.map(a=>a.includes('-Mega')?megaLabel(a):disp(a)+' sin mega').join(', '):'');c.appendChild(sm);cc.appendChild(c);});
  core.appendChild(cc);box.appendChild(core);
  if(!o.slots.length){const p=document.createElement('p');p.className='note';p.textContent='Lista casi cerrada: los seis Pokémon se repiten en el 85% o más de los equipos, así que no hay huecos con alternativas reales.';box.appendChild(p);return;}
  o.slots.forEach((sl,i)=>{const sec=document.createElement('section');sec.className='slot';
    const hd=document.createElement('header');const h3=document.createElement('h3');h3.textContent=sl.label||('Hueco '+(i+1));hd.appendChild(h3);
    const cv=document.createElement('span');cv.className='muted';cv.style.fontSize='.88rem';cv.textContent=sl.tipo==='mega'?'cada equipo lleva una':sl.tipo==='frecuente'?'50–85% de los equipos · se suman, no compiten':sl.tipo==='variable'?'menos del 50% · se suman, no compiten':'se llena en el '+pct0(sl.cover)+' de los equipos';hd.appendChild(cv);sec.appendChild(hd);
    const ops=sl.ops.map(x=>({...x,d:adjOf(x)-adjOf(x.rest),name:x.combo?comboName(x.fs):optName(x.f,sl,o.fixed)}));
    const pop=ops.slice().sort((a,b)=>b.k-a.k)[0];const ok=ops.filter(x=>x.k>=8);let best=null;
    const v=document.createElement('p');v.className='verdict';
    if(sl.tipo==='mega'){
      let h='Más usada: <b>'+pop.name+'</b> ('+pct0(pop.k/A.k)+').';v.title='';
      const cand=ok.length>1?ok.slice().sort((a,b)=>b.d*b.g/(b.g+60)-a.d*a.g/(a.g+60))[0]:null;
      if(cand&&cand!==pop&&cand.d-pop.d>=0.03){const p=pD(cand,pop);v.title='Diferencia entre ambas: '+pTxt(p);
        if(p<0.05){best=cand;h+=' <b>'+cand.name+'</b> rinde mejor ('+spp(cand.d)+' frente a '+spp(pop.d)+') y la diferencia es clara.';}
        else h+=' <b>'+cand.name+'</b> tiene mejores números, pero son '+cand.k+' equipos: puede ser azar.';}
      else if(pop.k>=8&&pop.p<0.05){if(pop.d>0)best=pop;h+=' Y rinde '+(pop.d>0?'mejor':'peor')+' que las demás ('+spp(pop.d)+').';}
      else if(ok.length>1)h+=' Ninguna rinde claramente mejor que otra.';
      v.innerHTML=h;}
    else{const sig=ops.filter(x=>x.k>=8&&x.p<0.05).sort((a,b)=>a.p-b.p);
      if(sig.length)v.innerHTML='Diferencia clara: '+sig.map(x=>'<b>'+x.name+'</b> ('+spp(x.d)+')').join(', ')+'.';else v.hidden=true;}
    sec.appendChild(v);
    const grid=document.createElement('div');grid.className='opts';
    ops.forEach(x=>{const sg=x.k>=8&&x.p<0.05;const c=document.createElement('article');c.className='opt'+((x===best||(sl.tipo!=='mega'&&sg))&&x.d>0?' best':'')+(x.combo?' combo':'');
      const h=document.createElement('div');h.className='hd';if(x.combo){const ic=document.createElement('span');ic.className='cmb';x.fs.forEach(f=>ic.appendChild(img(f,'mega')));h.appendChild(ic);}else h.appendChild(img(x.f,x.mega?'mega':''));
      const t=document.createElement('div');t.className='t';const b=document.createElement('b');b.textContent=x.name;b.title=x.name;t.appendChild(b);
      const sm=document.createElement('small');sm.textContent=x.k+' equipos · '+pct0(x.k/A.k);t.appendChild(sm);if(x.rol&&x.rol.length){const rl=document.createElement('div');rl.className='roles';x.rol.forEach(z=>{const q=document.createElement('span');q.textContent=z;rl.appendChild(q);});t.appendChild(rl);}h.appendChild(t);c.appendChild(h);
      const tr=document.createElement('div');tr.className='trk';tr.title='Uso dentro de la familia';tr.innerHTML='<i style="width:'+Math.round(x.k/A.k*100)+'%"></i>';c.appendChild(tr);
      if(x.sem&&o.sem){const vals=x.sem.map((v,i)=>o.sem[i]>=3?v/o.sem[i]:0);const L=o.wk.map((w,i)=>w>=CORTE_ANAT),sum=(arr,f)=>arr.reduce((a,v,i)=>a+(f(i)?v:0),0);
        const lA=sum(o.sem,i=>L[i]),eA=sum(o.sem,i=>!L[i]),lK=sum(x.sem,i=>L[i]),eK=sum(x.sem,i=>!L[i]);
        const tr=document.createElement('div');tr.className='tr';tr.title='Uso dentro de la familia por fin de semana: '+o.wk.map((w,i)=>fmtDate(w)+' '+x.sem[i]+'/'+o.sem[i]).join(' · ');
        tr.appendChild(spark(vals));let lab='estable';
        if(lA>=8&&eA>=8){const d=lK/lA-eK/eA;lab=d>=0.15?'▲ en alza':d<=-0.15?'▼ a la baja':'estable';}else lab='poco historial';
        const mxw=Math.max(...x.sem);if(x.k>=5&&mxw/x.k>=0.75&&x.sem.filter(v=>v>0).length<=2)lab='casi todo en un fin de semana';
        const sp2=document.createElement('span');sp2.textContent=lab;sp2.className=lab.startsWith('▲')?'pos':lab.startsWith('▼')?'neg':'';tr.appendChild(sp2);c.appendChild(tr);}
      const few=x.k<8,pl=document.createElement('span');pl.className='pill '+(few?'few':sg?(x.d>0?'up':'down'):'flat');
      pl.textContent=few?'Pocos datos':sg?(x.d>0?'Rinde mejor':'Rinde peor'):'Sin diferencia clara';pl.title='Frente al resto de la familia: '+spp(x.d)+' · probabilidad de que sea azar '+pTxt(x.p).replace('p=','').replace('p<','<');c.appendChild(pl);
      const kv=document.createElement('div');kv.className='kv';kv.innerHTML='<span>win rate <b>'+pct(x.w/x.g)+'</b></span><span>vs resto <b class="'+(sg?(x.d>=0?'pos':'neg'):'')+'">'+spp(x.d)+'</b></span><span>Top 8 <b>'+x.t8+'</b></span>';c.appendChild(kv);
      if((x.con&&x.con.length)||(x.sus&&x.sus.length)){const rl=document.createElement('div');rl.className='rel';
        if(x.con&&x.con.length){const q=document.createElement('div');q.innerHTML='<span class="muted">Suele ir con</span> '+x.con.map(z=>'<b>'+relName(z.s)+'</b> '+pct0(z.p)).join(' · ');q.title='% de los equipos con '+x.name+' que también la llevan';rl.appendChild(q);}
        if(x.sus&&x.sus.length){const q=document.createElement('div');q.innerHTML='<span class="muted">Casi nunca con</span> '+x.sus.map(z=>'<b>'+relName(z.s)+'</b>').join(' · ');q.title='Coinciden muchas menos veces de lo que tocaría por azar: suelen cumplir el mismo papel o no encajan juntas';rl.appendChild(q);}
        c.appendChild(rl);}
      if((x.gana&&x.gana.length)||(x.pierde&&x.pierde.length)){const ul=document.createElement('ul');
        const mk=(m,up)=>{const li=document.createElement('li');li.title=m.g+' partidas con '+x.name+' ('+pct0(m.wr)+' ganadas) frente a '+m.gr+' partidas sin ella ('+pct0(m.wrr)+'), '+pTxt(m.p);
          li.innerHTML='<i class="'+(up?'pos':'neg')+'">'+(up?'↑':'↓')+'</i>';const w=document.createElement('span');w.className='a';
          const a=document.createElement('span');a.className='vs';a.textContent=(up?'Mejor':'Peor')+' contra '+arqName(m.vs);w.appendChild(a);
          const d=document.createElement('span');d.className='d';d.innerHTML='<b class="'+(up?'pos':'neg')+'">'+pct0(m.wr)+'</b> con · '+pct0(m.wrr)+' sin · '+m.g+' partidas';w.appendChild(d);li.appendChild(w);ul.appendChild(li);};
        (x.gana||[]).forEach(m=>mk(m,1));(x.pierde||[]).forEach(m=>mk(m,0));
        c.appendChild(ul);}
      if(x.ej&&x.ej.u){const a=document.createElement('a');a.href=x.ej.u;a.target='_blank';a.rel='noopener';a.textContent='Mejor equipo: '+x.ej.t+' ('+x.ej.pl+') ↗';c.appendChild(a);}
      grid.appendChild(c);});
    sec.appendChild(grid);
    if(sl.otros&&sl.otros.k>=3){const p=document.createElement('p');p.className='otros-line';p.textContent=(sl.tipo==='mega'?'Otras combinaciones (menos de 3 equipos cada una): ':'Otras opciones o el hueco vacío: ')+sl.otros.k+' equipos.';sec.appendChild(p);}
    box.appendChild(sec);if(sl.tipo==='mega'){const ns=notSec(o);if(ns)box.appendChild(ns);}});}
['t-rank'].forEach(id=>sortable(id,draws.arquetipos));

/* Matchups */
const MX=D.matchups;const mxSel=document.getElementById('f-mx');mxSel.addEventListener('change',()=>{draws.matchups();setDeep(mxSel.value);});
const MXC={};MX.m.forEach(([a,b,n,w,e,gw,gl])=>{MXC[a+'|'+b]={n,w,e,gw,gl};});
let MXMODE='all';try{if(localStorage.getItem('vgc-mc-mx')==='d2'&&MX.m2)MXMODE='d2';}catch(e){}
const MXM=()=>MXMODE==='d2'&&MX.m2?MX.m2:MX.m;
const MXC2={};(MX.m2||[]).forEach(([a,b,n,w,e,gw,gl])=>{MXC2[a+'|'+b]={n,w,e,gw,gl};});
const MXCc=()=>MXMODE==='d2'?MXC2:MXC;
const mxStat=a=>{let n=0,w=0,e=0;MXM().forEach(x=>{if(x[0]===a&&x[1]!==a){n+=x[2];w+=x[3];e+=x[4];}});return n?{n,wr:w/n,adj:(w-e)/n}:null;};
document.querySelectorAll('.mxmode').forEach(g=>{if(!MX.m2){g.hidden=true;return;}g.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{MXMODE=b.dataset.m;try{localStorage.setItem('vgc-mc-mx',MXMODE);}catch(e){}draws.matchups();}));});
const CONV=(()=>{const cv=(D.matchups&&D.matchups.conv)||{};let T=0,X=0;Object.entries(cv).forEach(([k,v])=>{if(k!=='Otros'){T+=v.t32;X+=v.e32;}});const base=X?T/X:1;const o={};Object.entries(cv).forEach(([k,v])=>{o[k]={...v,rel:v.e32?(v.t32/v.e32)/base:0};});return o;})();
const MXS=(()=>{const t={};MX.m.forEach(([a,b,n,w,e])=>{if(a===b)return;const o=t[a]=t[a]||{a,n:0,w:0,e:0};o.n+=n;o.w+=w;o.e+=e;});
  return Object.values(t).map(o=>({a:o.a,n:o.n,wr:o.w/o.n,adj:(o.w-o.e)/o.n,eq:MX.cnt[o.a]||0,conv:CONV[o.a]&&o.a!=='Otros'?CONV[o.a].rel:null})).sort((x,y)=>y.n-x.n);})();
function mxZ(wr,n){return (wr-0.5)/Math.sqrt(0.25/n)/Math.sqrt(1.5);}
function mxColor2(wr,n){const z=mxZ(wr,n);const p=Math.min(1,Math.abs(z)/3)*80;return 'color-mix(in srgb,'+(z>0?'var(--up)':'var(--down)')+' '+p.toFixed(0)+'%,var(--panel-2))';}
function mxColor(v,n){const c=v>0?'var(--up)':'var(--down)';const p=Math.min(85,Math.abs(v)/0.25*85)*(n==null?1:Math.min(1,0.35+0.65*n/40));return 'color-mix(in srgb,'+c+' '+p.toFixed(0)+'%,var(--panel-2))';}
draws.matchups=()=>{const ms=document.getElementById('mx-src');if(ms&&MX.mn)ms.textContent=MX.mn.partidas.toLocaleString('es')+' partidas de los '+(MX.mn.torneos-1)+' regionales y el LAIC con campo completo. Cada equipo cuenta en una sola familia.';const tot=MXS.reduce((s,o)=>s+o.n,0)/2;
  document.querySelectorAll('.mxmode button').forEach(b=>b.classList.toggle('on',b.dataset.m===MXMODE));const d2=MXMODE==='d2';
  document.getElementById('mx-note').textContent=(d2?'Solo día 2: '+MX.m2n.partidas.toLocaleString('es')+' partidas entre los '+MX.m2n.jugadores+' jugadores que pasaron al día 2 de los '+(MX.mn.torneos-1)+' regionales y el LAIC (sin VR). ':'')+'Fila = tu familia, columna = rival. Cada celda es el win rate de la fila contra la columna. Toca una celda para ver el detalle, o el nombre de una familia para ver todos sus cruces arriba.';
  const arqs=MXS.filter(o=>o.a!=='Otros'&&o.n>=120).map(o=>o.a).slice(0,16);const cols=[...arqs,'Otros'];
  const t=document.getElementById('mx');t.textContent='';t.style.setProperty('--mxn',cols.length);const th=t.createTHead().insertRow();const c0=document.createElement('th');c0.className='rh';th.appendChild(c0);
  cols.forEach((a,i)=>{const h=document.createElement('th');h.className='ch';h.title=arqName(a);if(a!=='Otros')h.appendChild(img(FORM_A(a)));const sp=document.createElement('span');sp.textContent=a==='Otros'?'Otros':'#'+(i+1);h.appendChild(sp);th.appendChild(h);});
  const hv=document.getElementById('mx-hover');
  const tb=t.createTBody();arqs.forEach((a,i)=>{const tr=tb.insertRow();const h=document.createElement('th');h.className='rh';h.title='Ver todos los cruces de '+arqName(a);h.appendChild(img(FORM_A(a)));const lab=document.createElement('span');lab.innerHTML='<b class="mono">#'+(i+1)+'</b> ';lab.appendChild(document.createTextNode(arqName(a)));h.appendChild(lab);h.addEventListener('click',()=>mxPick(a));tr.appendChild(h);
    cols.forEach((b,j)=>{const td=tr.insertCell();const c=MXCc()[a+'|'+b];if(a===b){td.className='self';td.textContent='·';return;}
      const desc=()=>'#'+(i+1)+' '+arqName(a)+'  vs  '+(b==='Otros'?'Otros':'#'+(j+1)+' '+arqName(b))+': '+(c?c.w+'-'+(c.n-c.w)+' en '+c.n+' partidas ('+pct(c.w/c.n)+')'+(c.gw+c.gl?', juegos en VR y ESM '+c.gw+'-'+c.gl:'')+'. Según el récord de los jugadores se esperaba '+pct(c.e/c.n)+(c.n<8?' (muy pocas partidas)':Math.abs(mxZ(c.w/c.n,c.n))>=2?' · diferencia clara':' · puede ser azar'):'sin partidas');
      if(!c||c.n<8){td.className='lo';td.textContent='–';}else{const wr=c.w/c.n;td.style.background=mxColor2(wr,c.n);td.textContent=Math.round(wr*100);}
      const on=()=>{t.querySelectorAll('.hl').forEach(x=>x.classList.remove('hl'));h.classList.add('hl');th.children[j+1].classList.add('hl');td.classList.add('hl');hv.textContent=desc();};
      td.addEventListener('mouseenter',on);td.addEventListener('click',on);});});
  fillSel(mxSel,MXS.filter(o=>o.a!=='Otros').map(o=>o.a),arqName);const a=mxSel.value;const tm=document.getElementById('mx-team');tm.textContent='';const an=(D.anatomia||[]).find(o=>o.a===a);const cm=an?an.fixed.map(x=>x.f):[];if(cm.length)tm.appendChild(teamEl(cm.join(' / '),new Set(cm)));
  const me=d2?mxStat(a):MXS.find(o=>o.a===a);document.getElementById('mx-n').textContent=me?me.n.toLocaleString('es')+' partidas'+(d2?' de día 2':'')+' · '+pct(me.wr)+' · '+(me.adj>0?'+':'')+(me.adj*100).toFixed(1)+' pts vs esperado':'';
  drawMxBar(a);drawMxMap();
  table('t-mxsum',MXS,[['a',{html:(td,r)=>arqLabel(td,r.a)}],['eq',{n:1}],['n',{n:1,html:(td,r)=>{td.textContent=r.n.toLocaleString('es');td.className='n'+(r.n<300?' lowss':'');}}],['wr',{n:1,html:(td,r)=>{td.textContent=pct(r.wr);td.className='n'+(r.n<300?' lowss':'');}}],['adj',{n:1,html:(td,r)=>{td.textContent=(r.adj>0?'+':'')+(r.adj*100).toFixed(1)+' pts';td.className='n '+(r.adj>0.02?'pos':r.adj<-0.02?'neg':'')+(r.n<300?' lowss':'');}}],['conv',{n:1,html:(td,r)=>{if(r.conv==null){td.textContent='—';td.className='n muted';return;}const c=CONV[r.a];td.textContent=r.conv.toFixed(1).replace('.',',')+'×';td.title=c.t32+' de '+c.field+' equipos en el Top 32 (se esperaban '+c.e32.toFixed(1)+' por tamaño)';td.className='n '+(r.conv>=1.25?'pos':r.conv<=0.8?'neg':'')+(c.field<40?' lowss':'');}}]]);};
sortable('t-mxsum',draws.matchups);


/* ---------- Matchups: gráficas ---------- */
function mxPick(a){mxSel.value=a;draws.matchups();setDeep(a);document.getElementById('mx-pick').scrollIntoView({behavior:'smooth',block:'start'});}
function drawMxBar(a){const el=document.getElementById('ch-mxbar');el.textContent='';
  const MN=MXMODE==='d2'?10:15;const rows=MXM().filter(x=>x[0]===a&&x[1]!==a&&x[2]>=MN).map(([x,b,n,w,e])=>{const wr=w/n,adj=(w-e)/n,ci=1.96*Math.sqrt(Math.max(0.05,wr*(1-wr))/n)*Math.sqrt(1.5);return {b,n,w,adj,ci};}).sort((x,y)=>y.adj-x.adj);
  if(!rows.length){el.innerHTML='<p class="note">Sin cruces con '+MN+'+ partidas.</p>';return;}
  const W=Math.max(300,el.clientWidth||800),narrow=W<560,LW=narrow?Math.min(128,W*0.36):210,VW=narrow?70:120,RH=34,M={t:24,b:28};
  const H=M.t+M.b+rows.length*RH;const D=Math.min(0.35,Math.max(0.12,...rows.map(r=>Math.abs(r.adj)+r.ci*0.6)));
  const x0=LW+6,x1=W-VW-6,xs=v=>x0+(x1-x0)*(Math.max(-D,Math.min(D,v))+D)/(2*D);const s=svgEl(W,H);
  add(s,'rect',{x:xs(0),y:M.t-6,width:x1-xs(0),height:H-M.t-M.b+12,fill:'var(--up)','fill-opacity':.05});add(s,'rect',{x:x0,y:M.t-6,width:xs(0)-x0,height:H-M.t-M.b+12,fill:'var(--down)','fill-opacity':.05});
  const st=narrow?(D>0.2?0.2:0.1):(D>0.2?0.1:0.05);for(let v=-Math.floor(D/st)*st;v<=D+1e-9;v+=st){const X=xs(v);add(s,'line',{x1:X,x2:X,y1:M.t-6,y2:H-M.b+6,stroke:Math.abs(v)<1e-9?'var(--muted)':'var(--line)','stroke-dasharray':Math.abs(v)<1e-9?'':'2 3'});add(s,'text',{x:X,y:H-8,'text-anchor':'middle'}).textContent=(v>0.001?'+':'')+Math.round(v*100);}
  add(s,'text',{x:x0,y:12,'text-anchor':'start'}).textContent=narrow?'← pierde':'← le cuesta';add(s,'text',{x:x1,y:12,'text-anchor':'end'}).textContent=narrow?'gana →':'le gana →';
  rows.forEach((r,i)=>{const y=M.t+i*RH+RH/2,op=(0.35+0.65*Math.min(1,r.n/150)).toFixed(2);
    if(r.b!=='Otros'){const im=add(s,'image',{href:sprite(FORM_A(r.b))||'',x:0,y:y-14,width:28,height:28});im.addEventListener('click',()=>mxPick(r.b));}
    const t=add(s,'text',{x:34,y:y+4,class:'nm'});let nm=r.b==='Otros'?'Otros':arqName(r.b);const maxc=Math.floor((LW-36)/7.4);if(nm.length>maxc)nm=nm.slice(0,maxc-1)+'…';t.textContent=nm;
    const xa=xs(0),xb=xs(r.adj);add(s,'rect',{x:Math.min(xa,xb),y:y-9,width:Math.max(2,Math.abs(xb-xa)),height:18,rx:4,fill:r.adj>=0?'var(--up)':'var(--down)','fill-opacity':op});
    add(s,'line',{x1:xs(r.adj-r.ci),x2:xs(r.adj+r.ci),y1:y,y2:y,stroke:'var(--fg)','stroke-width':1.5,'stroke-opacity':.55});
    [r.adj-r.ci,r.adj+r.ci].forEach(v=>add(s,'line',{x1:xs(v),x2:xs(v),y1:y-5,y2:y+5,stroke:'var(--fg)','stroke-width':1.5,'stroke-opacity':.55}));
    const v=add(s,'text',{x:W-2,y:y+4,'text-anchor':'end',class:'v'});v.textContent=(r.adj>0?'+':'')+Math.round(r.adj*100)+(narrow?' · '+r.w+'-'+(r.n-r.w):' pts · '+r.w+'-'+(r.n-r.w));if(narrow)v.style.fontSize='11px';if(r.n<40)v.setAttribute('opacity','.55');
    const hit=add(s,'rect',{x:0,y:y-RH/2,width:W,height:RH,fill:'transparent'});const txt=arqName(a)+' vs '+(r.b==='Otros'?'Otros':arqName(r.b))+': '+r.w+'-'+(r.n-r.w)+' ('+pct(r.w/r.n)+'), '+(r.adj>0?'+':'')+(r.adj*100).toFixed(1)+' pts sobre lo esperado (margen ±'+Math.round(r.ci*100)+')'+(Math.abs(r.adj)>r.ci?' · diferencia clara':' · puede ser parejo');
    hit.addEventListener('mousemove',e=>showTip(e,txt));hit.addEventListener('mouseleave',hideTip);hit.addEventListener('click',e=>showTip(e,txt));});
  el.appendChild(s);}
function drawMxMap(){const el=document.getElementById('ch-mxmap');el.textContent='';
  const rows=MXS.filter(o=>o.a!=='Otros'&&CONV[o.a]&&o.n>=100).map(o=>({...o,rel:CONV[o.a].rel,field:CONV[o.a].field}));if(!rows.length)return;
  const W=Math.max(300,el.clientWidth||900),narrow=W<560,H=narrow?Math.round(W*1.1):Math.min(520,Math.max(380,W*0.5)),M={t:24,r:14,b:42,l:52};
  const xa=Math.min(-0.03,...rows.map(r=>r.adj))-0.015,xb=Math.max(0.03,...rows.map(r=>r.adj))+0.02,ya=0,yb=Math.min(2.6,Math.max(2,...rows.map(r=>r.rel))*1.08);
  const xs=v=>M.l+(W-M.l-M.r)*(v-xa)/(xb-xa),ys=v=>M.t+(H-M.t-M.b)*(1-(Math.min(yb,v)-ya)/(yb-ya));const s=svgEl(W,H);
  add(s,'rect',{x:xs(0),y:M.t,width:W-M.r-xs(0),height:ys(1)-M.t,fill:'var(--up)','fill-opacity':.07});add(s,'rect',{x:M.l,y:ys(1),width:xs(0)-M.l,height:H-M.b-ys(1),fill:'var(--down)','fill-opacity':.07});
  const xst=narrow?0.04:0.02;for(let v=Math.ceil(xa/xst)*xst;v<=xb;v+=xst){add(s,'line',{x1:xs(v),x2:xs(v),y1:M.t,y2:H-M.b,stroke:Math.abs(v)<1e-9?'var(--muted)':'var(--line)','stroke-dasharray':Math.abs(v)<1e-9?'4 4':''});add(s,'text',{x:xs(v),y:H-M.b+16,'text-anchor':'middle'}).textContent=(v>0.001?'+':'')+Math.round(v*100);}
  for(let v=0;v<=yb+1e-9;v+=0.5){add(s,'line',{x1:M.l,x2:W-M.r,y1:ys(v),y2:ys(v),stroke:Math.abs(v-1)<1e-9?'var(--muted)':'var(--line)','stroke-dasharray':Math.abs(v-1)<1e-9?'4 4':''});add(s,'text',{x:M.l-6,y:ys(v)+4,'text-anchor':'end'}).textContent=v.toFixed(1).replace('.',',')+'×';}
  add(s,'text',{x:(M.l+W-M.r)/2,y:H-6,'text-anchor':'middle'}).textContent='puntos sobre lo esperado (sin espejos) →';
  const yc=(M.t+H-M.b)/2;add(s,'text',{x:10,y:yc,'text-anchor':'middle',transform:'rotate(-90 10 '+yc+')'}).textContent='llega al Top 32 →';
  const nmax=Math.max(...rows.map(r=>r.n));const P=rows.map(r=>({r,R:Math.round((narrow?20:26)+(narrow?16:30)*Math.sqrt(r.n/nmax)),x:xs(r.adj),y:ys(r.rel)}));
  const boxes=P.map(o=>({x:o.x-o.R/2-2,y:o.y-o.R/2-2,w:o.R+4,h:o.R+4}));const free=b=>b.x>=M.l-6&&b.x+b.w<=W-2&&b.y>=M.t-2&&b.y+b.h<=H-M.b+2&&!boxes.some(o=>b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y);
  P.slice().sort((a,b)=>b.r.n-a.r.n).forEach(({r,R,x,y})=>{const few=r.n<300||r.field<40;
    add(s,'circle',{cx:x,cy:y,r:R/2+2,fill:'var(--panel)',stroke:r.adj>0?'var(--up)':'var(--down)','stroke-width':2,'stroke-opacity':few?.35:.85});
    const im=add(s,'image',{href:sprite(FORM_A(r.a))||'',x:x-R/2+3,y:y-R/2+3,width:R-6,height:R-6});if(few)im.setAttribute('opacity','.45');
    if(r.rel>yb){const t=add(s,'text',{x,y:y-R/2-4,'text-anchor':'middle',class:'lb'});t.textContent='↑ '+r.rel.toFixed(1).replace('.',',')+'×';boxes.push({x:x-20,y:y-R/2-16,w:40,h:14});}
    const hit=add(s,'circle',{cx:x,cy:y,r:R/2+2,fill:'transparent'});const txt=arqName(r.a)+': '+(r.adj>0?'+':'')+(r.adj*100).toFixed(1)+' pts sobre lo esperado ('+r.n.toLocaleString('es')+' partidas, '+pct(r.wr)+') · llega al Top 32 '+r.rel.toFixed(1).replace('.',',')+'× ('+CONV[r.a].t32+' de '+r.field+' equipos)';
    hit.style.cursor='pointer';hit.addEventListener('mousemove',e=>showTip(e,txt));hit.addEventListener('mouseleave',hideTip);hit.addEventListener('click',()=>{hideTip();mxPick(r.a);});});
  P.slice().sort((a,b)=>b.r.n-a.r.n).forEach(({r,R,x,y})=>{const nm=arqName(r.a),fs=narrow?10:11,tw=nm.length*fs*0.58+4,th=fs+3;
    const cand=[[x-tw/2,y+R/2+3],[x-tw/2,y-R/2-th-3],[x+R/2+4,y-th/2],[x-R/2-4-tw,y-th/2],[x-tw/2,y+R/2+th+4],[x-tw/2,y-R/2-2*th-4]];const c=cand.map(([bx,by])=>({x:bx,y:by,w:tw,h:th})).find(free);
    if(c){boxes.push(c);const lb=add(s,'text',{x:c.x+tw/2,y:c.y+th-3,'text-anchor':'middle',class:'lb'});lb.textContent=nm;lb.style.fontSize=fs+'px';if(r.n<300||r.field<40)lb.setAttribute('opacity','.55');}});
  /* rótulos de cuadrante al final: solo donde no tapan círculos ni nombres; si no caben en la esquina, se prueba el otro borde del cuadrante */
  const q=(pos,t,c)=>{const fs=narrow?11:12,tw=t.length*fs*0.56+4;const p=pos.map(([x,y,anc])=>({x:anc==='end'?x-tw:x,y,anc,tx:x})).find(o=>o.y<M.t||free({x:o.x,y:o.y-fs,w:tw,h:fs+3}));if(!p)return;boxes.push({x:p.x,y:p.y-fs,w:tw,h:fs+3});
    const e=add(s,'text',{x:p.tx,y:p.y,'text-anchor':p.anc,class:'q'});e.textContent=t;e.style.fill=c;if(narrow)e.style.fontSize='11px';};
  const R0=W-M.r-(narrow?2:6),L0=M.l+(narrow?4:6),X0=xs(0)+(narrow?4:6),T=[ys(1)-8,M.t+14,(M.t+ys(1))/2],B=[H-M.b-8,ys(1)+16];
  const at=(xs_,ys_,anc)=>ys_.flatMap(y=>xs_.map(x=>[x,y,anc]));
  q([...at([R0],T,'end'),...at([X0],T,'start'),[R0,M.t-8,'end']],narrow?'↗ gana y llega lejos':'Gana y llega lejos','var(--up)');
  q([...at([L0],B,'start'),...at([xs(0)-(narrow?4:6)],B,'end')],narrow?'ni gana ni llega':'Ni gana ni llega','var(--down)');
  if(!narrow){q([...at([L0],T,'start'),...at([xs(0)-6],T,'end')],'Llega lejos sin ganar más','var(--muted)');q([...at([R0],B,'end'),...at([X0],B,'start')],'Gana, pero se queda antes','var(--muted)');}
  el.appendChild(s);}

/* Muestra solo los primeros n hijos; el resto tras un botón. Recuerda si se abrió. */
const CLAMP_OPEN=new Set();
function clampKids(el,n,lab){const nx=el.nextElementSibling;if(nx&&nx.classList.contains('clampb'))nx.remove();const kids=[...el.children];if(kids.length<=n+2){kids.forEach(k=>k.classList.remove('clamped'));return;}
  const open=CLAMP_OPEN.has(el.id);const sel=k=>k.getAttribute('aria-pressed')==='true';kids.forEach((k,i)=>k.classList.toggle('clamped',!open&&i>=n&&!sel(k)));
  const b=document.createElement('button');b.type='button';b.className='more clampb';b.textContent=open?'Ver menos':lab+' ('+(kids.length-n)+')';
  b.addEventListener('click',()=>{if(open)CLAMP_OPEN.delete(el.id);else CLAMP_OPEN.add(el.id);clampKids(el,n,lab);});el.after(b);}
/* Tendencias */
const COLORS=['var(--accent)','var(--sun)','var(--up)','var(--tr)','var(--rain)','var(--down)'];
let tendSel={pokemon:null,mega:null};
const modoSel=document.getElementById('f-tend-modo');modoSel.addEventListener('change',()=>draws['tend-uso']());
function lines(el,rows,names){el.textContent='';const W=Math.max(320,el.clientWidth||700),H=280,M={t:14,b:26,l:40,r:120};
  const xs=i=>M.l+(W-M.l-M.r)*(WEEKS.length>1?i/(WEEKS.length-1):0.5);
  const sel=rows.filter(r=>names.includes(r.nombre));const mx=Math.min(1,(Math.max(0.1,...sel.map(r=>r.pct)))*1.12);const ys=v=>M.t+(H-M.t-M.b)*(1-v/mx);
  const svg=svgEl(W,H);
  const step=mx>0.4?0.1:0.05;for(let v=0;v<=mx+1e-9;v+=step){add(svg,'line',{x1:M.l,x2:W-M.r,y1:ys(v),y2:ys(v),stroke:'var(--line)','stroke-width':1});add(svg,'text',{x:M.l-6,y:ys(v)+4,'text-anchor':'end'}).textContent=Math.round(v*100)+'%';}
  const lstep=Math.ceil(WEEKS.length*46/(W-M.l-M.r));WEEKS.forEach((w,i)=>{if((WEEKS.length-1-i)%lstep)return;add(svg,'text',{x:xs(i),y:H-6,'text-anchor':'middle'}).textContent=fmtDate(w);});
  const ends=[];
  names.forEach((n,ci)=>{const col=COLORS[ci%COLORS.length];const pts=WEEKS.map((w,i)=>{const r=rows.find(r=>r.nombre===n&&r.semana===w);return {i,w,v:r?r.pct:0,eq:r?r.equipos:0,tot:r?r.total:0};}).filter(p=>p.tot>0);if(!pts.length)return;
    add(svg,'path',{d:pts.map((p,k)=>(k?'L':'M')+xs(p.i).toFixed(1)+' '+ys(p.v).toFixed(1)).join(' '),fill:'none',stroke:col,'stroke-width':2.4,'stroke-linejoin':'round','stroke-linecap':'round'});
    pts.forEach((p,k)=>{const c=add(svg,'circle',{cx:xs(p.i),cy:ys(p.v),r:k===pts.length-1?5:3.5,fill:col});
      c.addEventListener('mousemove',e=>showTip(e,fmtDate(p.w)+' · '+disp(n)+': '+pct(p.v)+' ('+p.eq+' de '+p.tot+')'));c.addEventListener('mouseleave',hideTip);});
    ends.push({n,col,y:ys(pts[pts.length-1].v),v:pts[pts.length-1].v});});
  ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<15)ends[i].y=ends[i-1].y+15;
  ends.forEach(e=>{const t=add(svg,'text',{x:W-M.r+10,y:e.y+4});t.style.fill=e.col;t.textContent=megaLabel(e.n).replace('Mega ','M. ')+' '+Math.round(e.v*100)+'%';});
  el.appendChild(svg);}
/* --- evolución de sets por semana --- */
const formOf=r=>{if(!isStone(r.item))return r.pokemon;const b=r.pokemon.replace(/-Eternal$/,'');const m=r.item.match(/ ([XYZ])$/);return b+'-Mega'+(m?'-'+m[1]:'');};
const mkSetW=key=>{const n={},c={};S0.forEach(r=>{const w=weekKey(r.date),p=key(r);const k0=p+'|'+w;n[k0]=(n[k0]||0)+1;
  new Set([r.move1,r.move2,r.move3,r.move4].filter(Boolean)).forEach(m=>{const k='m|'+p+'|'+m+'|'+w;c[k]=(c[k]||0)+1;});const ki='i|'+p+'|'+r.item+'|'+w;c[ki]=(c[ki]||0)+1;});return {n,c};};
const SETW=mkSetW(r=>r.pokemon),SETF=mkSetW(formOf);
function setRows(p,kind,names,W){W=W||SETW;const out=[];names.forEach(nm=>WEEKS.forEach(w=>{const t=W.n[p+'|'+w]||0,e=W.c[kind+'|'+p+'|'+nm+'|'+w]||0;out.push({semana:w,nombre:nm,equipos:e,total:t,pct:t?e/t:0});}));return out;}
/* índice por (tipo|forma) para no recorrer todas las claves en cada llamada */
const SOIX=new WeakMap();
function setOpts(p,kind,W){W=W||SETW;let ix=SOIX.get(W);if(!ix){ix={};Object.entries(W.c).forEach(([k,v])=>{const [kd,pp,nm]=k.split('|');const kk=kd+'|'+pp;const t=ix[kk]=ix[kk]||{};t[nm]=(t[nm]||0)+v;});SOIX.set(W,ix);}
  return Object.entries(ix[kind+'|'+p]||{}).sort((a,b)=>b[1]-a[1]);}
const EARLY0=w=>w<='2026-10-04',LATE0=w=>w>='2026-10-18',EARLY=EARLY0,LATE=LATE0;
function pooled(p,kind,nm,f,W){W=W||SETW;let a=0,t=0;WEEKS.filter(f).forEach(w=>{a+=W.c[kind+'|'+p+'|'+nm+'|'+w]||0;t+=W.n[p+'|'+w]||0;});return {v:t?a/t:0,t};}
const FCNT={};S0.forEach(r=>{const f=formOf(r);FCNT[f]=(FCNT[f]||0)+1;});
const hasMegaForm=b=>Object.keys(FCNT).some(f=>f!==b&&f.startsWith(b.replace(/-Eternal$/,'')+'-Mega'));
const formName=f=>f.includes('-Mega')?megaLabel(f):disp(f)+(hasMegaForm(f)?' (sin mega)':'');
C.shifts=(()=>{const out=[];Object.keys(FCNT).forEach(p=>{['m','i'].forEach(k=>setOpts(p,k,SETF).filter(([nm])=>!(k==='i'&&isStone(nm))).forEach(([nm])=>{const e=pooled(p,k,nm,EARLY,SETF),l=pooled(p,k,nm,LATE,SETF);
  if(e.t>=8&&l.t>=8&&Math.abs(l.v-e.v)>=0.25)out.push({p,k,nm,e:e.v,l:l.v,et:e.t,lt:l.t,d:l.v-e.v});}));});return out.sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,14);})();
const evPk=document.getElementById('f-ev-pk'),evK=document.getElementById('f-ev-kind');let evPicks=null;
evPk.addEventListener('change',()=>{evPicks=null;drawEv();});evK.addEventListener('change',()=>{evPicks=null;drawEv();});
/* --- estadística: prueba exacta de Fisher (dos colas) --- */
const LF=(()=>{const a=[0];for(let i=1;i<4000;i++)a[i]=a[i-1]+Math.log(i);return a;})();
function fisher(a,b,c,d){const r1=a+b,r2=c+d,c1=a+c,n=r1+r2;const pr=x=>Math.exp(LF[r1]+LF[r2]+LF[c1]+LF[n-c1]-LF[n]-LF[x]-LF[r1-x]-LF[c1-x]-LF[r2-c1+x]);
  const p0=pr(a);let p=0;for(let x=Math.max(0,c1-r2);x<=Math.min(r1,c1);x++){const q=pr(x);if(q<=p0*(1+1e-7))p+=q;}return Math.min(1,p);}
const MON={Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12'};
const sprDate=r=>{if(r._d)return r._d;const m=(r.date||'').match(/(\d+) (\w{3}) (\d{4})/);return r._d=m?m[3]+'-'+MON[m[2]]+'-'+m[1].padStart(2,'0'):'';};
const bulkOf=r=>(+r.hp||0)+(+r.def_||0)+(+r.spd||0);
const SPRF=['Vel. máx (32)','Bulk 20+','At. Esp. máx','Ataque máx','Vel. 0 (TR)'];
const sprHas={'Vel. máx (32)':r=>+r.spe>=32,'Bulk 20+':r=>bulkOf(r)>=20,'At. Esp. máx':r=>+r.spa>=32,'Ataque máx':r=>+r.atk>=32,'Vel. 0 (TR)':r=>+r.spe===0};
const SCNT={};SPd0.forEach(r=>{if(r.hp!=='')SCNT[r.forma]=(SCNT[r.forma]||0)+1;});
function sprRows(f,names){const out=[];names.forEach(nm=>WEEKS.forEach(w=>{const rs=SPd0.filter(r=>r.forma===f&&r.hp!==''&&weekKey(sprDate(r))===w);const e=rs.filter(sprHas[nm]).length;out.push({semana:w,nombre:nm,equipos:e,total:rs.length,pct:rs.length?e/rs.length:0});}));return out;}
/* fuente de filas + condición para una prueba antes/después */
/* AQM se define más abajo (pestaña Equipos); se usa aquí solo en tiempo de render */
const AQA={};AQ.forEach(r=>AQA[r.team_id]=r.arquetipo);
function testSrc(x){
  if(x.t==='mega')return {rows:E0.map(r=>({d:r.date,ev:r.event,r})),has:o=>o.r.mega1===x.n||o.r.mega2===x.n};
  if(x.t==='arq')return {rows:E0.map(r=>({d:r.date,ev:r.event,r})),has:o=>AQA[o.r.team_id]===x.n};
  if(x.t==='bulk'||x.t==='spemax'){const rs=SPd0.filter(r=>r.forma===x.f&&r.hp!=='').map(r=>({d:sprDate(r),ev:r.event,r}));return {rows:rs,has:x.t==='bulk'?o=>bulkOf(o.r)>=(x.min||20):o=>+o.r.spe>=32};}
  const key=x.f?formOf:(r=>r.pokemon);const rs=S0.filter(r=>key(r)===x.p).map(r=>({d:r.date,ev:r.event,r}));
  return {rows:rs,has:x.t==='i'?o=>o.r.item===x.n:o=>[o.r.move1,o.r.move2,o.r.move3,o.r.move4].includes(x.n)};}
function testAB(x,end){if(x.t==='wr'){const W=x.ka+x.kb,G=x.na+x.nb,z=(W/G-0.5)/Math.sqrt(0.25/G)/Math.sqrt(1.5),p=2*(1-Phi(Math.abs(z)));return {ka:x.ka,na:x.na,kb:x.kb,nb:x.nb,p,ev:x.ev,up:true,kind:'wr',ta:x.ta,tb:x.tb,lvl:p<0.01&&x.ev>=3&&x.teams>=30?'solida':p<0.05?'probable':'debil'};}if(x.t==='pre'){const p=fisher(x.ka,x.na-x.ka,x.kb,x.nb-x.kb);const up=x.kb/x.nb>=x.ka/x.na;return {ka:x.ka,na:x.na,kb:x.kb,nb:x.nb,p,ev:x.ev,up,cut:x.cut,ta:x.ta,tb:x.tb,lvl:p<0.01&&x.ev>=3&&x.na>=10&&x.nb>=8?'solida':p<0.05?'probable':'debil'};}const {rows,has}=testSrc(x);const cut=x.cut;const bef=cut?o=>o.d<cut:o=>o.d<='2026-10-05',aft0=cut?o=>o.d>=cut:o=>o.d>='2026-10-12',aft=o=>aft0(o)&&(!end||o.d<=end);
  const A=rows.filter(bef),B=rows.filter(aft);const ka=A.filter(has).length,kb=B.filter(has).length;const up=kb/(B.length||1)>=ka/(A.length||1);
  const ev=new Set((up?B:A).filter(has).map(o=>o.ev)).size;const p=fisher(ka,A.length-ka,kb,B.length-kb);
  const lvl=p<0.01&&ev>=3&&A.length>=10&&B.length>=8?'solida':p<0.05?'probable':'debil';return {ka,na:A.length,kb,nb:B.length,p,ev,up,lvl,cut};}
const pfmt=p=>p<0.0001?'<0.01%':p<0.01?(p*100).toFixed(2)+'%':p<0.1?(p*100).toFixed(1)+'%':Math.round(p*100)+'%';

function drawEv(){const k=evK.value,isS=k==='s';const cnt=isS?SCNT:FCNT;const pks=Object.keys(cnt).filter(p=>cnt[p]>=10).sort((a,b)=>cnt[b]-cnt[a]);
  if(evPk.dataset.kind!==(isS?'s':'x')){evPk.dataset.kind=isS?'s':'x';delete evPk.dataset.ok;evPk.textContent='';}
  const prev=evPk.value;fillSel(evPk,pks,p=>formName(p)+' ('+cnt[p]+(isS?' spreads)':' sets)'));
  if(!evPk.dataset.init){evPk.dataset.init=1;if(pks.includes('Garchomp-Mega-Z'))evPk.value='Garchomp-Mega-Z';}
  if(evPk.dataset.want&&pks.includes(evPk.dataset.want)){evPk.value=evPk.dataset.want;delete evPk.dataset.want;}
  const p=evPk.value;
  const opts=isS?SPRF.map(n=>[n,1]):setOpts(p,k,SETF).filter(o=>o[1]>=3).slice(0,k==='m'?12:8);
  const rowsOf=names=>isS?sprRows(p,names):setRows(p,k,names,SETF);
  if(!evPicks){const rng=opts.map(([nm])=>{const v=rowsOf([nm]).filter(r=>r.total>=6).map(r=>r.pct);return [nm,v.length?Math.max(...v)-Math.min(...v):0,v.some(x=>x>0)];}).filter(x=>!isS||x[2]).sort((a,b)=>b[1]-a[1]);evPicks=rng.slice(0,isS?3:4).map(x=>x[0]);}
  const pg=document.getElementById('ev-picks');pg.textContent='';opts.forEach(([nm])=>{const b=document.createElement('button');b.className='pick';b.type='button';b.textContent=nm;b.setAttribute('aria-pressed',evPicks.includes(nm));
    const i=evPicks.indexOf(nm);if(i>=0)b.style.setProperty('--c',COLORS[i%COLORS.length]);b.addEventListener('click',()=>{const j=evPicks.indexOf(nm);if(j>=0)evPicks.splice(j,1);else if(evPicks.length<6)evPicks.push(nm);drawEv();});pg.appendChild(b);});
  lines(document.getElementById('ch-ev'),rowsOf(evPicks),evPicks);
  const nW=w=>isS?SPd0.filter(r=>r.forma===p&&r.hp!==''&&weekKey(sprDate(r))===w).length:(SETF.n[p+'|'+w]||0);
  const few=WEEKS.filter(w=>nW(w)<6);const evn=document.getElementById('ev-n');evn.title=(isS?'Spreads':'Sets')+' por fin de semana: '+WEEKS.map(w=>fmtDate(w)+' '+nW(w)).join(' · ');evn.textContent=(few.length?'Pocos datos: '+few.map(w=>{const t=nW(w);return fmtDate(w)+(t?' ('+t+')':' (sin datos)');}).join(', '):'')+(isS?(few.length?' · ':'')+'Fuente: pastes públicos (VGCPastes y Victory Road).':'');
  const rs=document.getElementById('r-shift');rs.textContent='';C.shifts.forEach(x=>{const lab=formName(x.p)+' · '+(x.k==='i'?'objeto ':'')+x.nm;
    const r=rowEl(x.p,lab,[[Math.max(x.e,x.l)*100,'b2'],[Math.min(x.e,x.l)*100,'']],'<b class="'+(x.d>0?'pos':'neg')+'">'+pct0(x.e)+' → '+pct0(x.l)+'</b> <span class="muted">· '+pfmt(x.pv)+'</span>',{title:lab+': '+x.et+' antes, '+x.lt+' después · probabilidad de que sea casualidad '+pfmt(x.pv)});
    r.style.cursor='pointer';r.addEventListener('click',()=>{evK.value=x.k;evPk.dataset.want=x.p;evPicks=[x.nm];drawEv();document.getElementById('ev-card').scrollIntoView({behavior:'smooth',block:'start'});});rs.appendChild(r);});clampKids(rs,6,'Ver todos');clampKids(pg,10,'Más opciones');}
/* cambios de stats en spreads (bulk / velocidad) */
C.shifts=(()=>{const base=C.shifts.map(x=>{const t=testAB({t:x.k,p:x.p,n:x.nm,f:1});return Object.assign(x,{pv:t.p});}).filter(x=>x.pv<0.05);
  const add=[];Object.keys(SCNT).forEach(f=>SPRF.forEach(nm=>{const rs=SPd0.filter(r=>r.forma===f&&r.hp!=='');const A=rs.filter(r=>sprDate(r)<='2026-10-05'),B=rs.filter(r=>sprDate(r)>='2026-10-12');
    if(A.length<8||B.length<8)return;const ka=A.filter(sprHas[nm]).length,kb=B.filter(sprHas[nm]).length,e=ka/A.length,l=kb/B.length,pv=fisher(ka,A.length-ka,kb,B.length-kb);
    if(Math.abs(l-e)>=0.25&&pv<0.05)add.push({p:f,k:'s',nm,e,l,et:A.length,lt:B.length,d:l-e,pv});}));
  return base.concat(add).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,16);})();

/* --- acción y reacción --- */
/* noticias: cada una lleva reg:'md' etc.; las que no lo dicen son de M-C */
const AR=[
 {d:'2026-12-06',sh:'Malaviya gana Las Vegas',pri:3,ew:['2026-11-15','2026-11-29'],lw:'2026-12-06',dt:'6 dic',t:'Raghav Malaviya gana Las Vegas con Torkoal Sun',test:{t:'wr',ka:552,na:1167,kb:123,nb:228,teams:180,ev:11,ta:'10 torneos anteriores',tb:'Las Vegas',l:'Partidas ganadas por Torkoal Sun contra otras familias'},
  s:[{t:'arq',n:'Torkoal Sun',l:'Torkoal Sun (% del Top 32)'},{t:'mega',n:'Garchomp-Mega-Z',l:'Mega Garchomp Z (% de equipos)'},{t:'mega',n:'Delphox-Mega',l:'Mega Delphox (% de equipos)'}],
  dato:'Raghav Malaviya gana el regional de Las Vegas (984 jugadores, 15-2) con Mega Garchomp Z y Mega Delphox, junto a Torkoal, Venusaur, Kingambit y Farigiraf. En el corte eliminó a Ben Grissmer, Benny Vasquez y Conner Pietrusinski, y ganó la final a Ian Holdeman. Es el primer título de Torkoal Sun en M-C; antes había llegado a 2.º en Frankfurt y 2.º en el LAIC. Froslass Balance se quedó con el 2.º y el 3.º puesto: 4 equipos en el Top 32 de 65 que la jugaron.',
  hip:'Torkoal Sun junta sol y Trick Room con Farigiraf: Garchomp Z y Venusaur rinden en cualquiera de los dos modos, y Delphox da una segunda mega especial.',
  no:'Un título habla sobre todo del jugador. En Las Vegas Torkoal Sun era el 3% del campo (30 equipos) y solo Malaviya llegó al Top 32; en toda la temporada la familia gana menos de la mitad de sus partidas.'},
 {d:'2026-12-06',sh:'Psyspam en Las Vegas',pri:2,ew:['2026-11-15','2026-11-29'],lw:'2026-12-06',dt:'6 dic',t:'Psyspam mete 7 equipos en el Top 32 de Las Vegas',test:{t:'pre',ka:25,na:903,kb:7,nb:71,ev:1,ta:'resto del campo',tb:'Psyspam',l:'Equipos que entraron al Top 32 de Las Vegas'},
  s:[{t:'arq',n:'Psyspam',l:'Psyspam (% del Top 32)'},{t:'mega',n:'Gardevoir-Mega',l:'Mega Gardevoir (% de equipos)'}],
  dato:'En Las Vegas 71 jugadores llevaron Psyspam y 7 llegaron al Top 32 (10%), frente al 3% del resto del campo (25 de 903). Ethan Rauchwerk fue 6.º y Ben Grissmer 9.º. Contra otras familias ganó el 53% de sus partidas (291 de 548), cuando en los 10 torneos anteriores iba 48% (2,123 de 4,420). Las versiones son variadas: Gardevoir con Blastoise, Gengar o Raichu Y, y también Raichu Y con Froslass o Salamence con Abomasnow.',
  hip:'El campo se llenó de balance lento (Y-Chu, Floette, Froslass) y el Trick Room con Psychic Terrain de Indeedee encuentra más rivales que no pueden frenarlo.',
  no:'Es un solo torneo. Ben Grissmer (9.º) y Zachary Carlson (26.º) llevaron el mismo equipo. En toda la temporada Psyspam llegó al Top 32 menos de lo esperado.'},
 {d:'2026-11-29',sh:'Balance de M-C',pri:3,ew:['2026-09-13','2026-10-25'],lw:'2026-11-01',dt:'13 sep → 29 nov',t:'Balance de M-C al 29 nov: Y-Chu fue la más jugada; Zard Sun, Gengar y Floette, las que más rindieron',test:{t:'wr',ka:691,na:1207,kb:197,nb:355,teams:190,ev:10,ta:'8 regionales',tb:'LAIC y Stuttgart',l:'Partidas ganadas por Zard Sun (Venusaur) contra otras familias'},
  s:[{t:'arq',n:'Y-Chu Balance',l:'Y-Chu Balance (% del Top 32)'},{t:'arq',n:'Floette Balance',l:'Floette Balance (% del Top 32)'},{t:'arq',n:'Zard Sun (Venusaur)',l:'Zard Sun (Venusaur) (% del Top 32)'}],
  dato:'En los 10 torneos de pokedata hay 7,334 equipos con lista y 29,731 partidas, más los Top 32 de 21 torneos. Y-Chu Balance fue el 23% del campo, con 116 Top 32, 30 Top 8 y 5 títulos (Frankfurt, Stuttgart y 3 VR), pero ganó el 50% de sus partidas y llegó al Top 32 menos de lo esperado (0.7×). Rindieron más familias chicas: Zard Sun (Venusaur) ganó el 57% (888 de 1,562), llegó 2.1× al Top 32 y sumó 3 títulos (Louisville, Recife y ESM Q2); Gengar Perish, 54% y 1.8×, con el título del LAIC; Floette Balance, 1.7× al Top 32 y 15 Top 8 en los regionales donde se esperaban 6. En los Top 32, la mega más usada fue Charizard Y (171 de 653 equipos), seguida de Floette (147), Raichu Y (127) y Salamence (114).',
  hip:'M-C terminó como un meta de balance: Raichu Y y Fake Out marcaron el ritmo, y en las últimas semanas Floette y Salamence fueron las piezas que más llegaban.',
  no:'Psyspam y Rain fueron muy jugadas (8% y 10% del campo) y rindieron por debajo: 48% de partidas ganadas y 0.6–0.8× al Top 32. El campo completo solo sale de pokedata (regionales y LAIC).'},
 {d:'2026-11-29',sh:'Salamence Froslass',pri:2,ew:['2026-10-12','2026-11-22'],lw:'2026-11-29',dt:'29 nov',t:'Salamence Froslass sube en Stuttgart',test:{t:'pre',ka:46,na:6353,kb:28,nb:981,ev:1,ta:'9 torneos anteriores de pokedata',tb:'Stuttgart',l:'Equipos con Mega Froslass y Mega Salamence'},
  s:[{t:'mega',n:'Froslass-Mega',l:'Mega Froslass (% de equipos)'},{t:'mega',n:'Salamence-Mega',l:'Mega Salamence (% de equipos)'}],
  dato:'La pareja Mega Salamence + Mega Froslass pasa del 0.7% del campo (46 de 6,353 en los 9 torneos anteriores de pokedata) al 2.9% en Stuttgart (28 de 981), casi siempre con Sneasler y Kingambit, y a veces con Basculegion o Volcarona. Ganó el 51% de sus partidas contra otros equipos (120 de 235). Federico Camporesi llegó 4.º con el mismo núcleo con el que ganó el VR Nov #1, cambiando Floette por Froslass.',
  hip:'Es un balance con dos megas que elige según el rival: Salamence pone Intimidate y Tailwind, y Froslass entra como respuesta a la ola de Floette y Salamence.',
  no:'De 28 equipos, solo Camporesi llegó al Top 32. Es un solo torneo, europeo.'},
 {d:'2026-11-29',sh:'Floette se confirma',pri:3,ew:['2026-11-01','2026-11-08'],lw:'2026-11-15',dt:'15 → 29 nov',t:'Floette Balance se confirma: 18 equipos en el Top 32 de los últimos tres torneos',test:{t:'pre',ka:78,na:1654,kb:18,nb:167,ev:3,ta:'resto del campo',tb:'Floette Balance',l:'Equipos que entraron al Top 32 (VR Nov #2, LAIC y Stuttgart)'},
  s:[{t:'arq',n:'Floette Balance',l:'Floette Balance (% del Top 32)'},{t:'famhas',a:'Floette Balance',p:'Salamence',l:'Con Salamence (% de los Floette Balance)'},{t:'mega',n:'Floette-Mega',l:'Mega Floette (% de equipos)'}],
  dato:'Floette Balance mete 5 equipos en el Top 32 del VR Nov #2, 5 en el LAIC y 8 en Stuttgart, su máximo en un regional. Entre los tres torneos llegó al Top 32 el 11% de quienes la jugaron (18 de 167), frente al 5% del resto (78 de 1,654). En el LAIC y Stuttgart ganó el 54% de sus partidas contra otras familias (587 de 1,091), frente al 51% de los 8 regionales (1,539 de 3,018), y contra Y-Chu Balance 142 de 246 (58%), cuando antes iba 374 de 739 (51%). Mega Salamence va en 13 de esos 18 Top 32.',
  hip:'Confirma lo que asomaba el 8 nov: la familia llega a los cortes más de lo que dice su win rate promedio. La versión que llega es la de Floette con Salamence, Sneasler, Basculegion y Rillaboom.',
  no:'Hay equipos idénticos que inflan el conteo: 4 iguales en el Top 32 del LAIC, y en Stuttgart un grupo de 3 y otro de 2. Kandai Nagatome cuenta dos veces (3.º VR Nov #2 y 5.º LAIC). La mejora contra Y-Chu todavía puede ser azar (6%).'},
 {d:'2026-11-29',sh:'Big 6 se frena',pri:2,ew:['2026-10-12','2026-11-01'],lw:'2026-11-22',dt:'22 → 29 nov',t:'Big 6 se frena en los regionales grandes',test:{t:'pre',ka:699,na:1252,kb:483,nb:977,ev:2,ta:'8 regionales (hasta el 1 nov)',tb:'LAIC y Stuttgart',l:'Partidas ganadas por Big 6 contra otras familias'},
  s:[{t:'arq',n:'Big 6',l:'Big 6 (% del Top 32)'},{t:'famhas',a:'Big 6',p:'Salamence',l:'Con Salamence (% de los Big 6)'},{t:'mega',n:'Charizard-Mega-Y',l:'Mega Charizard Y (% de equipos)'}],
  dato:'Big 6 ganaba el 56% de sus partidas contra otras familias en los 8 regionales (699 de 1,252); en el LAIC baja al 48% (201 de 419) y en Stuttgart al 51% (282 de 558). Entre los dos torneos lo jugaron 130 equipos y solo 4 llegaron al Top 32 (3%), cuando en Gdańsk fueron 7 de 69. Contra Y-Chu Balance ganó 106 de 224 (47%), frente a 152 de 269 antes (57%).',
  hip:'Al volverse popular lo juega más gente, con menos experiencia promedio, y el campo se prepara para él: Y-Chu, el rival que más se cruza, ahora le gana más.',
  no:'Ko Tsukide ganó el VR Nov #2 con Big 6 (Charizard Y y Salamence), así que bien jugado sigue rindiendo. Son 2 torneos.'},
 {d:'2026-11-22',sh:'Taoka gana el LAIC',pri:3,ew:['2026-10-12','2026-11-01'],lw:'2026-11-22',dt:'22 nov',t:'Masahiro Taoka gana el LAIC con Gengar Perish',test:{t:'wr',ka:929,na:1708,kb:140,nb:251,teams:244,ev:9,ta:'8 regionales',tb:'LAIC',l:'Partidas ganadas por Gengar Perish contra otras familias'},
  s:[{t:'arq',n:'Gengar Perish',l:'Gengar Perish (% del Top 32)'},{t:'mega',n:'Gengar-Mega',l:'Mega Gengar (% de equipos)'},{t:'mega',n:'Swampert-Mega',l:'Mega Swampert (% de equipos)'}],
  dato:'Masahiro Taoka gana el LAIC (652 jugadores, 14-2) con Mega Gengar y Mega Swampert, junto a Politoed (Drizzle, Perish Song, Hypnosis), Archaludon, Incineroar y Rillaboom. En el corte eliminó a Muthukumar, Nagatome y Pereira, y ganó la final a Emilio Forbes. Es el primer título de Gengar Perish en un regional o internacional; antes había llegado a 2.º en Nice, 3.º en Baltimore y 5.º en Frankfurt. En el LAIC la familia era el 5% del campo (32 equipos), metió 3 en el Top 32 y ganó el 56% contra otras familias (140 de 251).',
  hip:'Con dos Perish Song (Gengar y Politoed) y lluvia de fondo, el equipo fuerza cambios y cierra partidas largas. Swampert da una segunda mega física para cuando el plan Perish no conviene.',
  no:'Un título habla sobre todo del jugador. Gengar Perish gana más de la mitad de sus partidas toda la temporada, pero sigue siendo una familia chica (3–5% de cada torneo).'},
 {d:'2026-11-08',sh:'Floette gana el VR',pri:3,ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',dt:'8 nov',t:'Floette Balance gana el VR Nov #1 y mete 4 en el Top 8',test:{t:'pre',ka:4,na:198,kb:4,nb:26,ev:1,ta:'resto del campo',tb:'Floette Balance',l:'Equipos que entraron al Top 8 del VR Nov #1'},
  s:[{t:'arq',n:'Floette Balance',l:'Floette Balance (% del Top 32)'},{t:'mega',n:'Floette-Mega',l:'Mega Floette (% de equipos)'},{t:'famhas',a:'Floette Balance',p:'Salamence',l:'Con Salamence (% de los Floette Balance)'}],
  dato:'Federico Camporesi gana el VR Nov #1 (224 jugadores, 9-1 en suizo) con Mega Floette y Mega Salamence, junto a Basculegion, Incineroar, Sneasler y Rillaboom. Floette Balance era el 12% del torneo (26 equipos) y metió 7 en el Top 32, su máximo de la temporada, y 4 en el Top 8: el 15% de los que lo jugaron llegó al Top 8, frente al 2% del resto. Contra otras familias ganó el 58% (92 de 158) y 19 de 32 contra Y-Chu Balance.',
  hip:'No sale de la nada: en los 8 regionales Floette Balance ya llegaba al Top 8 más de lo esperado por su uso (13 equipos donde se esperaban 4), aunque contra otras familias ganaba solo el 51% (1,539 de 3,018). La familia rinde más en los cortes que en el promedio de partidas.',
  no:'El 1.º, el 4.º y el 8.º llevaron exactamente el mismo equipo: lo más probable es un grupo que testea junto y comparte el paste, así que 3 de esos 4 Top 8 valen casi como un solo dato. Es un solo VR de 224 jugadores.'},
 {d:'2026-11-08',sh:'Mega Salamence sube',pri:2,dt:'8 nov',t:'Mega Salamence llega a 10 equipos del Top 32, su máximo de la temporada',test:{t:'pre',ka:7,na:173,kb:16,nb:64,ev:2,ta:'12–25 oct',tb:'Gdańsk y VR Nov #1',l:'Equipos del Top 32 con Mega Salamence'},ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',
  s:[{t:'mega',n:'Salamence-Mega',l:'Mega Salamence (% de equipos)'},{t:'m',p:'Salamence',n:'Tailwind',l:'Salamence con Tailwind'},{t:'m',p:'Salamence',n:'Flamethrower',l:'Salamence con Flamethrower'}],
  dato:'Mega Salamence pasa de 7 de 173 equipos del Top 32 (4%, 12–25 oct) a 6 de 32 en Gdańsk y 10 de 32 en el VR Nov #1, 3 de ellos en el Top 8. En el VR lo llevaron 32 de 224 equipos (14%) y ganó el 60% de sus partidas contra equipos sin Salamence (129 de 214). Se reparte entre familias: Big 6 (4), Floette Balance (3), Y-Chu Balance (2) y Otros (1).',
  hip:'Se repite lo de Gdańsk: con Whimsicott, Salamence cambia Tailwind por Flamethrower o Heat Wave (los 4 Big 6); sin Whimsicott, los otros 6 llevan Tailwind. Intimidate, Draco Meteor y Hyper Voice le sirven en casi cualquier equipo, por eso entra en varias familias.',
  no:'Los 4 Big 6 con Salamence del Top 32 son el mismo equipo, y los 3 Floette Balance también: dos grupos que testean juntos pesan mucho en el conteo. Son 2 torneos; la regla del dashboard pide 3 para dato sólido.'},
 {d:'2026-11-01',sh:'Big 6 en Gdańsk',pri:3,ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',dt:'1 nov',t:'Big 6 se consolida: gana el 57% en Gdańsk y mete 3 en el Top 8',test:{t:'wr',ka:584,na:1030,kb:304,nb:536,teams:206,ev:15,ta:'VR, ESM y regionales (13 sep–25 oct)',tb:'Gdańsk',l:'Partidas ganadas por Big 6 contra otras familias'},
  s:[{t:'arq',n:'Big 6',l:'Big 6 (% del Top 32)'},{t:'famhas',a:'Big 6',p:'Sneasler',not:'Floette',l:'Con Sneasler y sin Floette (% de los Big 6)'},{t:'famhas',a:'Big 6',p:'Salamence',l:'Con Salamence (% de los Big 6)'}],
  dato:'En Gdańsk (758 jugadores) Big 6 era el 9% de los equipos y ganó el 57% de sus partidas contra otras familias (304 de 536), en línea con lo que ya ganaba en VR, ESM y los regionales anteriores (57%, 584 de 1,030). Metió 7 equipos en el Top 32 (10% de los que lo jugaron, frente a 4% del resto) y 3 en el Top 8: Kelsch (3.º), Ko Tsukide (4.º) y Komen (7.º). Dentro de la familia, Floette baja al 28% de los equipos y Sneasler sube al 58%, siempre con White Herb.',
  hip:'Sigue la línea del New Big 6: Charizard Y como mega fija y Whimsicott con Tailwind dan un plan rápido y simple. Contra Y-Chu Balance, la familia más jugada, ganó 54 de 90 partidas en Gdańsk.',
  no:'Ganar muchas partidas no garantiza el título: el campeón fue Sand, que eliminó a dos Big 6 en el corte final. El 54-36 contra Y-Chu en un solo torneo todavía puede ser azar (7%).'},
 {d:'2026-11-01',sh:'Salamence + Whimsicott',pri:2,dt:'1 nov',t:'Mega Salamence vuelve, y junto a Whimsicott deja Tailwind',test:{t:'pre',ka:7,na:173,kb:6,nb:32,ev:1,ta:'12–25 oct',tb:'Gdańsk',l:'Equipos del Top 32 con Mega Salamence'},ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',
  s:[{t:'mega',n:'Salamence-Mega',l:'Mega Salamence (% de equipos)'},{t:'m',p:'Salamence',n:'Tailwind',l:'Salamence con Tailwind'},{t:'m',p:'Salamence',n:'Flamethrower',l:'Salamence con Flamethrower'}],
  dato:'Mega Salamence pasa del 4% del Top 32 (12–25 oct) al 19% en Gdańsk (6 de 32); en todo el torneo lo llevaron 66 equipos (9%). Su set depende del compañero: los 10 que van con Whimsicott son todos Modest con Flamethrower y ninguno lleva Tailwind; de los 56 sin Whimsicott, el 79% sí lo lleva. Antes casi nunca iban juntos: 2 de 66 Salamence del Top 32 hasta el 25 oct.',
  hip:'Si Whimsicott pone el Tailwind, Salamence libera ese hueco para Flamethrower (contra Kingambit y Gholdengo) y puede ir Modest, porque ya no necesita ser el más rápido. Es la variante de Kelsch y Komen, idéntica entre ambos: un Big 6 con Salamence en lugar de Garchomp.',
  no:'La subida viene de un solo torneo; por la regla del dashboard (verse en 3 torneos) queda como probable. Falta saber si mantiene el spread bulky de octubre: pokedata no publica stat points.'},
 {d:'2026-11-01',sh:'Sand campeón',ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',dt:'1 nov',t:'Sand gana Gdańsk con dos megas, sin que la familia rinda más',test:{t:'pre',ka:913,na:1866,kb:164,nb:307,ev:1,ta:'VR, ESM y regionales (13 sep–25 oct)',tb:'Gdańsk',l:'Partidas ganadas por Sand contra otras familias'},
  s:[{t:'arq',n:'Sand',l:'Sand (% del Top 32)'},{t:'mega',n:'Staraptor-Mega',l:'Mega Staraptor (% de equipos)'},{t:'mega',n:'Tyranitar-Mega',l:'Mega Tyranitar (% de equipos)'}],
  dato:'Javier Varela gana Gdańsk (14-2) con Mega Tyranitar y Mega Staraptor en el mismo equipo, junto a Gholdengo, Excadrill, Sinistcha y Milotic. Como familia, Sand ganó el 53% de sus partidas en Gdańsk (164 de 307), frente al 49% que ya ganaba en VR, ESM y regionales anteriores (913 de 1,866): una diferencia que puede ser azar. En el torneo, el 62% de los Sand llevan Mega Staraptor y el 35% Mega Salamence.',
  hip:'Con dos megas, Varela elige en cada partida entre Tyranitar (arena y Dragon Dance) y Staraptor (Intimidate y Tailwind). Milotic con Icy Wind y Sinistcha con Rage Powder aportan control de velocidad y redirección.',
  no:'Contra Big 6, Sand ganó solo 14 de 41 partidas en el torneo; Varela eliminó a dos Big 6 en el corte final, pero eso habla del jugador más que de la familia. Una victoria grande puede hacer que se copie el equipo (ver "Las victorias se copian").'},
 {d:'2026-11-01',sh:'Gengar llega lejos',ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',dt:'1 nov',home:false,t:'Gengar Perish llega mucho al Top 32, pero no gana más partidas',test:{t:'pre',ka:26,na:728,kb:6,nb:29,ev:1,ta:'resto de equipos',tb:'Gengar Perish',l:'Equipos que entraron al Top 32 de Gdańsk'},
  s:[{t:'arq',n:'Gengar Perish',l:'Gengar Perish (% del Top 32)'},{t:'mega',n:'Gengar-Mega',l:'Mega Gengar (% de equipos)'}],
  dato:'29 equipos (4% del torneo) y 6 en el Top 32: el 21% de los que lo jugaron, frente al 4% del resto. Pero contra otras familias ganó el 53% (126 de 239), por debajo de su 55% previo en VR, ESM y regionales (1,356 de 2,452).',
  hip:'Perish Song castiga a quien no sabe jugarle. En manos de jugadores con experiencia convierte bien, sin que el arquetipo en sí gane más partidas.',
  no:'Entrar al Top 32 depende de pocas partidas decisivas y de quién lo jugó: con 6 equipos, el dato puede ser de jugadores más que de arquetipo. El win rate no acompaña.'},
 {d:'2026-11-01',sh:'Zard Glimmora',pri:1,ew:['2026-10-12','2026-10-25'],lw:'2026-11-01',dt:'1 nov',t:'Zard Glimmora: pocos equipos, pero gana el 61% de sus partidas',test:{t:'wr',ka:112,na:182,kb:63,nb:105,teams:33,ev:12,ta:'VR y regionales (hasta el 25 oct)',tb:'Gdańsk',l:'Partidas ganadas por Zard Glimmora contra otras familias'},
  s:[{t:'arq',n:'Zard Glimmora',l:'Zard Glimmora (% del Top 32)'},{t:'i',p:'Glimmora',n:'Life Orb',l:'Glimmora con Life Orb'}],
  dato:'La familia de Charizard Y, Glimmora, Indeedee, Whimsicott y Garchomp gana el 61% de sus partidas contra otras familias: 112 de 182 en VR y regionales hasta el 25 oct, y 63 de 105 en Gdańsk, donde Liam Chatterjee llegó al Top 8 (5.º). Son solo 33 equipos en total, pero el resultado se repite en 12 torneos.',
  hip:'Indeedee con Psychic Surge anula Fake Out y Sucker Punch sobre los Pokémon que tocan el suelo, y el equipo puede elegir entre Trick Room y Tailwind según el rival.',
  no:'Con 33 equipos, el win rate alto puede reflejar en parte a unos pocos buenos jugadores que repiten. Antes se llamaba "Zard Staraptor": Mega Staraptor es una opción (67% en Gdańsk), no parte del núcleo.'},
 {d:'2026-10-25',sh:'New Big 6',dt:'11 → 25 oct',t:'El New Big 6: Sneasler reemplaza a Floette',test:{t:'pre',ka:1,na:14,kb:18,nb:41,ev:3,cut:'2026-10-12',l:'Big 6 con Sneasler y sin Floette (todas las partidas)'},
  s:[{t:'arq',n:'Big 6',l:'Big 6 (% del Top 32)'},{t:'famhas',a:'Big 6',p:'Sneasler',not:'Floette',l:'Con Sneasler (% de los Big 6)'},{t:'mega',n:'Floette-Mega',l:'Mega Floette (% de equipos)'}],
  dato:'El Big 6 que dominó M-A y M-B (Charizard Y, Floette, Whimsicott, Garchomp, Kingambit y Basculegion) reaparece en octubre, y la versión con Sneasler en lugar de Floette pasa a ser la más común: 9 de los 13 Big 6 del Top 32 del 25 oct. En todas las partidas de VR y ESM: 1 de 14 antes del 12 oct, 18 de 41 desde entonces. Todos estos equipos caen en la familia Big 6, incluido el campeón de Puebla, que además cambia Basculegion por Mega Froslass.',
  hip:'Charizard Y queda como única mega, así que no hay que decidir cuál megaevolucionar, y Sneasler aporta un atacante físico rápido contra Kingambit e Incineroar, muy presentes en octubre.',
  no:'Gana algo más que la versión con Floette (+7.7 frente a +4.2 pts sobre lo esperado, en todas las partidas), pero con 19 y 25 equipos esa diferencia puede ser azar. El dominio del Big 6 en M-A y M-B es contexto de la comunidad: estos datos empiezan el 13 sep.'},
 {d:'2026-10-25',sh:'Lluvia → Raichu X',dt:'11 → 25 oct',t:'La lluvia cambia Mega Floette por Mega Raichu X',test:{t:'i',p:'Sneasler',n:'Electric Seed',l:'Sneasler con Electric Seed'},
  s:[{t:'mega',n:'Raichu-Mega-X',l:'Mega Raichu X (% de equipos)'},{t:'i',p:'Sneasler',n:'Electric Seed',l:'Sneasler con Electric Seed'},{t:'m',p:'Pelipper',n:'Tailwind',l:'Pelipper con Tailwind'},{t:'i',p:'Pelipper',n:'Damp Rock',l:'Pelipper con Damp Rock'},{t:'m',p:'Golisopod',n:'Sucker Punch',l:'Golisopod con Sucker Punch'}],
  dato:'En la lluvia de Golisopod (todas las partidas de VR y ESM): Mega Floette iba en 7 de 10 equipos el 11 oct; Mega Raichu X en 12 de 14 el 18 oct y en 20 de 21 el 25 oct. 17 de los 18 Sneasler que juegan junto a Raichu X llevan Electric Seed. En el mismo equipo, Pelipper cambia Tailwind (90% → 55%) por Helping Hand y Damp Rock, y Mega Golisopod sube Sucker Punch (40% → 79%).',
  hip:'Mega Raichu X entra con Electric Surge. El campo eléctrico activa la Electric Seed de Sneasler (Unburden le dobla la velocidad y además sube su Defensa) y deja inmunes al sueño a los Pokémon que tocan el suelo, justo cuando Sleep Powder está en ~80% de los Venusaur. Con Unburden y Swift Swim ya hay velocidad de sobra: Tailwind sobra y entran Helping Hand y Damp Rock.',
  no:'El cambio aparece el 18 oct en el VR, el mismo fin de semana en que la lluvia con Raichu X gana Nice (862 jugadores): ya circulaba antes de la victoria, y la victoria lo aceleró. La protección contra el sueño es un motivo razonable, pero los datos no la miden: el uso de Venusaur no bajó.'},
 {d:'2026-10-25',sh:'Salamence se cae',dt:'sep → 25 oct',t:'Mega Salamence se cae del meta',test:{t:'mega',n:'Salamence-Mega',l:'Equipos con Mega Salamence'},
  s:[{t:'mega',n:'Salamence-Mega',l:'Mega Salamence (% de equipos)'},{t:'mega',n:'Charizard-Mega-Y',l:'Mega Charizard Y (% de equipos)'},{t:'m',p:'Archaludon',n:'Snarl',l:'Archaludon con Snarl'}],
  dato:'Mega Salamence pasa de 21% de los equipos del Top 32 (hasta el 5 oct) a 4% (12–25 oct). Es una caída que se ve en todos los torneos, no en uno solo.',
  hip:'Coincide con más atacantes especiales, más Snarl y más Rock Slide en Garchomp: un Salamence Timid sin nada de bulk, el estándar de septiembre, queda muy expuesto. A la vez, Charizard Y y Raichu X ocupan el sitio de mega ofensiva.',
  no:'El dato es sólido, la causa no: es probable que sea una mezcla de amenazas y de megas que cumplen mejor su papel. Los cálculos de daño ayudarían a ver qué golpes concretos lo sacan.'},
 {d:'2026-10-25',sh:'Salamence bulky',dt:'sep → oct',t:'El Salamence que sobrevive es más bulky y más lento',test:{t:'bulk',f:'Salamence-Mega',min:20,cut:'2026-10-01',l:'Salamence con 20+ puntos en bulk'},
  s:[{t:'bulk',f:'Salamence-Mega',min:20,l:'20+ puntos en HP/Def/DefEsp'},{t:'spemax',f:'Salamence-Mega',l:'Vel. máx (32)'}],
  dato:'Septiembre: 2 de 37 Salamence con 20+ puntos en HP, Defensa y Def. Especial (mediana: 2 puntos). Octubre: 6 de 9 (mediana: 24). Velocidad al máximo: 86% → 44%. Pasa de Timid 32 At. Esp. / 32 Vel. a Modest con 17–24 en Velocidad (velocidad final 157–180 en vez de 189) y puntos en HP y Def. Especial.',
  hip:'Las velocidades no son al azar. 157–158 deja a Salamence justo por encima de Arcanine Hisui, que va a 156 en 30 de sus 31 spreads (Jolly al máximo) y cuyo Head Smash le puede hacer OHKO: lo justo para golpear primero, y el resto de puntos va a HP y Def. Especial para aguantar a los atacantes especiales que dominan octubre. 180 supera a Mega Staraptor (178). Es la otra cara de la noticia anterior: el Salamence Timid de septiembre dejó de funcionar y sobrevive una versión ajustada a amenazas concretas.',
  no:'Solo 9 sets en octubre (de 7 torneos distintos, incluidos locales; fuente: spreads públicos de VGCPastes y Victory Road). El OHKO de Head Smash y qué golpes especiales aguanta con ese bulk se confirman con cálculos de daño. Compáralo en "¿Quién se mueve primero?" (pestaña Stat points).'},
 {d:'2026-10-25',sh:'Charizard Y y Rock Slide',dt:'sep → 25 oct',t:'Charizard Y sube y el Garchomp sin mega va siempre con Rock Slide',test:{t:'mega',n:'Charizard-Mega-Y',l:'Equipos con Mega Charizard Y'},
  s:[{t:'mega',n:'Charizard-Mega-Y',l:'Mega Charizard Y (% de equipos)'},{t:'m',p:'Garchomp',f:1,n:'Rock Slide',l:'Garchomp sin mega con Rock Slide'},{t:'m',p:'Garchomp-Mega-Z',f:1,n:'Rock Slide',l:'Mega Garchomp Z con Rock Slide'}],
  dato:'Charizard Y pasa de 17% a 36% de los equipos del Top 32. El Garchomp sin mega pasa de 69% a 95% con Rock Slide; ningún Mega Garchomp Z lo lleva (0 de 52 sets). Conviven dos Garchomp con papeles distintos.',
  hip:'Rock Slide hace daño x4 a Charizard Y y a Volcarona, y súper eficaz a Staraptor y Salamence. El Garchomp sin mega (Choice Scarf o Life Orb) se especializa en ese papel; el Mega Garchomp Z juega otro (ver la noticia de Earth Power).',
  no:'Parte del aumento viene de los propios equipos de Charizard, que llevan Garchomp en el núcleo: es difícil separar "respuesta a Charizard" de "más gente jugando Charizard con el mismo set".'},
 {d:'2026-10-25',sh:'Garchomp Z: Earth Power',dt:'sep → 25 oct',t:'Mega Garchomp Z: siempre Earth Power, adiós Flamethrower',test:{t:'m',p:'Garchomp-Mega-Z',f:1,n:'Earth Power',l:'Mega Garchomp Z con Earth Power'},
  s:[{t:'m',p:'Garchomp-Mega-Z',f:1,n:'Earth Power',l:'Mega Garchomp Z con Earth Power'},{t:'m',p:'Garchomp-Mega-Z',f:1,n:'Flamethrower',l:'Mega Garchomp Z con Flamethrower'},{t:'mega',n:'Garchomp-Mega-Z',l:'Mega Garchomp Z (% de equipos)'}],
  dato:'Earth Power pasa de 56% a 100% de los Mega Garchomp Z y Flamethrower de 41% a 0%. Su uso como mega, en cambio, apenas varía (15% → 10%, puede ser casualidad).',
  hip:'Con Charizard Y y Volcarona por todas partes, el fuego aporta poco: ambos lo resisten, y el sol ya lo cubre en los equipos de Charizard. Earth Power golpea a Raichu, Gholdengo, Archaludon y Kingambit, todos débiles a Tierra.',
  no:'Es un set que se afina, no un Pokémon que crece. Hay 18 sets recientes: suficiente para el cambio de movimientos, poco para conclusiones más finas.'},
 {d:'2026-10-25',sh:'Snarl en Archaludon',dt:'sep → 25 oct',t:'Archaludon cambia Flash Cannon por Snarl',test:{t:'m',p:'Archaludon',n:'Snarl',l:'Archaludon con Snarl'},
  s:[{t:'m',p:'Archaludon',n:'Snarl',l:'Archaludon con Snarl'},{t:'m',p:'Archaludon',n:'Flash Cannon',l:'Archaludon con Flash Cannon'},{t:'mega',n:'Charizard-Mega-Y',l:'Mega Charizard Y (% de equipos)'}],
  dato:'Snarl pasa del 21% al 68% de los Archaludon y Flash Cannon cae del 67% al 21%. La mayoría de los Snarl van en la lluvia de Golisopod.',
  hip:'Más atacantes especiales en el meta (Charizard Y, Raichu Y, Delphox, Floette): Snarl baja el Ataque Especial de los dos rivales a la vez. Flash Cannon servía sobre todo contra Floette y las hadas, cuyo uso no ha subido.',
  no:'Coincide con la llegada de Raichu X a la lluvia: el cambio puede venir del nuevo plan de juego del equipo más que de una amenaza concreta.'},
 {d:'2026-10-25',sh:'Cadenas de velocidad',dt:'sep → oct',t:'Las velocidades se persiguen en cadena',test:null,pill:'Patrón estable (no es un cambio en el tiempo)',s:[],bench:'Arcanine-Hisui',
  dato:'Arcanine Hisui va a 156 en 30 de 31 spreads, y es la velocidad más perseguida del meta: Sneasler (158 ×8), Charizard Y (157–158 ×7), Floette (158 ×3), Froslass, Metagross y Salamence se colocan justo por encima. Hay más cadenas: Garchomp sin mega a 169 ← Sneasler a 170/172 (48 spreads) ← Mega Metagross a 173. Mega Salamence a 189 ← Raichu Y a 190–192 (24 spreads) ← Mega Garchomp Z a 203 por encima del Raichu Y a 200. Dragonite a 152 supera al Gholdengo de 149.',
  hip:'Cada jugador invierte solo lo necesario para golpear antes que la amenaza que más le preocupa y gasta el resto en bulk o daño. Cuando un Pokémon se vuelve popular, su velocidad típica se convierte en un listón; y quien supera ese listón crea uno nuevo.',
  no:'Que una velocidad quede 1–3 puntos por encima de otra puede ser casualidad cuando ambos Pokémon rara vez se enfrentan. El motivo concreto (evitar un OHKO, ganar un intercambio) hay que confirmarlo con cálculos de daño.'},
 {d:'2026-10-25',sh:'Tailwind y benchmarks',dt:'sep → oct',t:'Con Tailwind, los lentos también persiguen velocidades',test:null,pill:'Patrón estable (no es un cambio en el tiempo)',s:[],
  dato:'En equipos con Tailwind, Kingambit sí invierte velocidad (11 de 32 puntos de media, frente a 3 sin Tailwind) y se queda en 79–80: doblado son 158–160, justo por encima de Arcanine Hisui (156). Charizard Y a 133–134 con Tailwind (266–268) supera al Venusaur con Chlorophyll al sol (264), clave en el espejo de sol. Rillaboom a 112–113 con Tailwind (224–226) supera a Mega Aerodactyl (222). En cambio, los rápidos se ahorran puntos: Sneasler va al máximo en el 42% de los equipos con Tailwind y en el 69% sin él.',
  hip:'Tailwind no solo acelera: cambia cuánto hay que invertir. Los rápidos ahorran velocidad para meter bulk o daño, y los lentos ajustan su número para que, doblado, supere a una amenaza concreta.',
  no:'Son coincidencias numéricas de 5–15 spreads. Si de verdad apuntan ahí se confirma con el cálculo de daño de esa amenaza. Compruébalo en "¿Quién se mueve primero?" (pestaña Stat points).'},
 {d:'2026-10-25',sh:'Sylveon: Moonblast',dt:'sep → 25 oct',t:'Sylveon deja Hyper Beam por Moonblast',test:{t:'m',p:'Sylveon',n:'Hyper Beam',l:'Sylveon con Hyper Beam'},
  s:[{t:'m',p:'Sylveon',n:'Hyper Beam',l:'Sylveon con Hyper Beam'},{t:'m',p:'Sylveon',n:'Moonblast',l:'Sylveon con Moonblast'}],
  dato:'Hyper Beam pasa de 83% a 35% de los Sylveon y Moonblast de 0% a 38%.',
  hip:'Pregunta abierta. Hyper Beam obliga a recargar un turno; con más amenazas rápidas en el meta, ese turno perdido puede costar más que el daño extra. Moonblast pega menos pero no deja a Sylveon vendido.',
  no:'No hay un rival concreto que explique el cambio en el orden temporal. También podría ser que un set con Moonblast obtuvo buenos resultados y se copió.'},
 {d:'2026-10-25',sh:'Glimmora sin mega',dt:'sep → 25 oct',t:'Glimmora deja de ser mega',test:{t:'i',p:'Glimmora',n:'Life Orb',l:'Glimmora con Life Orb'},
  s:[{t:'i',p:'Glimmora',n:'Glimmoranite',l:'Glimmora con Glimmoranite'},{t:'i',p:'Glimmora',n:'Life Orb',l:'Glimmora con Life Orb'}],
  dato:'Glimmoranite cae de 75% a 22% de los Glimmora y Life Orb sube de 0% a 67%.',
  hip:'Igual que con Garchomp: el equipo prefiere gastar su mega en otro Pokémon y deja a Glimmora como atacante con Life Orb.',
  no:'Solo 9 sets recientes. El cambio es claro, pero son pocos jugadores.'},
 {d:'2026-10-25',sh:'Volcarona ataca',dt:'sep → 25 oct',t:'Volcarona deja de redirigir y pasa a atacar',test:{t:'m',p:'Volcarona',n:'Heat Wave',l:'Volcarona con Heat Wave'},
  s:[{t:'m',p:'Volcarona',n:'Heat Wave',l:'Volcarona con Heat Wave'},{t:'m',p:'Volcarona',n:'Rage Powder',l:'Volcarona con Rage Powder'},{t:'m',p:'Volcarona',n:'Quiver Dance',l:'Volcarona con Quiver Dance'}],
  dato:'Heat Wave pasa de 35% a 75% y Quiver Dance de 46% a 75%; Rage Powder cae de 54% a 25% y Rocky Helmet de 35% a 6%.',
  hip:'Con más sol (Charizard Y), Heat Wave golpea a los dos rivales con más fuerza: Volcarona pasa de proteger a su compañero a ser atacante.',
  no:'La caída de Rage Powder, por sí sola, podría ser casualidad (11%). 16 sets recientes.'},
 {d:'2026-10-25',sh:'Milotic soporte',dt:'sep → 25 oct',t:'Milotic pasa de "setup" a soporte',test:{t:'m',p:'Milotic',n:'Icy Wind',l:'Milotic con Icy Wind'},
  s:[{t:'m',p:'Milotic',n:'Icy Wind',l:'Milotic con Icy Wind'},{t:'m',p:'Milotic',n:'Hypnosis',l:'Milotic con Hypnosis'},{t:'m',p:'Milotic',n:'Scald',l:'Milotic con Scald'}],
  dato:'Hypnosis y Coil caen de 70% a 27%; Icy Wind sube de 25% a 73%, Scald de 30% a 73% y Protect de 45% a 91%.',
  hip:'Pasa de intentar ganar sola con Coil y sueño (Hypnosis falla mucho) a dar control de velocidad con Icy Wind y quemaduras con Scald.',
  no:'Solo 11 sets recientes: es una señal, no una conclusión.'},
 {d:'2026-10-25',sh:'Earth Power en Venusaur',dt:'4 → 25 oct',t:'¿Earth Power en Venusaur como respuesta a Raichu X?',test:{t:'m',p:'Venusaur',n:'Earth Power',l:'Venusaur con Earth Power'},
  s:[{t:'m',p:'Venusaur',n:'Earth Power',l:'Venusaur con Earth Power'},{t:'m',p:'Venusaur',n:'Sleep Powder',l:'Venusaur con Sleep Powder'},{t:'m',p:'Venusaur',n:'Leaf Storm',l:'Venusaur con Leaf Storm'},{t:'mega',n:'Raichu-Mega-X',l:'Mega Raichu X (% de equipos)'}],
  dato:'Earth Power sube de 28% a 41% de los Venusaur, pero el salto es el 11 oct (59%), cuando Raichu X casi no existía (1% de los equipos). No sale Sleep Powder (78% → 81%): el que pierde sitio es Leaf Storm (94% → 74%).',
  hip:'Earth Power entra como cobertura contra Gholdengo, Archaludon, Kingambit y Raichu, sacrificando Leaf Storm. La misma subida aparece, y mucho más clara, en Mega Garchomp Z: parece una tendencia general del meta hacia Earth Power, no una respuesta al sueño.',
  no:'Si fuera una respuesta a la inmunidad al sueño del campo eléctrico, Sleep Powder debería caer después del 18 oct, y no cae; además Earth Power sube antes que Raichu X. Con 18 y 27 sets, la subida no se distingue de la casualidad.'},
 {d:'2026-10-25',sh:'Las victorias se copian',dt:'11 → 25 oct',t:'Las victorias se copian',test:{t:'arq',n:'Big 6',l:'Equipos Big 6'},
  s:[{t:'arq',n:'Zard Sun (Venusaur)',l:'Zard Sun (ganó Louisville el 11 oct)'},{t:'arq',n:'Rain',l:'Goli Rain (ganó Nice el 18 oct)'},{t:'arq',n:'Big 6',l:'Big 6 (ganó Puebla el 25 oct)'}],
  dato:'Zard Sun (Venusaur) pasa de 3% a 9% del Top 32 el fin de semana en que gana Louisville. Goli Rain se duplica (5% → 11%) la semana después de Nice. El Big 6 ya subía (2% → 8%) antes de ganar Puebla, donde llega al 12%.',
  hip:'Tras una victoria grande, muchos jugadores copian el equipo entero. Por eso un movimiento puede subir sin "responder" a nada: viaja con el equipo ganador.',
  no:'Antes de leer un cambio de set como reacción, conviene mirar si ese Pokémon está en el equipo que acaba de ganar.'}].filter(e=>(e.reg||'mc')===REG);
AR.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);window.__AR=AR;
const Phi=z=>{const t=1/(1+0.3275911*Math.abs(z)/Math.SQRT2),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-z*z/2);return z>=0?(1+y)/2:(1-y)/2;};
const LVL={solida:['up','Dato sólido'],probable:['flat','Dato probable'],debil:['down','Puede ser azar']};
function arPooled(x,e){e=e||{};const LE=e.d?weekKey(e.d):null,EARLY=w=>(e.ew?w>=weekKey(e.ew[0])&&w<=weekKey(e.ew[1]):EARLY0(w)),LATE=w=>(e.lw?w>=weekKey(e.lw):LATE0(w))&&(!LE||w<=LE);if(x.t==='mega'){const f=g=>{let a=0,t=0;WEEKS.filter(g).forEach(w=>{const r=C.semana.find(r=>r.tipo==='mega'&&r.nombre===x.n&&r.semana===w);const tt=(C.semana.find(r=>r.semana===w)||{}).total||0;a+=r?r.equipos:0;t+=tt;});return t?a/t:0;};return [f(EARLY),f(LATE)];}
  if(x.t==='arq'){const f=g=>{const rs=E0.filter(r=>g(weekKey(r.date)));return rs.length?rs.filter(r=>AQA[r.team_id]===x.n).length/rs.length:0;};return [f(EARLY),f(LATE)];}
  if(x.t==='famhas'){const f=g=>{const rs=E0.filter(r=>g(weekKey(r.date))&&AQA[r.team_id]===x.a);return rs.length?rs.filter(r=>famHas(r,x)).length/rs.length:0;};return [f(EARLY),f(LATE)];}
  if(x.t==='bulk'||x.t==='spemax'){const t=testAB({...x,cut:x.cut||'2026-10-01'},e.d);return [t.ka/(t.na||1),t.kb/(t.nb||1)];}
  const W=x.f?SETF:SETW;return [pooled(x.p,x.t,x.n,EARLY,W).v,pooled(x.p,x.t,x.n,LATE,W).v];}
const famHas=(r,x)=>{const b=r.mons.split(' / ').map(m=>m.split('-Mega')[0].replace('-Eternal',''));return b.includes(x.p)&&!(x.not&&b.includes(x.not));};
function arSeries(x,e){const v=arSeries0(x);const LE=e&&e.d?weekKey(e.d):null;return LE?v.map((y,i)=>WEEKS[i]<=LE?y:null):v;}
function arSeries0(x){if(x.t==='mega')return WEEKS.map(w=>{const r=C.semana.find(r=>r.tipo==='mega'&&r.nombre===x.n&&r.semana===w);return r?r.pct:0;});
  if(x.t==='arq')return ARQW(x.n);
  if(x.t==='famhas')return WEEKS.map(w=>{const rs=E0.filter(r=>weekKey(r.date)===w&&AQA[r.team_id]===x.a);return rs.length>=2?rs.filter(r=>famHas(r,x)).length/rs.length:null;});
  if(x.t==='bulk'||x.t==='spemax'){const nm=x.t==='bulk'?'Bulk 20+':'Vel. máx (32)';return sprRows(x.f,[nm]).map(r=>r.total>=3?r.pct:null);}
  return setRows(x.p,x.t,[x.n],x.f?SETF:SETW).map(r=>r.total>=4?r.pct:null);}
function iconOf(x){return x.t==='famhas'?x.p:x.t==='mega'?x.n:x.t==='arq'?FORM_A(x.n):x.t==='bulk'||x.t==='spemax'?x.f:x.p;}
function drawAR(){const box=document.getElementById('ar');if(box.dataset.ok)return;box.dataset.ok=1;
  AR.forEach(e=>{e.res=e.test?testAB(e.test,e.d):null;});
  AR.forEach(e=>{const c=document.createElement('article');c.className='arx';
    const tp=document.createElement('div');tp.className='top';const dt=document.createElement('span');dt.className='dt';dt.textContent=e.dt;tp.appendChild(dt);
    const pl=document.createElement('span');const L=e.res?LVL[e.res.lvl]:['flat','Aviso de lectura'];pl.className='pill '+L[0];pl.textContent=e.res?L[1]:(e.pill||L[1]);tp.appendChild(pl);c.appendChild(tp);
    const h=document.createElement('h3');h.textContent=e.t;c.appendChild(h);
    if(e.res){const r=e.res;const bx=document.createElement('div');bx.className='solid';
      const cutTxt=r.ta?[r.ta,r.tb]:r.cut?['antes del '+fmtDate(r.cut),'desde el '+fmtDate(r.cut)]:['hasta el 5 oct','12–25 oct'];
      bx.innerHTML='<b>'+e.test.l+'</b>: '+cutTxt[0]+' <span class="mono">'+r.ka+'/'+r.na+' ('+pct0(r.ka/(r.na||1))+')</span> → '+cutTxt[1]+' <span class="mono">'+r.kb+'/'+r.nb+' ('+pct0(r.kb/(r.nb||1))+')</span>'+
        '<br><span class="muted">'+(r.kind==='wr'?'Probabilidad de ganar tanto por pura casualidad (si fuera un 50%)':'Probabilidad de ver un cambio así por pura casualidad')+': <b class="mono">'+pfmt(r.p)+'</b> · '+(r.up?'aparece':'aparecía')+' en <b>'+r.ev+'</b> torneo'+(r.ev===1?'':'s distintos')+'</span>';
      c.appendChild(bx);}
    if(e.s.length){const sr=document.createElement('div');sr.className='srs';const cap=document.createElement('div');cap.className='dt';cap.style.textAlign='right';cap.textContent='por semana · antes → ahora';sr.appendChild(cap);
      e.s.forEach(x=>{const v=arSeries(x,e);const row=document.createElement('div');row.className='sr';row.appendChild(img(iconOf(x)));
      const l=document.createElement('span');l.className='l';l.textContent=x.l;l.title=x.l;row.appendChild(l);row.appendChild(spark(v.filter(y=>y!=null)));
      const [a,b]=arPooled(x,e);const vv=document.createElement('span');vv.className='v';vv.innerHTML=pct0(a)+' → <b class="'+(b>a+0.01?'pos':b<a-0.01?'neg':'')+'">'+pct0(b)+'</b>';row.appendChild(vv);sr.appendChild(row);});c.appendChild(sr);}
    const addSec=(box,k,t,cls)=>{if(!t)return;const s1=document.createElement('div');s1.className='sec';s1.textContent=k;box.appendChild(s1);const p=document.createElement('p');p.textContent=t;if(cls)p.className=cls;box.appendChild(p);};
    addSec(c,'Qué muestran los datos',e.dato,'');
    if(e.hip||e.no){const dt=document.createElement('details');dt.className='arwhy';const sm=document.createElement('summary');sm.textContent='Por qué pasa y qué falta comprobar';dt.appendChild(sm);addSec(dt,'Interpretación (hipótesis)',e.hip,'');addSec(dt,'Lo que no encaja o falta comprobar',e.no,'nope');c.appendChild(dt);}
    if(e.bench){const ls=C.bench.links.filter(l=>l.f===e.bench||l.t.f===e.bench).sort((a,b)=>b.k-a.k).slice(0,6);if(ls.length){const s1=document.createElement('div');s1.className='sec';s1.textContent='Velocidades relacionadas (spreads)';c.appendChild(s1);
      const d=document.createElement('div');d.className='ch';d.style.cssText='display:flex;flex-wrap:wrap;gap:6px';ls.forEach(l=>{const b=document.createElement('span');b.className='bchip';b.appendChild(img(l.f));const t=document.createElement('span');t.innerHTML=formName(l.f)+' <span class="mono">'+l.vs+(l.sc==='tw'?' ×2 TW':'')+' ×'+l.k+' › '+verName(l.t.ver)+' '+l.t.v+'</span>';b.appendChild(t);d.appendChild(b);});c.appendChild(d);}}
    box.appendChild(c);});
  const arts=[...box.querySelectorAll('article.arx')];const fmtD=d=>fmtDate(d)+' de '+(+d.slice(0,4));
  arts.forEach((c,i)=>{const e=AR[i];c.dataset.i=i;c.dataset.lv=e.res?e.res.lvl:'';c.dataset.q=(e.t+' '+e.sh+' '+(e.dato||'')+' '+(e.s||[]).map(x=>(x.n||'')+' '+(x.p||'')+' '+(x.a||'')+' '+x.l).join(' ')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    c.classList.add('closed');const m=document.createElement('button');m.type='button';m.className='arm';const lab=()=>{m.textContent=c.classList.contains('closed')?'Ver el detalle':'Ocultar el detalle';};lab();
    const tog=()=>{c.classList.toggle('closed');lab();if(!c.classList.contains('closed')&&CUR==='tendencias')setDeep(i>0?i+1:'');};m.addEventListener('click',tog);c.addEventListener('click',e=>{if(c.classList.contains('closed')||e.target.closest('h3,.top'))tog();});c.querySelector('h3').tabIndex=0;c.querySelector('h3').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tog();}});c.appendChild(m);});
  const NEWEST=AR.reduce((a,e)=>e.d>a?e.d:a,'');let SHOWOLD=false;const oldB=document.getElementById('ar-old');const nOld=AR.filter(e=>e.d!==NEWEST).length;
  oldB.addEventListener('click',()=>{SHOWOLD=!SHOWOLD;filt();});
  let last='';arts.forEach((c,i)=>{const d=AR[i].d;if(d!==last){last=d;const h=document.createElement('h4');h.className='ardate';h.dataset.d=d;h.textContent='Publicadas el '+fmtD(d);box.insertBefore(h,c);}});
  const lv=document.getElementById('ar-lv'),q=document.getElementById('ar-q');let LV='';
  [['','Todas'],['solida','Sólidas'],['probable','Probables'],['debil','Puede ser azar']].forEach(([k,t])=>{const b=document.createElement('button');b.type='button';b.textContent=t+' ('+(k?arts.filter(c=>c.dataset.lv===k).length:arts.length)+')';b.setAttribute('aria-pressed',k===LV);b.addEventListener('click',()=>{LV=k;[...lv.children].forEach(x=>x.setAttribute('aria-pressed',x===b));filt();});lv.appendChild(b);});
  const filt=()=>{const t=q.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();const hideOld=!SHOWOLD&&!LV&&!t;arts.forEach((c,i)=>{c.hidden=(LV&&c.dataset.lv!==LV)||(t&&!c.dataset.q.includes(t))||(hideOld&&AR[i].d!==NEWEST);});
    oldB.hidden=!!(LV||t)||!nOld;oldB.textContent=SHOWOLD?'Ver solo las últimas':'Ver noticias anteriores ('+nOld+')';
    box.querySelectorAll('h4.ardate').forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&n.tagName!=='H4'){if(!n.hidden)any=true;n=n.nextElementSibling;}h.hidden=!any;});};
  q.addEventListener('input',filt);filt();
  window.arGo=i=>{const c=arts[Math.max(0,Math.min(arts.length-1,i))];if(!c)return;if(c.hidden){SHOWOLD=true;LV='';q.value='';[...lv.children].forEach((x,k)=>x.setAttribute('aria-pressed',k===0));filt();}c.classList.remove('closed');const m=c.querySelector('.arm');if(m)m.textContent='Ocultar el detalle';c.scrollIntoView({behavior:'smooth',block:'start'});};}
draws.tendencias=()=>drawAR();draws['tend-sets']=()=>drawEv();
draws['tend-uso']=()=>{const modo=modoSel.value,rows=C.semana.filter(r=>r.tipo===modo);const tr=C.tend.filter(r=>r.tipo===modo);
  if(!tendSel[modo])tendSel[modo]=tr.slice().sort((a,b)=>Math.abs(b.cambio)-Math.abs(a.cambio)).slice(0,5).map(r=>r.nombre);
  const pg=document.getElementById('tend-picks');pg.textContent='';
  tr.slice().sort((a,b)=>b.reciente-a.reciente).forEach(r=>{const b=document.createElement('button');b.className='pick';b.type='button';const on=tendSel[modo].includes(r.nombre);
    b.setAttribute('aria-pressed',on);if(on)b.style.setProperty('--c',COLORS[tendSel[modo].indexOf(r.nombre)%COLORS.length]);b.appendChild(img(r.nombre));b.appendChild(document.createTextNode(megaLabel(r.nombre)));
    b.addEventListener('click',()=>{const s=tendSel[modo];const i=s.indexOf(r.nombre);if(i>=0)s.splice(i,1);else if(s.length<6)s.push(r.nombre);draws['tend-uso']();});pg.appendChild(b);});
  clampKids(pg,12,'Más Pokémon');
  lines(document.getElementById('ch-tend'),rows,tendSel[modo]);
  document.getElementById('tend-note-a').textContent='Septiembre (13–27 sep) frente a los dos últimos fines de semana ('+fmtDate(PREV)+' y '+fmtDate(LAST)+').';document.getElementById('tend-note-b').textContent='Mismo corte, ordenado por la mayor caída.';
  const all=C.tend.filter(r=>r.tipo===modo);const mxc=Math.max(...all.map(r=>Math.abs(r.cambio)));
  const fill=(id,rs)=>{const el=document.getElementById(id);el.textContent='';rs.slice(0,14).forEach(r=>el.appendChild(rowEl(r.nombre,megaLabel(r.nombre),[[Math.abs(r.cambio)/mxc*50,r.cambio>0?'pos':'neg']],'<span class="'+(r.cambio>0?'pos':'neg')+'">'+spp(r.cambio)+'</span> · '+pct0(r.septiembre)+' → '+pct0(r.reciente),{dv:1,title:disp(r.nombre)+': sep '+pct(r.septiembre)+', '+fmtDate(PREV)+' '+pct(r.prev)+', '+fmtDate(LAST)+' '+pct(r.last)})));};
  fill('r-sube',all.filter(r=>r.cambio>0).sort((a,b)=>b.cambio-a.cambio));fill('r-baja',all.filter(r=>r.cambio<0).sort((a,b)=>a.cambio-b.cambio));clampKids(document.getElementById('r-sube'),6,'Ver todos');clampKids(document.getElementById('r-baja'),6,'Ver todos');};

/* Megas */
const fp=document.getElementById('f-pares');fp.addEventListener('change',()=>draws.megas());
draws.megas=()=>{const el=document.getElementById('r-megas');el.textContent='';const mx=C.megas[0].pct;
  C.megas.slice(0,18).forEach(r=>el.appendChild(rowEl(r.mega,megaLabel(r.mega),[[r.pct/mx*100,'b2'],[r.pct_sola/mx*100]],'<b>'+pct(r.pct)+'</b> <span class="muted">('+Math.round(r.sola/r.equipos*100)+'% sola)</span>'+(r.campeon?' · '+r.campeon+(r.campeon>1?' tít.':' tít.'):''),{title:r.mega+': '+r.equipos+' equipos ('+r.sola+' como única mega, '+r.con_otra+' junto a otra), '+r.top8+' en Top 8'+(r.campeon?', '+r.campeon+(r.campeon>1?' títulos':' título'):'')})));
  const ec=document.getElementById('r-megaconv');ec.textContent='';const cv=C.megas.filter(r=>r.equipos>=10).sort((a,b)=>b.conv_top8-a.conv_top8);const mc=Math.max(0.5,...cv.map(r=>r.conv_top8));
  cv.forEach(r=>{const d=rowEl(r.mega,megaLabel(r.mega),[[r.conv_top8/mc*100,r.conv_top8>=0.25?'':'neg']],'<b>'+pct0(r.conv_top8)+'</b> · '+r.top8+'/'+r.equipos);const m=document.createElement('b');m.className='mark';m.style.left=(0.25/mc*100)+'%';d.querySelector('.trk').appendChild(m);ec.appendChild(d);});
  table('t-megas',C.megas,[['mega',{html:(td,r)=>td.appendChild(pk(r.mega,megaLabel(r.mega)))}],['equipos',{n:1}],['pct',{n:1,f:pct}],['sola',{n:1}],['con_otra',{n:1}],['companera'],['top8',{n:1}],['conv_top8',{n:1,f:pct0}],['campeon',{n:1}],['ganados']]);
  table('t-pares',C.pares.filter(r=>!fp.value||r.tipo===fp.value),[['pareja',{html:(td,r)=>{const s=document.createElement('span');s.className='pk';r.ms.forEach(m=>s.appendChild(img(m)));s.appendChild(document.createTextNode(r.ms.map(megaLabel).join(' + ')||'(sin mega)'));td.appendChild(s);}}],['equipos',{n:1}],['top8',{n:1}],['campeon',{n:1}],['ganados']]);};
['t-megas','t-pares'].forEach(id=>sortable(id,draws.megas));

/* Rendimiento */
function scatter(el,rows){el.textContent='';const W=Math.max(320,el.clientWidth||900),H=Math.min(460,Math.max(320,W*0.5)),M={t:16,r:18,b:40,l:46};
  const mxU=Math.max(...rows.map(r=>r.uso_campo))*1.15,mnU=Math.max(0.004,Math.min(...rows.map(r=>r.uso_campo))*0.8),ys0=[0.44,0.57];const xs=v=>M.l+(W-M.l-M.r)*Math.log(Math.max(v,mnU)/mnU)/Math.log(mxU/mnU),ys=v=>M.t+(H-M.t-M.b)*(1-(Math.max(ys0[0],Math.min(ys0[1],v))-ys0[0])/(ys0[1]-ys0[0]));
  const s=svgEl(W,H);
  add(s,'rect',{x:M.l,y:M.t,width:W-M.l-M.r,height:ys(0.5)-M.t,fill:'var(--up)','fill-opacity':.06});add(s,'rect',{x:M.l,y:ys(0.5),width:W-M.l-M.r,height:H-M.b-ys(0.5),fill:'var(--down)','fill-opacity':.06});
  [0.44,0.46,0.48,0.5,0.52,0.54,0.56].forEach(v=>{add(s,'line',{x1:M.l,x2:W-M.r,y1:ys(v),y2:ys(v),stroke:v===0.5?'var(--muted)':'var(--line)','stroke-dasharray':v===0.5?'4 4':''});add(s,'text',{x:M.l-6,y:ys(v)+4,'text-anchor':'end'}).textContent=Math.round(v*100)+'%';});
  [0.005,0.01,0.02,0.05,0.1,0.2,0.3,0.5].filter(v=>v>=mnU&&v<=mxU).forEach(v=>{add(s,'line',{x1:xs(v),x2:xs(v),y1:M.t,y2:H-M.b,stroke:'var(--line)'});add(s,'text',{x:xs(v),y:H-M.b+16,'text-anchor':'middle'}).textContent=(v<0.01?(v*100).toFixed(1):Math.round(v*100))+'%';});
  add(s,'text',{x:(M.l+W-M.r)/2,y:H-6,'text-anchor':'middle'}).textContent='uso en el campo completo (escala logarítmica) →';
  const tl=add(s,'text',{x:W-M.r-4,y:M.t+14,'text-anchor':'end'});tl.textContent='gana más de lo que pierde';tl.style.fill='var(--up)';
  const bl=add(s,'text',{x:W-M.r-4,y:H-M.b-6,'text-anchor':'end'});bl.textContent='pierde más de lo que gana';bl.style.fill='var(--down)';
  const R=Math.max(22,Math.min(34,W/30));
  rows.slice().sort((a,b)=>a.partidas-b.partidas).forEach(r=>{const x=xs(r.uso_campo),y=ys(r.winrate);const im=add(s,'image',{href:sprite(r.pokemon),x:x-R/2,y:y-R/2,width:R,height:R});
    const hit=add(s,'circle',{cx:x,cy:y,r:R/2,fill:'transparent'});const txt=disp(r.pokemon)+': '+pct(r.winrate)+' en '+r.partidas.toLocaleString('es')+' partidas · uso '+pct(r.uso_campo);
    hit.addEventListener('mousemove',e=>showTip(e,txt));hit.addEventListener('mouseleave',hideTip);hit.addEventListener('click',e=>showTip(e,txt));});
  el.appendChild(s);}
draws.rendimiento=()=>{const N=WR.reduce((a,r)=>{a[r.event]=+r.teams;return a;},{});const teams=Object.values(N).reduce((a,b)=>a+b,0);
  document.getElementById('wr-note').textContent='Uso (horizontal, escala logarítmica) frente a win rate en todas las rondas de '+WR_EV.length+' torneos. Solo Pokémon con 200+ partidas.';
  scatter(document.getElementById('ch-scatter'),C.conv);
  const el=document.getElementById('r-wr');el.textContent='';
  C.wr.forEach(r=>{const d=r.winrate-0.5;el.appendChild(rowEl(r.pokemon,r.pokemon,[[Math.min(50,Math.abs(d)/0.1*50),d>=0?'pos':'neg']],'<b>'+pct(r.winrate)+'</b> · '+r.wins+'-'+r.losses,{dv:1,title:disp(r.pokemon)+': '+r.wins+' victorias, '+r.losses+' derrotas'}));});
  const lect=r=>r.ratio_top8>=1.15?'Llega más lejos':r.ratio_top8<=0.85?'Se queda antes':'Según lo esperado';
  table('t-conv',C.conv.map(r=>({...r,lectura:lect(r)})),[['pokemon',{pk:1}],['pct_top32',{n:1,f:pct}],['pct_top8',{n:1,f:pct}],['lectura',{html:(td,r)=>{td.innerHTML='<span class="chip '+(r.lectura==='Llega más lejos'?'up':r.lectura==='Se queda antes'?'dn':'')+'">'+r.lectura+'</span>';}}],['winrate',{n:1,html:(td,r)=>{td.textContent=pct(r.winrate);td.className='n '+(r.winrate>=0.52?'pos':r.winrate<=0.48?'neg':'');}}],['partidas',{n:1,f:v=>v.toLocaleString('es')}]]);};
sortable('t-conv',draws.rendimiento);

/* Sets */
const setSel=document.getElementById('f-set'),techSig=document.getElementById('f-tech-sig');[setSel,techSig].forEach(s=>s.addEventListener('change',()=>{draws.sets();setDeep(setSel.value);}));
const setFormName=p=>{const r=S.find(x=>x.pokemon===p);return FORM[p]||(r&&r.forma)||p;};
draws.sets=()=>{const opts=Object.keys(C.setd.n).sort((a,b)=>C.setd.n[b]-C.setd.n[a]);fillSel(setSel,opts,v=>disp(v)+' ('+C.setd.n[v]+')');const p=setSel.value;
  document.getElementById('set-img').src=sprite(setFormName(p));
  document.getElementById('set-n').textContent=C.setd.n[p]+' equipos · '+(C.setd.n8[p]||0)+' en Top 8';
  const SP=S.filter(r=>r.pokemon===p),fcount={};SP.forEach(r=>{const f=formOf(r);fcount[f]=(fcount[f]||0)+1;});
  const forms=Object.entries(fcount).filter(([f,c])=>c>=3).sort((a,b)=>b[1]-a[1]).map(e=>e[0]);
  const fb=document.getElementById('pk-forms');fb.textContent='';if(forms.length<2||!forms.includes(PKF[p]))PKF[p]='';
  if(forms.length>1){const l=document.createElement('span');l.className='lbl';l.textContent='Ver sets de';fb.appendChild(l);
    [''].concat(forms).forEach(f=>{const b=document.createElement('button');b.type='button';b.className='fchip'+(PKF[p]===f?' on':'');if(f)b.appendChild(img(f,f.includes('-Mega')?'mega':''));b.append(f?megaLabel(f)+' ':'Todas las formas ');if(f){const k=document.createElement('b');k.textContent=fcount[f];b.appendChild(k);}
      b.addEventListener('click',()=>{PKF[p]=f;draws.sets();});fb.appendChild(b);});}
  const FA=PKFAM[p]||'';const selF=PKF[p]?SP.filter(r=>formOf(r)===PKF[p]):SP;const sel=FA?selF.filter(r=>AQM[r.team_id]===FA):selF;window.__sel=sel;const rows=setRowsFor(sel),mov=rows.filter(r=>r.cat==='Movimiento');
  const coreOf=rs=>{const m=rs.filter(r=>r.cat==='Movimiento');return '<b title="En el 80%+ de sus sets">Fijos:</b> '+esc(m.filter(r=>r.pct>=0.8).map(r=>r.opcion).join(', ')||'ninguno')+'. <b>Flexibles:</b> '+esc(m.filter(r=>r.pct<0.8&&r.pct>=0.15).map(r=>r.opcion+' '+pct0(r.pct)).join(', ')||'—')+'.';};
  document.getElementById('set-core').innerHTML=(forms.length>1&&!PKF[p])?forms.map(f=>'<span class="fline"><b>'+esc(megaLabel(f))+'</b> ('+fcount[f]+' sets) · '+coreOf(setRowsFor(SP.filter(r=>formOf(r)===f)))+'</span>').join(''):(PKF[p]?'<b>'+esc(megaLabel(PKF[p]))+'</b> · ':'')+coreOf(rows);
  const has=(r,c,o)=>c==='Movimiento'?[r.move1,r.move2,r.move3,r.move4].includes(o):c==='Objeto'?r.item===o:c==='Habilidad'?r.ability===o:r.nature===o;const SE=sel.filter(r=>r.date<='2026-10-05'),SL=sel.filter(r=>r.date>='2026-10-12');
  const trend=r=>{if(SE.length<8||SL.length<8)return '';const a=SE.filter(x=>has(x,r.cat,r.opcion)).length/SE.length,b=SL.filter(x=>has(x,r.cat,r.opcion)).length/SL.length;if(Math.abs(b-a)<0.12)return '';return ' <span class="trend '+(b>a?'up':'down')+'" title="septiembre (hasta el 5 oct) '+pct0(a)+' → desde el 12 oct '+pct0(b)+'">sep '+pct0(a)+' → '+pct0(b)+'</span>';};
  const bars=(id,rs,cat)=>{const el=document.getElementById(id);el.textContent='';let last='';rs.forEach(r=>{if(cat&&r.cat!==last){last=r.cat;const h=document.createElement('div');h.className='sub';h.textContent=r.cat;el.appendChild(h);}
    el.appendChild(barRow(r.opcion,[[r.pct*100],[r.pct_top8==null?null:r.pct_top8*100,'m8 '+t8dir(r.pct,r.pct_top8)]],t8val(r.pct,r.pct_top8,pct0)+trend(r),{title:r.opcion+': '+r.veces+' veces',item:r.cat==='Objeto'}));});};
  bars('r-set-mov',mov.filter(r=>r.veces>=2||mov.length<12).slice(0,16));
  const oc={Objeto:0,Habilidad:1,Naturaleza:2};bars('r-set-otros',rows.filter(r=>r.cat!=='Movimiento'&&(r.veces>=2||r.pct>=0.1)).sort((a,b)=>oc[a.cat]-oc[b.cat]||b.veces-a.veces),true);
  const te=document.getElementById('r-tech');te.textContent='';const filt=!!(PKF[p]||FA),s8=sel.filter(r=>+r.place<=8).length,okF=sel.length>=15&&s8>=5&&sel.length-s8>=5;
  const base=filt&&okF?techsOf({[p]:sel}):C.techs.filter(r=>r.pokemon===p);const ts=base.filter(r=>!techSig.value||r.senal!=='Débil');
  if(filt)te.insertAdjacentHTML('beforeend','<p class="note">'+(okF?'Solo '+esc([PKF[p]?megaLabel(PKF[p]):'',FA?arqName(FA):''].filter(Boolean).join(' · '))+' · '+sel.length+' sets, '+s8+' en Top 8':'Pocos sets con este filtro ('+s8+' en Top 8): se muestran todas las formas')+'</p>');
  if(!ts.length){te.insertAdjacentHTML('beforeend','<p class="note">'+((filt&&okF?sel.length:C.setd.n[p])<15?'Muestra pequeña: necesita 15+ equipos y 5+ en Top 8.':'Ninguna diferencia fiable entre su Top 8 y el resto.')+'</p>');}
  ts.forEach(r=>{te.appendChild(barRow(r.opcion,[[Math.min(50,Math.abs(r.dif)/0.5*50),r.dif>0?'pos':'neg']],'<b>'+pct0(r.pct_top8)+'</b> vs '+pct0(r.pct_resto)+' <span class="chip'+(r.senal==='Fuerte'?' fuerte':'')+'">'+(r.senal==='Fuerte'?'fiable':r.senal==='Moderada'?'probable':'dudosa')+'</span>',{dv:1,title:r.cat+': '+r.opcion+' · Top 8 '+pct(r.pct_top8)+' vs resto '+pct(r.pct_resto)}));});
  table('t-set-comb',combRows(sel),[['item'],['nature'],['moves'],['veces',{n:1}],['top8',{n:1}],['ejemplo']],12);
  
  pkExtra(p);const ffF=PKF[p]||(()=>{const c={};SP.forEach(r=>{const f=formOf(r);c[f]=(c[f]||0)+1;});return Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0];})();drawRoles(ffF);drawFF(ffF);};
sortable('t-set-comb',draws.sets);
const PKF={};
function setRowsFor(sets){const n=sets.length,n8=sets.filter(r=>+r.place<=8).length,c={};sets.forEach(r=>{const t8=+r.place<=8;const add=(cat,v)=>{if(!v)return;const k=cat+'|'+v;c[k]=c[k]||{cat,opcion:v,veces:0,v8:0};c[k].veces++;if(t8)c[k].v8++;};
  [r.move1,r.move2,r.move3,r.move4].forEach(m=>add('Movimiento',m));add('Objeto',r.item);add('Habilidad',r.ability);add('Naturaleza',r.nature);});
  return Object.values(c).map(o=>({...o,pct:o.veces/n,pct_top8:n8?o.v8/n8:null})).sort((a,b)=>b.veces-a.veces);}
function pkExtra(p){const b=baseOf(p);
  const u=C.uso.find(r=>r.pokemon===b),w=C.wr.find(r=>r.pokemon===b)||(()=>{let wi=0,lo=0;WR.forEach(r=>{if(r.pokemon===b){wi+= +r.wins;lo+= +r.losses;}});return wi+lo?{winrate:wi/(wi+lo),partidas:wi+lo}:null;})();
  const tit=E.filter(r=>+r.place===1&&r.mons.split(' / ').some(m=>baseOf(m)===b)).length;
  const fc={};E.forEach(r=>r.mons.split(' / ').forEach(m=>{if(baseOf(m)===b)fc[m]=(fc[m]||0)+1;}));const ft=Object.values(fc).reduce((a,c)=>a+c,0);
  const st=document.getElementById('pk-stats');st.textContent='';
  const kp=(lab,val,sub,cls)=>{const d=document.createElement('div');d.className='kp';d.innerHTML='<span>'+lab+'</span><b class="'+(cls||'')+'">'+val+'</b>'+(sub?'<small>'+sub+'</small>':'');st.appendChild(d);};
  if(u){kp('Uso en el Top 32',pct0(u.pct),u.equipos+' equipos');const dd=t8dir(u.pct,u.pct_top8);kp('En el Top 8',pct0(u.pct_top8),dd==='up'?'▲ más que su uso':dd==='down'?'▼ menos que su uso':'≈ igual que su uso',dd==='up'?'pos':dd==='down'?'neg':'');}
  if(w)kp('Win rate (todas las rondas)',pct(w.winrate),w.partidas.toLocaleString('es')+' partidas',w.winrate>=0.52?'pos':w.winrate<=0.48?'neg':'');
  kp('Títulos',tit,tit===1?'torneo ganado':'torneos ganados');
  const fs=Object.entries(fc).sort((a,b)=>b[1]-a[1]);
  if(fs.length>1){const d=document.createElement('div');d.className='kp forms';d.innerHTML='<span>Formas</span>';const ch=document.createElement('div');fs.forEach(([f,c])=>{const x=document.createElement('span');x.appendChild(img(f,f.includes('-Mega')?'mega':''));x.append(megaLabel(f)+' '+pct0(c/ft));ch.appendChild(x);});d.appendChild(ch);st.appendChild(d);}
  const fam={};let nt=0;E.forEach(r=>{if(r.mons.split(' / ').some(m=>baseOf(m)===b)){nt++;const a=AQA[r.team_id]||'Otros';fam[a]=(fam[a]||0)+1;}});
  const fe=document.getElementById('pk-fam');fe.textContent='';const top=Object.entries(fam).filter(([a])=>!a.startsWith('Otros')).sort((x,y)=>y[1]-x[1]).slice(0,5);
  if(top.length){const l=document.createElement('span');l.className='lbl';l.textContent='Filtrar por familia';fe.appendChild(l);
    top.forEach(([a,c])=>{const x=document.createElement('button');x.type='button';x.className='fchip'+(PKFAM[p]===a?' on':'');x.appendChild(img(FORM_A(a)));x.append(arqName(a)+' ');const k=document.createElement('b');k.textContent=pct0(c/nt);x.appendChild(k);x.title=PKFAM[p]===a?'Quitar el filtro':'Ver solo los sets de '+arqName(a);
      x.addEventListener('click',()=>{PKFAM[p]=PKFAM[p]===a?'':a;draws.sets();});fe.appendChild(x);});
    if(PKFAM[p]){const n2=document.createElement('p');n2.className='famnote';n2.innerHTML='Solo <b>'+esc(arqName(PKFAM[p]))+'</b> · ';const b2=document.createElement('button');b2.type='button';b2.textContent='ficha de la familia →';b2.addEventListener('click',()=>goFam(PKFAM[p]));n2.appendChild(b2);fe.appendChild(n2);}}
  drawComp2(window.__sel||S.filter(r=>r.pokemon===p),b);if(PKF[p])spSel.dataset.keep=PKF[p];drawSpreads(p);}
function pkKey(n){if(!n)return null;const b=baseOf(n);return Object.keys(C.setd.n).find(k=>baseOf(k)===b)||null;}
function goPk(k){if(!k)return;location.hash='sets/'+encodeURIComponent(k);setTimeout(()=>window.scrollTo({top:document.getElementById('p-sets').offsetTop-90,behavior:'smooth'}),60);}
document.addEventListener('click',e=>{const im=e.target.closest('.pg img');if(!im||im.classList.contains('it')||!im.alt)return;if(im.closest('a,button,select,summary,label,#p-sets .focus,.dside,#mx,#r-mx,#mx-team'))return;const k=pkKey(im.alt);if(k)goPk(k);});
function goFam(a){location.hash='arquetipos/'+encodeURIComponent(a);setTimeout(()=>{const c=document.getElementById('anat-card');if(c){c.classList.remove('collapsed');c.scrollIntoView({behavior:'smooth',block:'start'});}},120);}


/* ---------- Ficha de Pokémon: helpers nuevos ---------- */
const PKFAM={};
function combRows(sel){const c={};sel.forEach(r=>{const mv=[r.move1,r.move2,r.move3,r.move4].filter(Boolean).sort();const k=r.item+'|'+r.nature+'|'+mv.join(', ');const o=c[k]=c[k]||{item:r.item,nature:r.nature,moves:mv.join(', '),veces:0,top8:0,br:null,ejemplo:''};o.veces++;if(+r.place<=8)o.top8++;if(!o.br||cmpRes(r,o.br)<0){o.br=r;o.ejemplo=r.place+'.º '+r.event+' ('+r.player+')';}});return Object.values(c).sort((a,b)=>b.veces-a.veces||b.top8-a.top8);}
function drawComp2(sel,b){const el=document.getElementById('r-comp');el.textContent='';const ids=new Set(sel.map(r=>r.team_id));const ts=E.filter(r=>ids.has(r.team_id));const n=ts.length,n8=ts.filter(r=>+r.place<=8).length;
  document.getElementById('comp-n').textContent=n+' equipos · marca = Top 8';
  const c={};ts.forEach(r=>{const t8=+r.place<=8;new Set(r.mons.split(' / ').map(baseOf)).forEach(x=>{if(x===baseOf(b))return;const o=c[x]=c[x]||[0,0];o[0]++;if(t8)o[1]++;});});
  Object.entries(c).sort((a,b2)=>b2[1][0]-a[1][0]).slice(0,20).forEach(([x,[k,k8]])=>{const a=k/n,t=n8?k8/n8:null;el.appendChild(rowEl(x,x,[[a*100],[t==null?null:t*100,'m8 '+t8dir(a,t)]],t8val(a,t,pct0),{title:k+' equipos juntos, '+k8+' en Top 8'}));});}
function spChips(sp){const L=['HP','Atk','Def','SpA','SpD','Spe'];const v=String(sp).split('/').map(Number);const d=document.createElement('span');d.className='spf';v.forEach((x,i)=>{if(x>0){const s2=document.createElement('span');s2.innerHTML=L[i]+' <b>'+x+'</b>';d.appendChild(s2);}});if(!d.childElementCount)d.textContent='—';return d;}
const ALLSPE=SPW.map(r=>+r.spe_f).filter(x=>x>0).sort((a,b)=>a-b);
function statChips(st){const d=document.createElement('div');d.className='stc';if(!st||st==='—'){d.textContent='—';return d;}const v=st.split('/').map(x=>+x.trim());const sp=v[5];let lo=0;while(lo<ALLSPE.length&&ALLSPE[lo]<sp)lo++;
  d.innerHTML='<span class="mono">'+v.slice(0,5).join(' / ')+'</span><span><b>Vel. '+sp+'</b> <small title="Comparado con la velocidad final de todos los spreads publicados del formato (sin Tailwind ni Trick Room)">más rápido que el '+Math.round(100*lo/ALLSPE.length)+'%</small></span>';d.title='HP / Atk / Def / SpA / SpD · Velocidad';return d;}
function sdName(f){let b=String(f||'').split('-Mega')[0];if(b==='Floette')b='Floette-Eternal';return disp(b);}
function sdSet(r){const L=['HP','Atk','Def','SpA','SpD','Spe'];const K=['hp','atk','def_','spa','spd','spe'];const ev=K.map((k,i)=>[Math.min(252,(+r[k]||0)*8),L[i]]).filter(x=>x[0]>0).map(x=>x[0]+' '+x[1]).join(' / ');
  return sdName(r.forma)+(r.item?' @ '+r.item:'')+'\n'+(r.ability?'Ability: '+r.ability+'\n':'')+'Level: 50\n'+(ev?'EVs: '+ev+'\n':'')+(r.nature?r.nature+' Nature\n':'')+[r.move1,r.move2,r.move3,r.move4].filter(Boolean).map(m=>'- '+m).join('\n')+'\n';}
function copyText(t,btn){const done=()=>{if(btn){const o=btn.textContent;btn.textContent='Copiado ✓';setTimeout(()=>btn.textContent=o,1500);}};
  const fb=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){}ta.remove();};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,fb);else fb();}catch(e){fb();}}
window.copyText=copyText;window.sdName=sdName;
const zdiff=(w1,g1,w2,g2)=>{const p1=w1/g1,p2=w2/g2,p=(w1+w2)/(g1+g2);const se=Math.sqrt(p*(1-p)*(1/g1+1/g2))*Math.sqrt(1.5);return se?(p1-p2)/se:0;};
function drawRoles(f){const card=document.getElementById('role-card'),box=document.getElementById('r-roles');box.textContent='';const o=(D.ff||{})[f];const nEl=document.getElementById('role-n');
  if(!o||!o.roles||!o.roles.groups.length){card.hidden=true;return;}card.hidden=false;const avg=o.W/(o.W+o.L);
  nEl.textContent=megaLabel(f)+' · '+((D.matchups.mn||{}).torneos||'')+' torneos · '+o.n.toLocaleString('es')+' equipos · media '+pct(avg);nEl.title='Variantes según '+o.roles.dims.map(d=>d.t==='N'?'la naturaleza':'si lleva '+d.v).join(' y ')+'. Win rate de todas las rondas.';
  o.roles.groups.forEach(g=>{const lab=g.vals.map((v,i)=>{const d=o.roles.dims[i];return d.t==='N'?v:(v==='1'?'con ':'sin ')+d.v;}).join(' · ');const G=g.W+g.L,wr=G?g.W/G:0,z=zdiff(g.W,G,o.W-g.W,(o.W+o.L)-G);
    const c=document.createElement('div');c.className='role';c.innerHTML='<h4>'+esc(lab)+'</h4><div class="bar"><i style="width:'+(100*g.n/o.n).toFixed(0)+'%"></i></div><div class="rs"><span title="de sus equipos"><b>'+pct0(g.n/o.n)+'</b> uso</span><span class="'+(Math.abs(z)<1.96?'lowss':wr>avg?'pos':'neg')+'" title="'+G.toLocaleString('es')+' partidas · '+(Math.abs(z)>=1.96?'diferencia clara frente al resto de la forma':'la diferencia con el resto de la forma puede ser azar')+'">gana <b>'+pct(wr)+'</b></span></div>';
    const lp=document.createElement('small');lp.textContent='Compañeros';c.appendChild(lp);const pt=document.createElement('div');pt.className='pt';g.part.forEach(([x,pc])=>{const sp=document.createElement('span');sp.appendChild(img(x));sp.appendChild(document.createTextNode(pc+'%'));sp.title=disp(x)+' en el '+pc+'% de estos equipos';pt.appendChild(sp);});c.appendChild(pt);
    if(g.fam.length){const fm=document.createElement('div');fm.className='pt';g.fam.forEach(([a,pc])=>{const sp=document.createElement('span');sp.appendChild(img(FORM_A(a)));sp.appendChild(document.createTextNode(pc+'%'));sp.title=arqName(a)+': '+pc+'% de estos equipos';fm.appendChild(sp);});const lb=document.createElement('small');lb.textContent='Familias';c.appendChild(lb);c.appendChild(fm);}box.appendChild(c);});}
function drawFF(f){const card=document.getElementById('ff-card'),box=document.getElementById('r-ff');box.textContent='';const o=(D.ff||{})[f];
  if(!o){card.hidden=true;return;}card.hidden=false;const G=o.W+o.L;
  document.getElementById('ff-n').textContent=megaLabel(f)+' · '+((D.matchups.mn||{}).torneos||'')+' torneos · '+G.toLocaleString('es')+' partidas · media '+pct(o.W/G);
  const CAT={m:'Movimientos',i:'Objeto',n:'Naturaleza',a:'Habilidad'};
  ['m','i','n','a'].forEach(c=>{const rs=o.opts.filter(x=>x[0]===c&&x[2]/o.n>=0.05&&x[2]/o.n<=0.95).map(([c2,v,n,w,l])=>{const g=w+l,g2=G-g,w2=o.W-w;return {v,n,w,l,wr:w/g,wr2:g2?w2/g2:null,d:g2?w/g-w2/g2:0,z:g2?zdiff(w,g,w2,g2):0};}).filter(r=>r.wr2!=null).sort((a,b)=>b.d-a.d);
    if(!rs.length)return;const h=document.createElement('div');h.className='sub ffcat';h.textContent=CAT[c];box.appendChild(h);
    rs.forEach(r=>{const d=document.createElement('div');d.className='ffrow';const lv=Math.abs(r.z)>=2.58?'clara':Math.abs(r.z)>=1.96?'probable':'';if(!lv)d.classList.add('lowss');
      const nm=document.createElement('span');nm.className='nm';nm.textContent=r.v;d.appendChild(nm);
      const t=document.createElement('span');t.className='trk dv';const i=document.createElement('i');i.className=r.d>=0?'pos':'neg';i.style.width=Math.min(50,Math.abs(r.d)/0.1*50)+'%';t.appendChild(i);d.appendChild(t);
      const v=document.createElement('span');v.className='val';v.innerHTML='<b class="'+(r.d>=0?'pos':'neg')+'">'+(r.d>=0?'+':'')+(r.d*100).toFixed(1)+'</b> · '+pct0(r.wr)+' vs '+pct0(r.wr2)+(lv==='clara'?' ✓':'');d.appendChild(v);
      d.title=r.v+' (la lleva el '+pct0(r.n/o.n)+'): '+r.w+'-'+r.l+' con la opción ('+pct(r.wr)+') frente a '+(o.W-r.w)+'-'+(o.L-r.l)+' sin ella ('+pct(r.wr2)+')'+(lv==='clara'?' · diferencia clara':lv==='probable'?' · diferencia probable':' · puede ser azar');box.appendChild(d);});});}

/* Compañeros */
const N8=(()=>{const c={};E.forEach(r=>{if(+r.place<=8)new Set(r.mons.split(' / ').map(baseOf)).forEach(b=>c[b]=(c[b]||0)+1);});return c;})();
function drawComp(p){const el=document.getElementById('r-comp');el.textContent='';C.comp.rows.filter(r=>r.pokemon===p).slice(0,20).forEach(r=>el.appendChild(rowEl(r.companero,r.companero,[[r.pct*100],[N8[p]?r.top8/N8[p]*100:null,'m8 '+t8dir(r.pct,N8[p]?r.top8/N8[p]:null)]],t8val(r.pct,N8[p]?r.top8/N8[p]:null,pct0),{title:r.juntos+' equipos juntos, '+r.top8+' en Top 8'})));}

/* Resumen */
draws.resumen=()=>{const k=document.getElementById('sum-kpi');if(k.dataset.ok)return;k.dataset.ok=1;
  const tile=(lab,big,sub,ic,go,cls)=>{const d=document.createElement(go?'button':'div');if(go){d.type='button';d.addEventListener('click',go);}d.className='stile'+(cls?' '+cls:'');
    if(ic){const im=img(ic,ic.includes('-Mega')?'mega':'');d.appendChild(im);}const t=document.createElement('div');t.innerHTML='<span>'+lab+'</span><b>'+big+'</b>'+(sub?'<small>'+sub+'</small>':'');d.appendChild(t);k.appendChild(d);};
  if(ra.length){const f1=ra[0];tile('Familia mejor posicionada',arqName(f1.arquetipo),f1.titulos+(f1.titulos===1?' título':' títulos')+' · '+f1.top8+' Top 8',FORM_A(f1.arquetipo),()=>goFam(f1.arquetipo));
  const tr=ra.slice(0,12).map(r=>{const v=ARQW(r.arquetipo),n=v.length;const rec=(v[n-1]+v[n-2])/2,old=v.slice(0,n-2).reduce((a,x)=>a+x,0)/Math.max(1,n-2);return {a:r.arquetipo,d:rec-old,rec};}).sort((a,b)=>b.d-a.d);
  const up=tr[0],dn=tr[tr.length-1];
  tile('Familia que más sube',arqName(up.a),'▲ '+Math.round(up.d*100)+' pts · ahora '+pct0(up.rec)+' del Top 32',FORM_A(up.a),()=>goFam(up.a),'up');
  tile('Familia que más baja',arqName(dn.a),'▼ '+Math.round(-dn.d*100)+' pts · ahora '+pct0(dn.rec)+' del Top 32',FORM_A(dn.a),()=>goFam(dn.a),'down');}
  const mr=C.tend.filter(o=>o.tipo==='mega').sort((a,b)=>b.reciente-a.reciente)[0];
  if(mr)tile('Mega del momento',megaLabel(mr.nombre),pct0(mr.reciente)+' de los equipos (últimos 2 fines de semana)',mr.nombre,()=>goPk(pkKey(mr.nombre)));
  const last=C.torneo.rows.filter(r=>r.campeon).sort((a,b)=>a.fecha<b.fecha?1:a.fecha>b.fecha?-1:b.att-a.att)[0];
  if(last){const c=last.campeon;const d=document.createElement('a');d.className='stile champ';d.href=c.paste;d.target='_blank';d.rel='noopener';
    d.innerHTML='<div><span>Último campeón · '+esc(last.torneo)+' ('+fmtDate(last.fecha)+')</span><b>'+esc(c.player)+'</b><small>'+esc(arqName(AQA[c.team_id]||''))+' · '+(/pokedata/.test(c.paste)?'ver lista ↗':'ver paste ↗')+'</small></div>';d.appendChild(teamEl(c.mons));k.appendChild(d);}
  const nb=document.getElementById('sum-news');AR.forEach(e=>{e.res=e.res||(e.test?testAB(e.test,e.d):null);});
  const recOf=e=>{if(!e.s||!e.s.length)return 0;const v=arSeries(e.s[0],e);const win=f=>{const xs=v.filter((x,i)=>x!=null&&f(WEEKS[i]));return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;};
    const A=win(w=>w<'2026-10-01'),B=win(w=>w>='2026-10-01'&&w<'2026-10-12'),Cc=win(w=>w>='2026-10-12');if(Cc==null||(A==null&&B==null))return 0;
    const a=A==null?B:A,b=B==null?a:B;const d1=Math.abs(b-a),d2=Math.abs(Cc-b);return d1+d2>0.005?d2/(d1+d2):0;};
  const ranked=AR.map((e,i)=>({e,i})).filter(o=>o.e.res&&o.e.res.lvl!=='debil'&&o.e.home!==false).map(o=>{const r=o.e.res,size=Math.abs(r.kb/(r.nb||1)-r.ka/(r.na||1)),rec=recOf(o.e);
    return {...o,size,rec,score:0.4*Math.min(1,size/0.3)+0.4*rec+(r.lvl==='solida'?0.2:0.1)};}).sort((a,b)=>(a.e.d<b.e.d?1:a.e.d>b.e.d?-1:0)||((b.e.res.lvl==='solida')-(a.e.res.lvl==='solida'))||((b.e.pri||0)-(a.e.pri||0))||b.score-a.score);window.__newsRank=ranked.map(o=>[o.e.sh,o.e.res.lvl,+o.size.toFixed(2),+o.rec.toFixed(2),+o.score.toFixed(2)]);
  {const L0=ranked[0];const ld=document.getElementById('sum-lead');ld.textContent='';if(L0){const e=L0.e,i=L0.i,L=LVL[e.res.lvl];const b=document.createElement('button');b.type='button';b.className='lead-b';
    const ic=e.s&&e.s[0]?iconOf(e.s[0]):null;if(ic){const im=img(ic);im.className='lead-i';b.appendChild(im);}
    const t=document.createElement('div');t.innerHTML='<small>La noticia de la semana · '+esc(e.dt)+' <span class="pill '+L[0]+'">'+L[1]+'</span></small><strong></strong><span class="lead-go">Ver el detalle</span>';t.querySelector('strong').textContent=e.t;b.appendChild(t);
    b.addEventListener('click',()=>{nav('tendencias');setTimeout(()=>{if(window.arGo)window.arGo(i);},150);});ld.appendChild(b);}}
  ranked.slice(1,5).forEach(({e,i})=>{const b=document.createElement('button');b.type='button';b.className='snew';
    const ic=e.s&&e.s[0]?iconOf(e.s[0]):null;if(ic)b.appendChild(img(ic));const t=document.createElement('div');const L=LVL[e.res.lvl];t.innerHTML='<small>'+esc(e.dt)+' · <span class="pill '+L[0]+'">'+L[1]+'</span></small><b></b>';t.querySelector('b').textContent=e.t;b.appendChild(t);
    b.addEventListener('click',()=>{nav('tendencias');setTimeout(()=>{if(window.arGo)window.arGo(i);},150);});nb.appendChild(b);});
  const more=document.createElement('button');more.type='button';more.className='more';more.textContent='Ver todas las noticias';more.addEventListener('click',()=>nav('tendencias'));nb.appendChild(more);nb.closest('.card').classList.toggle('vacia',!AR.length);
  const lst=(id,rows)=>{const el=document.getElementById(id);rows.forEach(o=>{const r=rowEl(o.nombre,o.nombre,[[Math.min(100,o.reciente/0.5*100)]],'<b class="'+(o.cambio>0?'pos':'neg')+'">'+(o.cambio>0?'▲ +':'▼ ')+Math.round(o.cambio*100)+'</b> · '+pct0(o.septiembre)+' → '+pct0(o.reciente),{title:disp(o.nombre)+': septiembre '+pct(o.septiembre)+' → últimos 2 fines de semana '+pct(o.reciente)});el.appendChild(r);});};
  const P=C.tend.filter(o=>o.tipo==='pokemon');lst('sum-up',P.slice().sort((a,b)=>b.cambio-a.cambio).slice(0,5));lst('sum-down',P.slice().sort((a,b)=>a.cambio-b.cambio).slice(0,5));};

/* Herramientas */
draws.herramientas=()=>{const el=document.getElementById('r-tools');el.textContent='';const mx=Math.max(...C.tools.map(r=>Math.max(r.pct_sep,r.pct_oct)))*1.05;let last='';
  C.tools.forEach(r=>{if(r.grupo!==last){last=r.grupo;const h=document.createElement('div');h.className='sub';h.textContent=r.grupo;el.appendChild(h);}
    const d=document.createElement('div');d.className='db';d.title=r.como;
    const a=Math.min(r.pct_sep,r.pct_oct)/mx*100,b=Math.max(r.pct_sep,r.pct_oct)/mx*100;
    d.innerHTML='<span class="nm">'+esc(r.herramienta)+'</span><span class="dtrk"><i class="seg '+(r.cambio>=0.02?'up':r.cambio<=-0.02?'dn':'fl')+'" style="left:'+a+'%;width:'+(b-a)+'%"></i><i class="dot s" style="left:'+(r.pct_sep/mx*100)+'%"></i><i class="dot o" style="left:'+(r.pct_oct/mx*100)+'%"></i></span><span class="val">'+pct0(r.pct_sep)+' → <b>'+pct0(r.pct_oct)+'</b> <span class="'+(r.cambio>0.02?'pos':r.cambio<-0.02?'neg':'muted')+'">'+(r.cambio>0?'+':'')+Math.round(r.cambio*100)+'</span></span>';
    el.appendChild(d);});
  table('t-tools',C.tools,[['grupo'],['herramienta'],['como'],['pct',{n:1,f:pct}],['pct_top8',{n:1,f:pct}],['pct_sep',{n:1,f:pct}],['pct_oct',{n:1,f:pct}],['cambio',{n:1,html:(td,r)=>{td.textContent=spp(r.cambio);td.className='n '+(r.cambio>0.02?'pos':r.cambio<-0.02?'neg':'');}}]]);};
sortable('t-tools',draws.herramientas);

/* Stat points */
const spSel=document.getElementById('f-sp');spSel.addEventListener('change',()=>{spSel.dataset.keep=spSel.value;draws.sets();});
function velbars(el,dist){el.textContent='';if(!dist.length)return;const W=Math.max(300,el.clientWidth||420),H=170,L=28,B=22,T=8;const mn=dist[0].vel,mx=dist[dist.length-1].vel,my=Math.max(...dist.map(d=>d.sets));
  const xs=v=>L+(W-L-10)*((v-mn+2)/(mx-mn+4)),ys=v=>T+(H-B-T)*(1-v/my),bw=Math.max(4,Math.min(16,(W-L)/(mx-mn+5)*0.8));const svg=svgEl(W,H);
  const st=Math.max(1,Math.ceil(my/4));for(let v=0;v<=my;v+=st){add(svg,'line',{x1:L,x2:W-6,y1:ys(v),y2:ys(v),stroke:'var(--line)'});add(svg,'text',{x:L-6,y:ys(v)+4,'text-anchor':'end'}).textContent=v;}
  const ticks=dist.length<=8?dist.map(d=>d.vel):[mn,Math.round((mn+mx)/2),mx];ticks.forEach(v=>add(svg,'text',{x:xs(v),y:H-5,'text-anchor':'middle'}).textContent=v);
  dist.forEach(d=>{const r=add(svg,'rect',{x:xs(d.vel)-bw/2,y:ys(d.sets),width:bw,height:ys(0)-ys(d.sets),rx:3,fill:'var(--accent)'});r.style.fill='var(--accent)';
    r.addEventListener('mousemove',e=>showTip(e,'Velocidad '+d.vel+': '+d.sets+' sets'));r.addEventListener('mouseleave',hideTip);});
  el.appendChild(svg);}
/* ===================== VELOCIDAD REAL POR ESCENARIO ===================== */
const USEF={};E.forEach(r=>new Set(r.mons.split(' / ')).forEach(m=>USEF[m]=(USEF[m]||0)+1));
const mvsOf=r=>[r.move1,r.move2,r.move3,r.move4].filter(Boolean);
const setterOf=(a,f)=>({rain:a==='Drizzle'||f==='Swampert-Mega'&&false,sun:a==='Drought'||f==='Charizard-Mega-Y',sand:a==='Sand Stream'||f==='Tyranitar-Mega',snow:a==='Snow Warning',eT:a==='Electric Surge'||f==='Raichu-Mega-X',gT:a==='Grassy Surge',pT:a==='Psychic Surge',mT:a==='Misty Surge'});
const SPTEAM=(()=>{const T={};SPd.forEach(r=>{const t=T[r.paste]=T[r.paste]||{tw:0,tr:0,icy:0,rain:0,sun:0,sand:0,snow:0,eT:0,gT:0,pT:0,mT:0};const m=mvsOf(r);
  if(m.includes('Tailwind'))t.tw=1;if(m.includes('Trick Room'))t.tr=1;if(m.includes('Icy Wind')||m.includes('Electroweb'))t.icy=1;const st=setterOf(r.ability,r.forma);Object.keys(st).forEach(k=>{if(st[k])t[k]=1;});});return T;})();
function speedMod(r,T){let m=1;const tags=[];if(r.item==='Choice Scarf'){m*=1.5;tags.push('Scarf');}
  const a=r.ability,f=r.forma,it=r.item;let ab=null;
  if((a==='Swift Swim'||f==='Swampert-Mega')&&T.rain)ab='Swift Swim';else if(a==='Chlorophyll'&&T.sun)ab='Chlorophyll';else if(a==='Sand Rush'&&T.sand)ab='Sand Rush';else if(a==='Slush Rush'&&T.snow)ab='Slush Rush';
  else if(a==='Unburden'&&((it==='Electric Seed'&&T.eT)||(it==='Grassy Seed'&&T.gT)||(it==='Psychic Seed'&&T.pT)||(it==='Misty Seed'&&T.mT)))ab='Unburden';
  return {scarf:r.item==='Choice Scarf',ab,tags:ab?tags.concat(ab):tags};}
const SV=SPd.filter(r=>r.spe_f!=='').map(r=>{const T=SPTEAM[r.paste]||{};const md=speedMod(r,T);const raw=+r.spe_f;const norm=md.scarf?Math.floor(raw*1.5):raw;const lab=[r.nature,md.scarf?'Scarf':''].filter(Boolean).join(' ');
  return {r,f:r.forma,raw,eff:norm,ab:md.ab,abil:md.ab?norm*2:norm,sp:+r.spe,tw:!!T.tw,tr:!!T.tr,icy:!!T.icy,lab,ver:r.forma+'|'+lab,verAb:md.ab?r.forma+'|'+[lab,md.ab].filter(Boolean).join(' '):null};});
const verName=v=>{const [f,l]=v.split('|');return formName(f)+(l?' · '+l:'');};
function statsOf(vals){const c={};vals.forEach(v=>c[v]=(c[v]||0)+1);const md=+Object.entries(c).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0][0];return {min:Math.min(...vals),max:Math.max(...vals),moda:md,n:vals.length};}
function ladderRows(mode){const rows=[];
  if(mode==='raw'){C.vel.filter(r=>r.n>=8||(USEF[r.forma]||0)>=8).forEach(r=>rows.push({img:r.forma,name:megaLabel(r.forma),min:r.min,max:r.max,moda:r.moda,n:r.n,few:r.n<8,extra:r.n<8?'; pocos datos, está aquí por ir en '+USEF[r.forma]+' equipos del Top 32':''}));return rows;}
  const g={};SV.forEach(s=>{if(mode==='tw'&&!s.tw)return;if(mode==='tr'&&!s.tr)return;if(mode==='ab'){if(!s.ab)return;(g[s.verAb]=g[s.verAb]||[]).push(s.abil);return;}const v=mode==='tw'?s.eff*2:s.eff;(g[s.ver]=g[s.ver]||[]).push(v);});
  Object.entries(g).forEach(([ver,vals])=>{if(vals.length<3)return;const st=statsOf(vals);rows.push({img:ver.split('|')[0],name:formName(ver.split('|')[0]),sub:ver.split('|')[1]||'',...st,few:vals.length<5,extra:''});});return rows;}
function ladder(){const el=document.getElementById('r-ladder');el.textContent='';const mode=document.getElementById('f-lad').value;const asc=mode==='tr';
  const rows=ladderRows(mode).sort((a,b)=>asc?a.moda-b.moda:b.moda-a.moda);if(!rows.length)return;
  const lo=Math.floor(Math.min(...rows.map(r=>r.min))/20)*20,hi=Math.ceil(Math.max(...rows.map(r=>r.max))/20)*20;const p=v=>(v-lo)/(hi-lo)*100;const tk=[];const stp=(hi-lo)>320?80:(hi-lo)>160?40:20;for(let v=lo;v<=hi;v+=stp)tk.push(v);
  const ax=document.createElement('div');ax.className='lad axis';ax.innerHTML='<span></span><span class="ltrk">'+tk.map(v=>'<em style="left:'+p(v)+'%">'+v+'</em>').join('')+'</span><span></span>';el.appendChild(ax);
  rows.forEach(r=>{const d=document.createElement('div');d.className='lad'+(r.few?' few':'');d.title=r.name+(r.sub?' · '+r.sub:'')+': '+r.min+'–'+r.max+', moda '+r.moda+' ('+r.n+' spreads'+r.extra+')';
    const a=document.createElement('span');a.className='pk';a.appendChild(img(r.img));const nm=document.createElement('span');nm.className='nm2';const b1=document.createElement('span');b1.textContent=r.name;nm.appendChild(b1);if(r.sub){const sm=document.createElement('small');sm.textContent=r.sub;nm.appendChild(sm);}a.appendChild(nm);d.appendChild(a);
    const t=document.createElement('span');t.className='ltrk';t.innerHTML='<i class="rng" style="left:'+p(r.min)+'%;width:'+Math.max(0.6,p(r.max)-p(r.min))+'%"></i><i class="md" style="left:'+p(r.moda)+'%"></i>';d.appendChild(t);
    const v=document.createElement('span');v.className='val';v.innerHTML='<b>'+r.moda+'</b>'+(r.few?'<small> ('+r.n+')</small>':'');d.appendChild(v);el.appendChild(d);});}
document.getElementById('f-lad').addEventListener('change',ladder);

/* --- duelo: ¿quién se mueve primero? --- */
const SVF={};SV.forEach(s=>(SVF[s.f]=SVF[s.f]||[]).push(s));
const duA=document.getElementById('f-duA'),duB=document.getElementById('f-duB');[duA,duB].forEach(x=>x.addEventListener('change',drawDuel));
document.getElementById('duel-swap').addEventListener('click',()=>{const t=duA.value;duA.value=duB.value;duB.value=t;drawDuel();});
function pFirst(A,B,fa,fb,rev){let w=0,n=0;A.forEach(a=>B.forEach(b=>{const x=fa(a),y=fb(b);w+=x===y?0.5:((rev?x<y:x>y)?1:0);n++;}));return n?w/n:null;}
function drawDuel(){const fs=Object.keys(SVF).filter(f=>SVF[f].length>=5).sort((a,b)=>SVF[b].length-SVF[a].length);
  document.getElementById('duel-card').hidden=fs.length<2;if(fs.length<2)return;
  fillSel(duA,fs,f=>formName(f)+' ('+SVF[f].length+' spreads)');fillSel(duB,fs,f=>formName(f)+' ('+SVF[f].length+' spreads)');
  if(!duA.dataset.init){duA.dataset.init=1;if(fs.includes('Sneasler'))duA.value='Sneasler';if(fs.includes('Garchomp'))duB.value='Garchomp';}
  const fA=duA.value,fB=duB.value,A=SVF[fA],B=SVF[fB],nA=formName(fA),nB=formName(fB);const icy=v=>Math.floor(v*2/3);const P=(arr,k)=>arr.filter(s=>s[k]).length/arr.length;
  const card=(el,f,arr)=>{el.textContent='';el.appendChild(img(f));const t=document.createElement('div');t.className='t';const b=document.createElement('b');b.textContent=formName(f);t.appendChild(b);
    const sm=document.createElement('small');sm.textContent='Tailwind en el '+pct0(P(arr,'tw'))+' de sus equipos · Trick Room en el '+pct0(P(arr,'tr'));t.appendChild(sm);
    const g={};arr.forEach(s=>(g[s.lab]=g[s.lab]||[]).push(s.eff));const vs=document.createElement('div');vs.className='vers';
    Object.entries(g).sort((a,b)=>b[1].length-a[1].length).slice(0,4).forEach(([l,vals])=>{const sp=document.createElement('span');sp.textContent=(l||'—')+' '+statsOf(vals).moda;sp.title=vals.length+' spreads; velocidad más repetida (con Scarf si lo lleva)';vs.appendChild(sp);});
    const ga={};arr.filter(s=>s.ab).forEach(s=>(ga[s.ab]=ga[s.ab]||[]).push(s.abil));Object.entries(ga).forEach(([ab,vals])=>{const sp=document.createElement('span');sp.textContent='con '+ab+' '+statsOf(vals).moda;sp.title=vals.length+' spreads pueden activarla';vs.appendChild(sp);});t.appendChild(vs);el.appendChild(t);};
  card(document.querySelector('#duel-a .dmon'),fA,A);card(document.querySelector('#duel-b .dmon'),fB,B);
  const hasAb=A.some(s=>s.ab)||B.some(s=>s.ab);const abN=arr=>[...new Set(arr.filter(s=>s.ab).map(s=>s.ab))].join('/');
  const sc=[['Normal','Sin Tailwind, Trick Room ni habilidades de velocidad. Cuenta Choice Scarf.',a=>a.eff,b=>b.eff,0]].concat(hasAb?[['Con habilidades activas','Las habilidades de velocidad activas en los spreads cuyo equipo las activa'+(abN(A)?' ('+nA+': '+abN(A)+')':'')+(abN(B)?' ('+nB+': '+abN(B)+')':'')+'. Por ejemplo, Unburden tras consumir la semilla al entrar el campo.',a=>a.abil,b=>b.abil,0]]:[]).concat([

    ['Con Tailwind de '+nA,'Solo '+nA+' tiene Tailwind (velocidad ×2). Si ambos lo tienen, queda como en el caso normal.',a=>a.eff*2,b=>b.eff,0],
    ['Con Tailwind de '+nB,'Solo '+nB+' tiene Tailwind (velocidad ×2).',a=>a.eff,b=>b.eff*2,0],
    ['En Trick Room','Se mueve primero el más lento.',a=>a.eff,b=>b.eff,1],
    ['Tras un Icy Wind a '+nB,nB+' con −1 de velocidad (Icy Wind o Electroweb).',a=>a.eff,b=>icy(b.eff),0],
    ['Tras un Icy Wind a '+nA,nA+' con −1 de velocidad.',a=>icy(a.eff),b=>b.eff,0]]);
  const box=document.getElementById('r-duel');box.textContent='';const res=[];
  sc.forEach(([lab,why,fa,fb,rev])=>{const pa=pFirst(A,B,fa,fb,rev),pb=1-pa;res.push([lab,pa]);const r=document.createElement('div');r.className='dsr';
    const win=pa>0.55?fA:pb>0.55?fB:null;if(win){r.appendChild(img(win));}else{const t=document.createElement('span');t.className='tie';t.textContent='≈';r.appendChild(t);}
    const body=document.createElement('div');const tt=document.createElement('div');tt.className='tt';const h=document.createElement('b');h.textContent=lab;tt.appendChild(h);
    const v=document.createElement('small');v.textContent=win?formName(win)+' primero en el '+pct0(Math.max(pa,pb))+' de los casos':'Muy parejo: depende del spread';tt.appendChild(v);body.appendChild(tt);
    const sp=document.createElement('div');sp.className='split';sp.innerHTML='<i class="sa" style="width:'+(pa*100).toFixed(1)+'%"></i><i class="sb" style="width:'+(pb*100).toFixed(1)+'%"></i>';body.appendChild(sp);
    const sl=document.createElement('div');sl.className='splitlab';sl.innerHTML='<span class="la">'+pct0(pa)+' '+esc(nA)+'</span><span class="lb">'+esc(nB)+' '+pct0(pb)+'</span>';body.appendChild(sl);
    const w=document.createElement('div');w.className='why';w.textContent=why;body.appendChild(w);r.appendChild(body);box.appendChild(r);});
  const base=res[0][1];const R=k=>(res.find(x=>x[0].startsWith(k))||[0,0.5])[1];const twA=R('Con Tailwind de '+nA),twB=R('Con Tailwind de '+nB),trv=R('En Trick Room'),icB=R('Tras un Icy Wind a '+nB);let sum;
  if(base>=0.6)sum='<b>'+esc(nA)+'</b> '+(base>=0.75?'suele ser más rápido que':'va primero más a menudo ('+pct0(base)+') que')+' <b>'+esc(nB)+'</b>'+(twB<0.5?', salvo que '+esc(nB)+' tenga Tailwind':'')+(trv<0.5?'; en Trick Room se invierte':'')+'.';
  else if(base<=0.4)sum='<b>'+esc(nB)+'</b> '+(base<=0.25?'suele ser más rápido que':'va primero más a menudo ('+pct0(1-base)+') que')+' <b>'+esc(nA)+'</b>'+(twA>0.5?'; con Tailwind de '+esc(nA)+' se invierte':'')+(icB>0.5?'; un Icy Wind a '+esc(nB)+' también le da la vuelta':'')+'.';
  else sum='Sin modificadores está bastante parejo ('+pct0(base)+' para '+esc(nA)+'): depende de cada spread. '+(twA>0.8?'Con Tailwind de '+esc(nA)+', va primero casi siempre.':'');
  if(hasAb){const ab=R('Con habilidades activas');if(Math.abs(ab-base)>0.15)sum+=' Con las habilidades activas cambia: '+esc(ab>=0.5?nA:nB)+' va primero en el '+pct0(Math.max(ab,1-ab))+'.';}
  document.getElementById('duel-sum').innerHTML=sum;
  document.getElementById('duel-ctx').textContent='Empates = 50%. No incluye prioridad (Fake Out, Prankster…).';}
/* --- control de velocidad por arquetipo (Top 32) --- */
C.ctrl=(()=>{const tm={};S.forEach(r=>{const t=tm[r.team_id]=tm[r.team_id]||{tw:0,tr:0,icy:0,scarf:0,st:{},abl:[]};const m=mvsOf(r);if(m.includes('Tailwind'))t.tw=1;if(m.includes('Trick Room'))t.tr=1;if(m.includes('Icy Wind')||m.includes('Electroweb'))t.icy=1;if(r.item==='Choice Scarf')t.scarf=1;
    const st=setterOf(r.ability,formOf(r));Object.keys(st).forEach(k=>{if(st[k])t.st[k]=1;});t.abl.push(r);});
  Object.values(tm).forEach(t=>{t.abil=t.abl.some(r=>speedMod({...r,forma:formOf(r)},t.st).ab)?1:0;});
  const g={};Object.entries(tm).forEach(([id,t])=>{const a=AQA[id];if(!a||a.startsWith('Otros'))return;const o=g[a]=g[a]||{arquetipo:a,equipos:0,tw:0,tr:0,icy:0,scarf:0,abil:0,nada:0};o.equipos++;['tw','tr','icy','scarf','abil'].forEach(k=>o[k]+=t[k]);if(!t.tw&&!t.tr&&!t.icy&&!t.scarf&&!t.abil)o.nada++;});
  return Object.values(g).filter(o=>o.equipos>=5).map(o=>({...o,p_tw:o.tw/o.equipos,p_tr:o.tr/o.equipos,p_icy:o.icy/o.equipos,p_scarf:o.scarf/o.equipos,p_abil:o.abil/o.equipos,p_nada:o.nada/o.equipos})).sort((a,b)=>b.equipos-a.equipos);})();
C.twinv=(()=>{const out=[];Object.entries(SVF).forEach(([f,arr])=>{const a=arr.filter(s=>s.tw&&!s.tr),b=arr.filter(s=>!s.tw&&!s.tr);if(a.length<5||b.length<5)return;
  const mx=x=>x.filter(s=>s.sp>=32).length/x.length,av=x=>x.reduce((t,s)=>t+s.sp,0)/x.length;out.push({forma:f,n_tw:a.length,max_tw:mx(a),sp_tw:av(a),n_no:b.length,max_no:mx(b),sp_no:av(b),d:av(a)-av(b)});});return out.sort((x,y)=>x.d-y.d);})();

function drawTwinv(){const el=document.getElementById('r-twinv');el.textContent='';
  C.twinv.forEach(r=>{const d=r.sp_tw-r.sp_no;const tag=d<=-2?'<b class="neg">−'+Math.abs(d).toFixed(0)+' con TW</b>':d>=2?'<b class="pos">+'+d.toFixed(0)+' con TW</b>':'<b>igual</b>';
    const row=rowEl(r.forma,formName(r.forma),[[r.sp_tw/32*100,'twa'],[r.sp_no/32*100,'twb']],tag,{title:'Con Tailwind: '+r.sp_tw.toFixed(1)+' puntos de media, '+pct0(r.max_tw)+' al máximo ('+r.n_tw+' spreads). Sin Tailwind: '+r.sp_no.toFixed(1)+' puntos, '+pct0(r.max_no)+' al máximo ('+r.n_no+' spreads).'});
    const sub=document.createElement('div');sub.className='twsub';sub.textContent='Con Tailwind '+r.sp_tw.toFixed(0)+'/32 ('+pct0(r.max_tw)+' al máximo, '+r.n_tw+' spreads) · Sin Tailwind '+r.sp_no.toFixed(0)+'/32 ('+pct0(r.max_no)+' al máximo, '+r.n_no+' spreads)';
    const w=document.createElement('div');w.className='twrow';w.appendChild(row);w.appendChild(sub);el.appendChild(w);});}
/* --- benchmarks por escenario --- */
C.bench=(()=>{const byV={};SV.forEach(s=>(byV[s.ver]=byV[s.ver]||[]).push(s));const anch=[];
  Object.entries(byV).forEach(([ver,arr])=>{if(arr.length<4)return;const c={};arr.forEach(s=>c[s.eff]=(c[s.eff]||0)+1);Object.entries(c).forEach(([v,k])=>{if(k>=4&&k/arr.length>=0.3)anch.push({f:arr[0].f,ver,v:+v,k,n:arr.length});});});
  const raw=[];SV.forEach(s=>{if(s.sp>=32||s.sp<2)return;
    const n1=anch.filter(a=>a.f!==s.f&&a.v<s.eff&&s.eff<=a.v+3).sort((a,b)=>b.v-a.v)[0];if(n1)raw.push({s,sc:'neutral',ev:s.eff,t:n1});
    if(s.tw&&!s.tr&&s.sp>=4){const e2=s.eff*2;const n2=anch.filter(a=>a.f!==s.f&&a.v<e2&&e2<=a.v+4).sort((a,b)=>b.v-a.v)[0];if(n2)raw.push({s,sc:'tw',ev:e2,t:n2});}});
  const g={};raw.forEach(x=>{const k=x.s.f+'|'+x.sc+'|'+x.t.ver+'|'+x.t.v;const o=g[k]=g[k]||{f:x.s.f,sc:x.sc,t:x.t,k:0,v:[],n:(SVF[x.s.f]||[]).length};o.k++;o.v.push(x.s.raw);});
  const links=Object.values(g).filter(o=>o.k>=2).map(o=>({...o,vs:Math.min(...o.v)===Math.max(...o.v)?String(o.v[0]):Math.min(...o.v)+'–'+Math.max(...o.v)}));
  return {anch,links};})();
const SCL={neutral:'sin modificadores',tw:'con su Tailwind'};
function benchDraw(){const box=document.getElementById('r-bench');if(box.dataset.ok)return;box.dataset.ok=1;
  const by={};C.bench.links.forEach(l=>{const key=l.t.ver+'|'+l.t.v;(by[key]=by[key]||{t:l.t,ls:[]}).ls.push(l);});
  Object.values(by).map(o=>({...o,tot:o.ls.reduce((a,l)=>a+l.k,0)})).sort((a,b)=>b.tot-a.tot).slice(0,12).forEach(o=>{
    const r=document.createElement('div');r.className='bnr';const tg=document.createElement('div');tg.className='tg';tg.appendChild(img(o.t.f));
    const t=document.createElement('div');t.innerHTML='<b></b><small></small>';t.querySelector('b').textContent=verName(o.t.ver)+' · '+o.t.v;t.querySelector('small').textContent=o.t.k+' de '+o.t.n+' spreads de esa versión van a '+o.t.v+' · '+o.tot+' spreads rivales justo por encima';tg.appendChild(t);r.appendChild(tg);
    const ch=document.createElement('div');ch.className='ch';o.ls.sort((a,b)=>b.k-a.k).forEach(l=>{const b=document.createElement('button');b.type='button';b.className='bchip';b.appendChild(img(l.f));
      const tx=document.createElement('span');tx.innerHTML=formName(l.f)+' <span class="mono">'+l.vs+(l.sc==='tw'?' ×2 TW':'')+' ×'+l.k+'</span>';b.appendChild(tx);
      b.title=l.k+' spreads de '+formName(l.f)+' con velocidad '+l.vs+' ('+SCL[l.sc]+') superan a '+verName(l.t.ver)+' ('+l.t.v+')';
      b.addEventListener('click',()=>{spSel.value=l.f;draws['stat-points']();document.getElementById('sp-img').scrollIntoView({behavior:'smooth',block:'center'});});ch.appendChild(b);});r.appendChild(ch);box.appendChild(r);});}
function benchMe(f){const box=document.getElementById('sp-bench');box.textContent='';
  const mine=C.bench.links.filter(l=>l.f===f).sort((a,b)=>b.k-a.k),chasers=C.bench.links.filter(l=>l.t.f===f).sort((a,b)=>b.k-a.k);
  if(mine.length){const d=document.createElement('div');d.className='ln';d.innerHTML='<span class="lbl">Sus velocidades con objetivo</span>';mine.forEach(l=>{const c=document.createElement('span');c.className='bchip';c.appendChild(img(l.t.f));const t=document.createElement('span');t.innerHTML=l.vs+(l.sc==='tw'?' (×2 con Tailwind)':'')+' ×'+l.k+' <span class="mono">supera a</span> '+verName(l.t.ver)+' <span class="mono">('+l.t.v+')</span>';c.appendChild(t);d.appendChild(c);});box.appendChild(d);}
  if(chasers.length){const d=document.createElement('div');d.className='ln';d.innerHTML='<span class="lbl">Quién va justo por encima de él</span>';chasers.forEach(l=>{const c=document.createElement('span');c.className='bchip';c.appendChild(img(l.f));const t=document.createElement('span');t.innerHTML=formName(l.f)+' <span class="mono">'+l.vs+(l.sc==='tw'?' ×2 TW':'')+' ×'+l.k+' (vs '+l.t.v+')</span>';c.appendChild(t);d.appendChild(c);});box.appendChild(d);}}
draws['stat-points']=()=>{if(!SV.length){const n=document.getElementById('sp-src');if(n)n.textContent='Todavía no hay stat points publicados de esta regulación.';}ladder();drawDuel();table('t-ctrl',C.ctrl,[['arquetipo',{html:(td,r)=>arqLabel(td,r.arquetipo)}],['equipos',{n:1}],['p_tw',{n:1,f:pct0}],['p_tr',{n:1,f:pct0}],['p_icy',{n:1,f:pct0}],['p_scarf',{n:1,f:pct0}],['p_abil',{n:1,f:pct0}],['p_nada',{n:1,f:pct0}]]);table('t-vel',C.vel,[['forma',{pk:1}],['n',{n:1}],['base',{n:1}],['min',{n:1}],['moda',{n:1}],['max',{n:1}],['pct_max',{n:1,f:pct0}],['pct_tr',{n:1,f:pct0}],['comunes']]);
};
function drawSpreads(p){const box=spSel.closest('.card');const forms=C.vel.filter(r=>baseOf(r.forma)===baseOf(p)).sort((a,b)=>b.n-a.n);
  box.classList.toggle('empty',!forms.length&&!LAD[ladKey(p)]);if(!forms.length){document.getElementById('sp-n').textContent='Sin spreads de torneo en las últimas 4 semanas.';spSel.hidden=true;const lb=document.getElementById('sp-lad');lb.textContent='';const ld=ladEl(p);if(ld){const t=document.createElement('span');t.className='blk';t.textContent='Ladder T7';lb.appendChild(t);lb.appendChild(ld);}return;}
  {const lb=document.getElementById('sp-lad');lb.textContent='';const ld=ladEl(forms.length?(forms.some(r=>r.forma===spSel.dataset.keep)?spSel.dataset.keep:forms[0].forma):p);if(ld){const t=document.createElement('span');t.className='blk';t.textContent='Ladder T7';lb.appendChild(t);lb.appendChild(ld);}}
  const keep=spSel.dataset.keep;spSel.hidden=forms.length<2;delete spSel.dataset.ok;fillSel(spSel,forms.map(r=>r.forma),v=>megaLabel(v)+' ('+forms.find(r=>r.forma===v).n+')');if(keep&&forms.some(r=>r.forma===keep))spSel.value=keep;const f=spSel.value,row=forms.find(r=>r.forma===f);
  document.getElementById('sp-n').textContent=(forms.length<2?megaLabel(f)+' · ':'')+row.n+' sets · velocidad base '+row.base;
  const K=['hp','atk','def_','spa','spd','spe'],L={hp:'HP',atk:'Atk',def_:'Def',spa:'SpA',spd:'SpD',spe:'Spe'};const el=document.getElementById('r-spavg');el.textContent='';
  K.forEach(k=>{const avg=row.rs.reduce((a,r)=>a+(+r[k]),0)/row.rs.length,p32=row.rs.filter(r=>+r[k]>=32).length/row.rs.length;el.appendChild(barRow(L[k],[[avg/32*100]],'<b>'+avg.toFixed(1)+'</b> · '+pct0(p32)+' con 32'));});
  velbars(document.getElementById('ch-spvel'),row.dist);
  table('t-sptop',C.sptop.filter(r=>r.forma===f),[['nature'],['sp',{html:(td,r)=>{td.appendChild(spChips(r.sp));}}],['stats',{html:(td,r)=>{td.appendChild(statChips(r.stats));}}],['veces',{n:1}],['items'],['mejor'],['paste',{link:1}],['cp',{html:(td,r)=>{const b=document.createElement('button');b.type='button';b.className='cpbtn';b.textContent='Copiar';b.title='Copiar el set en formato Showdown (1 stat point = 8 EVs)';b.addEventListener('click',()=>copyText(sdSet(r.best),b));td.appendChild(b);}}]],15);};
['t-vel','t-ctrl'].forEach(id=>sortable(id,draws['stat-points']));sortable('t-sptop',draws.sets);

/* Equipos y fichas de torneo */
const AQM={};AQ.forEach(r=>AQM[r.team_id]=r.arquetipo);
const evSel=document.getElementById('f-ev'),q=document.getElementById('f-q');
const EVL=[...new Set(E.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0).map(r=>r.event))];
EVL.forEach(e=>{const o=document.createElement('option');o.value=e;o.textContent=e;evSel.appendChild(o);});
evSel.addEventListener('change',()=>draws.equipos());q.addEventListener('input',()=>draws.equipos());
function fichas(){const g=document.getElementById('g-ev');if(g.childElementCount)return;
  EVL.forEach(ev=>{const ts=E.filter(r=>r.event===ev),r0=ts[0],ch=ts.find(r=>+r.place===1);const c=document.createElement('button');c.type='button';c.className='ev';
    const mc={};ts.forEach(t=>[t.mega1,t.mega2].filter(Boolean).forEach(m=>mc[m]=(mc[m]||0)+1));const tm=Object.entries(mc).sort((a,b)=>b[1]-a[1]).slice(0,3);
    c.innerHTML='<div class="top"><b>'+esc(ev)+'</b><span class="chip">'+esc(r0.tier)+'</span></div><div class="meta"><span>'+fmtDate(r0.date)+'</span><span><b>'+(+r0.attendance).toLocaleString('es')+'</b> jugadores</span></div>';
    if(ch){const w=document.createElement('div');w.className='win';w.innerHTML='<span class="muted">Campeón</span> <b>'+esc(ch.player)+'</b>';c.appendChild(w);c.appendChild(teamEl(ch.mons,null,ch.team_id));const ar=document.createElement('div');ar.className='meta';arqLabel(ar,AQM[ch.team_id]||'Otros (menos de 5 equipos)');c.appendChild(ar);}
    const mm=document.createElement('div');mm.className='megs';tm.forEach(([m,n])=>{const s=document.createElement('span');s.appendChild(img(m));s.appendChild(document.createTextNode(n));mm.appendChild(s);});c.appendChild(mm);
    c.addEventListener('click',()=>{evSel.value=ev;draws.equipos();document.getElementById('evd-card').scrollIntoView({behavior:'smooth',block:'start'});});g.appendChild(c);});
  if(matchMedia('(max-width:620px)').matches)clampKids(g,6,'Ver todos los torneos');}
/* Cuadro del corte final: árbol reconstruido desde la final; los byes se muestran como "pasa directo" */
function drawBracket(bx,BRd,ts){
  const R=[...new Set(BRd.map(m=>m[0]))].sort((a,b)=>a-b),nR=R.length,LB=['Final','Semifinales','Cuartos','Octavos'];
  const byR=R.map(j=>BRd.filter(m=>m[0]===j));const find=(ri,p)=>ri<0?null:byR[ri].find(m=>m[1]===p)||null;
  // árbol: nodo = {m:[w,l]|null, p (si bye), ch:[]}
  const build=(ri,m)=>{const node={ri,m,ch:[]};if(ri>0){[m[1],m[2]].forEach(p=>{const c=find(ri-1,p);node.ch.push(c?build(ri-1,c):{ri:ri-1,bye:p,ch:[]});});}return node;};
  const root=build(nR-1,byR[nR-1][0]);
  const BH=58,GAP=12,CW=232,CG=44,PAD=26;let leaf=0;const nodes=[];
  const place=n=>{if(!n.ch.length){n.y=leaf*(BH+GAP);leaf++;}else{n.ch.forEach(place);n.y=(n.ch[0].y+n.ch[n.ch.length-1].y)/2;}nodes.push(n);};place(root);
  const H=leaf*(BH+GAP)-GAP,W=nR*CW+(nR-1)*CG;
  const size=byR[0].length*2+nodes.filter(n=>n.bye).length;
  const wrap=document.createElement('div');wrap.className='bkt';wrap.style.width=W+'px';wrap.style.height=(H+PAD)+'px';
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('width',W);svg.setAttribute('height',H+PAD);svg.classList.add('bkt-ln');wrap.appendChild(svg);
  const X=ri=>ri*(CW+CG);
  R.forEach((j,ri)=>{const h=document.createElement('div');h.className='bkt-h';h.style.left=X(ri)+'px';h.style.width=CW+'px';
    h.textContent=ri===0&&nodes.some(n=>n.bye)?'Primera ronda · Top '+size:(LB[nR-1-ri]||'Ronda');wrap.appendChild(h);});
  const row=(k,win)=>{const r=ts.find(x=>+x.place===k);const d=document.createElement('div');d.className='bkt-p'+(win?' w':'');
    const sd=document.createElement('span');sd.className='sd';sd.textContent=k;d.appendChild(sd);
    const nmEl=document.createElement('span');nmEl.className='nm';nmEl.textContent=r?r.player:'—';d.appendChild(nmEl);
    const mg=document.createElement('span');mg.className='mg';if(r)[r.mega1,r.mega2].filter(Boolean).forEach(m=>mg.appendChild(img(m)));d.appendChild(mg);
    if(r){const a=AQM[r.team_id];d.title=k+'.º '+r.player+(a&&!a.startsWith('Otros')?' · '+arqName(a):'')+' · '+r.mons;d.addEventListener('click',()=>window.openTeam&&window.openTeam(r.team_id));}return d;};
  nodes.forEach(n=>{const b=document.createElement('div');b.className='bkt-m'+(n.bye?' bye':'')+(n.ri===nR-1?' fin':'');b.style.left=X(n.ri)+'px';b.style.top=(PAD+n.y)+'px';b.style.width=CW+'px';b.style.height=BH+'px';
    if(n.bye){b.appendChild(row(n.bye,true));const t=document.createElement('div');t.className='bkt-bye';t.textContent='pasa directo';b.appendChild(t);}
    else{b.appendChild(row(n.m[1],true));b.appendChild(row(n.m[2],false));}
    wrap.appendChild(b);
    n.ch.forEach(c=>{const x1=X(c.ri)+CW,y1=PAD+c.y+BH/2,x2=X(n.ri),y2=PAD+n.y+BH/2,xm=x1+CG/2;const pth=document.createElementNS(NS,'path');pth.setAttribute('d','M'+x1+' '+y1+' H'+xm+' V'+y2+' H'+x2);svg.appendChild(pth);});});
  bx.appendChild(wrap);const nt=document.createElement('p');nt.className='note';nt.textContent='El número es el puesto final. Toca un jugador para ver su equipo.';bx.appendChild(nt);}
function evDetail(){const ev=evSel.value,card=document.getElementById('evd-card');if(!ev){card.hidden=true;return;}card.hidden=false;
  const ts=E0.filter(r=>r.event===ev).sort((a,b)=>+a.place-+b.place),r0=ts[0];const F=(D.matchups.ev||{})[ev];
  document.getElementById('evd-t').textContent=ev;document.getElementById('evd-n').textContent=fmtDate(r0.date)+' · '+(+r0.attendance).toLocaleString('es')+' jugadores · '+r0.tier;
  const tp=document.getElementById('evd-top');tp.textContent='';ts.filter(r=>+r.place<=8).forEach(r=>{const d=document.createElement('div');d.className='et';const a=AQM[r.team_id]||'Otros (menos de 5 equipos)';
    d.innerHTML='<b>'+r.place+'.º '+esc(r.player)+'</b>';d.appendChild(teamEl(r.mons,CORE[a],r.team_id));const s=document.createElement('small');arqLabel(s,a);d.appendChild(s);tp.appendChild(d);});
  const BRd=(D.matchups.br||{})[ev],bh=document.getElementById('evd-bh'),bx=document.getElementById('evd-br');bx.textContent='';bh.hidden=bx.hidden=!BRd;
  if(BRd)drawBracket(bx,BRd,ts);
  const el=document.getElementById('evd-fam');el.textContent='';const fh=document.getElementById('evd-fh'),fn=document.getElementById('evd-fn');
  if(F){fh.textContent='Familias: campo completo frente al Top 32';fn.innerHTML='<span class="dkey"><span><i style="width:12px;height:12px;box-shadow:inset 0 0 0 2.5px var(--muted)"></i>% de los inscritos</span><span><i style="width:9px;height:9px;background:var(--accent)"></i>% del Top 32</span><span>Al final: win rate contra otras familias (atenuado si hay pocas partidas)</span></span>';
    const rows=Object.entries(F.fam).filter(([a,v])=>a!=='Otros'&&v[0]>=3).map(([a,v])=>({a,field:v[0]/F.n,t32:v[1]/32,k:v[0],t:v[1],wr:v[4]?v[3]/v[4]:null,g:v[4]})).sort((x,y)=>y.t32-x.t32||y.field-x.field);
    const mx=Math.max(...rows.map(r=>Math.max(r.field,r.t32)),0.05)*1.05;
    rows.forEach(r=>{const d=document.createElement('div');d.className='db';d.title=arqName(r.a)+': '+r.t+' de 32 en el Top 32, '+r.k+' de '+F.n+' inscritos'+(r.g?', '+F.fam[r.a][3]+' de '+r.g+' partidas ganadas':'');
      const a=Math.min(r.field,r.t32)/mx*100,b=Math.max(r.field,r.t32)/mx*100;const nm=document.createElement('span');nm.className='nm wi';nm.appendChild(img(FORM_A(r.a)));const sp=document.createElement('span');sp.textContent=arqName(r.a);nm.appendChild(sp);d.appendChild(nm);
      const tr=document.createElement('span');tr.className='dtrk';tr.innerHTML='<i class="seg '+(r.t32>r.field+0.01?'up':r.t32<r.field-0.01?'dn':'fl')+'" style="left:'+a+'%;width:'+(b-a)+'%"></i><i class="dot s" style="left:'+(r.field/mx*100)+'%"></i><i class="dot o" style="left:'+(r.t32/mx*100)+'%"></i>';d.appendChild(tr);
      const v=document.createElement('span');v.className='val';v.innerHTML=pct0(r.field)+' → <b>'+pct0(r.t32)+'</b>'+(r.wr!=null&&r.g>=10?' <span class="'+(r.g<60?'lowss':'')+'">· '+pct0(r.wr)+'</span>':'');d.appendChild(v);el.appendChild(d);});}
  else{fh.textContent='Familias en el Top 32';fn.textContent='Este torneo no tiene listas abiertas del campo completo en los datos.';
    const c={};ts.forEach(r=>{const a=AQM[r.team_id]||'Otros (menos de 5 equipos)';c[a]=(c[a]||0)+1;});const rows=Object.entries(c).filter(([a])=>!a.startsWith('Otros')).sort((x,y)=>y[1]-x[1]);const mx=Math.max(...rows.map(x=>x[1]),1);
    rows.forEach(([a,k])=>el.appendChild(rowEl(FORM_A(a),arqName(a),[[k/mx*100]],'<b>'+k+'</b> de '+ts.length,{})));}}
draws.equipos=()=>{fichas();evDetail();const qq=q.value.toLowerCase();
  table('t-eq',E.filter(r=>(!evSel.value||r.event===evSel.value)&&(!qq||(r.player+' '+r.mons).toLowerCase().includes(qq))).map(r=>({...r,arquetipo:AQM[r.team_id]||''})).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.event.localeCompare(b.event)||(+a.place-+b.place)),
    [['team_id'],['player'],['mons',{team:1}],['arquetipo',{html:(td,r)=>arqLabel(td,r.arquetipo)}],['paste',{link:1}]]);};
sortable('t-eq',draws.equipos);

document.getElementById('foot').innerHTML='Datos: Top 32 del Internacional de Latinoamérica (LAIC) y de los regionales de Baltimore, Frankfurt, Brisbane, Recife, Louisville, Nice, Puebla y Gdańsk; VR Challenges de septiembre (#1, #2), octubre (#1 a #4) y noviembre (#1, #2); ESM Madrid Clasificatorios 1 y 2; y el Top 16 del Thailand Premier Ball League. Global Challenge II: Top 150 recopilado por liberty-note.com con los equipos que publicaron los jugadores. Sets leídos de VR Pastes; matchups y conversión del campo completo de los regionales y el LAIC en pokedata.ovh (listas abiertas y emparejamientos, sin stat points); win rate de piezas también con el campo de VR y ESM (circuit.victoryroad.pro, esm.victoryroad.pro). Cada equipo cae en una sola familia por un árbol de reglas (Gengar con Perish Song, Psyspam, lluvia, Torkoal, arena, Charizard según su compañero, y después por mega); stat points de pastes de torneo de las últimas 4 semanas (VGCPastes y equipos de referencia) y de la ladder in-game (pokemon-zone, temporada 7). Sprites: iconos de Pokémon Champions vía PokeAPI. Actualizado al '+fmtDate(REF)+' de 2026.';



/* ---------- Global Challenge II ---------- */
const GCS={};(D.gc2_sets||[]).forEach(x=>(GCS[x.place]=GCS[x.place]||[]).push(x));
const openGC=r=>openTeam('GC2#'+r.place,{r:{...r,event:'Global Challenge II',date:'2026-11-02',attendance:214075,paste:r.post},sets:GCS[r.place]||[],fam:r.familia});
draws['tend-gc']=()=>{const G=D.gc2||[];if(!G.length)return;const N=G.length;
  const bs=m=>m.trim().replace(/-Mega(-[XYZ])?$/,'').replace(/-Eternal$/,'');
  const T=E0.filter(r=>r.date>=W2),NT=T.length;
  document.getElementById('gc-n').textContent='30 oct – 2 nov · 214 075 jugadores en Masters · Bo1 por rating. '+N+' equipos publicados del Top 150; '+G.filter(r=>+r.sets).length+' con sets completos ('+G.filter(r=>+r.sp).length+' con stat points), leídos de las capturas de cada jugador. Comparado con '+NT+' equipos del Top 32 de torneos desde el '+fmtDate(W2)+'. Toca un equipo para ver sus sets.';
  const k=document.getElementById('gc-k');k.textContent='';const w=G[0];
  [['Campeón',w.player,w.rating+' · '+arqName(w.familia)],['Equipos',N,'de 150'],['Con sets',G.filter(r=>+r.sets).length,G.filter(r=>+r.sp).length+' con stat points']].forEach(([l,v,sm])=>{const d=document.createElement('div');d.className='kpi';d.innerHTML='<small>'+l+'</small><b>'+esc(String(v))+'</b>'+(sm?' <span class="muted">'+esc(sm)+'</span>':'');k.appendChild(d);});
  const fc={},tc={};G.forEach(r=>fc[r.familia]=(fc[r.familia]||0)+1);T.forEach(r=>{let a=AQM[r.team_id]||'Otros';if(a.startsWith('Otros'))a='Otros';tc[a]=(tc[a]||0)+1;});
  const dumb=(el,rows,lab)=>{el.textContent='';const mx=Math.max(...rows.map(r=>Math.max(r.t,r.g)),0.05)*1.05;
    rows.forEach(r=>{const d=document.createElement('div');d.className='db';d.title=r.tip;const nm=document.createElement('span');nm.className='nm wi';if(r.img)nm.appendChild(img(r.img));const sp=document.createElement('span');sp.textContent=r.n;nm.appendChild(sp);d.appendChild(nm);
      const a=Math.min(r.t,r.g)/mx*100,b=Math.max(r.t,r.g)/mx*100;const tr=document.createElement('span');tr.className='dtrk';tr.innerHTML='<i class="seg '+(r.g>r.t+0.03?'up':r.g<r.t-0.03?'dn':'fl')+'" style="left:'+a+'%;width:'+(b-a)+'%"></i><i class="dot s" style="left:'+(r.t/mx*100)+'%"></i><i class="dot o" style="left:'+(r.g/mx*100)+'%"></i>';d.appendChild(tr);
      const v=document.createElement('span');v.className='val';v.innerHTML=pct0(r.t)+' → <b>'+pct0(r.g)+'</b>';d.appendChild(v);el.appendChild(d);});};
  const fams=[...new Set([...Object.keys(fc),...Object.keys(tc)])].map(a=>({n:a==='Otros'?'Fuera de las familias':arqName(a),img:a==='Otros'?'':FORM_A(a),t:(tc[a]||0)/NT,g:(fc[a]||0)/N,tip:(fc[a]||0)+' de '+N+' en el GC · '+(tc[a]||0)+' de '+NT+' en torneos',o:a==='Otros'})).filter(r=>r.t>=0.03||r.g>=0.03).sort((x,y)=>x.o-y.o||y.g-x.g||y.t-x.t);
  dumb(document.getElementById('gc-fam'),fams);
  const oc={};G.filter(r=>r.familia==='Otros').forEach(r=>r.mons.split(' / ').forEach(m=>{m=bs(m);oc[m]=(oc[m]||0)+1;}));const no=fc.Otros||0;
  document.getElementById('gc-otros').textContent=no?'Lo más repetido en los '+no+' equipos fuera de familias: '+Object.entries(oc).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([m,c])=>disp(m)+' '+c).join(', ')+'.':'';
  const gp={},tp={};G.forEach(r=>new Set(r.mons.split(' / ').map(bs)).forEach(m=>gp[m]=(gp[m]||0)+1));T.forEach(r=>new Set(r.mons.split(' / ').map(bs)).forEach(m=>tp[m]=(tp[m]||0)+1));
  const pks=[...new Set([...Object.keys(gp),...Object.keys(tp)])].map(m=>({n:disp(m),img:m,t:(tp[m]||0)/NT,g:(gp[m]||0)/N,tip:(gp[m]||0)+' de '+N+' en el GC · '+(tp[m]||0)+' de '+NT+' en torneos'})).filter(r=>(r.g>=0.15||r.t>=0.15)).sort((x,y)=>(y.g-y.t)-(x.g-x.t));
  dumb(document.getElementById('gc-pk'),pks);
  const el=document.getElementById('gc-t');el.textContent='';G.forEach(r=>{const d=document.createElement('div');d.className='gcr';
    d.innerHTML='<span class="gcp">'+r.place+'.º</span><span class="gcn"><b>'+esc(r.player)+'</b><small>'+(r.rating||'—')+(+r.sets?' · <span class="gcs" title="Sets completos'+(+r.sp?' con stat points':'')+'">'+(+r.sp?'sets + SP':'sets')+'</span>':'')+'</small></span>';const tm=teamEl(r.mons,CORE[r.familia]&&new Set([...CORE[r.familia]].flatMap(x=>[x,bs(x)])));tm.classList.add('clk');tm.tabIndex=0;tm.setAttribute('role','button');tm.title='Ver el equipo';const go=e=>{e.stopPropagation();e.preventDefault();openGC(r);};tm.addEventListener('click',go);tm.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e);});d.appendChild(tm);const f=document.createElement('span');f.className='gcf';if(r.familia==='Otros')f.textContent='Sin familia';else arqLabel(f,r.familia);d.appendChild(f);
    const a=document.createElement('a');a.href=r.post;a.target='_blank';a.rel='noopener';a.className='gcl';a.textContent='post ↗';d.appendChild(a);el.appendChild(d);});};

/* ---------- Ficha de familia ---------- */
/* Sets de la familia: solo lo publicado (sets del Top 32; stat points recientes de pastes de torneo y referencia; ladder), sin combinar ni estimar */
{const n=new Set(SPW.map(r=>r.paste)).size;const el=document.getElementById('sp-src');if(el)el.innerHTML='Stat points de <b>'+n+'</b> equipos publicados en las últimas 2 semanas (desde el '+fmtDate(W2)+'); si un Pokémon tiene menos de 5, se usan las últimas 4 semanas: pastes de torneo y equipos de referencia. Stats a nivel 50.';}
let BLDSEL={};
const NATX={Lonely:['Atk','Def'],Brave:['Atk','Spe'],Adamant:['Atk','SpA'],Naughty:['Atk','SpD'],Bold:['Def','Atk'],Relaxed:['Def','Spe'],Impish:['Def','SpA'],Lax:['Def','SpD'],Timid:['Spe','Atk'],Hasty:['Spe','Def'],Jolly:['Spe','SpA'],Naive:['Spe','SpD'],Modest:['SpA','Atk'],Mild:['SpA','Def'],Quiet:['SpA','Spe'],Rash:['SpA','SpD'],Calm:['SpD','Atk'],Gentle:['SpD','Def'],Sassy:['SpD','Spe'],Careful:['SpD','SpA']};
function drawBuild(a){const box=document.getElementById('bld'),nEl=document.getElementById('bld-n');box.textContent='';nEl.textContent='';if(!a)return;
  const tids=new Set(AQ.filter(r=>r.arquetipo===a).map(r=>r.team_id));const all=S0.filter(r=>tids.has(r.team_id));
  const tN=c=>new Set(all.filter(r=>r.date>=c).map(r=>r.team_id)).size;const WC=tN(W2)>=10?W2:tN(SPCUT)>=10?SPCUT:'';const rs=WC?all.filter(r=>r.date>=WC):all;
  const nt=new Set(rs.map(r=>r.team_id)).size;if(!nt){nEl.textContent='Sin sets publicados.';return;}
  const inWin=r=>!WC||r.date>=WC;
  const sps=SPRC.filter(r=>r.familia===a&&r.hp!=='');const spWin=(arr)=>{const a2=arr.filter(r=>spISO(r)>=W2);return a2.length>=3?[a2,W2]:[arr,SPCUT];};
  nEl.innerHTML='Sets de <b>'+nt+'</b> equipos del Top 32 · '+WLAB(WC)+(WC!==W2?' <span class="muted">(menos de 10 equipos en las últimas 2 semanas'+(WC?'':' y en las 4')+')</span>':'');
  const g={};rs.forEach(r=>{const f=formOf(r);(g[f]=g[f]||[]).push(r);});
  const cnt=arr=>{const c={};arr.forEach(v=>{if(v)c[v]=(c[v]||0)+1;});return Object.entries(c).sort((x,y)=>y[1]-x[1]);};
  const mvs=r=>[...new Set([r.move1,r.move2,r.move3,r.move4].filter(Boolean))];
  const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
  const mem=Object.entries(g).map(([f,L])=>({f,L,te:new Set(L.map(r=>r.team_id)).size})).filter(o=>o.te/nt>=0.1).sort((x,y)=>y.te-x.te);if(!mem.length)return;
  if(!mem.some(o=>o.f===BLDSEL[a]))BLDSEL[a]=mem[0].f;
  const strip=el('div','blstrip');strip.setAttribute('role','tablist');const card=el('article','bk');
  mem.forEach(o=>{const b=el('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',o.f===BLDSEL[a]);b.setAttribute('aria-label',formName(o.f));b.title=formName(o.f);b.appendChild(img(o.f,o.f.includes('-Mega')?'mega':''));b.appendChild(el('small',null,Math.round(o.te/nt*100)+'%'));
    b.addEventListener('click',()=>{BLDSEL[a]=o.f;[...strip.children].forEach(x=>x.setAttribute('aria-selected',x===b));fill(o);});strip.appendChild(b);});
  box.appendChild(strip);box.appendChild(card);
  function fill({f,L,te}){card.textContent='';const n=L.length;
    // ---- cabecera: sprite grande, nombre, objeto · habilidad · naturaleza
    const hd=el('header','bk-h');const sp=img(f,f.includes('-Mega')?'mega':'');sp.className=(sp.className+' bk-sp').trim();hd.appendChild(sp);
    const ttl=el('div','bk-t');ttl.appendChild(el('h3',null,esc(formName(f))));ttl.appendChild(el('p','bk-sub','En '+te+' de '+nt+' equipos de la familia'));
    const it=cnt(L.map(r=>r.item)),ab=cnt(L.map(r=>r.ability)),na=cnt(L.map(r=>r.nature));
    const kit=el('div','bk-kit');
    const opt=(lab,e,isItem,isNat)=>{const w=el('div','kv');w.appendChild(el('span','kv-k',lab));const v=el('div','kv-v');
      e.filter(([,k])=>k/n>=0.05).slice(0,3).forEach(([x,k],idx)=>{const c=el('span','kv-o'+(idx?' alt':''));if(isItem)c.appendChild(itemImg(x));c.appendChild(document.createTextNode(x));
        if(isNat&&NATX[x])c.appendChild(el('small','nat','+'+NATX[x][0]+' −'+NATX[x][1]));if(k<n)c.appendChild(el('small','pc',Math.round(k/n*100)+'%'));c.title=x+': '+k+' de '+n;v.appendChild(c);});w.appendChild(v);return w;};
    kit.appendChild(opt('Objeto',it,1));if(ab.length)kit.appendChild(opt('Habilidad',ab));kit.appendChild(opt('Naturaleza',na,0,1));hd.appendChild(ttl);hd.appendChild(kit);
    // copiar
    const key=r=>[r.item,r.ability,r.nature,...mvs(r).sort()].join('|');const ms=cnt(L.map(key));const [mk,mv]=ms[0];const ex=L.find(r=>key(r)===mk);
    const spF=sps.filter(r=>r.forma===f);const exS=spF.filter(r=>r.nature===ex.nature&&r.item===ex.item);const spr=cnt(exS.map(r=>r.spread))[0];const src=spr?exS.find(r=>r.spread===spr[0]):null;
    const cb=el('button','bk-cp','Copiar set');cb.type='button';cb.title='Set exacto que más se repite ('+mv+' de '+n+') en formato Showdown'+(src?', con el spread publicado más común para ese objeto y naturaleza':', sin stat points publicados para este set');
    cb.addEventListener('click',()=>copyText(sdSet(Object.assign({},ex,{forma:f},src?{hp:src.hp,atk:src.atk,def_:src.def_,spa:src.spa,spd:src.spd,spe:src.spe}:{hp:0,atk:0,def_:0,spa:0,spd:0,spe:0})),cb));hd.appendChild(cb);card.appendChild(hd);
    const body=el('div','bk-b');const L1=el('div','bk-c'),R1=el('div','bk-c');body.appendChild(L1);body.appendChild(R1);card.appendChild(body);
    // ---- movimientos: 4 huecos
    const mc=cnt(L.flatMap(mvs));const fx=mc.filter(([,k])=>k/n>=0.9).slice(0,4);const flex=mc.filter(([,k])=>k/n<0.9&&k/n>=0.05);const free=4-fx.length;
    L1.appendChild(el('h4','bk-k','Movimientos'));const sl=el('div','bk-mv');
    fx.forEach(([v,k])=>{const d=el('div','mv fx',esc(v)+(k<n?'<small>'+Math.round(k/n*100)+'%</small>':''));d.title=v+': '+k+' de '+n;sl.appendChild(d);});
    if(free>0&&flex.length){const d=el('div','mv fl'+(free>=2&&flex.length>3?' wide':''));d.style.gridColumn=free>=2?'1 / -1':'auto';d.appendChild(el('span','mv-l',free===1?'Último hueco':'Últimos '+free+' huecos'));
      flex.slice(0,8).forEach(([v,k])=>{const o=el('div','mv-o');const bar=el('i');bar.style.width=Math.round(k/n*100)+'%';o.appendChild(bar);bar.style.width='calc((100% - 16px) * '+(k/n).toFixed(3)+')';o.appendChild(el('span',null,esc(v)));o.appendChild(el('small',null,Math.round(k/n*100)+'%'));o.title=v+': '+k+' de '+n;d.appendChild(o);});sl.appendChild(d);}
    L1.appendChild(sl);
    // ---- distinto al resto
    let dxEl=null;const rest=S0.filter(r=>!tids.has(r.team_id)&&formOf(r)===f&&inWin(r));const nr=rest.length;
    if(nr>=8){const share=(arr,v)=>arr.filter(x=>x===v).length;const diffs=[];
      [[L.map(r=>r.item),rest.map(r=>r.item)],[L.map(r=>r.nature),rest.map(r=>r.nature)]].forEach(([A,B])=>cnt(A.concat(B)).forEach(([v])=>{const pa=share(A,v)/n,pb=share(B,v)/nr;if(Math.abs(pa-pb)>=0.2)diffs.push([v,pa,pb]);}));
      const MA=L.map(mvs),MB=rest.map(mvs);cnt(MA.flat().concat(MB.flat())).forEach(([v])=>{const pa=MA.filter(x=>x.includes(v)).length/n,pb=MB.filter(x=>x.includes(v)).length/nr;if(Math.abs(pa-pb)>=0.2)diffs.push([v,pa,pb]);});
      diffs.sort((x,y)=>Math.abs(y[1]-y[2])-Math.abs(x[1]-x[2]));
      if(diffs.length){const DX=el('div','bk-c bk-dx');DX.appendChild(el('h4','bk-k','Distinto a '+formName(f)+' en otras familias'));const ul=el('div','bk-df');
        diffs.slice(0,5).forEach(([v,pa,pb])=>{const d=el('div','df');d.appendChild(el('span','df-n',esc(v)));const tr=el('div','df-t');const a1=el('i','a');a1.style.left=(pb*100)+'%';const a2=el('i','b'+(pa>pb?' up':' dn'));a2.style.left=(pa*100)+'%';const ln=el('i','ln');ln.style.left=Math.min(pa,pb)*100+'%';ln.style.width=Math.abs(pa-pb)*100+'%';tr.appendChild(ln);tr.appendChild(a1);tr.appendChild(a2);d.appendChild(tr);
          d.appendChild(el('span','df-v','<b class="'+(pa>pb?'pos':'neg')+'">'+Math.round(pa*100)+'%</b> <small>vs '+Math.round(pb*100)+'%</small>'));d.title=v+': '+Math.round(pa*100)+'% aquí ('+n+' sets) frente a '+Math.round(pb*100)+'% en otras familias ('+nr+' sets)';ul.appendChild(d);});
        DX.appendChild(ul);dxEl=DX;}}
    // ---- stat points: barras 0–32
    const allF=SPRC.filter(r=>r.forma===f&&r.hp!=='');const [pool0,pw0]=spWin(spF),own=pool0.length>=1;const [pool,pw]=own?[pool0,pw0]:spWin(allF);
    const oth=allF.filter(r=>spISO(r)>=pw&&!pool.includes(r));const LF=ladFor(f);const lad=LF&&LF.rows.length?LF.r:null;const lad1=lad?[LF.rows[0].p,...LF.rows[0].v]:null;
    R1.appendChild(el('h4','bk-k','Stat points'));
    if(pool.length||lad1){const KS=['hp','atk','def_','spa','spd','spe'],LS=['HP','Atk','Def','SpA','SpD','Spe'];const av=rs2=>KS.map(k=>rs2.reduce((s2,r)=>s2+(+r[k]||0),0)/rs2.length);
      const A=pool.length?av(pool):null,B=own&&oth.length>=3?av(oth):null,Lv=lad1?lad1.slice(1).map(Number):null;
      const ch=el('div','spx'+(pool.length&&pool.length<5?' few':''));
      LS.forEach((lab,i)=>{const row=el('div','spx-r');row.appendChild(el('span','spx-l',lab));const tr=el('div','spx-t');
        if(A){const b=el('i','bar');b.style.width=(A[i]/32*100)+'%';tr.appendChild(b);}
        if(B){const t=el('i','tk');t.style.left=(B[i]/32*100)+'%';tr.appendChild(t);}
        if(Lv){const d=el('i','dm');d.style.left=(Lv[i]/32*100)+'%';tr.appendChild(d);}
        row.appendChild(tr);row.appendChild(el('b','spx-v',A?String(Math.round(A[i])):'–'));
        row.title=lab+': '+(A?'promedio '+(own?'de esta familia ':'de spreads recientes ')+A[i].toFixed(1):'sin spreads de torneo')+(B?' · otras familias '+B[i].toFixed(1):'')+(Lv?' · ladder #1 '+Lv[i]:'');ch.appendChild(row);});
      R1.appendChild(ch);
      const lg=el('div','spx-lg');if(A)lg.appendChild(el('span','k-bar',(own?'Esta familia':'Otros equipos con '+esc(formName(f)))+' · '+WLAB(pw)+' ('+pool.length+')'));if(B)lg.appendChild(el('span','k-tk','Otras familias ('+oth.length+')'));if(lad1){const kd=el('span','k-dm','Ladder, el más usado ('+lad1[0]+')'+(LF.tag?' · '+LF.tag.toLowerCase():''));if(LF.note)kd.title=LF.note;lg.appendChild(kd);}R1.appendChild(lg);
      if(!own&&pool.length)R1.appendChild(el('p','bk-note','Esta familia no tiene spreads de este Pokémon en las últimas 4 semanas: se muestran los de otros equipos.'));
      // velocidad típica
      const sv=pool.map(r=>+r.spe_f).filter(x=>x>0).sort((x,y)=>x-y);if(sv.length){const med=sv[Math.floor(sv.length/2)];let lo=0;while(lo<ALLSPE.length&&ALLSPE[lo]<med)lo++;
        R1.appendChild(el('p','bk-spe','Velocidad típica <b>'+med+'</b>'+(sv.length>1&&sv[0]!==sv[sv.length-1]?' <small>(de '+sv[0]+' a '+sv[sv.length-1]+')</small>':'')+' · más rápido que el '+Math.round(100*lo/ALLSPE.length)+'% de los spreads del formato'));}
      // repartos exactos más usados
      const top=cnt(pool.map(r=>r.nature+'|'+r.spread)).slice(0,3);
      if(top.length||lad){const dt=el('details','bk-ex');dt.appendChild(el('summary',null,'Repartos exactos'));const gr=el('div','bk-exg');dt.appendChild(gr);
        const cell=v=>'<td class="'+(+v?'':'z')+'">'+(+v?v:'·')+'</td>';
        const mk=(title,vel)=>{const w=el('div','bk-exw');w.appendChild(el('h5',null,title));const tb=el('table','spt');tb.innerHTML='<colgroup><col class="c0">'+'<col>'.repeat(vel?7:6)+'</colgroup><thead><tr><th></th><th>HP</th><th>Atk</th><th>Def</th><th>SpA</th><th>SpD</th><th>Spe</th>'+(vel?'<th class="vl">Vel.</th>':'')+'</tr></thead>';const bd=el('tbody');tb.appendChild(bd);w.appendChild(tb);gr.appendChild(w);return bd;};
        if(top.length){const bd=mk((own?'Esta familia':'Otros equipos con '+esc(formName(f)))+' <small>· '+WLAB(pw)+'</small>',1);
          top.forEach(([k,v])=>{const [nat,s2]=k.split('|');const ex2=pool.find(r=>r.nature===nat&&r.spread===s2);const tr=el('tr');
            const nref=pool.filter(r=>r.nature===nat&&r.spread===s2&&r.tipo==='Referencia').length;tr.innerHTML='<th><b>'+esc(nat)+'</b><small>'+v+' de '+pool.length+(nref?' · '+(nref===v?'equipo de referencia':nref+' de ref.'):'')+'</small></th>'+s2.split('/').map(cell).join('')+'<td class="vl">'+(ex2.spe_f||'–')+'</td>';
            tr.title=(ex2.hp_f!==''?'Stats: '+[ex2.hp_f,ex2.atk_f,ex2.def_f,ex2.spa_f,ex2.spd_f,ex2.spe_f].join(' / ')+'. ':'')+'Equipos: '+[...new Set(pool.filter(r=>r.nature===nat&&r.spread===s2).map(r=>(r.puesto?r.puesto+'.º ':'')+r.event+' ('+fmtDate(spISO(r))+')'))].slice(0,6).join(' · ');bd.appendChild(tr);});}
        if(lad){const bd=mk('Ladder <small>· '+esc(LF.nats)+(LF.tag?' · <span class="ladtag" title="'+esc(LF.note)+'">'+LF.tag+'</span>':'')+'</small>',0);
          LF.rows.forEach(o=>{const tr=el('tr');tr.innerHTML='<th><b>'+o.p+'</b><small>de la ladder</small></th>'+o.v.map(cell).join('');bd.appendChild(tr);});}
        card.appendChild(dt);}
    }else R1.appendChild(el('p','bk-note','Sin stat points publicados ni datos de ladder.'));
    if(dxEl){L1.appendChild(dxEl);const a1=Math.abs(L1.offsetHeight-R1.offsetHeight);R1.appendChild(dxEl);const a2=Math.abs(L1.offsetHeight-R1.offsetHeight);if(a1<a2)L1.appendChild(dxEl);}
    const ex0=card.querySelector('.bk-ex');if(ex0)card.appendChild(ex0);}
  fill(mem.find(o=>o.f===BLDSEL[a]));}
function famFicha(a){const box=document.getElementById('fam-x');if(!box)return;box.textContent='';if(!a)return;
  const r=C.rank.find(x=>x.arquetipo===a),me=MXS.find(o=>o.a===a),cv=CONV[a],fi=FAMINFO[a]||{};
  const hd=document.createElement('div');hd.className='famhd';hd.appendChild(img(FORM_A(a)));const t=document.createElement('div');const h=document.createElement('h3');arqLabel(h,a);t.appendChild(h);hd.appendChild(t);box.appendChild(hd);
  const st=document.createElement('div');st.className='famst';const tile=(k,v,cls,title)=>{const d=document.createElement('div');if(title)d.title=title;d.innerHTML='<span>'+k+'</span><b class="'+(cls||'')+'">'+v+'</b>';st.appendChild(d);};
  if(r){tile('Equipos en el Top 32',r.equipos);tile('Top 8 · títulos',r.top8+' · '+r.titulos);}
  if(me){tile('Win rate (campo)',pct(me.wr),me.n<300?'lowss':'',me.n.toLocaleString('es')+' partidas sin espejos');tile('Vs esperado',(me.adj>0?'+':'')+(me.adj*100).toFixed(1)+' pts',(me.adj>0.02?'pos':me.adj<-0.02?'neg':'')+(me.n<300?' lowss':''));}
  if(cv)tile('Llega al Top 32',cv.rel.toFixed(1).replace('.',',')+'×',(cv.rel>=1.25?'pos':cv.rel<=0.8?'neg':'')+(cv.field<40?' lowss':''),cv.t32+' de '+cv.field+' equipos en el Top 32 de los regionales (media de las familias = 1,0×)');
  box.appendChild(st);
  const cols=document.createElement('div');cols.className='famcols';const CK={'Núcleo':'c-core','Le gana a':'c-win','Le cuesta contra':'c-lose','Mejores equipos':'c-best','Noticias':'c-news'};const col=(title)=>{const d=document.createElement('div');d.className=CK[title]||'';const h4=document.createElement('h4');h4.textContent=title;d.appendChild(h4);cols.appendChild(d);return d;};
  const core=[...(CORE[a]||[])].filter(x=>!(CORE[a]||new Set()).has(x+'-Mega'));const cc=col('Núcleo');if(core.length){const an=(D.anatomia||[]).find(o=>o.a===a);const ms=an?an.fixed.map(x=>x.f):core;cc.appendChild(teamEl(ms.join(' / '),new Set(ms)));const n=document.createElement('p');n.className='note';n.textContent='Van en el 85% o más de sus equipos. El resto cambia según la variante (abajo).';cc.appendChild(n);}
  const mr=MX.m.filter(x=>x[0]===a&&x[1]!==a&&x[1]!=='Otros'&&x[2]>=15).map(([x,b,n,w,e])=>({b,n,w,adj:(w-e)/n})).sort((x,y)=>y.adj-x.adj);
  const line=(o,box2)=>{const d=document.createElement('div');d.className='mxl'+(o.n<40?' lowss':'');d.appendChild(img(FORM_A(o.b)));const s2=document.createElement('span');s2.textContent=arqName(o.b);d.appendChild(s2);const v=document.createElement('span');v.className='v '+(o.adj>0?'pos':'neg');v.innerHTML=(o.adj>0?'+':'')+Math.round(o.adj*100)+' pts<small>'+o.w+'-'+(o.n-o.w)+'</small>';d.appendChild(v);d.title=o.n+' partidas';box2.appendChild(d);};
  const gw=col('Le gana a');mr.filter(o=>o.adj>0).slice(0,4).forEach(o=>line(o,gw));if(!gw.querySelector('.mxl'))gw.insertAdjacentHTML('beforeend','<p class="note">Sin cruces claros a favor.</p>');
  const gl=col('Le cuesta contra');mr.filter(o=>o.adj<0).reverse().slice(0,4).forEach(o=>line(o,gl));if(!gl.querySelector('.mxl'))gl.insertAdjacentHTML('beforeend','<p class="note">Sin cruces claros en contra.</p>');
  const tp=col('Mejores equipos');const tw=document.createElement('div');tw.className='famtm';C.topg.filter(x=>x.arquetipo===a).slice(0,3).forEach(x=>{const b=x.rs[0];const d=document.createElement('div');d.className='r';d.innerHTML='<small>'+b.place+'.º '+esc(b.event)+' · '+esc(b.player)+'</small>';d.appendChild(teamEl(x.mons,CORE[a],b.team_id));tw.appendChild(d);});tp.appendChild(tw);
  const nw=AR.map((e,i)=>({e,i})).filter(({e})=>(e.s||[]).some(x=>(x.t==='arq'&&x.n===a)||(x.t==='famhas'&&x.a===a))||(e.t+' '+(e.dato||'')).includes(arqName(a)));
  if(nw.length){const nc=col('Noticias');const l=document.createElement('div');l.className='famnw';nw.slice(0,5).forEach(({e,i})=>{const b=document.createElement('button');b.type='button';b.innerHTML='<small>'+esc(e.dt)+'</small><br>'+esc(e.t);b.addEventListener('click',()=>{nav('tendencias');setTimeout(()=>{if(window.arGo)window.arGo(i);},150);});l.appendChild(b);});nc.appendChild(l);}
  box.appendChild(cols);}

/* ---------- Ficha de equipo ---------- */
const SBT={};S0.forEach(r=>{(SBT[r.team_id]=SBT[r.team_id]||[]).push(r);});
const dlgT=document.getElementById('tm-dlg');
window.openTeam=(tid,X)=>{const r=X?X.r:E0.find(x=>x.team_id===tid);if(!r)return;const sets=X?X.sets:(SBT[tid]||[]);const mons=r.mons.split(' / ');const fam=X?X.fam:(AQM[tid]||'');
  const tt=document.getElementById('tm-t');tt.textContent=r.place+'.º '+r.event+' · ';const pk=pnz(r),po=PLAYERS[pk];if(po&&po.rs.length>1){const a=document.createElement('button');a.type='button';a.className='plink';a.textContent=r.player;a.title='Ver sus '+po.rs.length+' resultados';a.addEventListener('click',()=>{dlgT.close();openPlayer(pk);});tt.appendChild(a);}else tt.appendChild(document.createTextNode(r.player));
  const sub=document.getElementById('tm-s');sub.textContent='';if(fam==='Otros')sub.appendChild(document.createTextNode('Sin familia'));else arqLabel(sub,fam||'Otros (menos de 5 equipos)');sub.appendChild(document.createTextNode(' · '+fmtDate(r.date)+' · '+(+r.attendance).toLocaleString('es')+' jugadores'+(r.rating?' · rating '+r.rating:'')));
  const b=document.getElementById('tm-b');b.textContent='';const core=CORE[fam];
  const order=sets.length?sets:mons.map(m=>({pokemon:baseOf(m)}));
  order.forEach(x=>{const f=mons.find(m=>baseOf(m)===baseOf(x.forma||x.pokemon))||x.forma||x.pokemon;const c=document.createElement('div');c.className='tset';
    const th=document.createElement('div');th.className='th';th.appendChild(img(f,[f.includes('-Mega')?'mega':'',core&&(core.has(f)||core.has(baseOf(f)))?'core':''].filter(Boolean).join(' ')));const nm=document.createElement('div');nm.innerHTML='<b>'+esc(formName(f))+'</b>'+(x.ability?'<br><small>'+esc(x.ability)+(x.nature?' · '+esc(x.nature):'')+'</small>':'')+(x.sp?'<br><small class="mono" title="Stat points HP/Atk/Def/SpA/SpD/Spe">'+esc(x.sp)+'</small>':'');th.appendChild(nm);c.appendChild(th);
    if(x.item){const it=document.createElement('div');it.className='it2';it.appendChild(itemImg(x.item));it.appendChild(document.createTextNode(x.item));c.appendChild(it);}
    const mv=[x.move1,x.move2,x.move3,x.move4].filter(Boolean);if(mv.length){const ul=document.createElement('ul');mv.forEach(m=>{const li=document.createElement('li');li.textContent=m;ul.appendChild(li);});c.appendChild(ul);}
    const k=pkKey(f);if(k){const a=document.createElement('button');a.type='button';a.className='arm';a.textContent='Ficha del Pokémon →';a.addEventListener('click',()=>{dlgT.close();goPk(k);});c.appendChild(a);}
    b.appendChild(c);});
  const ft=document.getElementById('tm-f');ft.textContent=sets.length?'':(X?'El jugador solo publicó la pantalla de resultado.':'Este equipo no tiene sets publicados en los datos.');if(sets.length){const cb=document.createElement('button');cb.type='button';cb.className='cpbtn';cb.textContent='Copiar equipo (Showdown)';cb.title='Sin stat points: las listas abiertas no los publican';cb.addEventListener('click',()=>copyText(order.map(x=>{const f=mons.find(m=>baseOf(m)===baseOf(x.forma||x.pokemon))||x.forma||x.pokemon;return sdName(f)+(x.item?' @ '+x.item:'')+'\n'+(x.ability?'Ability: '+x.ability+'\n':'')+'Level: 50\n'+(x.nature?x.nature+' Nature\n':'')+[x.move1,x.move2,x.move3,x.move4].filter(Boolean).map(m=>'- '+m).join('\n');}).join('\n\n')+'\n',cb));ft.appendChild(cb);ft.appendChild(document.createTextNode(' '));}if(r.paste){const a=document.createElement('a');a.href=r.paste;a.target='_blank';a.rel='noopener';a.textContent=/pokedata/.test(r.paste)?'Ver la lista en pokedata ↗':/x\.com/.test(r.paste)?'Ver el post ↗':'Ver el paste original ↗';if(ft.textContent)ft.appendChild(document.createTextNode(' '));ft.appendChild(a);}
  if(dlgT.showModal)dlgT.showModal();else dlgT.setAttribute('open','');};
document.querySelectorAll('.dlg').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close();});});
document.getElementById('gl-btn').addEventListener('click',()=>{const d=document.getElementById('gl-dlg');if(d.showModal)d.showModal();else d.setAttribute('open','');});

/* ---------- Ficha de jugador ---------- */
/* player_id viene de data2/jugadores.csv: une variantes de tildes y alias de la misma persona */
const PNAME=D.jugadores||{};const pnz=r=>r.player_id||r.player;
const PLAYERS={};E0.forEach(r=>{const k=pnz(r);const o=PLAYERS[k]=PLAYERS[k]||{key:k,name:PNAME[k]||r.player,rs:[]};o.rs.push(r);});
Object.values(PLAYERS).forEach(o=>o.rs.sort(cmpRes));
function openPlayer(k){const o=PLAYERS[k];if(!o)return;const d=document.getElementById('pl-dlg');document.getElementById('pl-t').textContent=o.name;
  const t8=o.rs.filter(r=>+r.place<=8).length,ti=o.rs.filter(r=>+r.place===1).length;const fam={};o.rs.forEach(r=>{const a=AQM[r.team_id];if(a&&!a.startsWith('Otros'))fam[a]=(fam[a]||0)+1;});
  document.getElementById('pl-s').textContent=o.rs.length+' resultados en el Top 32 · '+t8+' en Top 8'+(ti?' · '+ti+(ti===1?' título':' títulos'):'')+(Object.keys(fam).length?' · juega sobre todo '+Object.entries(fam).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([a])=>arqName(a)).join(' y '):'');
  const b=document.getElementById('pl-b');b.textContent='';o.rs.forEach(r=>{const row=document.createElement('div');row.className='plr';const h=document.createElement('div');h.className='plh';
    h.innerHTML='<b>'+r.place+'.º '+esc(r.event)+'</b><small>'+fmtDate(r.date)+' · '+(+r.attendance).toLocaleString('es')+' jugadores</small>';const a=AQM[r.team_id]||'Otros (menos de 5 equipos)';const sm=document.createElement('small');arqLabel(sm,a);h.appendChild(sm);row.appendChild(h);
    row.appendChild(teamEl(r.mons,CORE[a],r.team_id));b.appendChild(row);});
  if(d.showModal)d.showModal();else d.setAttribute('open','');}
window.openPlayer=openPlayer;

/* ---------- Buscador global ---------- */
(()=>{const inp=document.getElementById('gs'),res=document.getElementById('gs-res');const nz=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const IDX=[];Object.keys(C.setd.n).forEach(k=>IDX.push({k:'Pokémon',l:disp(k),ic:k,go:()=>goPk(k)}));
  ra.forEach(r=>IDX.push({k:'Familia',l:arqName(r.arquetipo),ic:FORM_A(r.arquetipo),go:()=>goFam(r.arquetipo)}));
  Object.values(PLAYERS).forEach(o=>{const b=o.rs[0];IDX.push({alt:[...new Set(o.rs.map(r=>r.player))].join(' '),k:o.rs.length>1?o.rs.length+' resultados · mejor '+b.place+'.º '+b.event:b.place+'.º '+b.event,l:o.name,ic:b.mons.split(' / ')[0],go:()=>o.rs.length>1?openPlayer(o.key):window.openTeam(b.team_id)});});
  EVL.forEach(ev=>IDX.push({k:'Torneo',l:ev,ic:'',go:()=>{nav('equipos');setTimeout(()=>{evSel.value=ev;draws.equipos();document.getElementById('evd-card').scrollIntoView({behavior:'smooth',block:'start'});},80);}}));
  IDX.forEach(o=>o.n=nz(o.l)+(o.alt?' '+nz(o.alt):''));let hits=[],on=0;
  const close=()=>{res.hidden=true;};const pick=o=>{close();inp.value='';inp.blur();o.go();};
  const draw=()=>{res.textContent='';hits.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','option');if(i===on)b.classList.add('on');if(o.ic&&sprite(o.ic))b.appendChild(img(o.ic));const t=document.createElement('span');t.textContent=o.l;b.appendChild(t);const k=document.createElement('small');k.textContent=o.k;b.appendChild(k);b.addEventListener('mousedown',e=>{e.preventDefault();pick(o);});res.appendChild(b);});res.hidden=!hits.length;};
  inp.addEventListener('input',()=>{const q=nz(inp.value.trim());on=0;if(q.length<2){hits=[];draw();return;}hits=IDX.filter(o=>o.n.includes(q)).sort((a,b)=>(a.n.startsWith(q)?0:1)-(b.n.startsWith(q)?0:1)||a.l.length-b.l.length).slice(0,8);draw();});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){on=Math.min(hits.length-1,on+1);draw();e.preventDefault();}else if(e.key==='ArrowUp'){on=Math.max(0,on-1);draw();e.preventDefault();}else if(e.key==='Enter'&&hits[on]){pick(hits[on]);e.preventDefault();}else if(e.key==='Escape'){close();}});
  inp.addEventListener('blur',()=>setTimeout(close,120));})();

let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const cur=CUR;if(['tend-uso','tend-sets','stat-points','rendimiento','matchups'].includes(cur))draws[cur]();},150);});
/* Secciones plegables: cada tarjeta con título se puede contraer; se recuerda en este navegador */
(()=>{const KEY='vgc-mc-plegadas';let st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}};
  document.querySelectorAll('.pg .card').forEach(c=>{const h=c.firstElementChild;if(!h)return;const foc=h.classList.contains('focus')&&h.querySelector('h2');if(h.tagName!=='H2'&&!foc)return;
    const pg=c.closest('.pg').id.slice(2),k=pg+'|'+(foc?foc.textContent:h.textContent).trim();
    const b=document.createElement('button');b.type='button';b.className='cbtn';h.classList.add('chd');h.appendChild(b);
    const set=(col,redraw)=>{c.classList.toggle('collapsed',col);b.setAttribute('aria-expanded',String(!col));b.setAttribute('aria-label',(col?'Expandir: ':'Contraer: ')+k.split('|')[1]);b.title=col?'Expandir':'Contraer';
      if(redraw&&!col&&['tend-uso','tend-sets','stat-points','rendimiento'].includes(pg)&&draws[pg])draws[pg]();};
    set(k in st?!!st[k]:c.classList.contains('fold'));
    h.addEventListener('click',e=>{if(e.target.closest('a,select,input'))return;const col=!c.classList.contains('collapsed');st[k]=col?1:0;save();set(col,true);});});
})();

/* Tema claro / oscuro: por defecto el del sistema; la elección se recuerda en este navegador */
(()=>{const b=document.getElementById('th-btn');if(!b)return;const K='vgc-mc-tema';const cur=()=>document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
  const ico={light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'};
  const lab=()=>{const t=cur();b.innerHTML=ico[t]+'<span>'+(t==='light'?'Oscuro':'Claro')+'</span>';b.title=t==='light'?'Pasar a modo oscuro':'Pasar a modo claro';};
  const apply=(t,redraw)=>{document.documentElement.dataset.theme=t;lab();if(redraw){try{window.__orb&&window.__orb();}catch(e){}if(CUR&&draws[CUR])draws[CUR]();}};
  let saved=null;try{saved=localStorage.getItem(K);}catch(e){}if(saved==='light'||saved==='dark')document.documentElement.dataset.theme=saved;lab();
  b.addEventListener('click',()=>{const t=cur()==='light'?'dark':'light';try{localStorage.setItem(K,t);}catch(e){}apply(t,true);});})();
{const tb=document.querySelector('.tabbar');const on=()=>tb.classList.toggle('stuck',tb.getBoundingClientRect().top<=0&&window.scrollY>40);window.addEventListener('scroll',on,{passive:true});on();}
applyHash();
});
