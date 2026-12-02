"use client";

// [A2 Social] Instagrim : parodie d’un réseau de photos. Barre d’onglets, fil, stories, Explorer,
// Reels, profils (servis par le serveur, action « profile »), activité, messages privés.
// [Social 2] Fil chronologique des 7 derniers jours (le passé vit sur les profils), publicités
// « Sponsorisé », publications suggérées, stories « Amis proches », avatars, dates relatives.
// Les répliques de fiction passent par sysAlert / actionSheet / hud (ui/alert.tsx), jamais par toast().

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { InstaProfile, PhotoItem, PostComment, PostItem, PostSlide, SearchResult, StoryItem } from "@/shared/types";
import { fmtAgo } from "@/shared/fiction-date";
import { useGame } from "../game";
import { back, close, go } from "../router";
import { StatusBar } from "../ui/common";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { AvatarImg, fmtCount, fmtIg, hashOf, reducedMotion, SafeImg, Sheet, SIco, T, TextSlide, useLocal, useNowMin, useToggles, whenKey } from "./social-ui";
import "./instagrim.css";

const ME = "le_maxou";
const DAY = 1440;

// ————————————————————————————————— données dérivées

interface FeedPost {
  id: string;
  handle: string;
  author?: string;
  at: string;
  slides: PostSlide[];
  caption: string;
  likes: number;
  likedBy?: string;
  location?: string;
  comments: PostComment[];
  commentsCount: number;
  reel?: boolean;
  tagged?: string[];
  avatar?: string;
  sponsored?: boolean;
  cta?: string;
  suggested?: string;
}

function fromItem(p: PostItem): FeedPost {
  return {
    id: p.id,
    handle: p.handle ?? p.author,
    author: p.author,
    at: p.at,
    slides: [...(p.media ? [{ media: p.media }] : []), ...(p.slides ?? [])],
    caption: p.text,
    likes: p.likes,
    likedBy: p.likedBy,
    location: p.location,
    comments: p.comments,
    commentsCount: Math.max(p.commentsCount, p.comments.length),
    reel: p.reel,
    tagged: p.tagged,
    avatar: p.avatar,
    sponsored: p.sponsored,
    cta: p.cta,
    suggested: p.suggested,
  };
}

function fromProfile(p: InstaProfile, x: { media: string; caption: string; at: string }, i: number): FeedPost {
  const h = hashOf(p.handle + x.media);
  return {
    id: `pp-${p.handle}-${i}`,
    handle: p.handle,
    at: x.at,
    slides: [{ media: x.media }],
    caption: x.caption,
    likes: Math.max(3, Math.round(p.followers * (0.06 + (h % 20) / 100))),
    comments: [],
    commentsCount: 0,
    avatar: p.avatar,
  };
}

/** Publications livrées : le fil (7 derniers jours), les reels, les publicités, les suggestions, et tout le reste pour les profils. */
function useIgPosts() {
  const { state } = useGame();
  const nowMin = useNowMin();
  const today = Math.floor(nowMin / DAY);
  return useMemo(() => {
    const all = Object.values(state.items)
      .filter((i): i is PostItem => i.kind === "post" && i.app === "instagrim")
      .map(fromItem)
      .sort((a, b) => whenKey(b.at) - whenKey(a.at) || (b.id > a.id ? 1 : -1));
    const plain = all.filter((p) => !p.sponsored && !p.suggested);
    const recent = (p: FeedPost) => whenKey(p.at) >= (today - 7) * DAY;
    return {
      all: plain,
      feed: plain.filter((p) => !p.reel && recent(p)),
      reels: plain.filter((p) => p.reel),
      ads: all.filter((p) => p.sponsored),
      suggested: all.filter((p) => p.suggested),
    };
  }, [state.items, today]);
}

interface TrayEntry { account: string; items: StoryItem[]; seen: boolean; first: StoryItem; last: number; close: boolean }

/** Stories groupées par compte (ordre de la barre : non vues d’abord), segments dans l’ordre chronologique. */
function useStoryTray(): { tray: TrayEntry[]; mine: TrayEntry | null } {
  const { state, seen } = useGame();
  return useMemo(() => {
    const stories = Object.values(state.items).filter((i): i is StoryItem => i.kind === "story");
    const by = new Map<string, StoryItem[]>();
    for (const s of stories) by.set(s.account, [...(by.get(s.account) ?? []), s]);
    const list: TrayEntry[] = [...by.entries()].map(([account, items]) => {
      const sorted = [...items].sort((a, b) => whenKey(a.at) - whenKey(b.at));
      return {
        account,
        items: sorted,
        seen: sorted.every((s) => seen[`story:${s.id}`]),
        first: sorted.find((s) => !seen[`story:${s.id}`]) ?? sorted[0],
        last: Math.max(...sorted.map((s) => whenKey(s.at))),
        close: sorted.some((s) => s.closeFriends),
      };
    });
    list.sort((a, b) => Number(a.seen) - Number(b.seen) || b.last - a.last);
    return { tray: list.filter((t) => t.account !== ME), mine: list.find((t) => t.account === ME) ?? null };
  }, [state.items, seen]);
}

/** Highlights « à la une » des comptes connus de Max (habillage, aucun indice). */
const HIGHLIGHTS: Record<string, PostSlide[]> = {
  "kelly.compta": [
    { emoji: "💅", text: "Moi", bg: "#c2407a" },
    { emoji: "🪩", text: "Soirées", bg: "#6e2a8c" },
    { emoji: "📊", text: "Compta", bg: "#1d6b3a" },
    { emoji: "🌴", text: "Djerba 23", bg: "#c27a1d" },
  ],
  "steven.stagiaire": [
    { emoji: "🚀", text: "Mindset", bg: "#0a6cff" },
    { emoji: "🎤", text: "Talks", bg: "#2d2a6e" },
    { emoji: "🥗", text: "Meal prep", bg: "#2a6e3a" },
  ],
  synergex_officiel: [
    { emoji: "✨", text: "Valeurs", bg: "#0a6cff" },
    { emoji: "⛳", text: "Golf", bg: "#2a6e3a" },
    { emoji: "🏢", text: "La Tour", bg: "#3a3a4c" },
  ],
  "lafamiglia.corleoni": [
    { emoji: "🍝", text: "Lasagnes", bg: "#6d1b24" },
    { emoji: "🤌", text: "Nonna", bg: "#3b1b12" },
    { emoji: "🚚", text: "Livraison", bg: "#4a4a2a" },
  ],
  "burgertitan.valmont": [
    { emoji: "🍔", text: "Menus", bg: "#b0181e" },
    { emoji: "🌙", text: "Ouvert 4 h", bg: "#1a1a3a" },
  ],
  jojo_h4ck: [
    { emoji: "💻", text: "Setup", bg: "#1d2633" },
    { emoji: "🎧", text: "DJ Jojo", bg: "#6e2a8c" },
    { emoji: "😍", text: "Elle", bg: "#c2407a" },
  ],
  "camille.dlt": [
    { emoji: "🐈", text: "Biscotte", bg: "#8a5a1e" },
    { emoji: "🌙", text: "Nuits", bg: "#1d2633" },
    { emoji: "🌊", text: "Vacances", bg: "#1d5a8c" },
  ],
  le_maxou: [
    { emoji: "🐈", text: "Biscotte", bg: "#8a5a1e" },
    { emoji: "☕", text: "Café", bg: "#4a2a10" },
    { emoji: "🌧️", text: "Vacances", bg: "#34495e" },
    { emoji: "🎓", text: "École de co", bg: "#5e2a8c" },
  ],
};

const SUGGESTED = [
  { handle: "chats.qui.jugent", sub: "Suggestion pour vous" },
  { handle: "valmont.memes", sub: "Suivi(e) par kelly.compta" },
  { handle: "comptables.en.detresse", sub: "Suivi(e) par kelly.compta" },
  { handle: "lavoixdevalmont", sub: "Populaire à Valmont" },
  { handle: "recettes.du.beffroi", sub: "Suggestion pour vous" },
];

const VERIFIED = new Set(["synergex_officiel", "lavoixdevalmont", "wizh.shop", "nord.sourire"]);

// ————————————————————————————————— petits éléments

function Av({ handle, size = 32, ring, seen, close: green, onClick, label, served }: { handle: string; size?: number; ring?: boolean; seen?: boolean; close?: boolean; onClick?: () => void; label?: string; served?: string }) {
  const inner = <AvatarImg k={handle} served={served} size={size} className="ig-av-in" />;
  const cls = `ig-av${ring ? (seen ? " ring seen" : green ? " ring close" : " ring") : ""}`;
  const style = { width: size, height: size };
  if (onClick) return <button className={cls} style={style} onClick={onClick} aria-label={label ?? `Profil de ${handle}`}>{inner}</button>;
  return <span className={cls} style={style} aria-hidden>{inner}</span>;
}

