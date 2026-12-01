"use client";

// [A2 Social] Facebouc : parodie d’un réseau social généraliste. Fil, stories, réactions (appui long),
// commentaires en feuille, groupes (Voisins Vigilants – Les Magnolias), profils, vidéos, amis,
// Marketplace, notifications, menu. Les publications viennent du serveur (éléments « post » livrés).

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Item, PostComment, PostCommentsItem, PostItem, PostSlide } from "@/shared/types";
import { useGame, useView } from "../game";
import { back, close, go } from "../router";
import { StatusBar } from "../ui/common";
import { colorOf, fmtCount, hashOf, initialsOf, SafeImg, Sheet, SIco, TextSlide, useLocal, useToggles } from "./social-ui";
import "./facebouc.css";

const ME = "Max Duroc";
const MAGNOLIAS = "Voisins Vigilants – Les Magnolias";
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
      { name: "Gérard Lemoine", role: "Admin · n° 14" },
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
];

const STORIES: { who: string; slides: PostSlide[]; at: string }[] = [
  { who: "Brigitte Duroc", at: "2 h", slides: [{ emoji: "🌸☕", text: "Bonne journée à tous 🙏", bg: "#c2407a" }, { emoji: "🕯️", text: "Une pensée pour mon loulou", bg: "#4a2a10" }] },
  { who: "Kelly Compta", at: "5 h", slides: [{ emoji: "🪩😂", text: "Meilleure soirée de l’année", bg: "#6e2a8c" }] },
  { who: "Synergex", at: "8 h", slides: [{ emoji: "✨", text: "Merci à tous pour cette Synergie Disco Night !", bg: "#0a6cff" }] },
  { who: "Josette Duroc", at: "1 j", slides: [{ emoji: "🎂", text: "J’ai trouvé le bouton story", bg: "#8a5a1e" }] },
  { who: "Au Levain de Valmont", at: "1 j", slides: [{ emoji: "🥖", text: "Pains aux noix : il en reste 2", bg: "#6b4a1e" }] },
];

const PROFILES: Record<string, { cover: string; bio: string; details: [string, string][]; friends: string }> = {
  "Brigitte Duroc": {
    cover: "linear-gradient(135deg,#c2407a,#f2a6c8)",
    bio: "Maman de Max ❤️ Mamie de cœur de Biscotte 🐱 Partagez 🙏🙏",
    friends: "1,2 k amis",
    details: [["🏠", "Habite à Roubaix"], ["🎂", "Fille de Josette Duroc"], ["👨‍👦", "Mère de Max Duroc"], ["📣", "A partagé 1 874 chaînes cette année"], ["🕊️", "Admin de « Amis de Jean-Pierre le pigeon »"]],
  },
  [ME]: {
    cover: "linear-gradient(135deg,#3a3b3c,#56b4e9)",
    bio: "Chargé de synergie transverse junior. Ou plus.",
    friends: "211 amis",
    details: [["💼", "Chargé de synergie transverse junior chez Synergex (jusqu’à hier)"], ["🎓", "A étudié dans une école de commerce, surtout le soir"], ["🏠", "Habite à Valmont-sur-Deûle"], ["❤️", "En couple avec Camille Delattre"]],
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
    const posts = Object.values(state.items)
      .filter((i): i is PostItem => i.kind === "post" && i.app !== "instagrim")
      .map((p) => (extra.has(p.id) ? { ...p, comments: [...p.comments, ...extra.get(p.id)!] } : p))
      .sort((a, b) => b.t - a.t || (b.rank ?? 0) - (a.rank ?? 0));
    return posts;
  }, [state.items]);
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

