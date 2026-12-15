#!/usr/bin/env node
/**
 * Rejoue la course à la réservation.
 *
 * Plusieurs clients demandent le même créneau au même instant. Le résultat
 * attendu est une création et des conflits — jamais deux créations, jamais
 * d'erreur serveur. La garantie ne vient pas du code applicatif mais d'une
 * contrainte d'unicité en base : c'est elle qui arbitre, et c'est elle que ce
 * script met à l'épreuve.
 *
 * Usage : node scripts/course-creneau.mjs [url-de-l-api]
 */

const API = (process.argv[2] ?? process.env.API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const CONCURRENTS = Number(process.env.CONCURRENTS ?? 6);

const ROUGE = '\u001b[31m';
const VERT = '\u001b[32m';
const GRIS = '\u001b[90m';
const GRAS = '\u001b[1m';
const FIN = '\u001b[0m';

function echouer(message) {
  process.stderr.write(`${ROUGE}✗ ${message}${FIN}\n`);
  process.exit(1);
}

async function premierCreneauLibre() {
  const reponse = await fetch(`${API}/slots?onlyAvailable=true`);

  if (!reponse.ok) {
    echouer(`GET /slots a répondu ${reponse.status}. L'API est-elle démarrée sur ${API} ?`);
  }

  const creneaux = await reponse.json();

  if (creneaux.length === 0) {
    echouer("Aucun créneau libre. Relancez le seed : docker compose exec api npm run db:seed");
  }

  return creneaux[0];
}

async function reserver(creneau, courriel) {
  const reponse = await fetch(`${API}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slotId: creneau.id,
      customerName: 'Client Simultané',
      customerEmail: courriel,
    }),
  });

  const corps = await reponse.json().catch(() => ({}));

  return { statut: reponse.status, code: corps.code ?? null };
}

const creneau = await premierCreneauLibre();
// Une adresse par exécution : le décompte final ne voit que cette course.
const courriel = `course-${Date.now()}@example.com`;

process.stdout.write(`${GRAS}Course à la réservation${FIN}\n`);
process.stdout.write(`${GRIS}  api      ${FIN}${API}\n`);
process.stdout.write(`${GRIS}  créneau  ${FIN}${creneau.id} (${creneau.startsAt})\n`);
process.stdout.write(`${GRIS}  clients  ${FIN}${CONCURRENTS} requêtes simultanées\n\n`);

// Toutes les requêtes sont lancées avant d'attendre la première : elles
// atteignent la base dans la même fenêtre, ce qui est tout l'objet du test.
const resultats = await Promise.all(
  Array.from({ length: CONCURRENTS }, () => reserver(creneau, courriel)),
);

const decompte = new Map();
for (const { statut, code } of resultats) {
  const cle = code === null ? String(statut) : `${statut} ${code}`;
  decompte.set(cle, (decompte.get(cle) ?? 0) + 1);
}

for (const [cle, nombre] of [...decompte].sort()) {
  process.stdout.write(`  ${String(nombre).padStart(2)} ×  ${cle}\n`);
}

const creees = resultats.filter((r) => r.statut === 201).length;
const conflits = resultats.filter((r) => r.statut === 409 && r.code === 'SLOT_ALREADY_BOOKED').length;

const verification = await fetch(`${API}/bookings?email=${encodeURIComponent(courriel)}`);
const enregistrees = (await verification.json()).length;

process.stdout.write(`\n${GRIS}  réservations réellement enregistrées : ${FIN}${enregistrees}\n\n`);

const attendu = creees === 1 && conflits === CONCURRENTS - 1 && enregistrees === 1;

if (!attendu) {
  echouer(
    `Attendu 1 création, ${CONCURRENTS - 1} conflits et 1 enregistrement ; ` +
      `obtenu ${creees}, ${conflits} et ${enregistrees}.`,
  );
}

process.stdout.write(
  `${VERT}✓ Une seule réservation retenue. Les ${CONCURRENTS - 1} autres ont reçu 409 SLOT_ALREADY_BOOKED.${FIN}\n`,
);