function Rich({ text }: { text: string }) {
  const parts = T(text).split(/([@#][\p{L}\p{N}._]+)/u);
  return (
    <>
      {parts.map((t, i) => {
        if (t.startsWith("@")) {
          const h = t.slice(1).replace(/\.$/, "");
          return <button key={i} className="ig-tagl" onClick={(e) => { e.stopPropagation(); go(`#/instagrim/profile/${h}`); }}>{t}</button>;
        }
        if (t.startsWith("#") && t.length > 1) return <span key={i} className="ig-hash">{t}</span>;
        return <span key={i}>{t}</span>;
      })}
    </>
  );
}

function Verified() {
  return (
    <svg className="ig-verif" width="14" height="14" viewBox="0 0 24 24" aria-label="Compte certifié" role="img">
      <path d="M12 1.5l2.6 2 3.3-.3.9 3.2 2.8 1.8-1.2 3.1 1.2 3.1-2.8 1.8-.9 3.2-3.3-.3-2.6 2-2.6-2-3.3.3-.9-3.2-2.8-1.8 1.2-3.1L1.4 8.2l2.8-1.8.9-3.2 3.3.3z" fill="#3897f0" />
      <path d="M7.5 12.3l3 3 6-6.3" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TabBar({ active }: { active: "home" | "explore" | "reels" | "me" | "none" }) {
  const tabs: { id: typeof active; ico: ReactNode; label: string; to: string }[] = [
    { id: "home", ico: <SIco name={active === "home" ? "home-f" : "home"} size={27} />, label: "Accueil", to: "#/instagrim" },
    { id: "explore", ico: <SIco name="search" size={27} stroke={active === "explore" ? 2.8 : 1.9} />, label: "Recherche", to: "#/instagrim/explore" },
    { id: "none", ico: <SIco name="plus-sq" size={27} />, label: "Créer", to: "#/instagrim/create" },
    { id: "reels", ico: <SIco name="reels" size={27} stroke={active === "reels" ? 2.6 : 1.9} />, label: "Reels", to: "#/instagrim/reels" },
    { id: "me", ico: <Av handle={ME} size={28} />, label: "Profil", to: "#/instagrim/me" },
  ];
  return (
    <nav className={`ig-tabs${active === "reels" ? " dark" : ""}`} aria-label="Onglets Instagrim">
      {tabs.map((t, i) => (
        <button key={i} aria-label={t.label} aria-current={t.id === active && t.id !== "none" ? "page" : undefined} className={t.id === "me" && active === "me" ? "me on" : t.id === "me" ? "me" : ""} onClick={() => (t.to === "#/instagrim/create" ? go(t.to) : back(t.to))}>
          {t.ico}
        </button>
      ))}
    </nav>
  );
}

function TopBar({ title, onBack, end, center }: { title?: ReactNode; onBack?: () => void; end?: ReactNode; center?: boolean }) {
  return (
    <header className={`ig-top${center ? " c" : ""}`}>
      {onBack && <button className="ig-ib" onClick={onBack} aria-label="Retour"><SIco name="chev-l" size={26} /></button>}
      <div className="ig-top-t">{title}</div>
      <div className="ig-top-e">{end}</div>
    </header>
  );
}

/** Menu « … » d’une publication (feuille d’actions iOS). */
async function postMenu(p: FeedPost, onHide: () => void) {
  const r = await actionSheet({
    actions: [
      { id: "save", label: "Enregistrer" },
      { id: "why", label: "Pourquoi vous voyez cette publication" },
      { id: "hide", label: "Masquer" },
      ...(p.handle !== ME ? [{ id: "unfollow", label: `Ne plus suivre ${p.handle}` }] : []),
      { id: "report", label: "Signaler", style: "destructive" as const },
    ],
  });
  if (r === "save") hud({ icon: "check", text: "Enregistré" });
  if (r === "why") {
    void sysAlert({
      title: "Pourquoi vous voyez cette publication",
      message: p.sponsored
        ? `${p.handle} souhaite toucher des personnes de 25 à 40 ans, à Valmont-sur-Deûle, qui s’intéressent aux soirées, au café et aux situations délicates.`
        : p.suggested
          ? "Elle ressemble à des publications que vous avez aimées. Et il pleut beaucoup dans votre région."
          : `Vous suivez ${p.handle}.`,
    });
  }
  if (r === "hide") { onHide(); hud({ icon: "check", text: "Publication masquée" }); }
  if (r === "unfollow") hud({ icon: "check", text: `Vous ne suivez plus ${p.handle}` });
  if (r === "report") hud({ icon: "check", text: "Merci de votre signalement" });
}

async function shareMenu(handle: string) {
  const r = await actionSheet({
    title: "Partager",
    actions: [
      { id: "camille", label: "Envoyer à camille.dlt" },
      { id: "jojo", label: "Envoyer à jojo_h4ck" },
      { id: "story", label: "Ajouter à votre story" },
      { id: "copy", label: "Copier le lien" },
    ],
  });
  if (r === "camille" || r === "jojo") hud({ icon: "send", text: "Envoyé" });
  if (r === "copy") hud({ icon: "copy", text: "Lien copié" });
  if (r === "story") void sysAlert({ title: "Impossible de publier", message: `Instagrim n’a pas pu ajouter la publication de ${handle} à votre story. Vérifiez votre connexion (une barre de réseau).` });
}

// ————————————————————————————————— publication

function Carousel({ slides, alt, onDouble, big }: { slides: PostSlide[]; alt: string; onDouble: () => void; big: number }) {
  const { media } = useGame();
  const [idx, setIdx] = useState(0);
  const last = useRef(0);
  const ref = useRef<HTMLDivElement>(null);
  const onScroll = () => {
    const el = ref.current;
    if (el) setIdx(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
  };
  const tap = () => {
    const now = Date.now();
    if (now - last.current < 320) {
      onDouble();
      last.current = 0;
    } else last.current = now;
  };
  return (
    <div className="ig-car">
      <div className="ig-car-track" ref={ref} onScroll={onScroll} onClick={tap}>
        {slides.map((s, i) => (
          <div className="ig-car-slide" key={i}>
            {s.media ? <SafeImg src={media(s.media)} alt={i === 0 ? alt : `${alt} (${i + 1})`} className="ig-car-img" /> : <TextSlide s={s} />}
          </div>
        ))}
      </div>
      {slides.length > 1 && <span className="ig-car-n" aria-hidden>{idx + 1}/{slides.length}</span>}
      {big > 0 && (
        <span className="ig-bigheart" key={big} aria-hidden>
          <SIco name="heart-f" size={96} />
        </span>
      )}
      {slides.length > 1 && (
        <div className="ig-dots" aria-label={`Diapositive ${idx + 1} sur ${slides.length}`}>
          {slides.map((_, i) => <i key={i} className={i === idx ? "on" : ""} />)}
        </div>
      )}
    </div>
  );
}

function Caption({ handle, text }: { handle: string; text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 90 || text.includes("\n");
  const shown = open || !long ? text : text.slice(0, 80).replace(/\s+\S*$/, "");
  if (!text) return null;
  return (
    <p className="ig-cap">
      <button className="ig-h" onClick={() => go(`#/instagrim/profile/${handle}`)}>{handle}</button> <Rich text={shown} />
      {long && !open && (
        <>
          … <button className="ig-more" onClick={() => setOpen(true)}>plus</button>
        </>
      )}
    </p>
  );
}

function Post({ p, hasStory, onComments }: { p: FeedPost; hasStory?: boolean; onComments: (p: FeedPost) => void }) {
  const { identity } = useGame();
  const nowMin = useNowMin();
  const [likes, toggleLike] = useToggles(`afw:ig:likes:${identity.code}:${identity.playerId}`);
  const [saved, toggleSave] = useToggles(`afw:ig:saved:${identity.code}:${identity.playerId}`);
  const [hidden, toggleHidden] = useToggles(`afw:ig:hidden:${identity.code}:${identity.playerId}`);
  const [big, setBig] = useState(0);
  const [pop, setPop] = useState(false);
  // Une publication déjà aimée par Max (« Aimé par le_maxou ») part avec le cœur rouge.
  const mineBefore = p.likedBy === ME;
  const liked = mineBefore ? !likes[p.id] : !!likes[p.id];
  const like = (on?: boolean) => {
    if (on === true && liked) return;
    toggleLike(p.id);
    setPop(true);
    setTimeout(() => setPop(false), 300);
  };
  const n = p.likes - (mineBefore ? 1 : 0) + (liked ? 1 : 0);
  if (hidden[p.id]) {
    return (
      <div className="ig-hidden">
        <b>Publication masquée</b>
        <span>Vous verrez moins de publications comme celle-ci.</span>
        <button className="ig-link" onClick={() => toggleHidden(p.id, false)}>Annuler</button>
      </div>
    );
  }
  return (
    <article className="ig-post" aria-label={`Publication de ${p.handle}`} id={`igp-${p.id}`}>
      {p.suggested && <p className="ig-sugg-tag">{p.suggested}</p>}
      <header className="ig-post-hd">
        <Av handle={p.handle} served={p.avatar} size={32} ring={hasStory} onClick={() => go(`#/instagrim/profile/${p.handle}`)} />
        <div className="ig-post-who">
          <button className="ig-h" onClick={() => go(`#/instagrim/profile/${p.handle}`)}>{p.handle}{VERIFIED.has(p.handle) && <Verified />}</button>
          {p.sponsored ? <span className="ig-loc">Sponsorisé</span> : p.location && !p.reel && <span className="ig-loc">{p.location}</span>}
        </div>
        {p.suggested && <button className="ig-btn sm pri" onClick={() => hud({ icon: "check", text: `Vous suivez ${p.handle}` })}>Suivre</button>}
        <button className="ig-ib" aria-label="Plus d’options" onClick={() => void postMenu(p, () => toggleHidden(p.id, true))}><SIco name="dots" /></button>
      </header>
      <Carousel slides={p.slides} alt={p.caption.slice(0, 80)} big={big} onDouble={() => { like(true); if (!reducedMotion()) setBig((b) => b + 1); }} />
      {p.sponsored && p.cta && (
        <button className="ig-cta" onClick={() => void sysAlert({ title: "Impossible d’ouvrir le lien", message: "La page met trop de temps à répondre. Vérifiez votre connexion (une barre de réseau)." })}>
          <span>{p.cta}</span><SIco name="chev-r" size={16} />
        </button>
      )}
      <div className="ig-acts">
        <button className={`ig-ib${liked ? " liked" : ""}${pop ? " pop" : ""}`} aria-pressed={liked} aria-label={liked ? "Je n’aime plus" : "J’aime"} onClick={() => like()}><SIco name={liked ? "heart-f" : "heart"} size={26} /></button>
        <button className="ig-ib" aria-label="Commenter" onClick={() => onComments(p)}><SIco name="comment" size={25} /></button>
        <button className="ig-ib" aria-label="Partager" onClick={() => void shareMenu(p.handle)}><SIco name="plane" size={25} /></button>
        <span className="grow" />
        <button className="ig-ib" aria-pressed={!!saved[p.id]} aria-label="Enregistrer" onClick={() => toggleSave(p.id)}><SIco name={saved[p.id] ? "bookmark-f" : "bookmark"} size={25} /></button>
      </div>
      <div className="ig-post-body">
        <p className="ig-likes">
          {liked && n > 1 ? <>Aimé par <b>vous</b> et <b>{fmtCount(n - 1)} autres personnes</b></>
            : p.likedBy && p.likedBy !== ME ? <>Aimé par <button className="ig-h" onClick={() => go(`#/instagrim/profile/${p.likedBy}`)}>{p.likedBy}</button> et <b>{fmtCount(Math.max(0, n - 1))} autres personnes</b></>
              : <b>{fmtCount(n)} J’aime</b>}
        </p>
        <Caption handle={p.handle} text={p.caption} />
        {p.commentsCount > 0 && <button className="ig-seecom" onClick={() => onComments(p)}>{p.commentsCount > 1 ? `Voir les ${fmtCount(p.commentsCount)} commentaires` : "Voir le commentaire"}</button>}
        {!p.sponsored && <p className="ig-time">{fmtIg(p.at, nowMin)}</p>}
      </div>
    </article>
  );
}

function CommentsSheet({ p, onClose }: { p: FeedPost; onClose: () => void }) {
  const { identity } = useGame();
  const nowMin = useNowMin();
  const [mine, setMine] = useLocal<Record<string, string[]>>(`afw:ig:cmt:${identity.code}:${identity.playerId}`, {});
  const [draft, setDraft] = useState("");
  const [liked, toggle] = useToggles(`afw:ig:clikes:${identity.code}:${identity.playerId}`);
  const list: PostComment[] = [...p.comments, ...(mine[p.id] ?? []).map((text) => ({ author: ME, text, at: "à l’instant" }))];
  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setMine((m) => ({ ...m, [p.id]: [...(m[p.id] ?? []), t.slice(0, 200)] }));
    setDraft("");
  };
  return (
    <Sheet
      title="Commentaires"
      onClose={onClose}
      footer={
        <div className="ig-cfoot">
          <div className="ig-emojis">
            {["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"].map((e) => <button key={e} onClick={() => setDraft((d) => d + e)} aria-label={`Ajouter ${e}`}>{e}</button>)}
          </div>
          <form className="ig-cin" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Av handle={ME} size={34} />
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Ajoutez un commentaire pour ${p.handle}…`} aria-label="Ajouter un commentaire" maxLength={200} />
            {draft.trim() && <button type="submit" className="ig-post-btn">Publier</button>}
          </form>
        </div>
      }
    >
      {list.length === 0 && <div className="ig-empty"><b>Aucun commentaire pour le moment</b><span>Lancez la conversation.</span></div>}
      {list.map((c, i) => {
        const k = `${p.id}:${i}`;
        return (
          <div key={k} className={`ig-cmt${c.reply ? " reply" : ""}`}>
            <Av handle={c.author} size={c.reply ? 28 : 36} onClick={() => { onClose(); go(`#/instagrim/profile/${c.author}`); }} />
            <div className="ig-cmt-b">
              <div className="ig-cmt-h"><b>{c.author}</b> <span>{c.at ? fmtAgo(c.at, nowMin) : ""}</span></div>
              <div className="ig-cmt-t"><Rich text={c.text} /></div>
              <button className="ig-cmt-r" onClick={() => setDraft(`@${c.author} `)}>Répondre</button>
            </div>
            <button className={`ig-cmt-l${liked[k] ? " on" : ""}`} aria-pressed={!!liked[k]} aria-label="Aimer le commentaire" onClick={() => toggle(k)}>
              <SIco name={liked[k] ? "heart-f" : "heart"} size={14} />
              {((c.likes ?? 0) + (liked[k] ? 1 : 0)) > 0 && <small>{(c.likes ?? 0) + (liked[k] ? 1 : 0)}</small>}
            </button>
          </div>
        );
      })}
    </Sheet>
  );
}

// ————————————————————————————————— accueil

function Home() {
  const { feed, ads, suggested } = useIgPosts();
  const { tray, mine } = useStoryTray();
  const notifs = useActivity();
  const [cmt, setCmt] = useState<FeedPost | null>(null);
  const storyOf = new Set(tray.map((t) => t.account));
  // Une publicité toutes les quatre publications, comme le vrai fil.
  const rows: { p: FeedPost; ad?: boolean }[] = [];
  feed.forEach((p, i) => {
    rows.push({ p });
    if (i % 4 === 3 && ads[Math.floor(i / 4)]) rows.push({ p: ads[Math.floor(i / 4)], ad: true });
  });
  const unread = notifs.filter((n) => n.fresh).length;
  return (
    <div className="screen ig-app">
      <StatusBar />
      <header className="ig-top home">
        <button className="ig-logo" onClick={() => close("#/")} aria-label="Instagrim — revenir à l’écran d’accueil">Instagrim <SIco name="chev-d" size={14} /></button>
        <div className="ig-top-e">
          <button className={`ig-ib${unread ? " dot" : ""}`} aria-label={unread ? "Notifications, nouvelles activités" : "Notifications"} onClick={() => go("#/instagrim/notifs")}><SIco name="heart" size={26} /></button>
          <button className="ig-ib has-n" data-n="3" aria-label="Messages, 3 non lus" onClick={() => go("#/instagrim/dm")}><SIco name="plane" size={25} /></button>
        </div>
      </header>
      <div className="scroll ig-scroll">
        <div className="ig-tray" role="list" aria-label="Stories">
          <div className="ig-tray-i" role="listitem">
            {mine ? (
              <Av handle={ME} size={64} ring seen={mine.seen} label="Votre story" onClick={() => go(`#/instagrim/story/${mine.first.id}`)} />
            ) : (
              <button className="ig-mystory" onClick={() => go("#/instagrim/create")} aria-label="Votre story : en créer une">
                <Av handle={ME} size={64} />
                <span className="plus">+</span>
              </button>
            )}
            <span>Votre story</span>
          </div>
          {tray.map((t) => (
            <div className="ig-tray-i" role="listitem" key={t.account}>
              <Av handle={t.account} size={64} ring seen={t.seen} close={t.close} label={`Story de ${t.account}${t.close ? " (Amis proches)" : ""}${t.seen ? ", vue" : ", nouvelle"}`} onClick={() => go(`#/instagrim/story/${t.first.id}`)} />
              <span className={t.seen ? "seen" : ""}>{t.account}</span>
            </div>
          ))}
        </div>
        {rows.map(({ p }, i) => (
          <div key={p.id}>
            <Post p={p} hasStory={storyOf.has(p.handle)} onComments={setCmt} />
            {i === 2 && <Suggestions />}
          </div>
        ))}
        <div className="ig-caught">
          <span className="ck" aria-hidden>✓</span>
          <b>Vous êtes à jour</b>
          <span>Vous avez vu toutes les nouvelles publications des 7 derniers jours.</span>
          <button className="ig-link" onClick={() => document.getElementById("ig-suggested")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" })}>Voir les anciennes publications</button>
        </div>
        {suggested.length > 0 && (
          <section id="ig-suggested" aria-label="Publications suggérées">
            <h3 className="ig-sugg-title">Publications suggérées</h3>
            {suggested.map((p) => <Post key={p.id} p={p} onComments={setCmt} />)}
          </section>
        )}
      </div>
      <TabBar active="home" />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

function Suggestions() {
  const { identity } = useGame();
  const [follow, toggle] = useToggles(`afw:ig:follow:${identity.code}:${identity.playerId}`);
  return (
    <section className="ig-sugg" aria-label="Suggestions pour vous">
      <div className="ig-sugg-h"><b>Suggestions pour vous</b><button className="ig-link" onClick={() => back("#/instagrim/explore")}>Tout voir</button></div>
      <div className="ig-sugg-row">
        {SUGGESTED.map((s) => (
          <div key={s.handle} className="ig-sugg-c">
            <Av handle={s.handle} size={76} onClick={() => go(`#/instagrim/profile/${s.handle}`)} />
            <b>{s.handle}</b>
            <span>{s.sub}</span>
            <button className={`ig-btn${follow[s.handle] ? " sec" : " pri"}`} onClick={() => toggle(s.handle)}>{follow[s.handle] ? "Suivi(e)" : "Suivre"}</button>
          </div>
        ))}
      </div>
    </section>
  );
}

// ————————————————————————————————— stories

interface Seg {
  key: string;
  storyId?: string;
  media?: string;
  slide?: PostSlide;
  caption?: string;
  sticker?: string;
  at: string;
  close?: boolean;
}
interface Reel {
  account: string;
  segs: Seg[];
}

const SEG_MS = 5500;

function StoryViewer({ reels, start, onClose }: { reels: Reel[]; start: { r: number; s: number }; onClose: () => void }) {
  const { media, markSeen, act, identity } = useGame();
  const nowMin = useNowMin();
  const [pos, setPos] = useState(start);
  const [prog, setProg] = useState(0);
  const [paused, setPaused] = useState(false);
  const [typing, setTyping] = useState(false);
  const [dy, setDy] = useState(0);
  const [reply, setReply] = useState("");
  const [liked, toggleLike] = useToggles(`afw:ig:slikes:${identity.code}:${identity.playerId}`);
  const viewed = useRef(new Set<string>());
  const g = useRef<{ x: number; y: number; t: number; hold: ReturnType<typeof setTimeout> | null } | null>(null);
  const reel = reels[pos.r];
  const seg = reel?.segs[pos.s];

  const next = useCallback(() => {
    setPos((p) => {
      const r = reels[p.r];
      if (p.s < r.segs.length - 1) return { r: p.r, s: p.s + 1 };
      if (p.r < reels.length - 1) return { r: p.r + 1, s: 0 };
      setTimeout(onClose, 0);
      return p;
    });
  }, [reels, onClose]);
  const prev = useCallback(() => {
    setPos((p) => (p.s > 0 ? { r: p.r, s: p.s - 1 } : p.r > 0 ? { r: p.r - 1, s: 0 } : p));
  }, []);

  // vu + consultation (pièce du dossier)
  useEffect(() => {
    if (!seg?.storyId) return;
    markSeen(`story:${seg.storyId}`);
    if (!viewed.current.has(seg.storyId)) {
      viewed.current.add(seg.storyId);
      void act({ type: "view", ref: seg.storyId });
    }
  }, [seg?.storyId, markSeen, act]);

  // progression
  const hold = paused || typing || dy > 0;
  useEffect(() => {
    setProg(0);
  }, [pos.r, pos.s]);
  useEffect(() => {
    if (hold || !seg) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const d = now - last;
      last = now;
      setProg((v) => {
        const nv = v + d / SEG_MS;
        if (nv >= 1) {
          setTimeout(next, 0);
          return 1;
        }
        return nv;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hold, seg, next, pos.r, pos.s]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "Escape") onClose();
      if (e.key === " ") setPaused((p) => !p);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [next, prev, onClose]);

  if (!reel || !seg) return null;

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const hold = setTimeout(() => setPaused(true), 180);
    g.current = { x: e.clientX, y: e.clientY, t: Date.now(), hold };
  };
  const move = (e: React.PointerEvent) => {
    if (!g.current) return;
    const d = e.clientY - g.current.y;
    if (d > 8) {
      if (g.current.hold) clearTimeout(g.current.hold);
      setDy(d);
    }
  };
  const up = (e: React.PointerEvent) => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    if (s.hold) clearTimeout(s.hold);
    const wasHeld = Date.now() - s.t > 220;
    setPaused(false);
    if (dy > 110) {
      onClose();
      return;
    }
    setDy(0);
    if (wasHeld || Math.abs(e.clientY - s.y) > 12) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };

  const own = reel.account === ME;
  const menu = async () => {
    setPaused(true);
    const r = await actionSheet({
      actions: own
        ? [{ id: "views", label: "Voir qui a vu votre story" }, { id: "hl", label: "Ajouter à la une" }, { id: "del", label: "Supprimer", style: "destructive" }]
        : [{ id: "mute", label: `Masquer la story de ${reel.account}` }, { id: "copy", label: "Copier le lien" }, { id: "report", label: "Signaler", style: "destructive" }],
    });
    setPaused(false);
    if (r === "copy") hud({ icon: "copy", text: "Lien copié" });
    if (r === "mute" || r === "report") hud({ icon: "check", text: r === "mute" ? "Story masquée" : "Merci de votre signalement" });
    if (r === "views") void sysAlert({ title: "Vue par 38 personnes", message: "camille.dlt, jojo_h4ck, kelly.compta, steven.stagiaire et 34 autres. Votre mère n’a pas Instagrim. Elle l’a appris quand même." });
    if (r === "hl") hud({ icon: "check", text: "Ajoutée à la une" });
    if (r === "del") void sysAlert({ title: "Suppression impossible", message: "La story n’a pas pu être supprimée. Vérifiez votre connexion (une barre de réseau)." });
  };

  const likeKey = seg.key;
  const scale = dy ? Math.max(0.82, 1 - dy / 1600) : 1;
  return (
    <div className="ig-story" role="dialog" aria-label={`Story de ${reel.account}`} style={{ background: dy ? `rgba(0,0,0,${Math.max(0.2, 1 - dy / 500)})` : undefined }}>
      <div className="ig-story-card" key={reel.account} style={{ transform: dy ? `translateY(${dy}px) scale(${scale})` : undefined, borderRadius: dy ? 18 : undefined }}>
        <div className="ig-story-media" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { g.current = null; setDy(0); setPaused(false); }}>
          {seg.media ? <SafeImg src={media(seg.media)} alt={seg.caption ?? "Story"} className="ig-story-img" /> : seg.slide ? <TextSlide s={seg.slide} className="ig-story-slide" /> : null}
          {seg.sticker && <span className="ig-stk loc">{T(seg.sticker)}</span>}
          {seg.caption && <div className="ig-scap">{T(seg.caption)}</div>}
          {paused && <span className="sr">En pause</span>}
        </div>
        <div className="ig-story-top">
          <div className="ig-bars">
            {reel.segs.map((_, k) => <i key={k}><b style={{ width: `${(k < pos.s ? 1 : k === pos.s ? prog : 0) * 100}%` }} /></i>)}
          </div>
          <div className="ig-story-hd">
            <Av handle={reel.account} size={32} onClick={() => { onClose(); setTimeout(() => go(`#/instagrim/profile/${reel.account}`), 30); }} />
            <b>{own ? "Votre story" : reel.account}</b>
            {/* Âge de la story, comme Instagram (« 7 h ») : l’heure exacte ne s’affiche que si
                l’auteur a posé un autocollant d’heure dans l’image (pas de « 00:30 » en double). */}
            <span className="t">{seg.at === "À la une" ? "" : fmtAgo(seg.at, nowMin)}</span>
            {seg.close && <span className="ig-cf">Amis proches</span>}
            <span className="grow" />
            <button className="ig-ib" aria-label={paused ? "Lire" : "Mettre en pause"} onClick={() => setPaused((p) => !p)}>
              {paused ? <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" /></svg>}
            </button>
            <button className="ig-ib" aria-label="Plus d’options" onClick={() => void menu()}><SIco name="dots" /></button>
            <button className="ig-ib" aria-label="Fermer la story" onClick={onClose}><SIco name="x" size={28} /></button>
          </div>
        </div>
        {own ? (
          <div className="ig-story-foot own">
            <button className="ig-views" onClick={() => void menu()}><span className="ig-views-av"><Av handle="camille.dlt" size={22} /><Av handle="jojo_h4ck" size={22} /><Av handle="kelly.compta" size={22} /></span>Vue par 38 personnes</button>
          </div>
        ) : (
          <form className="ig-story-foot" onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; setReply(""); (document.activeElement as HTMLElement)?.blur(); hud({ icon: "send", text: "Envoyé" }); }}>
            <input value={reply} onChange={(e) => setReply(e.target.value)} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} placeholder="Envoyer un message…" aria-label={`Répondre à ${reel.account}`} maxLength={160} />
            <button type="button" className={`ig-ib${liked[likeKey] ? " liked pop" : ""}`} aria-pressed={!!liked[likeKey]} aria-label="J’aime la story" onClick={() => toggleLike(likeKey)}><SIco name={liked[likeKey] ? "heart-f" : "heart"} size={27} /></button>
            <button type="submit" className="ig-ib" aria-label="Envoyer"><SIco name="plane" size={26} /></button>
          </form>
        )}
      </div>
    </div>
  );
}

const segsOf = (items: StoryItem[]): Seg[] =>
  items.flatMap((s) => s.frames.map((f, i) => ({ key: `${s.id}:${i}`, storyId: s.id, media: f.media || undefined, slide: f.slide, caption: f.slide ? undefined : f.caption, sticker: f.sticker, at: s.at, close: s.closeFriends })));

function FeedStoryViewer({ startId }: { startId: string }) {
  const { tray, mine } = useStoryTray();
  // Ordre figé à l’ouverture : la barre ne doit pas se réordonner pendant qu’on regarde.
  const reels = useRef<Reel[] | null>(null);
  if (!reels.current && (tray.length || mine)) {
    const own = mine && mine.items.some((s) => s.id === startId);
    const list = own && mine ? [mine] : tray;
    reels.current = list.map((t) => ({ account: t.account, segs: segsOf(t.items) }));
  }
  const onClose = useCallback(() => close("#/instagrim"), []);
  const list = reels.current ?? [];
  const r = list.findIndex((x) => x.segs.some((s) => s.storyId === startId));
  if (r < 0) {
    return (
      <div className="screen ig-app">
        <StatusBar />
        <TopBar onBack={onClose} title="Story" />
        <div className="ig-empty"><b>Cette story n’est plus disponible</b><span>Elle a peut-être expiré.</span></div>
      </div>
    );
  }
  const s = list[r].segs.findIndex((x) => x.storyId === startId);
  return <StoryViewer reels={list} start={{ r, s }} onClose={onClose} />;
}

// ————————————————————————————————— explorer et recherche

function Explore() {
  const { act, media, identity } = useGame();
  const { all } = useIgPosts();
  const [focus, setFocus] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useLocal<string[]>(`afw:ig:recent:${identity.code}:${identity.playerId}`, []);
  const [open, setOpen] = useState<FeedPost | null>(null);
  const [cmt, setCmt] = useState<FeedPost | null>(null);
  useEffect(() => {
    if (q.trim().replace(/^@/, "").length < 2) {
      setRes(null);
      return;
    }
    setBusy(true);
    const t = setTimeout(async () => {
      const r = await act({ type: "search", app: "instagrim", q: q.trim().replace(/^@/, "") });
      setBusy(false);
      setRes(r.ok ? (r.data as SearchResult[]) : []);
    }, 260);
    return () => clearTimeout(t);
  }, [q, act]);
  const pick = (h: string) => {
    setRecent((r) => [h, ...r.filter((x) => x !== h)].slice(0, 8));
    go(`#/instagrim/profile/${h}`);
  };
  if (open) {
    return (
      <div className="screen ig-app">
        <StatusBar />
        <TopBar onBack={() => setOpen(null)} title={<b>Explorer</b>} />
        <div className="scroll ig-scroll"><Post p={open} onComments={setCmt} /></div>
        <TabBar active="explore" />
        {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
      </div>
    );
  }
  // Explorer : des comptes que Max ne connaît pas et les publications populaires, pas son propre passé.
  const pool = all.filter((p) => p.handle !== ME && p.handle !== "camille.dlt");
  const tiles = [...pool, ...pool.filter((p) => p.slides.length > 1).map((p) => ({ ...p, slides: p.slides.slice(1), id: `${p.id}~2` }))];
  return (
    <div className="screen ig-app">
      <StatusBar />
      <div className="ig-searchbar">
        <label className={`ig-search${focus ? " on" : ""}`}>
          <SIco name="search" size={17} />
          <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} placeholder="Rechercher" aria-label="Rechercher un compte" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
          {q && <button type="button" className="ig-clear" aria-label="Effacer" onClick={() => setQ("")}>×</button>}
        </label>
        {focus && <button className="ig-cancel" onClick={() => { setFocus(false); setQ(""); (document.activeElement as HTMLElement)?.blur(); }}>Annuler</button>}
      </div>
      <div className="scroll ig-scroll">
        {focus ? (
          <div className="ig-results">
            {!res && !busy && (
              <>
                <div className="ig-sec-h"><b>Récent</b>{recent.length > 0 && <button className="ig-link" onClick={() => setRecent([])}>Tout effacer</button>}</div>
                {recent.length === 0 && <p className="ig-hint">Aucune recherche récente.</p>}
                {recent.map((h) => (
                  <div key={h} className="ig-row">
                    <button className="ig-row-main" onClick={() => pick(h)}><Av handle={h} size={44} /><span><b>{h}</b></span></button>
                    <button className="ig-ib" aria-label={`Retirer ${h} des recherches récentes`} onClick={() => setRecent((r) => r.filter((x) => x !== h))}><SIco name="x" size={16} /></button>
                  </div>
                ))}
              </>
            )}
            {busy && <p className="ig-hint">Recherche…</p>}
            {res && !busy && res.length === 0 && <p className="ig-hint">Aucun résultat pour « {q} ».</p>}
            {res && !busy && res.map((r) => (
              <button key={r.id} className="ig-row ig-row-main" onClick={() => pick(r.id)}>
                <Av handle={r.title} served={r.extra?.avatar} size={44} />
                <span><b>{r.title}</b>{r.extra?.verified && <Verified />}<small>{r.subtitle || " "}</small></span>
              </button>
            ))}
          </div>
        ) : (
          <div className="ig-grid explore">
            {tiles.map((p, i) => {
              const s = p.slides[0];
              const tall = i % 10 === 2 || i % 10 === 5;
              return (
                <button key={p.id} className={`ig-tile${tall ? " tall" : ""}`} onClick={() => setOpen(all.find((x) => p.id.startsWith(x.id)) ?? p)} aria-label={`Publication de ${p.handle}`}>
                  {s?.media ? <SafeImg src={media(s.media)} alt="" /> : s ? <TextSlide s={s} className="mini" /> : null}
                  {p.reel && <span className="ig-tile-ico"><SIco name="reels" size={18} /></span>}
                  {!p.reel && p.slides.length > 1 && <span className="ig-tile-ico">❐</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <TabBar active="explore" />
    </div>
  );
}

// ————————————————————————————————— reels

function Reels() {
  const { reels } = useIgPosts();
  const { media, identity } = useGame();
  const [likes, toggleLike] = useToggles(`afw:ig:likes:${identity.code}:${identity.playerId}`);
  const [follow, toggleFollow] = useToggles(`afw:ig:follow:${identity.code}:${identity.playerId}`);
  const [muted, setMuted] = useState(true);
  const [cmt, setCmt] = useState<FeedPost | null>(null);
  const [big, setBig] = useState<Record<string, number>>({});
  const last = useRef(0);
  return (
    <div className="screen ig-app ig-reels-screen">
      <StatusBar light />
      <header className="ig-reels-top"><b>Reels <SIco name="chev-d" size={14} /></b><button className="ig-ib" aria-label="Caméra" onClick={() => go("#/instagrim/create")}><SIco name="camera" size={26} /></button></header>
      <div className="ig-reels">
        {reels.length === 0 && <div className="ig-empty"><b>Aucun reel</b></div>}
        {reels.map((r) => {
          const s = r.slides[0];
          const liked = !!likes[r.id];
          return (
            <section key={r.id} className="ig-reel" aria-label={`Reel de ${r.handle}`}>
              <div
                className="ig-reel-bg"
                onClick={() => {
                  const now = Date.now();
                  if (now - last.current < 320) {
                    toggleLike(r.id, true);
                    setBig((b) => ({ ...b, [r.id]: (b[r.id] ?? 0) + 1 }));
                  } else setMuted((m) => !m);
                  last.current = now;
                }}
              >
                {s?.media ? <SafeImg src={media(s.media)} alt={r.caption} className="kb" /> : s ? <TextSlide s={s} className="ig-story-slide kb" /> : null}
                {big[r.id] ? <span className="ig-bigheart" key={big[r.id]} aria-hidden><SIco name="heart-f" size={110} /></span> : null}
                <span className="ig-mute" aria-live="polite">{muted ? "🔇" : "🔊"}</span>
              </div>
              <div className="ig-reel-side">
                <button className={`ig-ib${liked ? " liked" : ""}`} aria-pressed={liked} aria-label="J’aime" onClick={() => toggleLike(r.id)}><SIco name={liked ? "heart-f" : "heart"} size={30} /><small>{fmtCount(r.likes + (liked ? 1 : 0))}</small></button>
                <button className="ig-ib" aria-label="Commentaires" onClick={() => setCmt(r)}><SIco name="comment" size={29} /><small>{r.commentsCount}</small></button>
                <button className="ig-ib" aria-label="Partager" onClick={() => void shareMenu(r.handle)}><SIco name="plane" size={28} /></button>
                <button className="ig-ib" aria-label="Plus d’options" onClick={() => void postMenu(r, () => hud({ icon: "check", text: "Pas intéressé" }))}><SIco name="dots" size={26} /></button>
                <span className="ig-disc" aria-hidden><Av handle={r.handle} served={r.avatar} size={24} /></span>
              </div>
              <div className="ig-reel-info">
                <div className="who">
                  <Av handle={r.handle} served={r.avatar} size={32} onClick={() => go(`#/instagrim/profile/${r.handle}`)} />
                  <button className="ig-h" onClick={() => go(`#/instagrim/profile/${r.handle}`)}>{r.handle}</button>
                  <button className="ig-btn out" onClick={() => toggleFollow(r.handle)}>{follow[r.handle] ? "Suivi(e)" : "Suivre"}</button>
                </div>
                <p className="cap"><Rich text={r.caption} /></p>
                <p className="aud">♫ {r.location ?? `Son original · ${r.handle}`}</p>
              </div>
            </section>
          );
        })}
      </div>
      <TabBar active="reels" />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

// ————————————————————————————————— profils

function useProfile(handle: string) {
  const { act } = useGame();
  const [p, setP] = useState<InstaProfile | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let live = true;
    setP(null);
    setMissing(false);
    void act({ type: "profile", handle }).then((r) => {
      if (!live) return;
      if (r.ok) setP(r.data as InstaProfile);
      else setMissing(true);
    });
    return () => {
      live = false;
    };
  }, [handle, act]);
  return { p, missing };
}

function ProfileScreen({ handle, own }: { handle: string; own?: boolean }) {
  const { media, identity } = useGame();
  const { all } = useIgPosts();
  const { tray, mine } = useStoryTray();
  const { p, missing } = useProfile(handle);
  const [tab, setTab] = useState<"grid" | "reels" | "tagged">("grid");
  const [follow, toggleFollow] = useToggles(`afw:ig:follow:${identity.code}:${identity.playerId}`);
  const [feedAt, setFeedAt] = useState<string | null>(null);
  const [cmt, setCmt] = useState<FeedPost | null>(null);
  const [story, setStory] = useState<{ reels: Reel[]; r: number } | null>(null);
  useEffect(() => {
    setTab("grid");
    setFeedAt(null);
  }, [handle]);

  const posts = useMemo(() => {
    if (!p) return [];
    const fromFeed = all.filter((x) => x.handle === p.handle && !x.reel);
    const served = p.posts.map((x, i) => fromProfile(p, x, i)).filter((x) => !fromFeed.some((f) => f.slides[0]?.media === x.slides[0]?.media && f.caption.startsWith(x.caption.slice(0, 12))));
    return [...fromFeed, ...served].sort((a, b) => whenKey(b.at) - whenKey(a.at));
  }, [p, all]);
  const reels = all.filter((x) => x.handle === handle && x.reel);
  const tagged = all.filter((x) => x.tagged?.includes(handle));
  const trayEntry = handle === ME ? mine : tray.find((t) => t.account === handle);
  const hasStories = !!p && (p.stories.length > 0 || !!trayEntry);
  const goBack = () => close("#/instagrim");
  const locked = !!p?.private && !own;

  const openStories = () => {
    if (!p) return;
    if (trayEntry) {
      go(`#/instagrim/story/${trayEntry.items[0].id}`);
      return;
    }
    setStory({ reels: [{ account: p.handle, segs: p.stories.map((s, i) => ({ key: `ps:${p.handle}:${i}`, media: s.media, caption: s.caption, at: s.at })) }], r: 0 });
  };
  const openHighlight = (i: number) => {
    const hl = HIGHLIGHTS[handle] ?? [];
    setStory({ reels: hl.map((s, k) => ({ account: handle, segs: [{ key: `hl:${handle}:${k}`, slide: s, caption: undefined, at: "À la une" }] })), r: i });
  };

  if (story) return <StoryViewer reels={story.reels} start={{ r: story.r, s: 0 }} onClose={() => setStory(null)} />;

  if (feedAt && p) {
    const list = tab === "reels" ? reels : tab === "tagged" ? tagged : posts;
    return <ProfileFeed handle={handle} list={list} at={feedAt} onBack={() => setFeedAt(null)} onComments={setCmt} cmt={cmt} closeCmt={() => setCmt(null)} />;
  }

  const ownMenu = async () => {
    const r = await actionSheet({ actions: [{ id: "settings", label: "Paramètres et confidentialité" }, { id: "archive", label: "Archive" }, { id: "activity", label: "Votre activité" }, { id: "saved", label: "Enregistrements" }] });
    if (r) void sysAlert({ title: "Chargement impossible", message: "Cette section n’a pas pu être chargée. Vérifiez votre connexion (une barre de réseau)." });
  };
  const otherMenu = async () => {
    const r = await actionSheet({ title: handle, actions: [{ id: "copy", label: "Copier l’URL du profil" }, { id: "restrict", label: "Restreindre" }, { id: "block", label: "Bloquer", style: "destructive" }, { id: "report", label: "Signaler", style: "destructive" }] });
    if (r === "copy") hud({ icon: "copy", text: "Lien copié" });
    if (r === "restrict") hud({ icon: "check", text: `${handle} est restreint(e)` });
    if (r === "block") {
      const ok = await sysAlert({ title: `Bloquer ${handle} ?`, message: "Cette personne ne pourra plus trouver votre profil, vos publications ni votre story.", actions: [{ id: "cancel", label: "Annuler", style: "cancel" }, { id: "block", label: "Bloquer", style: "destructive" }] });
      if (ok === "block") hud({ icon: "check", text: "Bloqué(e)" });
    }
    if (r === "report") hud({ icon: "check", text: "Merci de votre signalement" });
  };

  const head = own ? (
    <header className="ig-top">
      <div className="ig-top-t own"><SIco name="lock" size={15} /> <b>{handle}</b> <SIco name="chev-d" size={13} /></div>
      <div className="ig-top-e">
        <button className="ig-ib" aria-label="Créer" onClick={() => go("#/instagrim/create")}><SIco name="plus-sq" size={26} /></button>
        <button className="ig-ib" aria-label="Menu" onClick={() => void ownMenu()}><SIco name="menu" size={26} /></button>
      </div>
    </header>
  ) : (
    <TopBar
      onBack={goBack}
      title={<b className="ig-top-h">{handle}{p?.verified && <Verified />}</b>}
      end={<>
        {!missing && <button className="ig-ib" aria-label="Activer les notifications" onClick={() => hud({ icon: "bell", text: "Notifications activées", sub: handle })}><SIco name="bell" size={24} /></button>}
        <button className="ig-ib" aria-label="Plus d’options" onClick={() => void otherMenu()}><SIco name="dots" size={24} /></button>
      </>}
    />
  );

  if (!p) {
    return (
      <div className="screen ig-app">
        <StatusBar />
        {head}
        <div className="scroll ig-scroll">
          {!missing ? (
            <div className="ig-skel" aria-label="Chargement du profil"><i className="c" /><i /><i /><i className="w" /></div>
          ) : (
            <div className="ig-empty gone">
              <b>Désolé, cette page n’est pas disponible.</b>
              <span>Le lien que vous avez suivi est peut-être rompu, ou la page a été supprimée.</span>
              <button className="ig-link" onClick={goBack}>Retourner sur Instagrim.</button>
            </div>
          )}
        </div>
        <TabBar active={own ? "me" : "none"} />
      </div>
    );
  }

  const hl = HIGHLIGHTS[handle] ?? [];
  const followed = own ? false : !!follow[handle] !== (p.handle !== ME && ME_FOLLOWS.has(p.handle));
  return (
    <div className="screen ig-app">
      <StatusBar />
      {head}
      <div className="scroll ig-scroll">
        <div className="ig-prof">
          <Av handle={p.handle} served={p.avatar} size={86} ring={hasStories && !locked} onClick={hasStories && !locked ? openStories : undefined} label={hasStories ? `Voir la story de ${p.handle}` : undefined} />
          <div className="ig-counts">
            <button onClick={() => setTab("grid")}><b>{fmtCount(locked ? 0 : posts.length)}</b><span>{posts.length > 1 ? "publications" : "publication"}</span></button>
            <button onClick={() => !locked && go(`#/instagrim/followers/${p.handle}`)}><b>{fmtCount(p.followers + (followed && !ME_FOLLOWS.has(p.handle) ? 1 : 0))}</b><span>{p.followers > 1 ? "abonnés" : "abonné"}</span></button>
            <button onClick={() => !locked && go(`#/instagrim/following/${p.handle}`)}><b>{fmtCount(p.followingCount)}</b><span>{p.followingCount > 1 ? "abonnements" : "abonnement"}</span></button>
          </div>
        </div>
        <div className="ig-bio">
          {p.name && <b>{p.name}</b>}
          {p.verified && <span className="cat">Entreprise</span>}
          <p><Rich text={p.bio} /></p>
          {!own && FOLLOWED_BY[p.handle] && <small className="ig-mutual">Suivi(e) par {FOLLOWED_BY[p.handle]}</small>}
        </div>
        <div className="ig-prof-btns">
          {own ? (
            <>
              <button className="ig-btn sec" onClick={() => void sysAlert({ title: "Modifier le profil", message: "Bio actuelle : « Chargé de synergie transverse junior. Ou plus. » Elle n’est peut-être plus tout à fait à jour." })}>Modifier le profil</button>
              <button className="ig-btn sec" onClick={() => hud({ icon: "copy", text: "Lien du profil copié" })}>Partager le profil</button>
            </>
          ) : (
            <>
              <button className={`ig-btn ${followed ? "sec" : "pri"}`} onClick={() => toggleFollow(handle)}>{followed ? <>Suivi(e) <SIco name="chev-d" size={12} /></> : locked ? "Suivre" : "Suivre"}</button>
              <button className="ig-btn sec" onClick={() => (locked || !ME_FOLLOWS.has(handle) ? void sysAlert({ title: "Message non envoyé", message: `${handle} n’accepte que les messages des comptes qu’il ou elle suit. Votre demande restera en attente.` }) : go("#/instagrim/dm"))}>Message</button>
              <button className="ig-btn sec sq" aria-label="Comptes suggérés" onClick={() => hud({ icon: "info", text: "Aucune suggestion pour le moment" })}><SIco name="people" size={17} /></button>
            </>
          )}
        </div>
        {locked ? (
          <div className="ig-private">
            <span className="ring"><SIco name="lock" size={34} /></span>
            <b>Ce compte est privé</b>
            <span>Suivez ce compte pour voir ses photos et vidéos.</span>
          </div>
        ) : (
          <>
            {(hl.length > 0 || own) && (
              <div className="ig-hls" role="list" aria-label="Stories à la une">
                {hl.map((s, i) => (
                  <div key={i} className="ig-hl" role="listitem">
                    <button onClick={() => openHighlight(i)} aria-label={`À la une : ${s.text}`}><span style={{ background: s.bg }}>{s.emoji}</span></button>
                    <small>{s.text}</small>
                  </div>
                ))}
                {own && <div className="ig-hl" role="listitem"><button aria-label="Nouvelle story à la une" onClick={() => go("#/instagrim/create")}><span className="new">+</span></button><small>Nouveau</small></div>}
              </div>
            )}
            <div className="ig-ptabs" role="tablist">
              <button role="tab" aria-selected={tab === "grid"} aria-label="Publications" onClick={() => setTab("grid")}><SIco name="grid" size={24} /></button>
              <button role="tab" aria-selected={tab === "reels"} aria-label="Reels" onClick={() => setTab("reels")}><SIco name="reels" size={24} /></button>
              <button role="tab" aria-selected={tab === "tagged"} aria-label="Identifié(e)" onClick={() => setTab("tagged")}><SIco name="tag" size={24} /></button>
            </div>
            {(() => {
              const list = tab === "grid" ? posts : tab === "reels" ? reels : tagged;
              if (!list.length) {
                return (
                  <div className="ig-empty">
                    <span className="ring">{tab === "tagged" ? <SIco name="tag" size={30} /> : tab === "reels" ? <SIco name="reels" size={30} /> : <SIco name="camera" size={30} />}</span>
                    <b>{tab === "tagged" ? (own ? "Photos et vidéos de vous" : "Aucune photo") : tab === "reels" ? "Aucun reel" : "Aucune publication"}</b>
                    <span>{tab === "tagged" ? "Quand quelqu’un vous identifie, ça apparaît ici." : "Les publications apparaîtront ici."}</span>
                  </div>
                );
              }
              return (
                <div className={`ig-grid${tab === "reels" ? " reels" : ""}`}>
                  {list.map((x) => {
                    const s = x.slides[0];
                    return (
                      <button key={x.id} className="ig-tile" onClick={() => setFeedAt(x.id)} aria-label={x.caption.slice(0, 80)}>
                        {s?.media ? <SafeImg src={media(s.media)} alt="" label="🖼️" /> : s ? <TextSlide s={s} className="mini" /> : null}
                        {x.slides.length > 1 && <span className="ig-tile-ico">❐</span>}
                        {tab === "reels" && <span className="ig-tile-v">▷ {fmtCount(x.likes * 9)}</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </>
        )}
      </div>
      <TabBar active={own ? "me" : "none"} />
      {cmt && <CommentsSheet p={cmt} onClose={() => setCmt(null)} />}
    </div>
  );
}

/** Comptes que Max suit déjà (bouton « Suivi(e) » d’office) et abonnés communs affichés sous la bio. */
const ME_FOLLOWS = new Set(["camille.dlt", "jojo_h4ck", "biscotte.lechat", "kelly.compta", "steven.stagiaire", "valmont.memes", "chats.qui.jugent", "burgertitan.valmont", "lavoixdevalmont", "synergex_officiel"]);
const FOLLOWED_BY: Record<string, string> = {
  "kelly.compta": "steven.stagiaire et jojo_h4ck",
  "steven.stagiaire": "kelly.compta",
  "camille.dlt": "biscotte.lechat",
  "biscotte.lechat": "camille.dlt et 12 autres personnes",
  "valmont.memes": "kelly.compta, jojo_h4ck et 31 autres personnes",
  "chats.qui.jugent": "camille.dlt, biscotte.lechat et 48 autres personnes",
  "comptables.en.detresse": "kelly.compta",
  "burgertitan.valmont": "jojo_h4ck et 22 autres personnes",
  lavoixdevalmont: "kelly.compta et 87 autres personnes",
  "mamie.josette": "Personne que vous connaissez",
};

function ProfileFeed({ handle, list, at, onBack, onComments, cmt, closeCmt }: { handle: string; list: FeedPost[]; at: string; onBack: () => void; onComments: (p: FeedPost) => void; cmt: FeedPost | null; closeCmt: () => void }) {
  useEffect(() => {
    document.getElementById(`igp-${at}`)?.scrollIntoView({ block: "start" });
  }, [at]);
  return (
    <div className="screen ig-app">
      <StatusBar />
      <TopBar onBack={onBack} center title={<span className="ig-top-2"><small>{handle}</small><b>Publications</b></span>} />
      <div className="scroll ig-scroll">{list.map((p) => <Post key={p.id} p={p} onComments={onComments} />)}</div>
      <TabBar active="none" />
      {cmt && <CommentsSheet p={cmt} onClose={closeCmt} />}
    </div>
  );
}

function FollowList({ handle, initial }: { handle: string; initial: "followers" | "following" }) {
  const { identity } = useGame();
  const { p, missing } = useProfile(handle);
  const [tab, setTab] = useState(initial);
  const [q, setQ] = useState("");
  const [follow, toggleFollow] = useToggles(`afw:ig:follow:${identity.code}:${identity.playerId}`);
  const list = (p?.following ?? []).filter((h) => h.toLowerCase().includes(q.trim().toLowerCase().replace(/^@/, "")));
  return (
    <div className="screen ig-app">
      <StatusBar />
      <TopBar onBack={() => close(`#/instagrim/profile/${handle}`)} center title={<b className="ig-top-h">{handle}</b>} />
      <div className="ig-ftabs" role="tablist">
        <button role="tab" aria-selected={tab === "followers"} onClick={() => setTab("followers")}>{p ? fmtCount(p.followers) : "—"} abonnés</button>
        <button role="tab" aria-selected={tab === "following"} onClick={() => setTab("following")}>{p ? fmtCount(p.followingCount) : "—"} abonnements</button>
      </div>
      <div className="scroll ig-scroll">
        <div className="ig-searchbar in">
          <label className="ig-search"><SIco name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher dans la liste" autoCapitalize="none" autoCorrect="off" /></label>
        </div>
        {!p && !missing && <p className="ig-hint">Chargement…</p>}
        {missing && <p className="ig-hint">Cette page n’est pas disponible.</p>}
        {p && tab === "followers" && (
          <div className="ig-empty">
            <span className="ring"><SIco name="people" size={30} /></span>
            <b>{fmtCount(p.followers)} abonnés</b>
            <span>Seul·e {p.handle} peut voir la liste complète de ses abonnés.</span>
          </div>
        )}
        {p && tab === "following" && (
          <>
            {p.following.length > 0 && <div className="ig-sec-h"><span>Trier par <b>Par défaut</b></span><span>⇅</span></div>}
            {p.following.length === 0 && <div className="ig-empty"><b>Aucun abonnement</b><span>Ce compte ne suit personne.</span></div>}
            {p.following.length > 0 && list.length === 0 && <p className="ig-hint">Aucun résultat.</p>}
            {list.map((h) => (
              <div key={h} className="ig-row">
                <button className="ig-row-main" onClick={() => go(`#/instagrim/profile/${h}`)}>
                  <Av handle={h} size={50} />
                  <span><b>{h}</b>{VERIFIED.has(h) && <Verified />}</span>
                </button>
                {h !== ME && <button className={`ig-btn sm ${follow[h] !== ME_FOLLOWS.has(h) ? "sec" : "pri"}`} onClick={() => toggleFollow(h)}>{follow[h] !== ME_FOLLOWS.has(h) ? "Suivi(e)" : "Suivre"}</button>}
              </div>
            ))}
            {p.followingCount > p.following.length && p.following.length > 0 && (
              <p className="ig-hint">Et {fmtCount(p.followingCount - p.following.length)} autres comptes.</p>
            )}
          </>
        )}
      </div>
      <TabBar active="none" />
    </div>
  );
}

// ————————————————————————————————— activité, messages, créer

interface Act { sec: string; who: string; text: string; at: string; thumb?: string; follow?: boolean; link?: string; fresh?: boolean; t?: number }

/** Anciennes notifications (figées) + celles de la partie (stories et publications livrées après l’ouverture). */
const ACTIVITY: Act[] = [
  { sec: "Hier", who: "kelly.compta", text: "vous a identifié(e) dans une publication.", at: "Hier 21:02", thumb: "selfie-tablier", link: "#/instagrim/profile/kelly.compta" },
  { sec: "Hier", who: "camille.dlt", text: "a réagi à votre story : ❤️", at: "Hier 21:16" },
  { sec: "Hier", who: "jojo_h4ck", text: "a aimé votre story.", at: "Hier 20:09" },
  { sec: "Hier", who: "steven.stagiaire", text: "vous a mentionné(e) dans un commentaire : « @le_maxou légende du networking 🚀 »", at: "Hier 19:10" },
  { sec: "Cette semaine", who: "biscotte.lechat", text: "a commenté votre publication : « Je confirme. »", at: "Il y a 2 sem.", thumb: "biscotte-1" },
  { sec: "Cette semaine", who: "chats.qui.jugent", text: "vous suggère de le suivre. Il vous juge déjà.", at: "Mar. 14:00", follow: true },
  { sec: "Ce mois-ci", who: "lafamiglia.corleoni", text: "a commencé à vous suivre.", at: "Il y a 2 sem.", follow: true },
  { sec: "Ce mois-ci", who: "kelly.compta", text: "a aimé 3 de vos publications. 😂😂", at: "Il y a 3 sem." },
];

function useActivity(): Act[] {
  const { state, seen } = useGame();
  return useMemo(() => {
    const base = (state.unlockedAt ?? 0) + 2000;
    const since = seen["ig-notifs"] ?? 0;
    const live: Act[] = Object.values(state.items)
      .filter((i) => i.t > base && ((i.kind === "story" && i.account !== ME) || (i.kind === "post" && i.app === "instagrim")))
      .sort((a, b) => b.t - a.t)
      .map((i) => (i.kind === "story"
        ? { sec: "Nouveau", who: i.account, text: i.closeFriends ? "vous a ajouté(e) à sa liste Amis proches." : "a publié une story.", at: i.at, link: `#/instagrim/story/${i.id}`, fresh: i.t > since, t: i.t }
        : { sec: "Nouveau", who: (i as PostItem).handle ?? "", text: "a publié une nouvelle publication.", at: (i as PostItem).at, link: `#/instagrim/profile/${(i as PostItem).handle}`, fresh: i.t > since, t: i.t }));
    // Amis proches de Steven (enveloppe 3) : la story de 21:31 arrive avec le mail de l’avocat.
    const couloir = state.items["story-couloir"];
    if (couloir && couloir.t > base && !live.some((a) => a.link?.endsWith("story-couloir"))) {
      live.unshift({ sec: "Nouveau", who: "steven.stagiaire", text: "vous a ajouté(e) à sa liste Amis proches.", at: "", link: "#/instagrim/story/story-couloir", fresh: couloir.t > since, t: couloir.t });
    }
    return [...live, ...ACTIVITY];
  }, [state.items, state.unlockedAt, seen]);
}

function Activity() {
  const { media, identity, markSeen } = useGame();
  const nowMin = useNowMin();
  const list = useActivity();
  const [follow, toggleFollow] = useToggles(`afw:ig:follow:${identity.code}:${identity.playerId}`);
  const [req, setReq] = useLocal<Record<string, "ok" | "no">>(`afw:ig:req:${identity.code}:${identity.playerId}`, {});
  const [showReq, setShowReq] = useState(false);
  useEffect(() => markSeen("ig-notifs"), [markSeen, list.length]);
  const secs = [...new Set(list.map((a) => a.sec))];
  if (showReq) {
    return (
      <div className="screen ig-app">
        <StatusBar />
        <TopBar onBack={() => setShowReq(false)} title={<b className="ig-top-h">Demandes d’abonnement</b>} />
        <div className="scroll ig-scroll">
          {[{ h: "mamie.josette", n: "Josette Duroc" }, { h: "nordiste.et.fier", n: "Nordiste et fier 🍟" }].map((r) => (
            <div key={r.h} className="ig-row act">
              <Av handle={r.h} size={44} onClick={() => go(`#/instagrim/profile/${r.h}`)} />
              <span className="ig-row-txt"><b>{r.h}</b><small>{r.n}</small></span>
              {req[r.h] ? <small className="ig-req-done">{req[r.h] === "ok" ? "Vous suit" : "Supprimée"}</small> : (
                <>
                  <button className="ig-btn sm pri" onClick={() => setReq((m) => ({ ...m, [r.h]: "ok" }))}>Confirmer</button>
                  <button className="ig-btn sm sec" onClick={() => setReq((m) => ({ ...m, [r.h]: "no" }))}>Supprimer</button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="screen ig-app">
      <StatusBar />
      <TopBar onBack={() => close("#/instagrim")} title={<b className="ig-top-h">Notifications</b>} />
      <div className="scroll ig-scroll">
        <button className="ig-row req" onClick={() => setShowReq(true)}>
          <span className="ig-req-av"><Av handle="mamie.josette" size={44} /></span>
          <span className="ig-row-txt"><b>Demandes d’abonnement</b><small>mamie.josette + 1 autre</small></span>
          <span className="ig-dotb" aria-label="nouveau" />
        </button>
        {secs.map((s) => (
          <section key={s}>
            <h3 className="ig-asec">{s}</h3>
            {list.filter((a) => a.sec === s).map((a, i) => (
              <div key={`${a.who}-${i}`} className={`ig-row act${a.fresh ? " fresh" : ""}`} onClick={() => a.link && go(a.link)} role={a.link ? "button" : undefined}>
                <Av handle={a.who} size={44} onClick={() => go(`#/instagrim/profile/${a.who}`)} />
                <p className="ig-row-txt"><b>{a.who}</b> {T(a.text)} <span className="t">{a.at ? fmtAgo(a.at, nowMin) : "à l’instant"}</span></p>
                {a.thumb && <span className="ig-thumb"><SafeImg src={media(a.thumb)} alt="" /></span>}
                {a.follow && <button className={`ig-btn sm ${follow[a.who] ? "sec" : "pri"}`} onClick={(e) => { e.stopPropagation(); toggleFollow(a.who); }}>{follow[a.who] ? "Suivi(e)" : "Suivre"}</button>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

type Dm = { who: string; last: string; at: string; unread: boolean; msgs: [string, string][] };
const DMS: Dm[] = [
  { who: "jojo_h4ck", last: "elle s’appelle Bruno", at: "Il y a 3 h", unread: true, msgs: [["them", "frérot t’es où"], ["them", "elle m’a regardé 😍😍"], ["them", "elle s’appelle Bruno"]] },
  { who: "kelly.compta", last: "😂😂😂", at: "Il y a 6 h", unread: true, msgs: [["them", "Max t’as vu ta tête sur ma story 😂😂"], ["them", "😂😂😂"]] },
  { who: "steven.stagiaire", last: "Tu peux liker mon post LinkedOut ?", at: "Il y a 9 h", unread: true, msgs: [["them", "Salut Max ! Petite question"], ["them", "Tu peux liker mon post LinkedOut ? C’est pour l’algorithme 🙏"]] },
  { who: "camille.dlt", last: "Vous : Je mange, promis. Des légumes.", at: "Mer. 21:40", unread: false, msgs: [["them", "Tu as vu ce chat ?"], ["them", "C’est Biscotte dans 10 ans"], ["me", "Elle est déjà comme ça."], ["them", "Mange quelque chose de vert ce soir stp"], ["me", "Je mange, promis. Des légumes."]] },
  { who: "biscotte.lechat", last: "Vu", at: "Il y a 4 j", unread: false, msgs: [["me", "Tu as encore vomi sur mon pull"], ["them", "Vu"]] },
];

function Inbox() {
  const [open, setOpen] = useState<Dm | null>(null);
  const [draft, setDraft] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  const nowMin = useNowMin();
  if (open) {
    return (
      <div className="screen ig-app">
        <StatusBar />
        <TopBar onBack={() => { setOpen(null); setExtra([]); }} title={<span className="ig-dm-h"><Av handle={open.who} size={28} /><b>{open.who}</b></span>} />
        <div className="scroll ig-scroll ig-dm">
          <div className="ig-dm-prof"><Av handle={open.who} size={86} /><b>{open.who}</b><small>Instagrim · Vous vous suivez mutuellement</small></div>
          {open.msgs.map(([who, t], i) => <div key={i} className={`ig-bub ${who}`}>{T(t)}</div>)}
          {extra.map((t, i) => <div key={`e${i}`} className="ig-bub me">{t}</div>)}
          {extra.length > 0 && <p className="ig-seen">Distribué</p>}
        </div>
        <form className="ig-dm-in" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setExtra((x) => [...x, draft.trim().slice(0, 200)]); setDraft(""); } }}>
          <span className="cam"><SIco name="camera" size={20} /></span>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Votre message…" aria-label="Votre message" />
          {draft.trim() ? <button type="submit" className="ig-post-btn">Envoyer</button> : <SIco name="mic" size={22} />}
        </form>
      </div>
    );
  }
  return (
    <div className="screen ig-app">
      <StatusBar />
      <TopBar onBack={() => close("#/instagrim")} title={<b className="ig-top-h">{ME} <SIco name="chev-d" size={12} /></b>} />
      <div className="scroll ig-scroll">
        <div className="ig-searchbar in"><label className="ig-search"><SIco name="search" size={16} /><input placeholder="Rechercher" aria-label="Rechercher dans les messages" /></label></div>
        <div className="ig-notes">
          <div><span className="bubble">Libérez-moi 🙏</span><Av handle={ME} size={64} /><small>Votre note</small></div>
          <div><span className="bubble">😍 Bruno</span><Av handle="jojo_h4ck" size={64} /><small>jojo_h4ck</small></div>
          <div><span className="bubble">compta = vie</span><Av handle="kelly.compta" size={64} /><small>kelly.compta</small></div>
          <div><span className="bubble">de garde 🌙</span><Av handle="camille.dlt" size={64} /><small>camille.dlt</small></div>
        </div>
        <div className="ig-sec-h"><b>Messages</b><button className="ig-link" onClick={() => void sysAlert({ title: "mamie.josette", message: "« Bonjour Maxime c’est Mamie. Est-ce que tu me reçois. Bisous. Mamie » · Elle n’est pas encore abonnée : acceptez sa demande dans les notifications." })}>Demandes (1)</button></div>
        {DMS.map((d) => (
          <button key={d.who} className="ig-row ig-row-main dm" onClick={() => setOpen(d)}>
            <Av handle={d.who} size={54} />
            <span className={d.unread ? "u" : ""}><b>{d.who}</b><small>{T(d.last)} · {fmtAgo(d.at, nowMin)}</small></span>
            {d.unread && <i className="ig-dotb" aria-label="non lu" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function Create() {
  const { state, media } = useGame();
  const [mode, setMode] = useState<"PUBLICATION" | "STORY" | "REEL">("PUBLICATION");
  const [sel, setSel] = useState<string | null>(null);
  // Les photos de la Galerie déjà dans le téléphone (aucune nouvelle information).
  const photos = useMemo(
    () => Object.values(state.items).filter((i): i is PhotoItem => i.kind === "photo" && !i.hidden).sort((a, b) => whenKey(b.at) - whenKey(a.at)).slice(0, 24),
    [state.items],
  );
  const chosen = photos.find((p) => p.id === sel) ?? photos[0];
  return (
    <div className="screen ig-app">
      <StatusBar />
      <TopBar
        onBack={() => close("#/instagrim")}
        center
        title={<b>Nouvelle publication</b>}
        end={<button className={`ig-link${chosen ? "" : " dis"}`} onClick={() => chosen && void sysAlert({ title: "Publication impossible", message: "Instagrim n’a pas pu partager votre publication. Vérifiez votre connexion (une barre de réseau). Votre avocat, lui, vous remercie." })}>Suivant</button>}
      />
      <div className="scroll ig-scroll">
        <div className="ig-create-prev">
          {chosen ? <SafeImg src={media(chosen.media)} alt={chosen.title} className="ig-create-img" /> : (<><SIco name="camera" size={48} /><b>Aucune photo</b></>)}
        </div>
        <div className="ig-sec-h"><b>Récents <SIco name="chev-d" size={12} /></b><span className="ig-link dis">Sélectionner</span></div>
        <div className="ig-grid">
          {photos.map((p) => (
            <button key={p.id} className={`ig-tile${chosen?.id === p.id ? " sel" : ""}`} onClick={() => setSel(p.id)} aria-label={p.title}>
              <SafeImg src={media(p.media)} alt="" />
            </button>
          ))}
        </div>
      </div>
      <div className="ig-modes" role="tablist" aria-label="Type de création">
        {(["PUBLICATION", "STORY", "REEL"] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>{m}</button>)}
      </div>
    </div>
  );
}

// ————————————————————————————————— routeur de l’appli

export function InstagrimApp({ sub, arg }: { sub?: string; arg?: string }) {
  const { markSeen } = useGame();
  useEffect(() => markSeen("instagrim"), [markSeen]);
  if (sub === "story" && arg) return <FeedStoryViewer startId={arg} />;
  if (sub === "profile" && arg) return arg === ME ? <ProfileScreen handle={ME} own /> : <ProfileScreen handle={arg} />;
  if (sub === "following" && arg) return <FollowList handle={arg} initial="following" />;
  if (sub === "followers" && arg) return <FollowList handle={arg} initial="followers" />;
  if (sub === "search" || sub === "explore") return <Explore />;
  if (sub === "reels") return <Reels />;
  if (sub === "me") return <ProfileScreen handle={ME} own />;
  if (sub === "notifs") return <Activity />;
  if (sub === "dm") return <Inbox />;
  if (sub === "create") return <Create />;
  return <Home />;
}
