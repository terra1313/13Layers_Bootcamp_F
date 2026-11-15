/**
 * Génère tous les documents Word du projet, dans l'ordre.
 * Usage : node build-all.mjs
 */
const documents = [
  './01-presentation.mjs',
  './02-backlog-scrum.mjs',
  './03-documentation-technique.mjs',
  './04-guide-utilisateur.mjs',
  './05-journal-des-changements.mjs',
];

for (const document of documents) {
  console.log(`\n--- ${document} ---`);
  await import(document);
}

console.log('\nTous les documents ont été générés dans docs/.');
