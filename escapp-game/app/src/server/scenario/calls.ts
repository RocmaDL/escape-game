import "server-only";
import { normalizeCode } from "@/shared/normalize";
import type { CallLogEntry } from "@/shared/types";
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
  if (ctx.isOpen(5) && !ctx.flags.deblurred) {
    opts.push({ id: "radar", label: "La photo du radar, tu peux la déflouter ?" });
    opts.push({ id: "radar-aide", label: "Je sais pas qui ça peut être…" });
  }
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
    lines: [{ who: "sys", text: "Messagerie" }, { who: "them", text: "Salut c’est Camille ! Je suis au boulot, laisse un vocal. Mais court, s’il te plaît. Pas comme les miens." }],
    end: true,
  }),
  gaetan: (ctx) => ({
    lines: ctx.isOpen(6)
      ? [{ who: "sys", text: "Pas de réponse" }]
      : [{ who: "sys", text: "Messagerie" }, { who: "them", text: "Vous êtes bien sur la messagerie de Gaëtan. Je suis sûrement en train de faire du train miniature. Tchou tchou." }],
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
    lines: [{ who: "sys", text: "Appel refusé" }],
    end: true,
    effects: [{ deliver: ["av-refus-appel"] }],
  }),
  yannick: () => ({
    lines: [
      { who: "sys", text: "Messagerie" },
      { who: "them", text: "Yannick, Proxi d’en bas. Je suis en caisse ou en livraison de gratin, c’est selon. Laissez un message court. Les longs, je les écoute en rangeant les conserves." },
    ],
    end: true,
  }),
  josette: () => ({
    lines: [
      { who: "sys", text: "Répondeur" },
      { who: "them", text: "Bonjour, vous êtes bien chez Josette Duroc. Je ne suis pas là, ou je n’entends pas. Parlez fort après le bip. Si c’est Maxime : le cake est sur la table." },
    ],
    end: true,
  }),
  nadege: () => ({
    lines: [
      { who: "sys", text: "Messagerie" },
      { who: "them", text: "Nadège, ressources humaines de Synergex. Je suis en entretien. Laissez un message, je vous rappelle selon le motif." },
    ],
    end: true,
  }),
  dentiste: () => ({
    lines: [
      { who: "sys", text: "Répondeur" },
      { who: "them", text: "Cabinet du docteur El Yazidi, bonjour. Le cabinet est fermé le samedi. Pour un rendez-vous, rappelez lundi à partir de 8 h 30. En cas d’urgence dentaire, composez le 15." },
    ],
    end: true,
  }),
};

/**
 * Appel entrant refusé ou laissé sonner (bible §2.6 et §4.1, ton de chaque personnage) :
 * l’appelant tombe sur la messagerie de Max. Il y laisse un message vocal, écrit souvent dans
 * la foulée, et Jojo rappelle une fois quand l’appel était important (photo du radar).
 */
export interface Unanswered {
  /** Nom affiché dans Téléphone › Messagerie. */
  from: string;
  voicemail: { duration: string; transcript: string };
  /** Message écrit après le vocal. */
  msg?: { thread: string; from: string; text: string };
  /** Rappel automatique, en secondes (mises à l’échelle du jeu). */
  recall?: number;
}

