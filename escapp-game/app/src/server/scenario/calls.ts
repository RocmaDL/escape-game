import "server-only";
import { normalizeCode } from "@/shared/normalize";
import type { Effect } from "./events";
import { contactDef, CONTACT_NAMES } from "./contacts";
import { PUZZLES } from "./world";

export { CONTACT_NAMES };

// Dialogues des appels. Les répliques de Jojo viennent du tableau « Les appels à Jojo »
// du document ; les autres contacts sont des [Propositions] courtes et sans indice.

export interface CallCtx {
  flags: Record<string, number>;
  isOpen: (n: number) => boolean;
  direction: "in" | "out";
}

export interface Line {
  who: "them" | "me" | "sys";
  text: string;
}

export interface DialogueResult {
  lines: Line[];
  options?: { id: string; label: string }[];
  input?: { placeholder: string } | null;
  end?: boolean;
  effects?: Effect[];
  attempt?: { puzzle: string; value: string; ok: boolean; label: string };
}

const BRUNO_LINES = [
  "Elle s’appelle Bruna. Ou Bruno. Elle fait 2 mètres, frérot. Deux mètres d’amour.",
  "On a dansé jusqu’à 6 h. Elle m’a porté pendant « Rasputin ». PORTÉ.",
  "Elle a une barbe de trois jours mais c’est la mode maintenant, non ?",
  "Ce matin elle m’a fait des lasagnes. Qui fait des lasagnes au petit-déj ? Une reine, voilà qui.",
  "Hier ? Rien vu, j’étais occupé à tomber amoureux. Demande à quelqu’un de sobre.",
];

const JOJO_GENERIC = "Moi je peux tout pirater, frangin, mais faut me donner un truc. Un Wi-Fi, un nom, une plaque. Je suis un génie, pas un voyant.";

function jojoOptions(ctx: CallCtx) {
  const opts: { id: string; label: string }[] = [];
  if (ctx.isOpen(5) && !ctx.flags.deblurred) opts.push({ id: "radar", label: "La photo du radar, tu peux la déflouter ?" });
  if (ctx.isOpen(3) && !ctx.flags.videoHacked) opts.push({ id: "camera", label: "Tu peux pirater une caméra ?" });
  opts.push({ id: "pirate", label: "Faut que tu me pirates un truc" });
  opts.push({ id: "nuit", label: "Raconte-moi ta nuit" });
  opts.push({ id: "bye", label: "Raccrocher" });
  return opts;
}

function jojoInputCtx(ctx: CallCtx): "radar" | "camera" | "generic" {
  if (ctx.isOpen(5) && !ctx.flags.deblurred) return "radar";
  if (ctx.isOpen(3) && !ctx.flags.videoHacked) return "camera";
  return "generic";
}

const SIMPLE: Record<string, (ctx: CallCtx) => DialogueResult> = {
  camille: () => ({
    lines: [{ who: "sys", text: "Messagerie" }, { who: "them", text: "Salut c’est Camille ! Je suis au boulot, laisse un vocal. Mais court, stp. Pas comme les miens. Biiip." }],
    end: true,
  }),
  gaetan: (ctx) => ({
    lines: ctx.isOpen(6)
      ? [{ who: "sys", text: "Gaëtan ne répond pas." }]
      : [{ who: "sys", text: "Messagerie" }, { who: "them", text: "Vous êtes bien sur la messagerie de Gaëtan. Je suis sûrement en train de faire du train miniature. Tchou tchou. Biiip." }],
    end: true,
  }),
  synergex: () => ({
    lines: [
      { who: "them", text: "Synergex, ensemble au-delà du possible. Tous nos conseillers sont actuellement en réflexion stratégique." },
      { who: "them", text: "Pour être mieux, tapez 1. Pour être bien, raccrochez." },
    ],
    end: true,
  }),
  avocat: () => ({
    lines: [{ who: "sys", text: "Maître Lacombe-Fontaine a refusé l’appel." }],
    end: true,
    effects: [{ deliver: ["av-refus-appel"] }],
  }),
  yannick: () => ({
    lines: [
      { who: "sys", text: "Messagerie" },
      { who: "them", text: "Yannick, Proxi d’en bas. Je suis en caisse ou en livraison de gratin, c’est selon. Laissez un message court. Les longs, je les écoute en rangeant les conserves. Biiip." },
    ],
    end: true,
  }),
  josette: () => ({
    lines: [
      { who: "sys", text: "Le fixe sonne dans le vide." },
      { who: "them", text: "Allô ? Allô ? Si c’est Maxime, le cake est sur la table. Si c’est quelqu’un d’autre, le cake aussi, mais je ne vous connais pas." },
    ],
    end: true,
  }),
  nadege: () => ({
    lines: [
      { who: "them", text: "Nadège, ressources humaines. Je suis en entretien « d’alignement ». Rappelle après, ou passe. Le tourniquet, lui, ne négocie pas." },
    ],
    end: true,
  }),
  dentiste: () => ({
    lines: [
      { who: "sys", text: "Cabinet fermé." },
      { who: "them", text: "Cabinet du docteur El Yazidi. Horaires le matin. Pour jeudi, un message suffit. Pensez à la mutuelle. Biiip." },
    ],
    end: true,
  }),
};

