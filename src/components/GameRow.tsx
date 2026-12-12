'use client';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import type { GameWithPlayers, Team } from '@/lib/types';
import { signed, timeLeft } from '@/lib/format';
import { awaitsMe } from '@/lib/validation';

const other = (t: Team): Team => (t === 'A' ? 'B' : 'A');
const score = (g: GameWithPlayers, t: Team) => (t === 'A' ? g.score_a : g.score_b);
const href = (g: GameWithPlayers) => (g.status === 'en_cours' ? `/partie/${g.id}` : `/historique/${g.id}`);

/** Noms d'une équipe, « Toi » à la place de mon prénom. */
function names(g: GameWithPlayers, t: Team, uid: string | null) {
  return g.players.filter(p => p.team === t)
    .sort((a, b) => Number(b.profile_id === uid) - Number(a.profile_id === uid))
    .map(p => (p.profile_id === uid ? 'Toi' : p.display_name)).join(' - ');
}

/** Partie terminée, sur une ligne : de mon point de vue si j'y joue, sinon « gagnants bat perdants ». */
export function GameRow({ g, uid }: { g: GameWithPlayers; uid: string | null }) {
  const me = g.players.find(p => p.profile_id === uid);
  const tag = g.status === 'en_attente' ? <span className="gr-tag wait">en attente</span>
    : g.status === 'contestee' ? <span className="gr-tag ko">contestée</span>
    : null;

  if (!me) {
    const w = g.winner, l = other(w);
    return (
      <Link href={href(g)} className="gr-row other">
        <span className="gr-names">{names(g, w, uid)} <span className="muted">bat</span> {names(g, l, uid)}</span>
        <span className="gr-score">{score(g, w)}-{score(g, l)}</span>
        <span className="gr-end">{tag}</span>
      </Link>
    );
  }

  const won = g.winner === me.team;
  const partner = g.players.find(p => p.team === me.team && p.profile_id !== uid)?.display_name;
  const delta = g.status === 'validee' ? me.elo_delta : null;
  return (
    <Link href={href(g)} className="gr-row">
      {won ? <Check size={16} className="up" aria-label="Gagnée" /> : <X size={16} className="down" aria-label="Perdue" />}
      <span className="gr-names">avec {partner} <span className="muted">vs</span> {names(g, other(me.team), uid)}</span>
      <span className="gr-score">{score(g, me.team)}-{score(g, other(me.team))}</span>
      <span className="gr-end">
        {tag ?? (delta != null && <span className={delta >= 0 ? 'up' : 'down'}>{signed(delta)}</span>)}
      </span>
    </Link>
  );
}

/** Partie qui attend une action de ma part : le titre dit laquelle. */
export function TodoCard({ g, uid }: { g: GameWithPlayers; uid: string | null }) {
  const me = g.players.find(p => p.profile_id === uid);
  const first = me?.team ?? 'A';
  const title = g.status === 'en_cours'
    ? `En cours · ${g.target} pts · ${g.rounds.length} manche${g.rounds.length > 1 ? 's' : ''}`
    : g.status === 'contestee' ? 'Contestée · confirme si le résultat est juste'
    : awaitsMe(g, uid) ? `À confirmer · auto ${timeLeft(g.validate_deadline!)}`
    : '';
  const line = (t: Team) => (
    <div className={`gr-line ${g.status !== 'en_cours' && g.winner === t ? 'win' : ''}`}>
      <span>{names(g, t, uid)}</span>
      <span className="gr-score">{score(g, t)}</span>
    </div>
  );
  return (
    <Link href={href(g)} className={`gr-todo ${g.status === 'en_cours' ? 'live' : ''}`}>
      <div className="gr-todo-title">{title}</div>
      {line(first)}{line(other(first))}
    </Link>
  );
}

/** « Aujourd'hui », « Hier », sinon « Mardi 8 déc. » (avec l'année si ce n'est pas l'année en cours). */
export function dayLabel(iso: string) {
  const d = new Date(iso), now = new Date();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return 'Aujourd’hui';
  if (diff === 1) return 'Hier';
  const s = d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'short',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
