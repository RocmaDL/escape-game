"use client";

// [A2 Social] Facebouc : parodie d’un réseau social généraliste. Fil, stories, réactions (appui long),
// commentaires en feuille, groupes, profils, vidéos, amis, Marketplace, notifications, menu.
// [Social 2] Fil trié par date de fiction, dates façon Facebouc (« 12 min », « Hier, à 06:40 »),
// carte « Vos souvenirs », publicités, publication suggérée (groupe public des Magnolias), recherche,
// messagerie, avatars. Les publications viennent du serveur (éléments « post » livrés). Les répliques
// de fiction passent par sysAlert / actionSheet / hud (ui/alert.tsx).

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Item, PostComment, PostCommentsItem, PostItem, PostSlide } from "@/shared/types";
import { useGame, useView } from "../game";
import { back, close, go } from "../router";
import { StatusBar } from "../ui/common";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { AvatarImg, colorOf, fmtCount, fmtFb, hashOf, SafeImg, Sheet, SIco, T, TextSlide, useLocal, useNowMin, useToggles, whenKey } from "./social-ui";
import "./facebouc.css";
import { Sym } from "../ui/sym";

const ME = "Max Duroc";
const MAGNOLIAS = "Voisins Vigilants – Les Magnolias";
const DAY = 1440;
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const REACTIONS = [
  { id: "like", emoji: "👍", label: "J’aime", color: "#2d88ff" },
  { id: "love", emoji: "❤️", label: "J’adore", color: "#f33e58" },
  { id: "care", emoji: "🥰", label: "Solidaire", color: "#f7b125" },
  { id: "haha", emoji: "😆", label: "Haha", color: "#f7b125" },
  { id: "wow", emoji: "😮", label: "Waouh", color: "#f7b125" },
  { id: "sad", emoji: "😢", label: "Triste", color: "#f7b125" },
  { id: "angry", emoji: "😡", label: "Grrr", color: "#e9710f" },
] as const;
type ReactionId = (typeof REACTIONS)[number]["id"];

interface Group {
  name: string;
  emoji: string;
  bg: string;
  members: number;
  privacy: string;
  about: string;
  rules: [string, string][];
  people: { name: string; role?: string }[];
  /** Max est-il membre ? (par défaut : oui) */
  member?: boolean;
}

const GROUPS: Group[] = [
  {
    // Groupe public des riverains de l’allée des Magnolias : Max n’en est pas membre (il n’y
    // habite pas, il n’y était jamais allé avant la nuit) ; il lui est seulement suggéré.
    name: MAGNOLIAS, emoji: "🌸🏡", bg: "linear-gradient(135deg,#6b3fa0,#d4689b)", members: 23, privacy: "Groupe public", member: false,
    about: "Groupe d’entraide des riverains de l’allée des Magnolias. Signalements, objets trouvés, poubelles. Surtout les poubelles.",
    rules: [
      ["Soyez courtois", "On se dit bonjour, même à Gérard."],
      ["Pas de vente de tupperwares", "Monique, on t’aime, mais non."],
      ["Les chats ne sont pas des individus suspects", "Même roux. Même Caramel."],
      ["On ne publie pas les vidéos des voisins sans leur accord", "Même si on ne sait pas s’en servir."],
      ["Ce n’est pas le groupe pour ça", "Règle générale, applicable à tout. Merci."],
    ],
    people: [
      { name: "Gérard Lemoine", role: "Admin" },
      { name: "Monique R.", role: "Modératrice · a lu le règlement" },
      { name: "Paulette V.", role: "Membre depuis 2014" },
      { name: "Jean-Marc D.", role: "Membre · haie en forme de canard" },
    ],
  },
  {
    // L’immeuble de Max et Camille (bible §3) : 27 rue des Tanneurs, bâtiment B.
    name: "Résidence du Beffroi – Entraide", emoji: "🏢", bg: "linear-gradient(135deg,#2f5d50,#6aa58e)", members: 18, privacy: "Groupe privé",
    about: "Entraide des habitants de la Résidence du Beffroi, 27 rue des Tanneurs. Colis, local vélos, ascenseur.",
    rules: [
      ["Le local vélos se ferme à clé", "Toujours. Même pour cinq minutes."],
      ["Les plats déposés chez Yannick se récupèrent le jour même", "Gratins compris."],
    ],
    people: [
      { name: "Mme Khelifi", role: "Admin · local vélos" },
      { name: "Yannick (Proxi)", role: "Membre · épicerie du rez-de-chaussée" },
      { name: "M. Vercruysse", role: "Membre · 2e étage" },
      { name: ME, role: "Membre · bât. B" },
    ],
  },
  {
    name: "Amis de Jean-Pierre le pigeon 🕊️", emoji: "🕊️", bg: "linear-gradient(135deg,#4a6fa5,#9bb7cf)", members: 3, privacy: "Groupe public",
    about: "Page de soutien à Jean-Pierre, pigeon à un pied, et à son balcon d’adoption.",
    rules: [["Pas de miettes après 19 h", "Jean-Pierre a un régime."]],
    people: [{ name: "Brigitte Duroc", role: "Admin" }, { name: "Josette Duroc", role: "Membre" }, { name: ME, role: "Ajouté par sa mère" }],
  },
  {
    name: "Synergex – Team Synergie (officiel)", emoji: "✨", bg: "linear-gradient(135deg,#0a3a8c,#0a6cff)", members: 412, privacy: "Groupe privé",
    about: "Le groupe des collaborateurs. Ensemble, au-delà du possible.",
    rules: [["Restez synergiques", "Toujours."], ["Pas de mèmes sur la direction", "Kelly, c’est pour toi."]],
    people: [{ name: "Synergex", role: "Admin" }, { name: "Kelly Compta" }, { name: "Steven Stagiaire" }],
  },
  {
    name: "Promo 2017 – Sup de Co Métropole 🍻", emoji: "🎓", bg: "linear-gradient(135deg,#5e2a8c,#c2407a)", members: 61, privacy: "Groupe privé",
    about: "Les anciens de la promo 2017. Mariages, naissances, et « on se fait une bière ».",
    rules: [["On se fait une bière", "Un jour."]],
    people: [{ name: "Baptiste Lemaire", role: "Admin" }, { name: "Hugo Delcourt", role: "Membre · Dubaï" }, { name: ME, role: "Membre" }],
  },
];

// Stories Facebouc : décor sans indice (photos déjà dans le téléphone ou texte sur fond).
const STORIES: { who: string; at: string; slides: PostSlide[] }[] = [
  { who: "Brigitte Duroc", at: "Hier 7:01", slides: [{ emoji: "🌸☕", text: "Bonne journée à tous 🙏", bg: "#c2407a" }, { emoji: "🕊️", text: "Jean-Pierre est revenu ce matin", bg: "#4a6fa5" }] },
  { who: "Kelly Compta", at: "Hier 20:10", slides: [{ emoji: "🪩😂", text: "Meilleure soirée de l’année", bg: "#6e2a8c" }] },
  { who: "Synergex", at: "Hier 21:00", slides: [{ media: "buffet", text: "Synergie Disco Night ✨" }] },
  { who: "Josette Duroc", at: "Hier 15:20", slides: [{ media: "mamie", text: "J’ai trouvé le bouton story" }] },
  { who: "Au Levain de Valmont", at: "Hier 6:45", slides: [{ emoji: "🥖", text: "Pains aux noix : il en reste 2", bg: "#6b4a1e" }] },
  { who: "Rachid Benali", at: "Hier 9:12", slides: [{ emoji: "🥬🚜", text: "Récolte du vendredi", bg: "#3a7a2a" }] },
];