/**
 * Messagerie d’un contact de l’annuaire sans dialogue écrit : son annonce enregistrée
 * (`greeting`), sinon l’annonce de l’opérateur (mobile) ou du répondeur (fixe).
 */
function voicemail(contact: string): DialogueResult | null {
  const c = contactDef(contact);
  if (!c) return null;
  const num = c.phones[0]?.number ?? "";
  const text =
    c.greeting ??
    (num.startsWith("03")
      ? `Bonjour, vous êtes bien chez ${c.name.replace(/[^\p{L}\p{N}\s’'·–-]/gu, "").trim()}. Nous ne pouvons pas vous répondre pour le moment. Merci de rappeler aux heures d’ouverture.`
      : `Bonjour, vous êtes bien sur la messagerie du ${num}. Votre correspondant n’est pas disponible. Laissez un message après le bip.`);
  return { lines: [{ who: "sys", text: "Messagerie" }, { who: "them", text }], end: true };
}

export function onConnect(contact: string, ctx: CallCtx): DialogueResult {
  if (SIMPLE[contact]) return SIMPLE[contact](ctx);

  if (contact === "maman") {
    if (ctx.direction === "in") {
      return {
        lines: [{ who: "them", text: "Mon loulou ! La voisine dit que t’es à la télé ! J’ai allumé un cierge. Deux cierges. Tu veux que je t’apporte un gratin ?" }],
        options: [{ id: "oui", label: "Oui maman" }, { id: "non", label: "Non maman, ça va" }],
      };
    }
    return {
      lines: [{ who: "them", text: "Mon loulou !!! Tu es où ? On m’a dit que tu étais en prison, j’ai dit non, pas mon loulou. Pas avec l’éducation que je t’ai donnée." }],
      options: [{ id: "rassure", label: "Je vais bien, maman" }, { id: "aide", label: "Maman, tu peux m’aider ?" }],
    };
  }

  if (contact === "jojo") {
    const lines: Line[] = [];
    if (ctx.direction === "in") {
      lines.push({ who: "them", text: "Frérot, ton avocat m’a écrit. En alexandrins, je crois. Il a une photo de radar toute floue." });
      lines.push({ who: "them", text: "Je peux déflouter la photo du radar, mais il me faut un visage pour comparer. Donne-moi un nom, je cherche dans ta galerie." });
      return { lines, options: jojoOptions(ctx), input: { placeholder: "Un nom pour comparer" } };
    }
    if (!ctx.flags.jojoMet) {
      lines.push({ who: "them", text: "Frérot ! T’es où ? Moi je suis chez Bruno. Enfin chez Bruna. Enfin je sais plus, c’est compliqué mais c’est beau. Hier ? Rien vu, j’ai dansé jusqu’à 6 h." });
      return { lines, options: jojoOptions(ctx), effects: [{ flag: "jojoMet" }] };
    }
    lines.push({ who: "them", text: "Frérot ! Toujours au cachot ? Bruno te fait des bisous. Enfin, elle te fait signe. Avec sa grosse main." });
    return { lines, options: jojoOptions(ctx) };
  }

  return voicemail(contact) ?? { lines: [{ who: "sys", text: "Le numéro n’est pas attribué." }], end: true };
}

export function onChoose(contact: string, option: string, ctx: CallCtx, turn: number): DialogueResult {
  if (contact === "maman") {
    if (option === "oui" || option === "non") {
      return {
        lines: [
          { who: "me", text: option === "oui" ? "Oui maman." : "Non maman, ça va." },
          { who: "them", text: "Je l’apporte quand même. Tu manges bien au moins ? Bon je te laisse, j’ai un cierge sur le feu." },
        ],
        end: true,
      };
    }
    if (option === "rassure") {
      return {
        lines: [{ who: "me", text: "Je vais bien, maman." }, { who: "them", text: "Tu manges bien au moins ? Bon je te laisse, j’ai un cierge sur le feu. Bisous mon loulou 🙏" }],
        end: true,
      };
    }
    if (option === "aide") {
      return {
        lines: [
          { who: "me", text: "Maman, tu peux m’aider ?" },
          { who: "them", text: "Bien sûr ! Je partage sur Facebouc que tu es innocent. 1 partage = 1 prière. Bisous mon loulou 🙏" },
        ],
        end: true,
      };
    }
  }

  if (contact === "jojo") {
    if (option === "bye") return { lines: [{ who: "me", text: "Je te laisse." }, { who: "them", text: "Ciao frérot ! Bisous de Bruno. Enfin de Bruna. Enfin bisous." }], end: true };
    if (option === "nuit") {
      return { lines: [{ who: "me", text: "Raconte-moi ta nuit." }, { who: "them", text: BRUNO_LINES[turn % BRUNO_LINES.length] }], options: jojoOptions(ctx) };
    }
    if (option === "camera") {
      return {
        lines: [{ who: "me", text: "Tu peux pirater une caméra ?" }, { who: "them", text: "Une caméra de sonnette ? C’est des passoires, ces trucs ! Donne-moi juste le nom de son réseau Wi-Fi, je te sors la vidéo." }],
        options: jojoOptions(ctx),
        input: { placeholder: "Nom du réseau Wi-Fi" },
      };
    }
    if (option === "radar") {
      return {
        lines: [{ who: "me", text: "La photo du radar, tu peux la déflouter ?" }, { who: "them", text: "Je peux déflouter la photo du radar, mais il me faut un visage pour comparer. Donne-moi un nom, je cherche dans ta galerie." }],
        options: jojoOptions(ctx),
        input: { placeholder: "Un nom pour comparer" },
      };
    }
    if (option === "pirate") {
      return { lines: [{ who: "me", text: "Faut que tu me pirates un truc." }, { who: "them", text: JOJO_GENERIC }], options: jojoOptions(ctx), input: { placeholder: "Donner une info à Jojo" } };
    }
  }
  return { lines: [], end: true };
}

