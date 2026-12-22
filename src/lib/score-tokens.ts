/**
 * Assessment e simulazioni: il server firma la serie di domande che consegna
 * (`scoreToken`) e per un utente Free corregge solo quella serie. Il token sta
 * qui, legato agli id delle domande, cosi' vale anche per una sessione ripresa
 * dallo snapshot. Non e' un segreto e non e' un'autorita': decide il server.
 */
// 'practice': domande di allenamento, usate anche dalla modalita' Esame a tempo.
export type ScorePurpose = 'assessment' | 'mock_exam' | 'practice';
type Entry = { token: string; purpose: ScorePurpose; ids: number[] };

const KEY = 'cq:score-tokens:v1';
const MAX_PER_PURPOSE = 6; // le serie di allenamento non devono sfrattare quelle d'esame
let memory: Entry[] = [];

function read(): Entry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(parsed) && parsed.length ? (parsed as Entry[]) : memory;
  } catch {
    return memory;
  }
}

export function rememberScoreToken(
  purpose: ScorePurpose,
  token: unknown,
  questions: Array<{ id: number | string }>,
) {
  if (typeof token !== 'string' || !token || !questions.length) return;
  const entry = { token, purpose, ids: questions.map((q) => Number(q.id)) };
  const others = read().filter((e) => e.token !== token);
  const same = others.filter((e) => e.purpose === purpose).slice(0, MAX_PER_PURPOSE - 1);
  memory = [entry, ...same, ...others.filter((e) => e.purpose !== purpose)];
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* resta in memoria */
  }
}

/** La serie piu' recente identica alle domande inviate, altrimenti la piu' recente che le contiene. */
export function findScoreToken(purpose: ScorePurpose, questionIds: number[]): string | undefined {
  const holds = read().filter(
    (e) => e?.purpose === purpose && questionIds.every((id) => e.ids?.includes(id)),
  );
  return (holds.find((e) => e.ids.length === questionIds.length) ?? holds[0])?.token;
}
