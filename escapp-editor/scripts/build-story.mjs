// Transforme story/story.json (source structurée de l’histoire) en projet
// lisible par l’éditeur : public/story/afterwork.json.
// Usage : node scripts/build-story.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = JSON.parse(readFileSync(join(racine, "story", "story.json"), "utf8"));

const COULEURS = { Start: "#eab308", Enigme: "#3b82f6", Fin: "#10b981" };
const ARROW = { type: "arrowclosed", width: 14, height: 14, color: "#b8b2a7" };
const edgeDefaults = { type: "smoothstep", animated: true, style: { stroke: "#b8b2a7", strokeWidth: 2 }, markerEnd: ARROW };
const vide = (t) => !t || !String(t).trim();

// ---------------------------------------------------------------- scènes
const nodes = [];
const edges = [];

nodes.push({
  id: "start",
  type: "scene",
  position: { x: 80, y: 220 },
  data: {
    label: "Garde à vue (7 h)",
    kind: "Start",
    meta: "Départ · téléphone verrouillé",
    color: COULEURS.Start,
    story: src.pointDeDepart,
    durationMinutes: 0,
    items: [
      { id: "i-tel", name: "Le téléphone du héros", description: "Verrouillé. " + src.deverrouillage.motDePasse, category: "objet" },
    ],
    puzzle: {
      id: "p-deverrouillage",
      title: src.deverrouillage.titre,
      prompt: src.deverrouillage.texte,
      type: "code",
      answer: "[date de naissance complète du héros, à écrire]",
      hints: [],
      explanation: src.deverrouillage.motDePasse,
    },
  },
});

src.enveloppes.forEach((env, i) => {
  const phase = src.planDeDecouverte.phases.find((p) => p.n === env.n);
  const morceaux = [];
  if (!vide(env.intro)) morceaux.push(env.intro);
  if (phase) {
    morceaux.push(
      `Phase ${phase.n} — ${phase.titre}. Ce qu’on apprend : ${phase.apprend} Le joueur pense : ${phase.joueurPense} Retournement : ${phase.retournement}`
    );
  }
  if (env.graines) morceaux.push(env.graines.titre + " " + env.graines.points.join(" "));
  const items = (env.pieces || []).map((p, k) => ({
    id: `i-env${env.n}-${k + 1}`,
    name: p.piece,
    description: `${env.colonnes[1]} : ${p.col2}. ${env.colonnes[2]} : ${p.col3}`,
    category: "document",
  }));
  (env.piecesEnigme?.points || []).forEach((t, k) =>
    items.push({ id: `i-env${env.n}-e${k + 1}`, name: t, description: "Pièce qui sert à l’énigme d’ouverture.", category: "document" })
  );
  const redigee = items.length > 0 || !vide(env.intro);
  nodes.push({
    id: `env-${env.n}`,
    type: "scene",
    position: { x: 80 + (i + 1) * 380, y: 220 + (i % 2 === 0 ? 70 : -30) },
    data: {
      label: `Enveloppe ${env.n} : ${env.titre}`,
      kind: "Enigme",
      meta: redigee ? `Phase ${env.n}` : `Phase ${env.n} · à écrire`,
      color: COULEURS.Enigme,
      story: morceaux.join("\n\n") || "[À écrire]",
      durationMinutes: 0,
      items,
      ...(env.ouverture
        ? {
            puzzle: {
              id: `p-env${env.n}`,
              title: `Ouvrir l’enveloppe ${env.ouverture.pour}`,
              prompt: env.ouverture.texte,
              type: "code",
              answer: env.ouverture.code,
              hints: [],
              explanation: "",
            },
          }
        : {}),
    },
  });
});

nodes.push({
  id: "accusation",
  type: "scene",
  position: { x: 80 + (src.enveloppes.length + 1) * 380, y: 220 },
  data: {
    label: "L’accusation finale",
    kind: "Fin",
    meta: vide(src.accusationFinale) ? "À écrire" : "Dénouement",
    color: COULEURS.Fin,
    story: vide(src.accusationFinale) ? "[À écrire]" : src.accusationFinale,
    durationMinutes: 0,
    items: [],
  },
});

const ordre = nodes.map((n) => n.id);
const codeAvant = { start: "Déverrouillage : date de naissance" };
src.enveloppes.forEach((e) => {
  if (e.ouverture) codeAvant[`env-${e.n}`] = e.ouverture.code;
});
for (let i = 0; i < ordre.length - 1; i++) {
  edges.push({
    id: `e-${ordre[i]}-${ordre[i + 1]}`,
    source: ordre[i],
    target: ordre[i + 1],
    label: codeAvant[ordre[i]] || "[à écrire]",
    ...edgeDefaults,
  });
}

// ---------------------------------------------------------------- fiches
const rattachement = {
  heros: ["start", "env-1", "env-5"],
  pote: ["env-3", "env-4"],
  beaufrere: ["env-1", "env-6"],
  copine: ["env-6"],
  pdg: ["env-1", "env-2"],
  veuve: ["env-1", "env-3", "env-4"],
  fils: ["env-4"],
  mafia: ["env-1", "env-2", "env-4"],
  avocat: ordre,
  maitresse: ["env-3", "env-6"],
  afterwork: ["env-1", "env-3"],
  maison: ["env-1", "env-2"],
  cellule: ["start"],
  autoroute: ["env-4"],
  hopital: ["env-4"],
  suv: ["env-1", "env-2", "env-4"],
  batte: ["env-3", "env-4"],
  telephone: ["start"],
  dingdong: ["env-3", "env-4"],
  plaque: ["env-1", "env-2"],
};
const liensParId = {};
for (const l of src.liens) (liensParId[l.de] ||= []).push({ targetId: `ent-${l.a}`, label: l.label });