export function onUnanswered(contact: string, ctx: CallCtx, reason: "declined" | "missed"): Unanswered | null {
  const declined = reason === "declined";
  if (contact === "maman") {
    return {
      from: "Maman 🙏",
      voicemail: {
        duration: "0:12",
        transcript: declined
          ? "Mon loulou, tu m’as raccroché au nez ? C’est ta mère. Bon. C’est peut-être la police qui t’oblige. Je voulais juste savoir si tu manges. Rappelle ta mère. Bisous."
          : "Mon loulou, c’est maman. Tu décroches pas, c’est pas grave, j’ai l’habitude. Je voulais te dire que je pense à toi. Et que le gratin est prêt. Rappelle ta mère.",
      },
      msg: { thread: "t-maman", from: "Maman", text: declined ? "Tu m’as raccroché au nez mon loulou 😱🙏 Rappelle ta mère. Tu manges bien au moins ?" : "Je t’ai laissé un message 🙏 Écoute-le. Tu manges bien au moins ?" },
    };
  }
  if (contact === "jojo") {
    const radar = ctx.isOpen(5) && !ctx.flags.deblurred;
    return {
      from: "Jojo le Boss",
      voicemail: radar
        ? { duration: "0:13", transcript: "Frérot, décroche ! Ton avocat m’a envoyé une photo de radar toute floue. Je peux la déflouter, mais il me faut un nom pour comparer avec ta galerie. Rappelle-moi. Bruno te fait des bisous. Enfin, elle te fait signe." }
        : { duration: "0:07", transcript: "Frérot, c’est Jojo. T’es sur messagerie, t’es nul. Rappelle-moi. Ou pas. Si, rappelle." },
      msg: radar
        ? { thread: "w-jojo", from: "Jojo", text: declined ? "Frérot tu me raccroches au nez ?? 😤 C’est pour la photo du radar ! Appelle-moi 📞" : "Frérot décroche 📞 C’est pour la photo du radar, il me faut un nom" }
        : undefined,
      recall: radar && !ctx.flags.jojoRecall ? 90 : undefined,
    };
  }
  return null;
}

/**
 * Durée de sonnerie d’un appel sortant (ms), avant que le correspondant décroche ou que la
 * messagerie réponde (SYS-80). Tonalité française : 1,5 s de sonnerie, 3,5 s de silence.
 */
export function ringMs(contact: string, ctx: CallCtx): number {
  if (contact === "maman") return 2600; // elle décroche à la première sonnerie
  if (contact === "synergex") return 3000; // serveur vocal
  if (contact === "avocat") return 4500;
  if (contact === "jojo") return 5200;
  if (contact === "gaetan" && ctx.isOpen(6)) return 16000;
  const num = contactDef(contact)?.phones[0]?.number ?? "";
  return num.startsWith("03") ? 10500 : 8000;
}