interface FbProfile { cover: string; bio: string; details: [string, string][]; friends: string }
const PROFILES: Record<string, FbProfile> = {
  "Brigitte Duroc": {
    cover: "linear-gradient(135deg,#c2407a,#f2a6c8)",
    bio: "Maman de Max ❤️ Mamie de cœur de Biscotte 🐱 Partagez 🙏🙏",
    friends: "1,2 k amis",
    details: [["🏠", "Habite à Valmont-sur-Deûle"], ["🍽️", "Ancienne dame de cantine à l’école Jules-Ferry"], ["🎂", "Fille de Josette Duroc"], ["👨‍👦", "Mère de Max Duroc"], ["🕊️", "Admin de « Amis de Jean-Pierre le pigeon »"]],
  },
  [ME]: {
    cover: "linear-gradient(160deg,#2a3344,#56b4e9 140%)",
    bio: "☕",
    friends: "211 amis",
    details: [["💼", "Chargé de synergie transverse junior chez Synergex (jusqu’à hier)"], ["🎓", "A étudié à Sup de Co Métropole"], ["🏠", "Habite à Valmont-sur-Deûle"], ["📍", "Originaire de Roubaix"], ["❤️", "En couple avec Camille Delattre"]],
  },
  "Josette Duroc": {
    cover: "linear-gradient(135deg,#8a5a1e,#e0b070)",
    bio: "Bonjour",
    friends: "4 amis",
    details: [["🏠", "Habite à Roubaix"], ["📱", "Sur Facebouc depuis dimanche"], ["👵", "Mère de Brigitte Duroc"]],
  },
  "Kelly Compta": {
    cover: "linear-gradient(135deg,#6e2a8c,#ff9f0a)",
    bio: "Compta le jour, stories la nuit 😂😂",
    friends: "1 204 amis",
    details: [["💼", "Comptabilité chez Synergex"], ["🌴", "Djerba 2023 pour toujours"]],
  },
  "Steven Stagiaire": {
    cover: "linear-gradient(135deg,#0a3a8c,#30d158)",
    bio: "Stagiaire @Synergex 🚀 Growth mindset",
    friends: "2 003 amis",
    details: [["💼", "Stagiaire chez Synergex depuis septembre"], ["🎓", "Business school (en cours)"], ["🚀", "Ouvert aux opportunités"]],
  },
  "Jordan Vasseur": {
    cover: "linear-gradient(135deg,#1d2633,#ffb340)",
    bio: "DJ 100 % disco · informaticien · garage de ma mère",
    friends: "318 amis",
    details: [["🏠", "Habite à Valmont-sur-Deûle"], ["🎧", "DJ chez Jojo DJ (le garage)"], ["❤️", "C’est compliqué (mais ça avance)"]],
  },
  "Camille Delattre": {
    cover: "linear-gradient(135deg,#1d2633,#ff6b81)",
    bio: "🌙",
    friends: "402 amis",
    details: [["🏥", "Infirmière aux urgences du CHU de Valmont"], ["🏠", "Habite à Valmont-sur-Deûle"], ["❤️", "En couple avec Max Duroc"]],
  },
  "Gérard Lemoine": {
    cover: "linear-gradient(135deg,#3a5a3a,#9bbf8a)",
    bio: "Retraité. Admin. Ne sait pas supprimer un commentaire.",
    friends: "38 amis",
    details: [["🏠", "Habite allée des Magnolias"], ["📹", "Propriétaire d’une caméra de sonnette"], ["🛡️", "Admin de « Voisins Vigilants – Les Magnolias »"]],
  },
};

// ————————————————————————————————— données

function usePosts() {
  const { state } = useGame();
  return useMemo(() => {
    const extra = new Map<string, PostComment[]>();
    for (const i of Object.values(state.items)) if (i.kind === "comments") extra.set((i as PostCommentsItem).post, [...(extra.get((i as PostCommentsItem).post) ?? []), ...(i as PostCommentsItem).comments]);
    return Object.values(state.items)
      .filter((i): i is PostItem => i.kind === "post" && i.app !== "instagrim")
      .map((p) => (extra.has(p.id) ? { ...p, comments: [...p.comments, ...extra.get(p.id)!] } : p))
      .sort((a, b) => whenKey(b.at) - whenKey(a.at) || b.t - a.t);
  }, [state.items]);
}

/** Le fil : trois semaines de publications d’amis et de pages, plus les suggestions ; jamais le passé ancien ni les groupes dont Max n’est pas membre. */
function useFeed() {
  const posts = usePosts();
  const nowMin = useNowMin();
  return useMemo(() => {
    const from = (Math.floor(nowMin / DAY) - 21) * DAY;
    const member = (g?: string) => !g || GROUPS.find((x) => x.name === g)?.member !== false;
    const feed = posts.filter((p) => !p.sponsored && !p.reel && (p.suggested || (member(p.group) && whenKey(p.at) >= from)));
    return { feed, ads: posts.filter((p) => p.sponsored), memories: posts.filter((p) => p.memory) };
  }, [posts, nowMin]);
}

/** Mémorise qu’une publication a été consultée (pièce du dossier), une fois par appareil. */
const viewed = new Set<string>();
function useMarkViewed() {
  const { act, identity } = useGame();
  return (id: string) => {
    const k = `${identity.code}:${identity.playerId}:${id}`;
    if (viewed.has(k)) return;
    viewed.add(k);
    void act({ type: "view", ref: id });
  };
}

// ————————————————————————————————— éléments

function Av({ name, size = 40, ring, onClick, served }: { name: string; size?: number; ring?: boolean; onClick?: () => void; served?: string }) {
  const inner = <AvatarImg k={name} served={served} size={size} className="fb-av-in" />;
  const cls = `fb-av${ring ? " ring" : ""}`;
  if (onClick) return <button className={cls} style={{ width: size, height: size }} onClick={onClick} aria-label={`Profil de ${name}`}>{inner}</button>;
  return <span className={cls} style={{ width: size, height: size }} aria-hidden>{inner}</span>;
}

const profileLink = (name: string) => (GROUPS.some((g) => g.name === name) ? `#/facebouc/groupe-${slug(name)}` : `#/facebouc/profil-${slug(name)}`);

function Header() {
  return (
    <header className="fb-hd">
      <button className="fb-logo" onClick={() => close("#/")} aria-label="facebouc — revenir à l’écran d’accueil">facebouc</button>
      <div className="fb-hd-e">
        <button className="fb-round" aria-label="Créer" onClick={() => go("#/facebouc/creer")}><SIco name="plus" size={22} stroke={2.4} /></button>
        <button className="fb-round" aria-label="Rechercher" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={21} stroke={2.4} /></button>
        <button className="fb-round has-n" data-n="4" aria-label="Messagère, 4 non lus" onClick={() => go("#/facebouc/messages")}><SIco name="comment" size={21} stroke={2.2} /></button>
      </div>
    </header>
  );
}

type Tab = "home" | "videos" | "amis" | "groupes" | "notifs" | "menu";
function TabBar({ active }: { active: Tab | null }) {
  const notifs = useNotifs();
  const { seen } = useGame();
  const fresh = notifs.filter((n) => n.t && n.t > (seen["fb-notifs"] ?? 0)).length;
  const tabs: { id: Tab; ico: ReactNode; label: string; to: string; badge?: number }[] = [
    { id: "home", ico: <SIco name={active === "home" ? "home-f" : "home"} size={25} />, label: "Accueil", to: "#/facebouc" },
    { id: "videos", ico: <SIco name="video" size={25} />, label: "Vidéos", to: "#/facebouc/videos" },
    { id: "amis", ico: <SIco name="people" size={25} />, label: "Amis", to: "#/facebouc/amis", badge: 2 },
    { id: "groupes", ico: <SIco name="group" size={25} />, label: "Groupes", to: "#/facebouc/groupes" },
    { id: "notifs", ico: <SIco name="bell" size={25} />, label: "Notifications", to: "#/facebouc/notifs", badge: fresh },
    { id: "menu", ico: <Av name={ME} size={25} />, label: "Menu", to: "#/facebouc/menu" },
  ];
  return (
    <nav className="fb-tabs" aria-label="Onglets Facebouc">
      {tabs.map((t) => (
        <button key={t.id} className={active === t.id ? "on" : ""} aria-current={active === t.id ? "page" : undefined} onClick={() => back(t.to)}>
          <span className="i">{t.ico}{!!t.badge && <b className="fb-badge">{t.badge}</b>}</span>
          <small>{t.label}</small>
        </button>
      ))}
    </nav>
  );
}