const fiche = (kind) => (e) => ({
  id: `ent-${e.id}`,
  kind,
  name: e.nom,
  role: e.role,
  summary: e.texte,
  fields: {},
  links: liensParId[e.id] || [],
  sceneIds: rattachement[e.id] || [],
});
const entities = [
  ...src.personnages.map(fiche("character")),
  ...src.lieux.map(fiche("place")),
  ...src.objets.map(fiche("item")),
];

// ---------------------------------------------------------------- trame
const phase6 = src.planDeDecouverte.phases.find((p) => p.n === 6);
const police = src.pointDeDepart.match(/La police travaille[^.]*\./)?.[0] || "";
const brief = {
  pitch: src.cadreDuJeu[4],
  tone: src.cadreDuJeu[0].split(" Pas de scènes")[0],
  setting: src.pointDeDepart.split(" Une intro")[0],
  stakes: police,
  twist: src.planDeDecouverte.intro,
  ending: phase6 ? `${phase6.apprend} ${phase6.joueurPense}` : "",
};

// ---------------------------------------------------------------- carnet
const blocs = [];
let k = 0;
const add = (type, content, extra = {}) => blocs.push({ id: `blk-${++k}`, type, content, ...extra });
add("h1", src.doc.titre);
add("callout", src.doc.intro);
add("h2", "Où on en est");
src.ouEnEstOn.forEach((t) => add("todo", t.texte, { checked: !!t.fait }));
add("h2", "Le cadre du jeu");
src.cadreDuJeu.forEach((t) => add("bullet", t));
add("h2", "Le point de départ");
add("paragraph", src.pointDeDepart);
add("h2", "Les personnages");
src.personnages.forEach((p) => add("bullet", `${p.nom} : ${p.texte}`));
add("paragraph", src.entreprise);
add("h2", "La nuit");
src.nuit.forEach((n) => add("bullet", `${n.heure} : ${n.evenement}`));
add("h2", "Plan de découverte");
add("paragraph", src.planDeDecouverte.intro);
src.planDeDecouverte.phases.forEach((p) =>
  add("bullet", `${p.n}. ${p.titre} — Ce qu’on apprend : ${p.apprend} Le joueur pense : ${p.joueurPense} Le retournement : ${p.retournement}`)
);
add("paragraph", src.planDeDecouverte.regles);
add("h2", "Pièces du dossier");
add("paragraph", "Pour chaque moment de la nuit, les pièces qu’il laisse dans le dossier.");
add("h2", src.piecesMoment1.titre);
src.piecesMoment1.pieces.forEach((p) => add("bullet", `${p.piece} — Ce qu’elle montre : ${p.montre}. À quoi elle sert : ${p.sert}`));
add("h2", src.deverrouillage.titre);
add("paragraph", src.deverrouillage.texte);
add("paragraph", src.deverrouillage.motDePasse);
for (const env of src.enveloppes) {
  add("h2", `Enveloppe ${env.n} : ${env.titre}`);
  if (!vide(env.intro)) add("paragraph", env.intro);
  if (env.pieces.length === 0 && vide(env.intro)) add("callout", "[À écrire]");
  env.pieces.forEach((p) => add("bullet", `${p.piece} — ${env.colonnes[1]} : ${p.col2}. ${env.colonnes[2]} : ${p.col3}`));
  if (env.graines) {
    add("paragraph", env.graines.titre);
    env.graines.points.forEach((t) => add("bullet", t));
  }
  if (env.piecesEnigme) {
    add("paragraph", env.piecesEnigme.titre);
    env.piecesEnigme.points.forEach((t) => add("bullet", t));
  }
  if (env.ouverture) add("callout", `Pour ouvrir l’enveloppe ${env.ouverture.pour}. ${env.ouverture.texte}`);
}
add("h2", "Idées d’indices");
src.ideesDIndices.forEach((t) => add("bullet", t));
add("h2", "Questions ouvertes");
src.questionsOuvertes.forEach((t) => add("todo", t.texte, { checked: !!t.fait }));

// ---------------------------------------------------------------- sortie
const projet = {
  title: "L’Afterwork",
  pitch: brief.pitch,
  targetDuration: 60,
  nodes,
  edges,
  notesBlocks: blocs,
  entities,
  brief,
};
const version = createHash("sha1").update(JSON.stringify(projet)).digest("hex").slice(0, 12);
const sortie = { version, generatedAt: new Date().toISOString(), project: projet };
const dossier = join(racine, "public", "story");
mkdirSync(dossier, { recursive: true });
writeFileSync(join(dossier, "afterwork.json"), JSON.stringify(sortie, null, 1) + "\n");
console.log(
  `Histoire générée : version ${version} · ${nodes.length} scènes, ${edges.length} liens, ${entities.length} fiches, ${blocs.length} blocs de carnet.`
);
