'use client';
import { useState } from 'react';
import { GameCard } from '@/components/GameCard';
import { Header } from '@/components/Header';
import { api } from '@/lib/data';
import { useGroup } from '@/lib/group';
import { useSession } from '@/lib/session';
import { useData } from '@/lib/useData';

/**
 * Mes parties en cours : celles dont je suis un des 4 joueurs (y compris celles lancées par un autre).
 * On crée une partie avec le + central de la barre du bas. Une partie amicale que j'ai créée
 * peut être supprimée d'ici ; une partie de groupe se supprime depuis sa fiche.
 */
export default function PartiesEnCoursPage() {
  const { uid } = useSession();
  const { groups } = useGroup();
  const groupName = (id: string | null) => ((groups?.length ?? 0) > 1 ? groups?.find(g => g.id === id)?.name : undefined);
  const { data: games } = useData(() => api.getGames(), []);
  const mine = (games ?? []).filter(g => g.status === 'en_cours' && g.players.some(p => p.profile_id === uid));
  const [err, setErr] = useState<string | null>(null);

  async function remove(id: string) {
    setErr(null);   // la confirmation se fait sur la corbeille (2 appuis)
    try { await api.deleteGame(id); }   // la liste se recharge seule (DB_EVENT)
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <>
      <Header title="Mes parties en cours" />
      <main className="main">
        {err && <p className="error">{err}</p>}
        {games && mine.length === 0 && (
          <div className="empty">Aucune partie en cours.<br />Touche <b style={{ color: 'var(--teal)' }}>+</b> pour lancer une partie.</div>
        )}
        {mine.map(g => (
          <GameCard key={g.id} g={g} uid={uid} groupName={groupName(g.group_id)}
            onDelete={!g.group_id && g.created_by === uid ? () => remove(g.id) : undefined} />
        ))}
      </main>
    </>
  );
}