function Rich({ text }: { text: string }) {
  return <>{T(text).split(/(#[\p{L}\p{N}_]+)/u).map((t, i) => (t.startsWith("#") ? <span key={i} className="fb-hash">{t}</span> : <span key={i}>{t}</span>))}</>;
}

function PostText({ text, full }: { text: string; full?: boolean }) {
  const [open, setOpen] = useState(!!full);
  const long = text.length > 220;
  if (!text) return null;
  return (
    <div className="fb-txt">
      <Rich text={open || !long ? text : `${text.slice(0, 200).replace(/\s+\S*$/, "")}…`} />
      {long && !open && <> <button className="fb-more" onClick={() => setOpen(true)}>Voir plus</button></>}
    </div>
  );
}

function ReactionIcons({ list }: { list: string[] }) {
  return <span className="fb-ricons" aria-hidden>{list.slice(0, 3).map((e, i) => <i key={i} style={{ zIndex: 3 - i }}>{e}</i>)}</span>;
}

/** Ouvre la page liée dans le Navigateur, ou signale qu’elle ne répond pas. */
function openShare(article?: string) {
  if (article) go(`#/navigateur/${article}`);
  else void sysAlert({ title: "Impossible d’ouvrir la page", message: "La page met trop de temps à répondre. Vérifiez votre connexion (une barre de réseau)." });
}

async function postMenu(p: PostItem, hide: () => void) {
  const r = await actionSheet({
    actions: [
      { id: "save", label: "Enregistrer la publication" },
      { id: "hide", label: "Masquer la publication" },
      ...(p.author !== ME ? [{ id: "snooze", label: `Mettre ${p.author.split(" ")[0]} en veille pendant 30 jours` }] : []),
      { id: "why", label: "Pourquoi je vois cette publication ?" },
      { id: "report", label: "Signaler la publication", style: "destructive" as const },
    ],
  });
  if (r === "save") hud({ icon: "check", text: "Enregistrée" });
  if (r === "hide") hide();
  if (r === "snooze") hud({ icon: "check", text: "En veille pendant 30 jours" });
  if (r === "report") hud({ icon: "check", text: "Merci, nous allons examiner la publication" });
  if (r === "why") {
    void sysAlert({
      title: "Pourquoi je vois cette publication ?",
      message: p.sponsored ? `${p.author} souhaite toucher des personnes de plus de 25 ans à Valmont-sur-Deûle.` : p.suggested ? "Parce que vous étiez près de l’allée des Magnolias cette nuit. Ce groupe est public." : p.group ? `Vous êtes membre de ${p.group}.` : `Vous êtes ami(e) avec ${p.author} ou vous suivez cette page.`,
    });
  }
}

function Post({ p, onComments, detail }: { p: PostItem; onComments: (p: PostItem) => void; detail?: boolean }) {
  const { media, identity } = useGame();
  const nowMin = useNowMin();
  const [mine, setMine] = useLocal<Record<string, ReactionId>>(`afw:fb:react:${identity.code}:${identity.playerId}`, {});
  const [hidden, setHidden] = useToggles(`afw:fb:hidden:${identity.code}:${identity.playerId}`);
  const [bar, setBar] = useState(false);
  const [playing, setPlaying] = useState(false);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const long = useRef(false);
  const r = mine[p.id] ? REACTIONS.find((x) => x.id === mine[p.id])! : null;
  const icons = [...new Set([...(r ? [r.emoji] : []), ...(p.reactions ?? ["👍"])])];
  const count = p.likes + (r ? 1 : 0);
  const comments = Math.max(p.commentsCount, p.comments.length);
  const slide = !p.media && p.slides?.[0];
  const when = p.sponsored ? "Sponsorisé" : fmtFb(p.at, nowMin);

  if (hidden[p.id] && !detail) {
    return (
      <div className="fb-hidden">
        <b>Publication masquée</b>
        <span>Vous verrez moins de publications de ce genre.</span>
        <button className="fb-link" onClick={() => setHidden(p.id, false)}>Annuler</button>
      </div>
    );
  }

  const down = () => {
    long.current = false;
    press.current = setTimeout(() => {
      long.current = true;
      setBar(true);
      if (navigator.vibrate) navigator.vibrate(8);
    }, 380);
  };
  const up = () => {
    if (press.current) clearTimeout(press.current);
    if (long.current) return;
    setMine((m) => {
      const n = { ...m };
      if (n[p.id]) delete n[p.id];
      else n[p.id] = "like";
      return n;
    });
  };
  const pick = (id: ReactionId) => {
    setMine((m) => ({ ...m, [p.id]: id }));
    setBar(false);
  };
  const tagged = (p.tagged ?? []).filter((x) => x !== p.author);

  return (
    <article className="fb-post" id={`post-${p.id}`} aria-label={`Publication de ${p.author}`}>
      {p.suggested && (
        <p className="fb-suggest"><b>Suggestion pour vous</b>{p.suggested.replace(/^Suggestion pour vous ·?\s*/, " · ")}</p>
      )}
      <header className="fb-post-hd">
        {p.group ? (
          <span className="fb-gav">
            <button className="fb-gav-g" style={{ background: GROUPS.find((g) => g.name === p.group)?.bg ?? colorOf(p.group) }} onClick={() => go(profileLink(p.group!))} aria-label={`Groupe ${p.group}`}>{GROUPS.find((g) => g.name === p.group)?.emoji.slice(0, 2) ?? "👥"}</button>
            <Av name={p.author} size={24} served={p.avatar} />
          </span>
        ) : (
          <Av name={p.author} size={40} served={p.avatar} onClick={() => go(profileLink(p.author))} />
        )}
        <div className="fb-post-who">
          {p.group ? (
            <>
              <button className="fb-name" onClick={() => go(profileLink(p.group!))}>{p.group}</button>
              <span className="fb-sub"><button onClick={() => go(profileLink(p.author))}>{p.author}</button> · {when} · <SIco name="globe" size={12} /></span>
            </>
          ) : (
            <>
              <span className="fb-name-l">
                <button className="fb-name" onClick={() => go(profileLink(p.author))}>{p.author}</button>
                {p.life && <span className="fb-with"> a changé sa situation amoureuse</span>}
                {tagged.length > 0 && <span className="fb-with"> est avec <button onClick={() => go(profileLink(tagged[0]))}>{tagged[0]}</button></span>}
                {p.share && !p.sponsored && <span className="fb-with"> a partagé un lien</span>}
              </span>
              <span className="fb-sub">{when} · <SIco name="globe" size={12} /></span>
            </>
          )}
        </div>
        <button className="fb-ib" aria-label="Plus d’options" onClick={() => void postMenu(p, () => setHidden(p.id, true))}><SIco name="dots" size={20} /></button>
        {!detail && <button className="fb-ib" aria-label="Masquer la publication" onClick={() => setHidden(p.id, true)}><SIco name="x" size={18} /></button>}
      </header>
      <PostText text={p.text} full={detail} />
      {p.life && (
        <div className="fb-life">
          <span className="ico" aria-hidden><Sym name="heart" size={22} /></span>
          <b>{p.life}</b>
          <small>{fmtFb(p.at, nowMin)}</small>
        </div>
      )}
      {(p.media || slide) && (
        <div className={`fb-media${p.reel ? " video" : ""}${playing ? " playing" : ""}`} onClick={() => p.reel && setPlaying((x) => !x)}>
          {p.media ? <SafeImg src={media(p.media)} alt={p.text.slice(0, 90)} label="🖼️" /> : slide ? <TextSlide s={slide} className="fb-slide" /> : null}
          {p.reel && !playing && <span className="fb-play" aria-label="Lire la vidéo">▶</span>}
          {p.reel && <span className="fb-dur">{playing ? "🔇" : `0:${String(20 + (hashOf(p.id) % 39)).padStart(2, "0")}`}</span>}
          {p.reel && playing && <span className="fb-prog"><i /></span>}
        </div>
      )}
      {p.share && (
        <button className="fb-share" onClick={() => openShare(p.share!.article)}>
          {p.share.media && <span className="img"><SafeImg src={media(p.share.media)} alt="" /></span>}
          <span className="txt"><small>{p.share.site.toUpperCase()}</small><b>{T(p.share.title)}</b></span>
        </button>
      )}
      {p.sponsored && p.cta && (
        <div className="fb-cta">
          <span><small>{p.share?.site ?? `${slug(p.author).replace(/-/g, "")}.fr`}</small><b>{p.author}</b></span>
          <button className="fb-btn" onClick={() => openShare(p.share?.article)}>{p.cta}</button>
        </div>
      )}
      <div className="fb-sum">
        <button className="fb-sum-l" onClick={() => hud({ icon: "info", text: `${fmtCount(count)} réactions` })}>
          <ReactionIcons list={icons} /> <span>{r ? (count > 1 ? `Vous et ${fmtCount(count - 1)} autres personnes` : "Vous") : fmtCount(count)}</span>
        </button>
        <span className="fb-sum-r">
          {comments > 0 && <button onClick={() => onComments(p)}>{fmtCount(comments)} commentaire{comments > 1 ? "s" : ""}</button>}
          {!!p.shares && <span> · {fmtCount(p.shares)} partage{p.shares > 1 ? "s" : ""}</span>}
        </span>
      </div>
      <div className="fb-acts">
        {bar && (
          <>
            <div className="fb-rbar-scrim" onClick={() => setBar(false)} aria-hidden />
            <div className="fb-rbar" role="menu" aria-label="Réactions">
              {REACTIONS.map((x, i) => (
                <button key={x.id} role="menuitem" aria-label={x.label} style={{ animationDelay: `${i * 30}ms` }} onClick={() => pick(x.id)}>
                  <span>{x.emoji}</span><small>{x.label}</small>
                </button>
              ))}
            </div>
          </>
        )}
        <button
          className="fb-act"
          style={r ? { color: r.color } : undefined}
          aria-pressed={!!r}
          aria-label={r ? `${r.label} (appui long pour changer)` : "J’aime (appui long pour réagir)"}
          onPointerDown={down}
          onPointerUp={up}
          onPointerLeave={() => press.current && clearTimeout(press.current)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); setBar(true); } }}
        >
          {r && r.id !== "like" ? <span className="fb-act-e">{r.emoji}</span> : <SIco name="like" size={20} />}
          <span>{r ? r.label : "J’aime"}</span>
        </button>
        <button className="fb-act" onClick={() => onComments(p)}><SIco name="comment" size={20} /><span>Commenter</span></button>
        <button className="fb-act" onClick={() => void shareMenu()}><SIco name="share" size={20} /><span>Partager</span></button>
      </div>
    </article>
  );
}