export function onInput(contact: string, raw: string, ctx: CallCtx): DialogueResult {
  if (contact !== "jojo") return { lines: [] };
  const value = raw.trim();
  const v = normalizeCode(value);
  const me: Line = { who: "me", text: value };
  const mode = jojoInputCtx(ctx);
  const opts = () => jojoOptions(ctx);

  // Caméra du voisin
  if (PUZZLES.video.answers.includes(v)) {
    if (mode === "camera") {
      return {
        lines: [me, { who: "them", text: "Ok… ok… j’y suis. Le mot de passe c’était « gerard1951 ». Les vieux, franchement. Je t’envoie la vidéo, mais elle est abîmée." }],
        options: opts().filter((o) => o.id !== "camera"),
        effects: [{ flag: "videoHacked" }],
        attempt: { puzzle: "video", value, ok: true, label: "Jojo" },
      };
    }
    if (ctx.flags.videoHacked) return { lines: [me, { who: "them", text: "Je te l’ai déjà envoyée, frérot. Regarde tes messages." }], options: opts() };
    return { lines: [me, { who: "them", text: "Une DingDong Cam ? Je peux, mais pour quoi faire ? Ton avocat t’a demandé quelque chose ? Reviens quand t’as une raison, j’suis en plein brunch." }], options: opts() };
  }

  // Défloutage du radar
  if (PUZZLES.env6.answers.includes(v)) {
    if (mode === "radar") {
      return {
        lines: [me, { who: "sys", text: "Un long silence." }, { who: "them", text: "…Frérot. Assieds-toi." }],
        end: true,
        effects: [{ flag: "deblurred" }, { openEnvelope: 6 }],
        attempt: { puzzle: "env6", value, ok: true, label: "Jojo" },
      };
    }
    return { lines: [me, { who: "them", text: "Gaëtan la Tisane ? Qu’est-ce que tu veux que je pirate chez lui, sa collection de trains ?" }], options: opts() };
  }

  if (mode === "radar") {
    return {
      lines: [me, { who: "them", text: "J’ai comparé avec ta mère. C’est pas ta mère. Heureusement." }],
      options: opts(),
      input: { placeholder: "Un autre nom" },
      attempt: { puzzle: "env6", value, ok: false, label: "Jojo" },
    };
  }

  if (mode === "camera") {
    let reply = "J’ai essayé, y a pas de caméra là-dessus. Il me faut le nom exact du réseau de la caméra.";
    if (v.includes("PAULETTE")) reply = "Là je suis connecté au Wi-Fi de Mamie Paulette. Elle regarde « Des chiffres et des lettres » en replay. C’est pas ça.";
    else if (v.includes("LIVEBOX")) reply = "La Livebox des Vanderbeck : 400 photos de golf et un dossier « Mes montres ». C’est pas ça.";
    else if (v.includes("FREEWIFI")) reply = "Le Wi-Fi gratuit du quartier. Y a que des pubs pour des lasagnes. C’est pas ça.";
    else if (v.includes("VOISINS")) reply = "Le mot de passe c’était « voisins ». Ironique. Mais y a pas de caméra là-dessus.";
    return {
      lines: [me, { who: "them", text: reply }],
      options: opts(),
      input: { placeholder: "Nom du réseau Wi-Fi" },
      attempt: { puzzle: "video", value, ok: false, label: "Jojo" },
    };
  }

  // Hors contexte
  let reply = JOJO_GENERIC;
  if (v === "GZ777LB") reply = "Une plaque ? Donne-la plutôt à ton avocat, moi je fais que le numérique. Le numérique et l’amour.";
  else if (v.includes("VANDERBECK")) reply = "Les Vanderbeck ? Ils mettent tout en public sur Instagrim, frérot. J’ai même pas besoin de pirater, cherche toi-même.";
  else if (v.includes("BRUNO") || v.includes("BRUNA")) reply = "Tu veux pirater mon amour ? Jamais. Elle a un cœur en or et des avant-bras en acier.";
  else if (v.includes("LABESTIA")) reply = "@labestia ? C’est sur Instagrim ça, frérot. Tape-le dans la recherche, regarde qui suit qui.";
  return { lines: [me, { who: "them", text: reply }], options: opts() };
}

