'use client';
import { useState } from 'react';
import { GameRow, TodoCard, dayLabel } from '@/components/GameRow';
import { Header } from '@/components/Header';
import { api } from '@/lib/data';
import { useGroup } from '@/lib/group';
import { useSession } from '@/lib/session';
import type { GameWithPlayers } from '@/lib/types';
import { useData } from '@/lib/useData';
import { awaitsMe } from '@/lib/validation';

const FRIENDLY = 'amicales';

export default function HistoriquePage() {
  const { uid } = useSession();
  const { groups, group, setGroup } = useGroup();
  const { data: allGames, error } = useData(() => api.getGames(), []);
  const [friendlyPicked, setFriendlyPicked] = useState(false);
  const [onlyMine, setOnlyMine] = useState(true);

  const games = allGames ?? [];
  const hasFriendly = games.some(g => !g.group_id);
  // sans groupe, il ne reste que les amicales
  const friendly = friendlyPicked || (groups != null && !group);
  const inScope = games.filter(g => (friendly ? !g.group_id : g.group_id === group?.id));
  const plays = (g: GameWithPlayers) => g.players.some(p => p.profile_id === uid);

  // À faire : ce qui attend ma confirmation, puis mes parties en cours
  const todo = [
    ...inScope.filter(g => awaitsMe(g, uid)),
    ...inScope.filter(g => g.status === 'en_cours' && plays(g)),
  ];
  const rest = inScope
    .filter(g => !todo.includes(g) && g.status !== 'en_cours' && (friendly || !onlyMine || plays(g)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const days: { label: string; games: GameWithPlayers[] }[] = [];
  for (const g of rest) {
    const label = dayLabel(g.created_at);
    if (days.at(-1)?.label === label) days.at(-1)!.games.push(g);
    else days.push({ label, games: [g] });
  }

  const showPicker = (groups?.length ?? 0) + Number(hasFriendly) > 1;
  const picker = showPicker ? (
    <select className="group-pick" aria-label="Groupe" value={friendly ? FRIENDLY : group?.id ?? ''}
      onChange={e => {
        if (e.target.value === FRIENDLY) { setFriendlyPicked(true); return; }
        setFriendlyPicked(false); setGroup(e.target.value);
      }}>
      {(groups ?? []).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      {hasFriendly && <option value={FRIENDLY}>Amicales</option>}
    </select>
  ) : null;

  return (
    <>
      <Header title="Historique" extra={picker} />
      <main className="main">
        {!friendly && (
          <div className="seg" role="tablist" aria-label="Parties affichées">
            <button role="tab" aria-selected={onlyMine} className={onlyMine ? 'on' : ''} onClick={() => setOnlyMine(true)}>Mes parties</button>
            <button role="tab" aria-selected={!onlyMine} className={!onlyMine ? 'on' : ''} onClick={() => setOnlyMine(false)}>Tout le groupe</button>
          </div>
        )}
        {error && <p className="error">{error}</p>}

        {todo.length > 0 && (
          <section>
            <h2 className="gr-day">À faire</h2>
            {todo.map(g => <TodoCard key={g.id} g={g} uid={uid} />)}
          </section>
        )}

        {days.map(d => (
          <section key={d.label}>
            <h2 className="gr-day">{d.label}</h2>
            <div className="gr-list">{d.games.map(g => <GameRow key={g.id} g={g} uid={uid} />)}</div>
          </section>
        ))}

        {allGames && todo.length === 0 && days.length === 0 && (
          <div className="empty">Aucune partie pour l’instant.</div>
        )}
      </main>
    </>
  );
}