async function shareMenu() {
  const r = await actionSheet({
    title: "Partager",
    actions: [
      { id: "now", label: "Partager maintenant (Public)" },
      { id: "msg", label: "Envoyer dans Messagère" },
      { id: "copy", label: "Copier le lien" },
    ],
  });
  if (r === "copy") hud({ icon: "copy", text: "Lien copié" });
  if (r === "msg") hud({ icon: "send", text: "Envoyé" });
  if (r === "now") void sysAlert({ title: "Publication impossible", message: "Facebouc n’a pas pu partager cette publication. Vérifiez votre connexion (une barre de réseau)." });
}

function CommentList({ p }: { p: PostItem }) {
  const { identity } = useGame();
  const nowMin = useNowMin();
  const [mine] = useLocal<Record<string, string[]>>(`afw:fb:cmt:${identity.code}:${identity.playerId}`, {});
  const [liked, toggle] = useToggles(`afw:fb:clikes:${identity.code}:${identity.playerId}`);
  const list: PostComment[] = [...p.comments, ...(mine[p.id] ?? []).map((text) => ({ author: ME, text, at: "À l’instant" }))];
  if (!list.length) return <div className="fb-empty"><b>Aucun commentaire pour l’instant</b><span>Soyez la première personne à commenter.</span></div>;
  return (
    <div className="fb-cmts">
      {list.map((c, i) => {
        const k = `${p.id}:${i}`;
        const n = (c.likes ?? 0) + (liked[k] ? 1 : 0);
        return (
          <div key={k} className={`fb-cmt${c.reply ? " reply" : ""}`}>
            <Av name={c.author} size={c.reply ? 28 : 34} onClick={() => go(profileLink(c.author))} />
            <div className="fb-cmt-c">
              <div className="fb-bub">
                <b>{c.author}</b>
                <span>{T(c.text)}</span>
                {n > 0 && <span className="fb-bub-r"><i>👍</i>{n > 1 ? n : ""}</span>}
              </div>
              <div className="fb-cmt-m">
                <span>{c.at ? fmtFb(c.at, nowMin).replace(/, à .*$/, "") : ""}</span>
                <button className={liked[k] ? "on" : ""} onClick={() => toggle(k)}>J’aime</button>
                <button>Répondre</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CommentInput({ p }: { p: PostItem }) {
  const { identity } = useGame();
  const [, setMine] = useLocal<Record<string, string[]>>(`afw:fb:cmt:${identity.code}:${identity.playerId}`, {});
  const [draft, setDraft] = useState("");
  return (
    <form className="fb-cin" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (!t) return; setMine((m) => ({ ...m, [p.id]: [...(m[p.id] ?? []), t.slice(0, 240)] })); setDraft(""); }}>
      <Av name={ME} size={32} />
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Écrivez un commentaire…" aria-label="Écrire un commentaire" maxLength={240} />
      <button type="submit" className="fb-send" aria-label="Publier le commentaire" disabled={!draft.trim()}><SIco name="plane" size={20} /></button>
    </form>
  );
}

function CommentsSheet({ p, onClose }: { p: PostItem; onClose: () => void }) {
  const mark = useMarkViewed();
  useEffect(() => mark(p.id), [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet
      className="fb-sheet"
      onClose={onClose}
      title={<span className="fb-sheet-t"><ReactionIcons list={p.reactions ?? ["👍"]} /> {fmtCount(p.likes)} <SIco name="chev-r" size={14} /></span>}
      footer={<CommentInput p={p} />}
    >
      <div className="fb-sort">Plus pertinents <SIco name="chev-d" size={12} /></div>
      <CommentList p={p} />
    </Sheet>
  );
}

// ————————————————————————————————— composer et stories

function Composer({ compact }: { compact?: boolean }) {
  return (
    <div className={`fb-compose${compact ? " in" : ""}`}>
      <Av name={ME} size={40} onClick={() => go(profileLink(ME))} />
      <button className="fb-compose-in" onClick={() => go("#/facebouc/creer")}>Exprimez-vous…</button>
      <button className="fb-ib photo" aria-label="Photo" onClick={() => go("#/facebouc/creer")}>🖼️</button>
    </div>
  );
}

function CreatePost() {
  const [text, setText] = useState("");
  return (
    <div className="screen fb-app">
      <div className="fb-full" role="dialog" aria-label="Créer une publication">
        <StatusBar />
        <header className="fb-full-hd">
          <button className="fb-ib" aria-label="Fermer" onClick={() => close("#/facebouc")}><SIco name="x" size={22} /></button>
          <b>Créer une publication</b>
          <button className={`fb-pub${text.trim() ? " on" : ""}`} aria-disabled={!text.trim()} onClick={() => text.trim() && void sysAlert({ title: "Publication impossible", message: "Votre publication n’a pas pu être envoyée. Elle est enregistrée dans vos brouillons. (Votre avocat préfère que vous ne publiiez rien pour l’instant.)" })}>Publier</button>
        </header>
        <div className="fb-full-who">
          <Av name={ME} size={44} />
          <div><b>{ME}</b><span className="fb-chips"><span><Sym name="globe" size={13} /> Public ⌄</span><span>＋ Album ⌄</span></span></div>
        </div>
        <textarea className="fb-ta" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Exprimez-vous, Max…" aria-label="Votre publication" maxLength={400} />
        <div className="fb-full-opts">
          {[["🖼️", "Photo/vidéo"], ["🏷️", "Identifier des personnes"], ["😊", "Humeur/activité"], ["📍", "Indiquer un lieu"], ["🎥", "Vidéo en direct"]].map(([e, l]) => <div key={l}><span>{e}</span>{l}</div>)}
        </div>
      </div>
    </div>
  );
}

function StoriesRow() {
  const { media } = useGame();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="fb-stories" role="list" aria-label="Stories">
        <button className="fb-story me" role="listitem" onClick={() => go("#/facebouc/creer")} aria-label="Créer une story">
          <span className="top"><AvatarImg k={ME} size={108} className="fb-story-me-av" /></span>
          <span className="plus">+</span>
          <b>Créer une story</b>
        </button>
        {STORIES.map((s, i) => (
          <button key={s.who} className="fb-story" role="listitem" style={{ background: s.slides[0].bg ?? "#3a3b3c" }} onClick={() => setOpen(i)} aria-label={`Story de ${s.who}`}>
            {s.slides[0].media ? <span className="bgimg"><SafeImg src={media(s.slides[0].media)} alt="" /></span> : <span className="e">{s.slides[0].emoji}</span>}
            <span className="fb-story-ring"><Av name={s.who} size={32} /></span>
            <b>{s.who}</b>
          </button>
        ))}
      </div>
      {open !== null && <FbStory start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function FbStory({ start, onClose }: { start: number; onClose: () => void }) {
  const { media } = useGame();
  const nowMin = useNowMin();
  const [pos, setPos] = useState({ i: start, s: 0 });
  const [p, setP] = useState(0);
  const [paused, setPaused] = useState(false);
  const st = STORIES[pos.i];
  const next = () => setPos((x) => (x.s < STORIES[x.i].slides.length - 1 ? { i: x.i, s: x.s + 1 } : x.i < STORIES.length - 1 ? { i: x.i + 1, s: 0 } : (setTimeout(onClose, 0), x)));
  const prev = () => setPos((x) => (x.s > 0 ? { i: x.i, s: x.s - 1 } : x.i > 0 ? { i: x.i - 1, s: 0 } : x));
  useEffect(() => setP(0), [pos.i, pos.s]);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setP((v) => (v >= 1 ? v : v + 0.02)), 100);
    return () => clearInterval(t);
  }, [paused]);
  useEffect(() => {
    if (p >= 1) next();
  }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  const sl = st.slides[pos.s];
  return (
    <div className="fb-storyv" role="dialog" aria-label={`Story de ${st.who}`}>
      <div className="fb-storyv-m" onPointerDown={() => setPaused(true)} onPointerUp={(e) => { setPaused(false); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.3) prev(); else next(); }}>
        {sl.media ? (
          <span className="fb-storyv-img"><SafeImg src={media(sl.media)} alt={sl.text ?? ""} />{sl.text && <b>{T(sl.text)}</b>}</span>
        ) : <TextSlide s={sl} className="fb-storyv-s" />}
      </div>
      <div className="fb-storyv-top">
        <div className="fb-bars">{st.slides.map((_, k) => <i key={k}><b style={{ width: `${(k < pos.s ? 1 : k === pos.s ? p : 0) * 100}%` }} /></i>)}</div>
        <div className="fb-storyv-hd"><Av name={st.who} size={36} /><b>{st.who}</b><span>{fmtFb(st.at, nowMin).replace(/, à .*$/, "")}</span><span className="grow" /><button className="fb-ib" aria-label="Fermer la story" onClick={onClose}><SIco name="x" size={26} /></button></div>
      </div>
      <form className="fb-storyv-f" onSubmit={(e) => { e.preventDefault(); hud({ icon: "send", text: "Message envoyé" }); }}>
        <input placeholder="Répondre…" aria-label={`Répondre à ${st.who}`} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} />
        {["👍", "❤️", "😆"].map((e) => <button type="button" key={e} aria-label={`Réagir ${e}`} onClick={() => hud({ icon: e, text: "Réaction envoyée" })}>{e}</button>)}
      </form>
    </div>
  );
}

// ————————————————————————————————— écrans

function Shell({ tab, children, header = true, sheet }: { tab: Tab | null; children: ReactNode; header?: boolean; sheet?: ReactNode }) {
  return (
    <div className="screen fb-app">
      <StatusBar />
      {header && <Header />}
      <div className="scroll fb-scroll">{children}</div>
      <TabBar active={tab} />
      {sheet}
    </div>
  );
}

function SubHeader({ title, onBack, end }: { title: ReactNode; onBack?: () => void; end?: ReactNode }) {
  return (
    <header className="fb-sub-hd">
      <button className="fb-ib" aria-label="Retour" onClick={onBack ?? (() => close("#/facebouc"))}><SIco name="chev-l" size={24} /></button>
      <b>{title}</b>
      <span className="grow" />
      {end}
    </header>
  );
}

function MemoryCard({ p }: { p: PostItem }) {
  const { identity } = useGame();
  const nowMin = useNowMin();
  const [gone, setGone] = useLocal<boolean>(`afw:fb:memory:${identity.code}:${identity.playerId}`, false);
  if (gone) return null;
  return (
    <section className="fb-memory" aria-label="Vos souvenirs">
      <header><b>Vos souvenirs</b><button className="fb-ib" aria-label="Masquer les souvenirs" onClick={() => setGone(true)}><SIco name="x" size={16} /></button></header>
      <p className="fb-memory-when">{p.memory} · {fmtFb(p.at, nowMin)}</p>
      <button className="fb-memory-post" onClick={() => go(`#/facebouc/${p.id}`)}>
        <span className="who"><Av name={p.author} size={32} /><b>{p.author}</b></span>
        <span className="t">{T(p.text)}</span>
        <small>{fmtCount(p.likes)} j’aime · {p.comments.length} commentaires</small>
      </button>
      <button className="fb-btn wide pri" onClick={() => void shareMenu()}>Partager le souvenir</button>
    </section>
  );
}

function Feed() {
  const { feed, ads, memories } = useFeed();
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const rows: PostItem[] = [];
  feed.forEach((p, i) => {
    rows.push(p);
    const ad = ads[Math.floor(i / 4)];
    if (i % 4 === 3 && ad) rows.push(ad);
  });
  return (
    <Shell tab="home" sheet={cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}>
      <Composer />
      <StoriesRow />
      {memories[0] && <MemoryCard p={memories[0]} />}
      {rows.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      <div className="fb-end"><b>Vous êtes à jour</b><span>Revenez plus tard pour voir de nouvelles publications.</span></div>
    </Shell>
  );
}

function PostPage({ id }: { id: string }) {
  const posts = usePosts();
  const p = posts.find((x) => x.id === id);
  useView(p ? id : null);
  const [cmt, setCmt] = useState<PostItem | null>(null);
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title={p ? `Publication de ${p.author.split(" ")[0]}` : "Publication"} />
      <div className="scroll fb-scroll detail">
        {!p ? (
          <div className="fb-empty"><b>Ce contenu n’est pas disponible pour le moment</b><span>Le lien a peut-être expiré, ou la publication a été supprimée.</span></div>
        ) : (
          <>
            <Post p={p} onComments={setCmt} detail />
            <div className="fb-detail-c">
              <div className="fb-sort">Plus pertinents <SIco name="chev-d" size={12} /></div>
              <CommentList p={p} />
            </div>
          </>
        )}
      </div>
      {p && <CommentInput p={p} />}
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

function Videos() {
  const posts = usePosts().filter((p) => p.reel);
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const [chip, setChip] = useState("Pour vous");
  return (
    <Shell tab="videos" header={false} sheet={cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}>
      <header className="fb-sub-hd"><b className="big">Vidéos</b><span className="grow" /><button className="fb-round" aria-label="Rechercher" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} stroke={2.4} /></button></header>
      <div className="fb-chiprow">{["Pour vous", "En direct", "Cuisine", "Animaux", "Abonnements"].map((c) => <button key={c} className={chip === c ? "on" : ""} onClick={() => setChip(c)}>{c}</button>)}</div>
      {posts.length === 0 && <div className="fb-empty"><b>Aucune vidéo</b></div>}
      {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
    </Shell>
  );
}

function Amis() {
  const { identity } = useGame();
  const [done, setDone] = useLocal<Record<string, "ok" | "no">>(`afw:fb:friends:${identity.code}:${identity.playerId}`, {});
  const reqs = [
    { name: "Steven Stagiaire", sub: "3 amis en commun · « Je vous ajoute pour le réseau 🚀 »", at: "9 h" },
    { name: "Josette Duroc", sub: "Votre grand-mère · 4e invitation", at: "2 j" },
  ];
  const sugg = [
    { name: "Au Levain de Valmont", sub: "Page · Boulangerie" },
    { name: "Sylvie Carpentier", sub: "Amie de Brigitte Duroc" },
    { name: "Danièle Delattre", sub: "14 amis en commun" },
    { name: "Jean-Pierre le pigeon", sub: "Personnalité publique · 1 pied" },
  ];
  return (
    <Shell tab="amis" header={false}>
      <header className="fb-sub-hd"><b className="big">Amis</b><span className="grow" /><button className="fb-round" aria-label="Rechercher des amis" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} stroke={2.4} /></button></header>
      <div className="fb-chiprow"><button className="on">Suggestions</button><button>Vos amis</button></div>
      <h3 className="fb-h3">Invitations <span className="red">{reqs.filter((r) => !done[r.name]).length}</span></h3>
      {reqs.map((r) => (
        <div key={r.name} className="fb-req">
          <Av name={r.name} size={78} onClick={() => go(profileLink(r.name))} />
          <div>
            <div className="fb-req-t"><b>{r.name}</b><span>{r.at}</span></div>
            <small>{T(r.sub)}</small>
            {done[r.name] ? <p className="fb-req-done">{done[r.name] === "ok" ? "Invitation acceptée" : "Invitation supprimée"}</p> : (
              <div className="fb-req-b"><button className="fb-btn pri" onClick={() => setDone((d) => ({ ...d, [r.name]: "ok" }))}>Confirmer</button><button className="fb-btn" onClick={() => setDone((d) => ({ ...d, [r.name]: "no" }))}>Supprimer</button></div>
            )}
          </div>
        </div>
      ))}
      <h3 className="fb-h3">Vous connaissez peut-être</h3>
      {sugg.map((r) => (
        <div key={r.name} className="fb-req">
          <Av name={r.name} size={78} />
          <div>
            <div className="fb-req-t"><b>{r.name}</b></div>
            <small>{r.sub}</small>
            {done[r.name] ? <p className="fb-req-done">{done[r.name] === "ok" ? "Invitation envoyée" : "Retiré"}</p> : (
              <div className="fb-req-b"><button className="fb-btn pri" onClick={() => setDone((d) => ({ ...d, [r.name]: "ok" }))}>Ajouter</button><button className="fb-btn" onClick={() => setDone((d) => ({ ...d, [r.name]: "no" }))}>Retirer</button></div>
            )}
          </div>
        </div>
      ))}
    </Shell>
  );
}

function Groupes() {
  const posts = usePosts().filter((p) => p.group && GROUPS.find((g) => g.name === p.group)?.member !== false);
  const [cmt, setCmt] = useState<PostItem | null>(null);
  return (
    <Shell tab="groupes" header={false} sheet={cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}>
      <header className="fb-sub-hd"><b className="big">Groupes</b><span className="grow" /><button className="fb-round" aria-label="Rechercher un groupe" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} stroke={2.4} /></button></header>
      <div className="fb-chiprow"><button className="on">Votre fil</button><button>Découvrir</button><button>Vos groupes</button></div>
      <div className="fb-gpills" role="list">
        {GROUPS.filter((g) => g.member !== false).map((g) => {
          const n = posts.filter((p) => p.group === g.name).length;
          return (
            <button key={g.name} role="listitem" className="fb-gpill" onClick={() => go(profileLink(g.name))}>
              <span className="c" style={{ background: g.bg }}>{g.emoji.slice(0, 2)}</span>
              <b>{g.name}</b>
              {n > 0 && <i className="dot" aria-label={`${n} publications`} />}
            </button>
          );
        })}
      </div>
      {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      {posts.length === 0 && <div className="fb-empty"><b>Rien de nouveau dans vos groupes</b><span>Les publications de vos groupes apparaîtront ici.</span></div>}
    </Shell>
  );
}

function GroupPage({ g }: { g: Group }) {
  const posts = usePosts().filter((p) => p.group === g.name);
  const [tab, setTab] = useState<"disc" | "about" | "members">("disc");
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const [joined, setJoined] = useState(false);
  const menu = async () => {
    const r = await actionSheet({ title: g.name, actions: g.member === false ? [{ id: "copy", label: "Copier le lien" }, { id: "report", label: "Signaler le groupe", style: "destructive" }] : [{ id: "notif", label: "Gérer les notifications" }, { id: "copy", label: "Copier le lien" }, { id: "leave", label: "Quitter le groupe", style: "destructive" }] });
    if (r === "copy") hud({ icon: "copy", text: "Lien copié" });
    if (r === "notif") hud({ icon: "bell", text: "Notifications : les temps forts" });
    if (r === "report") hud({ icon: "check", text: "Merci de votre signalement" });
    if (r === "leave") {
      const ok = await sysAlert({ title: "Quitter le groupe ?", message: `Vous ne verrez plus les publications de « ${g.name} ».`, actions: [{ id: "cancel", label: "Annuler", style: "cancel" }, { id: "leave", label: "Quitter", style: "destructive" }] });
      if (ok === "leave") hud({ icon: "check", text: "Vous avez quitté le groupe" });
    }
  };
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="" end={<><button className="fb-ib" aria-label="Rechercher dans le groupe" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} /></button><button className="fb-ib" aria-label="Options du groupe" onClick={() => void menu()}><SIco name="dots" size={20} /></button></>} />
      <div className="scroll fb-scroll">
        <div className="fb-cover" style={{ background: g.bg }}><span>{g.emoji}</span></div>
        <div className="fb-ginfo">
          <h1>{g.name} <SIco name="chev-r" size={16} /></h1>
          <p><SIco name={g.privacy.includes("privé") ? "lock" : "globe"} size={13} /> {g.privacy} · <b>{g.members} membres</b></p>
          <div className="fb-gstack">{g.people.slice(0, 6).map((m) => <Av key={m.name} name={m.name} size={30} />)}</div>
          <div className="fb-gbtns">
            {g.member === false ? (
              <button className={`fb-btn${joined ? "" : " pri"}`} onClick={() => { setJoined(true); hud({ icon: "check", text: "Demande envoyée" }); }}>{joined ? "Demande envoyée" : "Rejoindre le groupe"}</button>
            ) : <><button className="fb-btn">✓ Membre <SIco name="chev-d" size={11} /></button><button className="fb-btn pri" onClick={() => hud({ icon: "send", text: "Invitation envoyée" })}>＋ Inviter</button></>}
          </div>
        </div>
        <div className="fb-chiprow sep" role="tablist">
          <button role="tab" aria-selected={tab === "disc"} className={tab === "disc" ? "on" : ""} onClick={() => setTab("disc")}>Discussion</button>
          <button role="tab" aria-selected={tab === "about"} className={tab === "about" ? "on" : ""} onClick={() => setTab("about")}>À propos</button>
          <button role="tab" aria-selected={tab === "members"} className={tab === "members" ? "on" : ""} onClick={() => setTab("members")}>Membres</button>
        </div>
        {tab === "disc" && (
          <>
            {g.member !== false && <Composer compact />}
            <div className="fb-pinned"><b><Sym name="pushpin" size={14} /> À la une</b><span>Règles du groupe : merci de les relire avant de publier.</span><button className="fb-link" onClick={() => setTab("about")}>Voir</button></div>
            {posts.length === 0 && <div className="fb-empty"><b>Aucune publication récente</b><span>Revenez plus tard.</span></div>}
            {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
          </>
        )}
        {tab === "about" && (
          <div className="fb-card">
            <h3>À propos de ce groupe</h3>
            <p>{T(g.about)}</p>
            <p className="fb-meta"><SIco name={g.privacy.includes("privé") ? "lock" : "globe"} size={14} /> {g.privacy.includes("privé") ? "Seuls les membres voient qui fait partie du groupe et ce qui est publié." : "Tout le monde peut voir qui fait partie de ce groupe et ce qui est publié."}</p>
            <h3>Règles du groupe</h3>
            <ol className="fb-rules">{g.rules.map(([t, d], i) => <li key={i}><b>{T(t)}</b><span>{T(d)}</span></li>)}</ol>
          </div>
        )}
        {tab === "members" && (
          <div className="fb-card">
            <h3>Membres · {g.members}</h3>
            {g.people.map((m) => (
              <button key={m.name} className="fb-mrow" onClick={() => go(profileLink(m.name))}>
                <Av name={m.name} size={44} /><span><b>{m.name}</b><small>{m.role ?? "Membre"}</small></span>
              </button>
            ))}
            <p className="fb-meta">Et {Math.max(0, g.members - g.people.length)} autres membres.</p>
          </div>
        )}
      </div>
      <TabBar active={null} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

function ProfilePage({ name }: { name: string }) {
  const all = usePosts();
  const posts = all.filter((p) => p.author === name || (p.tagged ?? []).includes(name));
  const { media } = useGame();
  const info = PROFILES[name];
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const isMe = name === ME;
  const photos = posts.filter((p) => p.media || p.slides?.length).slice(0, 6);
  const editAlert = () => void sysAlert({ title: "Modifier le profil", message: "Emploi actuel : « Chargé de synergie transverse junior chez Synergex ». À mettre à jour quand vous serez prêt." });
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title={name} end={<button className="fb-ib" aria-label="Rechercher" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} /></button>} />
      <div className="scroll fb-scroll">
        <div className="fb-cover prof" style={{ background: info?.cover ?? `linear-gradient(135deg, ${colorOf(name)}, #242526)` }} />
        <div className="fb-pav"><Av name={name} size={128} /></div>
        <div className="fb-ginfo prof">
          <h1>{name}</h1>
          <p><b>{info?.friends ?? `${80 + (hashOf(name) % 400)} amis`}</b></p>
          {info?.bio && <p className="fb-bio">{T(info.bio)}</p>}
          <div className="fb-gbtns">
            {isMe ? (
              <>
                <button className="fb-btn pri" onClick={() => go("#/facebouc/creer")}>＋ Ajouter à la story</button>
                <button className="fb-btn" onClick={editAlert}>✎ Modifier le profil</button>
              </>
            ) : (
              <>
                <button className="fb-btn">✓ Ami(e)s</button>
                <button className="fb-btn pri" onClick={() => go(`#/facebouc/messages`)}>Message</button>
              </>
            )}
          </div>
        </div>
        {info && (
          <div className="fb-card">
            <h3>Infos</h3>
            {info.details.map(([e, t]) => <p key={t} className="fb-detail"><span>{e}</span>{T(t)}</p>)}
          </div>
        )}
        {photos.length > 0 && (
          <div className="fb-card">
            <h3>Photos</h3>
            <div className="fb-photos">
              {photos.map((p) => <span key={p.id}>{p.media ? <SafeImg src={media(p.media)} alt="" label="🖼️" /> : <TextSlide s={p.slides![0]} className="mini" />}</span>)}
            </div>
          </div>
        )}
        <h3 className="fb-h3">Publications</h3>
        {posts.length === 0 && <div className="fb-empty"><b>Aucune publication</b><span>Rien de récent à afficher.</span></div>}
        {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      </div>
      <TabBar active={null} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

interface Notif { t?: number; who: string; text: string; at: string; link?: string; ico: string }

function useNotifs(): Notif[] {
  const posts = usePosts();
  const { state } = useGame();
  const base = (state.unlockedAt ?? 0) + 2000;
  return useMemo(() => {
    const dyn: Notif[] = posts
      .filter((p) => p.t > base)
      .sort((a, b) => b.t - a.t)
      .map((p) => ({
        t: p.t,
        who: p.author,
        text: (p.tagged ?? []).includes(ME) ? "vous a identifié dans une publication." : p.group ? `a publié dans ${p.group} : « ${p.text.slice(0, 70)}… »` : `a publié : « ${p.text.slice(0, 70)}… »`,
        at: p.at,
        link: `#/facebouc/${p.id}`,
        ico: (p.tagged ?? []).includes(ME) ? "🏷️" : p.group ? "👥" : "📝",
      }));
    const fixed: Notif[] = [
      { who: "Josette Duroc", text: "C’est l’anniversaire de Josette Duroc dimanche. Aidez-la à passer une belle journée !", at: "Hier 8:00", ico: "🎂" },
      { who: "Brigitte Duroc", text: "vous a identifié dans une publication : « Bon anniversaire en avance à ma maman Josette 🎂 »", at: "Il y a 2 j", link: "#/facebouc/fb-brigitte-mamie", ico: "🏷️" },
      { who: "Sébastien Caron", text: "vous a identifié dans une publication : « Five jeudi 20 h, il manque 2 joueurs. »", at: "Dim. 21:00", link: "#/facebouc/fb-seb-five", ico: "🏷️" },
      { who: "Brigitte Duroc", text: "vous a invité à aimer la page « Amis de Jean-Pierre le pigeon 🕊️ ».", at: "Il y a 3 j", link: profileLink("Amis de Jean-Pierre le pigeon 🕊️"), ico: "🕊️" },
      { who: "Kelly Compta", text: "a réagi 😆 à votre commentaire : « On est là pour être mieux, pas pour être bien. »", at: "Il y a 4 j", ico: "😆" },
      { who: ME, text: "Vous avez de nouveaux souvenirs : il y a 9 ans, vous rejoigniez Synergex.", at: "2026-11-20 8:00", link: "#/facebouc/fb-max-synergex", ico: "🕘" },
      { who: "Synergex", text: "a mis à jour sa photo de couverture.", at: "Il y a 1 sem.", ico: "🖼️" },
    ];
    return [...dyn, ...fixed];
  }, [posts, base]);
}

function Notifs() {
  const notifs = useNotifs();
  const nowMin = useNowMin();
  const { markSeen, seen } = useGame();
  const [since] = useState(() => seen["fb-notifs"] ?? 0);
  useEffect(() => markSeen("fb-notifs"), [markSeen, notifs.length]);
  return (
    <Shell tab="notifs" header={false}>
      <header className="fb-sub-hd"><b className="big">Notifications</b><span className="grow" /><button className="fb-round" aria-label="Rechercher" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} stroke={2.4} /></button></header>
      <h3 className="fb-h3">Nouvelles</h3>
      {notifs.map((n, i) => {
        const fresh = !!n.t && n.t > since;
        return (
          <button key={i} className={`fb-notif${fresh ? " new" : ""}`} onClick={() => n.link && go(n.link)}>
            <span className="fb-notif-av"><Av name={n.who} size={56} /><i>{n.ico}</i></span>
            <span className="fb-notif-t"><span><b>{n.who}</b> {T(n.text)}</span><small className={fresh ? "blue" : ""}>{fmtFb(n.at, nowMin)}</small></span>
            {fresh && <i className="fb-dotb" aria-label="non lue" />}
          </button>
        );
      })}
    </Shell>
  );
}

function Memories() {
  const posts = usePosts().filter((p) => (p.author === ME || (p.tagged ?? []).includes(ME)) && whenKey(p.at) < -60 * DAY);
  const [cmt, setCmt] = useState<PostItem | null>(null);
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="Souvenirs" onBack={() => close("#/facebouc/menu")} />
      <div className="scroll fb-scroll">
        <div className="fb-card"><h3>Vos souvenirs sur Facebouc</h3><p className="fb-meta">Vos publications et celles où l’on vous a identifié, des plus anciennes aux plus récentes.</p></div>
        {[...posts].reverse().map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      </div>
      <TabBar active={null} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

function Menu() {
  const shortcuts: [string, string, () => void][] = [
    ["👥", "Groupes", () => back("#/facebouc/groupes")],
    ["🏪", "Marketplace", () => go("#/facebouc/marketplace")],
    ["🎬", "Vidéos", () => back("#/facebouc/videos")],
    ["🕘", "Souvenirs", () => go("#/facebouc/souvenirs")],
    ["🔖", "Enregistrements", () => void sysAlert({ title: "Enregistrements", message: "1 élément : « Comment se faire virer avec dignité » (Comment ça plante, il y a 4 jours)." })],
    ["🫂", "Amis", () => back("#/facebouc/amis")],
    ["📅", "Événements", () => void sysAlert({ title: "Événements", message: "Dimanche 29 novembre : anniversaire de Josette Duroc. Vous avez répondu « Peut-être »." })],
    ["💬", "Messagère", () => go("#/facebouc/messages")],
  ];
  const settings = async () => {
    const r = await actionSheet({ actions: [{ id: "privacy", label: "Paramètres et confidentialité" }, { id: "help", label: "Aide et assistance" }, { id: "pro", label: "Accès professionnel" }] });
    if (r) void sysAlert({ title: "Chargement impossible", message: "Cette page n’a pas pu être chargée. Vérifiez votre connexion (une barre de réseau)." });
  };
  return (
    <Shell tab="menu" header={false}>
      <header className="fb-sub-hd"><b className="big">Menu</b><span className="grow" /><button className="fb-round" aria-label="Paramètres" onClick={() => void settings()}><SIco name="gear" size={20} /></button></header>
      <button className="fb-card fb-merow" onClick={() => go(profileLink(ME))}>
        <Av name={ME} size={40} /><span><b>{ME}</b><small>Voir votre profil</small></span>
      </button>
      <div className="fb-shortcuts">
        {shortcuts.map(([e, l, f]) => <button key={l} className="fb-short" onClick={f}><span>{e}</span><b>{l}</b></button>)}
      </div>
      <div className="fb-card fb-mlist">
        {[["❓", "Aide et assistance"], ["⚙️", "Paramètres et confidentialité"], ["🧩", "Accès professionnel"]].map(([e, l]) => <button key={l} onClick={() => void settings()}><span>{e}</span>{l}<SIco name="chev-d" size={14} /></button>)}
      </div>
      <button className="fb-btn wide" onClick={() => void sysAlert({ title: "Se déconnecter ?", message: "Vous devrez saisir votre mot de passe pour vous reconnecter.", actions: [{ id: "cancel", label: "Annuler", style: "cancel" }, { id: "out", label: "Se déconnecter", style: "destructive" }] }).then((r) => r === "out" && hud({ icon: "x", text: "Déconnexion impossible", sub: "Réseau trop faible" }))}>Se déconnecter</button>
    </Shell>
  );
}

// Annonces d’inconnus de Valmont, avec un ou deux clins d’œil discrets (audit 04 §6.2).
const LISTINGS: [string, string, string, string, string][] = [
  ["🚲", "Vélo d’appartement, sert de portant à linge depuis 2019", "40 €", "#4a4a4a", "Valmont · 2 km"],
  ["🫙", "Lot de 12 bocaux de chicorée (vides)", "5 €", "#5a3a1e", "Valmont · 1 km"],
  ["🗿", "Nain de jardin en marbre, un peu ébréché", "80 €", "#6a6a6a", "Valmont · 6 km"],
  ["🪩", "Boule disco 40 cm, a tout vu", "25 €", "#6e2a8c", "Marcq-en-Barœul · 14 km"],
  ["🛋️", "Canapé avec chat dessus (chat non inclus, chat pas d’accord)", "60 €", "#3a5a3a", "Valmont · 3 km"],
  ["🧀", "Appareil à raclette 8 poêlons, servi un soir par an", "15 €", "#8a6a2e", "Valmont · 4 km"],
  ["🚂", "Locomotive BB 9004 au 1/87e, état collection", "120 €", "#1d3a6e", "Valmont-Ouest · 5 km"],
  ["☂️", "Parapluie retourné par le vent, se remet bien", "2 €", "#2a5a6e", "Wimereux · 95 km"],
];

function Marketplace() {
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="Marketplace" onBack={() => close("#/facebouc/menu")} end={<button className="fb-round" aria-label="Rechercher" onClick={() => go("#/facebouc/recherche")}><SIco name="search" size={20} stroke={2.4} /></button>} />
      <div className="scroll fb-scroll">
        <div className="fb-chiprow"><button>✎ Vendre</button><button>☰ Catégories</button></div>
        <h3 className="fb-h3">Sélection du jour <span className="loc"><Sym name="pin" size={14} /> Valmont · 60 km</span></h3>
        <div className="fb-mkt">
          {LISTINGS.map(([e, t, p, bg, where]) => (
            <button key={t} className="fb-mkt-i" onClick={() => void actionSheet({ title: t, message: `${p} · ${where}`, actions: [{ id: "ask", label: "Est-ce toujours disponible ?" }, { id: "save", label: "Enregistrer" }] }).then((r) => r && hud({ icon: r === "ask" ? "send" : "check", text: r === "ask" ? "Message envoyé" : "Enregistré" }))}>
              <span className="img" style={{ background: bg }}>{e}</span>
              <b>{p}</b>
              <small>{T(t)}</small>
              <small className="where">{where}</small>
            </button>
          ))}
        </div>
      </div>
      <TabBar active={null} />
    </div>
  );
}

// ————————————————————————————————— recherche et Messagère (contenu local, aucun indice)

function Search() {
  const posts = usePosts();
  const { identity } = useGame();
  const [q, setQ] = useState("");
  const [recent, setRecent] = useLocal<string[]>(`afw:fb:recent:${identity.code}:${identity.playerId}`, ["gratin sans ail", "Jean-Pierre pigeon", "synergex avis salariés"]);
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const needle = fold(q.trim());
  const visibleGroups = GROUPS.filter((g) => g.member !== false || posts.some((p) => p.group === g.name && p.suggested));
  const people = [...new Set([...Object.keys(PROFILES), ...posts.filter((p) => !p.group || visibleGroups.some((g) => g.name === p.group)).map((p) => p.author)])];
  const res = needle.length < 2 ? null : {
    people: people.filter((n) => fold(n).includes(needle)).slice(0, 6),
    groups: visibleGroups.filter((g) => fold(g.name).includes(needle)),
    posts: posts.filter((p) => (!p.group || visibleGroups.some((g) => g.name === p.group)) && !p.sponsored && fold(`${p.text} ${p.author}`).includes(needle)).slice(0, 8),
  };
  const submit = () => { if (q.trim()) setRecent((r) => [q.trim(), ...r.filter((x) => x !== q.trim())].slice(0, 8)); };
  return (
    <div className="screen fb-app">
      <StatusBar />
      <header className="fb-sub-hd">
        <button className="fb-ib" aria-label="Retour" onClick={() => close("#/facebouc")}><SIco name="chev-l" size={24} /></button>
        <form className="fb-search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher sur Facebouc" aria-label="Rechercher sur Facebouc" enterKeyHint="search" />
        </form>
      </header>
      <div className="scroll fb-scroll">
        {!res && (
          <div className="fb-card">
            <h3>Recherches récentes</h3>
            {recent.map((r) => (
              <div key={r} className="fb-recent">
                <button onClick={() => setQ(r)}><SIco name="clock" size={18} /><span>{r}</span></button>
                <button className="fb-ib" aria-label={`Retirer ${r}`} onClick={() => setRecent((x) => x.filter((y) => y !== r))}><SIco name="x" size={14} /></button>
              </div>
            ))}
          </div>
        )}
        {res && res.people.length + res.groups.length + res.posts.length === 0 && <div className="fb-empty"><b>Aucun résultat</b><span>Vérifiez l’orthographe ou essayez d’autres mots-clés.</span></div>}
        {res && res.people.length > 0 && (
          <div className="fb-card"><h3>Personnes et pages</h3>{res.people.map((n) => <button key={n} className="fb-mrow" onClick={() => { submit(); go(profileLink(n)); }}><Av name={n} size={44} /><span><b>{n}</b><small>{PROFILES[n]?.details[0]?.[1] ?? "Profil"}</small></span></button>)}</div>
        )}
        {res && res.groups.length > 0 && (
          <div className="fb-card"><h3>Groupes</h3>{res.groups.map((g) => <button key={g.name} className="fb-mrow" onClick={() => { submit(); go(profileLink(g.name)); }}><span className="fb-gsq" style={{ background: g.bg }}>{g.emoji.slice(0, 2)}</span><span><b>{g.name}</b><small>{g.privacy} · {g.members} membres</small></span></button>)}</div>
        )}
        {res && res.posts.length > 0 && (
          <><h3 className="fb-h3">Publications</h3>{res.posts.map((p) => <Post key={p.id} p={p} onComments={() => go(`#/facebouc/${p.id}`)} />)}</>
        )}
      </div>
    </div>
  );
}

type Conv = { who: string; last: string; at: string; unread?: boolean; msgs: [string, string][] };
const CONVS: Conv[] = [
  { who: "Brigitte Duroc", last: "Réponds à ta mère 🙏", at: "6:52", unread: true, msgs: [["them", "Mon loulou réponds 🙏"], ["them", "ATTENTION ⚠️ nouvelle arnaque au colis, ne cliquez pas sur les liens !!!"], ["them", "Tu viens dimanche pour Mamie ?"], ["them", "Je t’ai transféré une vidéo de chat qui joue du piano"], ["them", "Réponds à ta mère 🙏"]] },
  { who: "Josette Duroc", last: "Comment on envoie un message ici. Mamie", at: "Hier 16:05", unread: true, msgs: [["them", "Bonjour Maxime."], ["them", "Comment on envoie un message ici. Mamie"]] },
  { who: "Steven Stagiaire", last: "Juste « dynamique » ça suffit 🚀", at: "Hier 17:58", unread: true, msgs: [["them", "Salut Max, tu peux me recommander sur LinkedOut ?"], ["them", "Juste « dynamique » ça suffit 🚀"]] },
  { who: "Thierry M. · Marketplace", last: "Toujours dispo la boule disco ? Je passe ce soir", at: "Mer. 19:20", unread: true, msgs: [["them", "Bonjour, toujours dispo la boule disco ?"], ["me", "Ce n’est pas mon annonce, désolé."], ["them", "Je passe ce soir"]] },
  { who: "Jordan Vasseur", last: "Vous : mdr non", at: "Lun. 22:41", msgs: [["them", "frérot t’as vu le mème du tram"], ["me", "mdr non"]] },
];

function Messenger() {
  const [open, setOpen] = useState<Conv | null>(null);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const nowMin = useNowMin();
  if (open) {
    return (
      <div className="screen fb-app">
        <StatusBar />
        <SubHeader title={<span className="fb-msg-h"><Av name={open.who} size={30} />{open.who}</span>} onBack={() => { setOpen(null); setSent([]); }} />
        <div className="scroll fb-scroll detail fb-msgs">
          {open.msgs.map(([w, t], i) => <div key={i} className={`fb-bubble ${w}`}>{T(t)}</div>)}
          {sent.map((t, i) => <div key={`s${i}`} className="fb-bubble me">{t}</div>)}
          {sent.length > 0 && <p className="fb-msg-st">Envoyé</p>}
        </div>
        <form className="fb-cin" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setSent((s) => [...s, draft.trim().slice(0, 200)]); setDraft(""); } }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Aa" aria-label="Votre message" />
          <button type="submit" className="fb-send" aria-label="Envoyer" disabled={!draft.trim()}><SIco name="plane" size={20} /></button>
        </form>
      </div>
    );
  }
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="Messagère" end={<button className="fb-round" aria-label="Nouveau message"><SIco name="plus" size={20} stroke={2.4} /></button>} />
      <div className="scroll fb-scroll">
        {CONVS.map((c) => (
          <button key={c.who} className={`fb-conv${c.unread ? " u" : ""}`} onClick={() => setOpen(c)}>
            <Av name={c.who} size={56} />
            <span><b>{c.who}</b><small>{T(c.last)} · {fmtFb(c.at, nowMin).replace(/, à .*$/, "")}</small></span>
            {c.unread && <i className="fb-dotb" aria-label="non lu" />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ————————————————————————————————— routeur de l’appli

export function FaceboucApp({ id }: { id?: string }) {
  const { markSeen, state } = useGame();
  const posts = usePosts();
  useEffect(() => markSeen("facebouc"), [markSeen, posts.length]);
  if (!id) return <Feed />;
  if (id === "videos") return <Videos />;
  if (id === "amis") return <Amis />;
  if (id === "groupes") return <Groupes />;
  if (id === "notifs") return <Notifs />;
  if (id === "menu") return <Menu />;
  if (id === "marketplace") return <Marketplace />;
  if (id === "recherche") return <Search />;
  if (id === "messages") return <Messenger />;
  if (id === "souvenirs") return <Memories />;
  if (id === "creer") return <CreatePost />;
  if (id.startsWith("groupe-")) {
    const g = GROUPS.find((x) => `groupe-${slug(x.name)}` === id);
    if (g) return <GroupPage g={g} />;
  }
  if (id.startsWith("profil-")) {
    const all = new Set<string>([ME, ...Object.keys(PROFILES), ...posts.map((p) => p.author), ...posts.flatMap((p) => [...p.comments.map((c) => c.author), ...(p.tagged ?? [])]), ...GROUPS.flatMap((g) => g.people.map((m) => m.name)), ...STORIES.map((s) => s.who)]);
    const name = [...all].find((n) => `profil-${slug(n)}` === id);
    if (name) return <ProfilePage name={name} />;
  }
  const item = state.items[id] as Item | undefined;
  return <PostPage id={item?.kind === "comments" ? (item as PostCommentsItem).post : id} />;
}