function Av({ name, size = 40, ring, onClick }: { name: string; size?: number; ring?: boolean; onClick?: () => void }) {
  const inner = <span className="fb-av-in" style={{ background: colorOf(name), fontSize: size * 0.38 }}>{initialsOf(name)}</span>;
  const cls = `fb-av${ring ? " ring" : ""}`;
  if (onClick) return <button className={cls} style={{ width: size, height: size }} onClick={onClick} aria-label={`Profil de ${name}`}>{inner}</button>;
  return <span className={cls} style={{ width: size, height: size }} aria-hidden>{inner}</span>;
}

const profileLink = (name: string) => (GROUPS.some((g) => g.name === name) ? `#/facebouc/groupe-${slug(name)}` : `#/facebouc/profil-${slug(name)}`);

function Header() {
  const { toast } = useGame();
  return (
    <header className="fb-hd">
      <button className="fb-logo" onClick={() => close("#/")} aria-label="facebouc — revenir à l’écran d’accueil">facebouc</button>
      <div className="fb-hd-e">
        <button className="fb-round" aria-label="Créer" onClick={() => toast({ text: "Créer une publication, une story, un reel… ou des ennuis.", tone: "info" })}><SIco name="plus" size={22} stroke={2.4} /></button>
        <button className="fb-round" aria-label="Rechercher" onClick={() => toast({ text: "Recherche Facebouc : « mon fils innocent » — 47 résultats, tous de votre mère.", tone: "info" })}><SIco name="search" size={21} stroke={2.4} /></button>
        <button className="fb-round badge" data-n="2" aria-label="Messagerie, 2 non lus" onClick={() => toast({ text: "Brigitte Duroc : « Mon loulou réponds 🙏 » (et 46 autres messages).", tone: "info" })}><SIco name="comment" size={21} stroke={2.2} /></button>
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
  return <>{text.split(/(#[\p{L}\p{N}_]+)/u).map((t, i) => (t.startsWith("#") ? <span key={i} className="fb-hash">{t}</span> : <span key={i}>{t}</span>))}</>;
}

function PostText({ text, full }: { text: string; full?: boolean }) {
  const [open, setOpen] = useState(!!full);
  const long = text.length > 220;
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

function Post({ p, onComments, detail }: { p: PostItem; onComments: (p: PostItem) => void; detail?: boolean }) {
  const { media, identity, toast } = useGame();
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

  if (hidden[p.id] && !detail) {
    return (
      <div className="fb-hidden">
        <b>Publication masquée</b>
        <span>Vous verrez moins de publications de ce genre. Vous verrez autant de publications de votre mère.</span>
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

  return (
    <article className="fb-post" id={`post-${p.id}`} aria-label={`Publication de ${p.author}`}>
      <header className="fb-post-hd">
        {p.group ? (
          <span className="fb-gav">
            <button className="fb-gav-g" style={{ background: GROUPS.find((g) => g.name === p.group)?.bg ?? colorOf(p.group) }} onClick={() => go(profileLink(p.group!))} aria-label={`Groupe ${p.group}`}>{GROUPS.find((g) => g.name === p.group)?.emoji.slice(0, 2) ?? "👥"}</button>
            <Av name={p.author} size={24} />
          </span>
        ) : (
          <Av name={p.author} size={40} onClick={() => go(profileLink(p.author))} />
        )}
        <div className="fb-post-who">
          {p.group ? (
            <>
              <button className="fb-name" onClick={() => go(profileLink(p.group!))}>{p.group}</button>
              <span className="fb-sub"><button onClick={() => go(profileLink(p.author))}>{p.author}</button> · {p.at} · <SIco name="group" size={12} stroke={2} /></span>
            </>
          ) : (
            <>
              <button className="fb-name" onClick={() => go(profileLink(p.author))}>{p.author}</button>
              <span className="fb-sub">{p.at} · <SIco name="globe" size={12} /></span>
            </>
          )}
        </div>
        <button className="fb-ib" aria-label="Plus d’options" onClick={() => toast({ text: "Enregistrer, signaler, se désabonner… ou faire semblant de ne pas avoir vu.", tone: "info" })}><SIco name="dots" size={20} /></button>
        {!detail && <button className="fb-ib" aria-label="Masquer la publication" onClick={() => setHidden(p.id, true)}><SIco name="x" size={18} /></button>}
      </header>
      <PostText text={p.text} full={detail} />
      {(p.media || slide) && (
        <div className={`fb-media${p.reel ? " video" : ""}${playing ? " playing" : ""}`} onClick={() => p.reel && setPlaying((x) => !x)}>
          {p.media ? <SafeImg src={media(p.media)} alt={p.text.slice(0, 90)} /> : slide ? <TextSlide s={slide} className="fb-slide" /> : null}
          {p.reel && !playing && <span className="fb-play" aria-label="Lire la vidéo">▶</span>}
          {p.reel && <span className="fb-dur">{playing ? "🔇" : `0:${String(20 + (hashOf(p.id) % 39)).padStart(2, "0")}`}</span>}
          {p.reel && playing && <span className="fb-prog"><i /></span>}
        </div>
      )}
      <div className="fb-sum">
        <button className="fb-sum-l" onClick={() => toast({ text: `${fmtCount(count)} réactions. Personne n’a choisi « Grrr ». Pour l’instant.`, tone: "info" })}>
          <ReactionIcons list={icons} /> <span>{r ? (count > 1 ? `Vous et ${fmtCount(count - 1)} autres personnes` : "Vous") : fmtCount(count)}</span>
        </button>
        <span className="fb-sum-r">
          {comments > 0 && <button onClick={() => onComments(p)}>{comments} commentaire{comments > 1 ? "s" : ""}</button>}
          {!!p.shares && <span> · {p.shares} partage{p.shares > 1 ? "s" : ""}</span>}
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
        <button className="fb-act" onClick={() => toast({ text: "Partagé sur le mur de… personne. Vous n’avez plus accès à votre mur.", tone: "info" })}><SIco name="share" size={20} /><span>Partager</span></button>
      </div>
    </article>
  );
}

function CommentList({ p }: { p: PostItem }) {
  const { identity } = useGame();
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
                <span>{c.text}</span>
                {n > 0 && <span className="fb-bub-r"><i>👍</i>{n > 1 ? n : ""}</span>}
              </div>
              <div className="fb-cmt-m">
                <span>{c.at ?? ""}</span>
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
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const { toast } = useGame();
  return (
    <>
      <div className={`fb-compose${compact ? " in" : ""}`}>
        <Av name={ME} size={40} onClick={() => go(profileLink(ME))} />
        <button className="fb-compose-in" onClick={() => setOpen(true)}>Exprimez-vous…</button>
        <button className="fb-ib photo" aria-label="Photo" onClick={() => setOpen(true)}>🖼️</button>
      </div>
      {open && (
        <div className="fb-full" role="dialog" aria-label="Créer une publication">
          <StatusBar />
          <header className="fb-full-hd">
            <button className="fb-ib" aria-label="Fermer" onClick={() => { setOpen(false); setText(""); }}><SIco name="x" size={22} /></button>
            <b>Créer une publication</b>
            <button className="fb-pub" aria-disabled="true" onClick={() => toast({ text: "Publication bloquée par Maître Lacombe-Fontaine. « Tout ce que vous direz pourra être retenu contre vous. Même les émojis. »", tone: "bad" })}>Publier</button>
          </header>
          <div className="fb-full-who">
            <Av name={ME} size={44} />
            <div><b>{ME}</b><span className="fb-chips"><span>🌐 Public ⌄</span><span>＋ Album ⌄</span></span></div>
          </div>
          <textarea className="fb-ta" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Exprimez-vous, Max…`} aria-label="Votre publication" maxLength={400} />
          {text.trim() && <p className="fb-warn" role="status">⚖️ Votre avocat a désactivé la publication pendant la garde à vue. Votre maman, elle, publie pour deux.</p>}
          <div className="fb-full-opts">
            {[["🖼️", "Photo/vidéo"], ["🏷️", "Identifier des personnes"], ["😊", "Humeur/activité"], ["📍", "Je suis là (au commissariat)"], ["🎥", "Vidéo en direct"]].map(([e, l]) => <div key={l}><span>{e}</span>{l}</div>)}
          </div>
        </div>
      )}
    </>
  );
}

function StoriesRow() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="fb-stories" role="list" aria-label="Stories">
        <button className="fb-story me" role="listitem" onClick={() => go("#/facebouc/profil-" + slug(ME))} aria-label="Créer une story">
          <span className="top" style={{ background: colorOf(ME) }}>{initialsOf(ME)}</span>
          <span className="plus">+</span>
          <b>Créer une story</b>
        </button>
        {STORIES.map((s, i) => (
          <button key={s.who} className="fb-story" role="listitem" style={{ background: s.slides[0].bg }} onClick={() => setOpen(i)} aria-label={`Story de ${s.who}`}>
            <span className="e">{s.slides[0].emoji}</span>
            <span className="ring"><Av name={s.who} size={32} /></span>
            <b>{s.who}</b>
          </button>
        ))}
      </div>
      {open !== null && <FbStory start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function FbStory({ start, onClose }: { start: number; onClose: () => void }) {
  const [pos, setPos] = useState({ i: start, s: 0 });
  const [p, setP] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sent, setSent] = useState("");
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
  return (
    <div className="fb-storyv" role="dialog" aria-label={`Story de ${st.who}`}>
      <div className="fb-storyv-m" onPointerDown={() => setPaused(true)} onPointerUp={(e) => { setPaused(false); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.3) prev(); else next(); }}>
        <TextSlide s={st.slides[pos.s]} className="fb-storyv-s" />
      </div>
      <div className="fb-storyv-top">
        <div className="fb-bars">{st.slides.map((_, k) => <i key={k}><b style={{ width: `${(k < pos.s ? 1 : k === pos.s ? p : 0) * 100}%` }} /></i>)}</div>
        <div className="fb-storyv-hd"><Av name={st.who} size={36} /><b>{st.who}</b><span>{st.at}</span><span className="grow" /><button className="fb-ib" aria-label="Fermer la story" onClick={onClose}><SIco name="x" size={26} /></button></div>
      </div>
      <form className="fb-storyv-f" onSubmit={(e) => { e.preventDefault(); setSent("Message envoyé"); setTimeout(() => setSent(""), 1500); }}>
        <input placeholder="Répondre…" aria-label={`Répondre à ${st.who}`} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} />
        {["👍", "❤️", "😆"].map((e) => <button type="button" key={e} aria-label={`Réagir ${e}`} onClick={() => { setSent(e); setTimeout(() => setSent(""), 1200); }}>{e}</button>)}
      </form>
      {sent && <div className="fb-storyv-sent" role="status">{sent}</div>}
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

function Feed() {
  const posts = usePosts();
  const [cmt, setCmt] = useState<PostItem | null>(null);
  return (
    <Shell tab="home" sheet={cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}>
      <Composer />
      <StoriesRow />
      {posts.filter((p) => !p.reel).map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      <div className="fb-end">Vous êtes à jour. Votre mère, non : elle prépare une nouvelle publication.</div>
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
          <div className="fb-empty"><b>Ce contenu n’est pas disponible</b><span>Le lien a peut-être expiré, ou la publication a été supprimée par Monique.</span></div>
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
      <header className="fb-sub-hd"><b className="big">Vidéos</b><span className="grow" /><button className="fb-round" aria-label="Rechercher une vidéo"><SIco name="search" size={20} stroke={2.4} /></button></header>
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
    { name: "Jean-Pierre le pigeon", sub: "Personnalité publique · 1 pied" },
  ];
  return (
    <Shell tab="amis" header={false}>
      <header className="fb-sub-hd"><b className="big">Amis</b><span className="grow" /><button className="fb-round" aria-label="Rechercher des amis"><SIco name="search" size={20} stroke={2.4} /></button></header>
      <div className="fb-chiprow"><button className="on">Suggestions</button><button>Vos amis</button></div>
      <h3 className="fb-h3">Invitations <span className="red">{reqs.filter((r) => !done[r.name]).length}</span></h3>
      {reqs.map((r) => (
        <div key={r.name} className="fb-req">
          <Av name={r.name} size={78} onClick={() => go(profileLink(r.name))} />
          <div>
            <div className="fb-req-t"><b>{r.name}</b><span>{r.at}</span></div>
            <small>{r.sub}</small>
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
  const posts = usePosts().filter((p) => p.group);
  const [cmt, setCmt] = useState<PostItem | null>(null);
  return (
    <Shell tab="groupes" header={false} sheet={cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}>
      <header className="fb-sub-hd"><b className="big">Groupes</b><span className="grow" /><button className="fb-round" aria-label="Rechercher un groupe"><SIco name="search" size={20} stroke={2.4} /></button></header>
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
    </Shell>
  );
}

function GroupPage({ g }: { g: Group }) {
  const posts = usePosts().filter((p) => p.group === g.name);
  const [tab, setTab] = useState<"disc" | "about" | "members">("disc");
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const { toast } = useGame();
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="" end={<><button className="fb-ib" aria-label="Rechercher dans le groupe"><SIco name="search" size={20} /></button><button className="fb-ib" aria-label="Options du groupe" onClick={() => toast({ text: "Quitter le groupe ? Gérard serait vexé.", tone: "info" })}><SIco name="dots" size={20} /></button></>} />
      <div className="scroll fb-scroll">
        <div className="fb-cover" style={{ background: g.bg }}><span>{g.emoji}</span></div>
        <div className="fb-ginfo">
          <h1>{g.name} <SIco name="chev-r" size={16} /></h1>
          <p><SIco name={g.privacy.includes("privé") ? "lock" : "globe"} size={13} /> {g.privacy} · <b>{g.members} membres</b></p>
          <div className="fb-gstack">{g.people.slice(0, 6).map((m) => <Av key={m.name} name={m.name} size={30} />)}</div>
          <div className="fb-gbtns">{g.member === false ? <button className="fb-btn pri">Rejoindre le groupe</button> : <><button className="fb-btn">✓ Membre <SIco name="chev-d" size={11} /></button><button className="fb-btn pri">＋ Inviter</button></>}</div>
        </div>
        <div className="fb-chiprow sep" role="tablist">
          <button role="tab" aria-selected={tab === "disc"} className={tab === "disc" ? "on" : ""} onClick={() => setTab("disc")}>Discussion</button>
          <button role="tab" aria-selected={tab === "about"} className={tab === "about" ? "on" : ""} onClick={() => setTab("about")}>À propos</button>
          <button role="tab" aria-selected={tab === "members"} className={tab === "members" ? "on" : ""} onClick={() => setTab("members")}>Membres</button>
        </div>
        {tab === "disc" && (
          <>
            <Composer compact />
            <div className="fb-pinned"><b>📌 À la une</b><span>Règles du groupe — merci de les relire avant de publier (Gérard).</span><button className="fb-link" onClick={() => setTab("about")}>Voir</button></div>
            {posts.length === 0 && <div className="fb-empty"><b>Aucune publication récente</b><span>Le calme avant la tempête. Ou juste le calme.</span></div>}
            {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
          </>
        )}
        {tab === "about" && (
          <div className="fb-card">
            <h3>À propos de ce groupe</h3>
            <p>{g.about}</p>
            <p className="fb-meta"><SIco name="lock" size={14} /> {g.privacy}. Seuls les membres voient qui fait partie du groupe et ce qui est publié.</p>
            <h3>Règles du groupe</h3>
            <ol className="fb-rules">{g.rules.map(([t, d], i) => <li key={i}><b>{t}</b><span>{d}</span></li>)}</ol>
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
            <p className="fb-meta">Et {Math.max(0, g.members - g.people.length)} autres membres, dont la moitié n’a jamais rien publié.</p>
          </div>
        )}
      </div>
      <TabBar active={null} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

function ProfilePage({ name }: { name: string }) {
  const posts = usePosts().filter((p) => p.author === name);
  const { media, toast } = useGame();
  const info = PROFILES[name];
  const [cmt, setCmt] = useState<PostItem | null>(null);
  const isMe = name === ME;
  const photos = posts.filter((p) => p.media || p.slides?.length).slice(0, 6);
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title={name} end={<button className="fb-ib" aria-label="Rechercher sur le profil"><SIco name="search" size={20} /></button>} />
      <div className="scroll fb-scroll">
        <div className="fb-cover prof" style={{ background: info?.cover ?? `linear-gradient(135deg, ${colorOf(name)}, #242526)` }} />
        <div className="fb-pav"><Av name={name} size={128} /></div>
        <div className="fb-ginfo prof">
          <h1>{name}</h1>
          <p><b>{info?.friends ?? `${80 + (hashOf(name) % 400)} amis`}</b></p>
          {info?.bio && <p className="fb-bio">{info.bio}</p>}
          <div className="fb-gbtns">
            {isMe ? (
              <>
                <button className="fb-btn pri" onClick={() => toast({ text: "Ajouter à la story : désactivé par le commissariat.", tone: "info" })}>＋ Ajouter à la story</button>
                <button className="fb-btn" onClick={() => toast({ text: "Modifier le profil : « Chargé de synergie transverse junior (jusqu’à hier) ».", tone: "info" })}>✎ Modifier le profil</button>
              </>
            ) : (
              <>
                <button className="fb-btn">✓ Ami(e)s</button>
                <button className="fb-btn pri" onClick={() => toast({ text: name.startsWith("Brigitte") ? "Brigitte Duroc écrit… depuis 2017." : "Messagerie indisponible.", tone: "info" })}>Message</button>
              </>
            )}
          </div>
        </div>
        {info && (
          <div className="fb-card">
            <h3>Infos</h3>
            {info.details.map(([e, t]) => <p key={t} className="fb-detail"><span>{e}</span>{t}</p>)}
          </div>
        )}
        {photos.length > 0 && (
          <div className="fb-card">
            <h3>Photos</h3>
            <div className="fb-photos">
              {photos.map((p) => <span key={p.id}>{p.media ? <SafeImg src={media(p.media)} alt="" /> : <TextSlide s={p.slides![0]} className="mini" />}</span>)}
            </div>
          </div>
        )}
        <h3 className="fb-h3">Publications</h3>
        {posts.length === 0 && <div className="fb-empty"><b>Aucune publication</b><span>{isMe ? "Dernière activité : 2019. Une photo floue d’un kebab." : "Rien de récent à afficher."}</span></div>}
        {posts.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
      </div>
      <TabBar active={null} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

interface Notif { t?: number; who: string; text: string; at: string; link?: string; ico: string; unread?: boolean }

function useNotifs(): Notif[] {
  const posts = usePosts();
  const { state } = useGame();
  const base = (state.unlockedAt ?? 0) + 2000;
  return useMemo(() => {
    const dyn: Notif[] = posts
      .filter((p) => p.t > base)
      .map((p) => ({
        t: p.t,
        who: p.author,
        text: p.group ? `a publié dans ${p.group} : « ${p.text.slice(0, 70)}… »` : `a publié : « ${p.text.slice(0, 70)}… »`,
        at: p.at || "À l’instant",
        link: `#/facebouc/${p.id}`,
        ico: p.group ? "👥" : "📝",
        unread: true,
      }));
    const fixed: Notif[] = [
      { who: "Brigitte Duroc", text: "vous a identifié dans une publication : « Bon anniversaire en avance à ma maman Josette 🎂 »", at: "2 j", link: "#/facebouc/fb-brigitte-mamie", ico: "🏷️" },
      { who: "Josette Duroc", text: "C’est l’anniversaire de Josette Duroc dimanche. Aidez-la à passer une belle journée !", at: "1 j", ico: "🎂" },
      { who: "Brigitte Duroc", text: "vous a invité à aimer la page « Amis de Jean-Pierre le pigeon 🕊️ ».", at: "3 j", link: profileLink("Amis de Jean-Pierre le pigeon 🕊️"), ico: "🕊️" },
      { who: "Kelly Compta", text: "a réagi 😆 à votre commentaire : « On est là pour être mieux, pas pour être bien. »", at: "4 j", ico: "😆" },
      { who: "Synergex", text: "a mis à jour sa photo de couverture.", at: "1 sem.", ico: "🖼️" },
      { who: ME, text: "Vous avez de nouveaux souvenirs : il y a 9 ans, vous rejoigniez Synergex 🎉", at: "1 sem.", ico: "🕘" },
    ];
    return [...dyn.reverse(), ...fixed];
  }, [posts, base]);
}

function Notifs() {
  const notifs = useNotifs();
  const { markSeen, seen } = useGame();
  const [since] = useState(() => seen["fb-notifs"] ?? 0);
  useEffect(() => markSeen("fb-notifs"), [markSeen, notifs.length]);
  return (
    <Shell tab="notifs" header={false}>
      <header className="fb-sub-hd"><b className="big">Notifications</b><span className="grow" /><button className="fb-round" aria-label="Rechercher"><SIco name="search" size={20} stroke={2.4} /></button></header>
      <h3 className="fb-h3">Nouvelles</h3>
      {notifs.map((n, i) => {
        const fresh = !!n.t && n.t > since;
        return (
          <button key={i} className={`fb-notif${fresh ? " new" : ""}`} onClick={() => n.link && go(n.link)}>
            <span className="fb-notif-av"><Av name={n.who} size={56} /><i>{n.ico}</i></span>
            <span className="fb-notif-t"><span><b>{n.who}</b> {n.text}</span><small className={fresh ? "blue" : ""}>{n.at}</small></span>
            {fresh && <i className="fb-dotb" aria-label="non lue" />}
          </button>
        );
      })}
    </Shell>
  );
}

function Menu() {
  const { toast } = useGame();
  const shortcuts: [string, string, () => void][] = [
    ["👥", "Groupes", () => back("#/facebouc/groupes")],
    ["🏪", "Marketplace", () => go("#/facebouc/marketplace")],
    ["🎬", "Vidéos", () => back("#/facebouc/videos")],
    ["🕘", "Souvenirs", () => toast({ text: "Il y a 9 ans : « Premier jour chez Synergex ! Hâte de comprendre mon poste 😊 »", tone: "info" })],
    ["🔖", "Enregistrements", () => toast({ text: "1 élément enregistré : « Comment se faire virer avec dignité ».", tone: "info" })],
    ["🫂", "Amis", () => back("#/facebouc/amis")],
    ["📅", "Événements", () => toast({ text: "Dimanche : anniversaire de Mamie Josette 🎂. Vous avez répondu « Peut-être » (inacceptable).", tone: "info" })],
    ["🚩", "Pages", () => toast({ text: "Vous aimez 3 pages, dont « Café Noir Sans Sucre ».", tone: "info" })],
  ];
  return (
    <Shell tab="menu" header={false}>
      <header className="fb-sub-hd"><b className="big">Menu</b><span className="grow" /><button className="fb-round" aria-label="Paramètres" onClick={() => toast({ text: "Paramètres et confidentialité : votre mère a tout réglé sur « Public ».", tone: "info" })}><SIco name="gear" size={20} /></button></header>
      <button className="fb-card fb-merow" onClick={() => go(profileLink(ME))}>
        <Av name={ME} size={40} /><span><b>{ME}</b><small>Voir votre profil</small></span>
      </button>
      <div className="fb-shortcuts">
        {shortcuts.map(([e, l, f]) => <button key={l} className="fb-short" onClick={f}><span>{e}</span><b>{l}</b></button>)}
      </div>
      <div className="fb-card fb-mlist">
        {[["❓", "Aide et assistance"], ["⚙️", "Paramètres et confidentialité"], ["🧩", "Accès professionnel"]].map(([e, l]) => <button key={l} onClick={() => toast({ text: `${l} : indisponible depuis une cellule.`, tone: "info" })}><span>{e}</span>{l}<SIco name="chev-d" size={14} /></button>)}
      </div>
      <button className="fb-btn wide" onClick={() => toast({ text: "Déconnexion impossible : Brigitte Duroc a enregistré le mot de passe « loulou1994 » sur tous ses appareils.", tone: "bad" })}>Se déconnecter</button>
    </Shell>
  );
}

const LISTINGS: [string, string, string, string][] = [
  ["🚗", "Clio grise 2011, 312 000 km, sent le café", "900 €", "#4a4a4a"],
  ["🐈", "Lampe en forme de chat (jamais reçue)", "12 €", "#8a5a1e"],
  ["🪩", "Boule disco, servi une fois, a tout vu", "25 €", "#6e2a8c"],
  ["🍫", "Fontaine à chocolat, peu servie (taches incluses)", "40 €", "#5c3a1e"],
  ["👔", "Cravate, porte le souvenir d’une soirée", "3 €", "#1d3a6e"],
  ["🛋️", "Canapé avec chat dessus (chat non inclus, chat pas d’accord)", "60 €", "#3a5a3a"],
  ["🥔", "Plat à gratin XXL, 1 litre de crème minimum", "15 €", "#8a6a2e"],
  ["🧘", "Tapis de yoga « lâcher-prise », jamais lâché", "8 €", "#2a5a6e"],
];

function Marketplace() {
  const { toast } = useGame();
  return (
    <div className="screen fb-app">
      <StatusBar />
      <SubHeader title="Marketplace" onBack={() => close("#/facebouc/menu")} end={<button className="fb-round" aria-label="Rechercher"><SIco name="search" size={20} stroke={2.4} /></button>} />
      <div className="scroll fb-scroll">
        <div className="fb-chiprow"><button>✎ Vendre</button><button>☰ Catégories</button></div>
        <h3 className="fb-h3">Sélection du jour <span className="loc">📍 Valmont · 60 km</span></h3>
        <div className="fb-mkt">
          {LISTINGS.map(([e, t, p, bg]) => (
            <button key={t} className="fb-mkt-i" onClick={() => toast({ text: "« Est-ce toujours disponible ? » envoyé. Réponse estimée : jamais.", tone: "info" })}>
              <span className="img" style={{ background: bg }}>{e}</span>
              <b>{p}</b>
              <small>{t}</small>
            </button>
          ))}
        </div>
      </div>
      <TabBar active={null} />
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
  if (id.startsWith("groupe-")) {
    const g = GROUPS.find((x) => `groupe-${slug(x.name)}` === id);
    if (g) return <GroupPage g={g} />;
  }
  if (id.startsWith("profil-")) {
    const all = new Set<string>([ME, ...Object.keys(PROFILES), ...posts.map((p) => p.author), ...posts.flatMap((p) => p.comments.map((c) => c.author)), ...GROUPS.flatMap((g) => g.people.map((m) => m.name)), ...STORIES.map((s) => s.who)]);
    const name = [...all].find((n) => `profil-${slug(n)}` === id);
    if (name) return <ProfilePage name={name} />;
  }
  const item = state.items[id] as Item | undefined;
  return <PostPage id={item?.kind === "comments" ? (item as PostCommentsItem).post : id} />;
}