// ——— Journal d’appels d’avant la partie (Téléphone › Récents et WhatsUp › Appels).
// Une seule liste, cohérente avec la messagerie (chaque message vocal a son appel manqué),
// les fils (bulles d’appel WhatsUp) et la bible (§8.2 : 14 appels de Maman entre 6:31 et
// 6:58, dont 11 avant son SMS de 6:52). iOS regroupe les appels consécutifs d’un même
// contact : Maman (6) jusqu’à 6:40, l’appel de Jojo à 6:41, puis Maman (8) jusqu’à 6:58.
type H = Omit<CallLogEntry, "contactName" | "t">;
const H: H[] = [
  { id: "ch-maman-b", contact: "maman", direction: "in", missed: true, at: "6:58", count: 8 },
  { id: "ch-jojo-b", contact: "jojo", direction: "in", missed: true, at: "6:41" },
  { id: "ch-maman-a", contact: "maman", direction: "in", missed: true, at: "6:40", count: 6 },
  { id: "ch-jojo-a", contact: "jojo", direction: "in", missed: true, at: "6:12" },
  { id: "ch-cam-n", contact: "camille", direction: "in", missed: true, at: "2:14" },
  { id: "ch-cam-h", contact: "camille", direction: "in", missed: true, at: "Hier 21:15" },
  { id: "ch-jojo-h", contact: "jojo", direction: "out", missed: false, at: "Hier 19:14", dur: "2 min" },
  { id: "ch-syn", contact: "synergex", direction: "in", missed: true, at: "Hier 18:52" },
  { id: "ch-yan", contact: "yannick", direction: "in", missed: false, at: "Hier 18:12", dur: "1 min" },
  { id: "ch-cam-j", contact: "camille", direction: "out", missed: false, at: "Jeu. 19:41", dur: "4 min", app: "whatsup" },
  { id: "ch-mam-m", contact: "maman", direction: "in", missed: false, at: "Mer. 19:32", dur: "23 min" },
  { id: "ch-jojo-m", contact: "jojo", direction: "out", missed: false, at: "Mar. 19:10", dur: "3 min", app: "whatsup" },
  { id: "ch-dent-2", contact: "dentiste", direction: "in", missed: true, at: "Mar. 10:05" },
  { id: "ch-dent-1", contact: "dentiste", direction: "in", missed: true, at: "Mar. 9:04" },
  { id: "ch-cam-l", contact: "camille", direction: "in", missed: false, at: "Lun. 21:12", dur: "2 min", app: "whatsup" },
  { id: "ch-gard", contact: "gardien", direction: "out", missed: false, at: "Lun. 12:40", dur: "4 min" },
  { id: "ch-jos-3", contact: "josette", direction: "in", missed: true, at: "Dim. 16:20" },
  { id: "ch-jos-2", contact: "josette", direction: "out", missed: false, at: "Dim. 14:05", dur: "38 min" },
  { id: "ch-jos-1", contact: "josette", direction: "in", missed: true, at: "Dim. 11:20" },
  { id: "ch-seb", contact: "seb", direction: "in", missed: true, at: "2026-11-19 19:58" },
  { id: "ch-hugo", contact: "hugo", direction: "in", missed: true, at: "2026-11-08 16:30", app: "whatsup", video: true },
  { id: "ch-veto", contact: "veto", direction: "in", missed: false, at: "2026-10-12 9:40", dur: "2 min" },
  { id: "ch-kev", contact: "kev", direction: "out", missed: false, at: "2026-10-03 9:12", dur: "1 min" },
  { id: "ch-mam-s", contact: "maman", direction: "in", missed: false, at: "2026-09-07 18:52", dur: "31 min" },
  { id: "ch-gar", contact: "garage", direction: "out", missed: false, at: "2026-02-10 10:05", dur: "3 min" },
  { id: "ch-jos-25", contact: "josette", direction: "in", missed: false, at: "2025-03-14 11:30", dur: "4 min" },
  { id: "ch-jos-24", contact: "josette", direction: "out", missed: false, at: "2024-12-01 11:02", dur: "47 min" },
];
export const CALL_HISTORY: CallLogEntry[] = H.map((h) => ({ ...h, contactName: CONTACT_NAMES[h.contact] ?? h.contact, t: 0 }));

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
      : `Bonjour, vous êtes bien sur la messagerie du ${num}. Votre correspondant n’est pas disponible pour le moment. Laissez-lui un message après le bip sonore.`);
  return { lines: [{ who: "sys", text: num.startsWith("03") ? "Répondeur" : "Messagerie" }, { who: "them", text }], end: true };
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
    if (option === "radar-aide") {
      // Aide sans l’avocat (audit 07, blocage n° 3) : Jojo raisonne, sans donner le nom.
      return {
        lines: [
          { who: "me", text: "Je sais pas qui ça peut être…" },
          { who: "them", text: "Réfléchis frérot. Le fils du PDG, à l’hôpital, il répète ce que criait le conducteur : « Pourquoi elle m’a fait ça, Julie ?! ». Donc c’est un mec, et une Julie lui a fait un sale coup. T’as lu le prénom Julie où, dans ton tél ? Cherche dans tes messages d’hier soir. Après tu me donnes le nom de son mec, je compare avec ta galerie." },
        ],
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

/**
 * Défloutage du radar, mauvais nom (audit 07, blocage n° 3). Jojo distingue trois cas :
 *  - quelqu’un qui a des photos dans la galerie de Max, mais ce n’est pas le conducteur ;
 *  - quelqu’un qu’on connaît, mais sans photo à comparer (il dit pourquoi ce n’est pas lui) ;
 *  - un nom qu’il ne trouve nulle part dans la galerie.
 * Aucune réplique ne nomme Gaëtan ni ne relie Julie à Synergex (bible §10.1).
 */
const RADAR_WRONG: [RegExp, string][] = [
  [/^(MAMAN|BRIGITTE|BRIGITTEDUROC|MERE|SAMERE|TAMERE|MAMERE)$/, "J’ai comparé avec ta mère. C’est pas ta mère. Heureusement."],
  [/CAMILLE/, "Camille ? Elle était de garde à l’hôpital toute la nuit, frérot. Et j’ai comparé : c’est pas elle. C’est un mec, au volant."],
  [/JOSETTE|MAMIE/, "Mamie Josette, à 1 h du mat, au volant d’un SUV jaune ? J’ai comparé avec la photo de son anniv. Non. Même si elle aurait la classe."],
  [/^(JOJO|JORDAN|JORDANVASSEUR|TOI)$/, "Moi ? J’ai comparé, par acquit de conscience. C’est pas moi : à cette heure-là je dansais avec Bruno."],
  [/^(MAX|MAXIME|MAXDUROC|MAXIMEDUROC|DUROC|MOI)$/, "Toi ? Toi t’étais perdu dans ta Clio, frérot. J’ai comparé : c’est pas toi."],
  [/BRUNO|BRUNA/, "Bruno ? Elle était avec moi toute la nuit. Et j’ai comparé : c’est pas elle. Elle, on la reconnaîtrait même floue."],
  [/BISCOTTE/, "J’ai comparé avec Biscotte. C’est pas Biscotte. Elle conduit pas, elle juge."],
  [/KELLY/, "Kelly ? Elle filmait le parking. Et j’ai comparé avec ta galerie : c’est pas elle."],
  [/STEVEN/, "Steven ? Il cherchait sa chaussure dans la fontaine à chocolat. J’ai comparé : c’est pas lui."],
  [/ENZO/, "Enzo, c’est celui qui a sauté de la voiture, frérot. Le passager. Moi je cherche le conducteur."],
  [/MARIECHRISTINE|VANDERBECK|VEUVE|HENNEQUIN/, "La femme du PDG ? Sur la vidéo de la caméra elle sort de chez elle à 1 h 36, en robe de chambre. Elle était pas au Burger Titan. Et j’ai pas sa tête dans ta galerie."],
  [/^DELATTRE$/, "Delattre ? Y en a plusieurs dans ta galerie, frérot. Donne-moi un prénom."],
  [/^JULIE/, "Julie ? J’ai aucune Julie dans ta galerie. Et réfléchis : celui qui crie « Julie », c’est le conducteur. Un mec à qui une Julie a fait un sale coup. Il me faut lui."],
  [/DEDE|ANDRE/, "Dédé ? Il cherchait la voiture, il l’avait pas. Et j’ai pas sa tête dans ta galerie."],
  [/LUCA|TOTO|CORLEONI/, "Les Corleoni ? J’ai pas leur tête dans ta galerie. Donne-moi quelqu’un que t’as en photo, frérot."],
  [/MOREL/, "Le commandant Morel ? J’ai pas sa tête dans ta galerie. Et je pirate pas la police, frérot. J’ai des principes. Peu, mais j’en ai."],
  [/GERARD|LEMOINE/, "Gérard, le monsieur de la caméra ? J’ai pas sa tête dans ta galerie. Et un SUV jaune, à son âge, il saurait même pas l’ouvrir."],
  [/PHILIPPE|PDG/, "Le PDG, c’est la victime, frérot. Et j’ai pas sa tête dans ta galerie. Donne-moi quelqu’un que t’as en photo."],
];

function radarReply(v: string, value: string): string {
  for (const [re, line] of RADAR_WRONG) if (re.test(v)) return line;
  return `« ${value} » ? Y a personne de ce nom dans ta galerie, frérot. Il me faut quelqu’un que t’as en photo dans ton tél, sinon je compare avec quoi ?`;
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

  // Défloutage du radar (« Gaëtan la Tisane » compte aussi)
  if (PUZZLES.env6.answers.includes(v) || v.includes("GAETAN")) {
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
      lines: [me, { who: "them", text: radarReply(v, value) }],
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

