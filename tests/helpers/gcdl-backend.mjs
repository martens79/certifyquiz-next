import http from 'node:http';
// Backend sintetico di sola lettura per Cloud Digital Leader (cert 35, topic 199/200/202 come in produzione).
// Registra le richieste (/__log) per confrontare due versioni del frontend. Nessun dato reale, nessun upstream.
const COUNTS = { it: 90, en: 90, fr: 90, es: 60 };
const TOPICS = [
  { id: 199, title: 'Trasformazione digitale con Google Cloud', title_en: 'Digital transformation with Google Cloud', title_fr: 'Transformation numérique avec Google Cloud', title_es: 'Transformación digital con Google Cloud', slug_it: 'trasformazione-digitale-con-google-cloud', slug_en: 'digital-transformation-with-google-cloud', slug_fr: 'transformation-numerique-avec-google-cloud', slug_es: 'transformacion-digital-con-google-cloud' },
  { id: 200, title: 'Innovazione con i dati e Google Cloud', title_en: 'Innovation with data and Google Cloud', title_fr: 'Innovation avec les données et Google Cloud', title_es: 'Innovación con datos y Google Cloud', slug_it: 'innovazione-con-i-dati-e-google-cloud', slug_en: 'innovation-with-data-and-google-cloud', slug_fr: 'innovation-avec-les-donnees-et-google-cloud', slug_es: 'innovacion-con-datos-y-google-cloud' },
  { id: 202, title: 'Sicurezza e operazioni con Google Cloud', title_en: 'Security and operations with Google Cloud', title_fr: 'Sécurité et opérations avec Google Cloud', title_es: 'Seguridad y operaciones con Google Cloud', slug_it: 'sicurezza-e-operazioni-con-google-cloud', slug_en: 'security-and-operations-with-google-cloud', slug_fr: 'securite-et-operations-avec-google-cloud', slug_es: 'seguridad-y-operaciones-con-google-cloud' },
];
const cert = { id: 35, slug: 'google-cloud-digital-leader', name: 'Google Cloud Digital Leader', questionCount: 90, questionCountByLang: COUNTS };
let log = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  res.setHeader('content-type', 'application/json');
  const send = (body, status = 200) => { res.writeHead(status); res.end(JSON.stringify(body)); };
  if (url.pathname === '/__log') { const out = log; if (url.searchParams.has('reset')) log = []; return send(out); }
  log.push(`${req.method} ${url.pathname}${url.search}`);
  const lang = url.searchParams.get('lang') || url.searchParams.get('locale') || 'it';
  const p = url.pathname.replace(/^\/api/, '');
  const role = { 'Bearer free': false, 'Bearer premium': true }[req.headers.authorization];
  if (p === '/auth/me') return role === undefined ? send({ error: 'UNAUTHORIZED' }, 401) : send({ user: { id: role ? 2 : 1, username: 'e2e', email: 'e2e@example.test', role: 'user', premium: role } });
  if (p === '/certifications') return send([cert]);
  if (p === '/certifications/by-slug/google-cloud-digital-leader') return send(cert);
  if (p === '/certifications/google-cloud-digital-leader/resources') return send({ certification: cert, resources: { quiz: { available: true, questionCount: COUNTS[lang], topicCount: 3 }, reviews: { available: true, topicCount: 3 }, labs: { available: false, totalCount: 0 }, scenarios: { available: false, totalCount: 0, count: 0 }, guide: { available: false, pageCount: 0 }, maps: { available: false, pageCount: 0 } } });
  if (p === '/topic-pages/by-cert/google-cloud-digital-leader') return send({ topics: TOPICS });
  if (req.method !== 'GET') return send({ ok: true });
  return send({ error: 'NOT_FOUND' }, 404);
});
server.listen(Number(process.env.GCDL_BACKEND_PORT || 8470), '127.0.0.1');
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => server.close(() => process.exit(0)));
