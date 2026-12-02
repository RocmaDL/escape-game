"use client";

// Petites annonces (Le Bon Recoin, bible §6.4). Historique tiré de la bible §7 : la carte du
// dragon holographique achetée 180 € le 6 avril 2024, revendue 60 € le 7 juin 2025 (« Merci, je
// cherchais une bonne affaire »), et la recherche sauvegardée jamais supprimée (note « Cartes :
// ne plus acheter. (Sauf si.) »). [Ajout] : le tapis de course que Max essaie de vendre depuis le
// dimanche 15 novembre, les inconnus des messages, les favoris, le brouillon, les avis et le
// compte ouvert en 2019 (l’achat de la Clio). Appli de décor : rien qui ressemble à une énigme,
// rien de daté pendant la nuit du 27 au 28.
import "./bonrecoin.css";
import { useState } from "react";
import { actionSheet, hud } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, Initials, t } from "./kit";
import type { DecorProps } from "./index";

/** Prix à la façon du site : « 120 € », sans centimes. */
const prix = (n: number) => `${n.toLocaleString("fr-FR")} €`;

/** Silhouettes des vignettes (grille 64 × 64), à la place des photos des annonces. */
const ART = {
  tapis: "M6 46h38l10-7v5l-9 8H6zM41 40L34 13h5l7 27zM28 9h16v6H28z",
  carte: "M21 8h22a3 3 0 013 3v42a3 3 0 01-3 3H21a3 3 0 01-3-3V11a3 3 0 013-3zm3 6v24h16V14zm8 3c4 3 5 8 2 12 3-1 4-3 4-5 2 4 0 10-6 10s-8-5-6-9c1 2 2 3 4 3-2-3-1-7 2-11z",
  perceuse: "M8 20h30a5 5 0 015 5v7a5 5 0 01-5 5H28l-4 17h-9l4-17h-11zm35 8h14v3H43z",
  lampe: "M16 12l8 8a16 16 0 0116 0l8-8v20a16 16 0 01-32 0zm10 18a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm12 0a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM20 52h24v4H20z",
  boule: "M32 14a17 17 0 110 34 17 17 0 010-34zM31 4h2v10h-2zM15 31h34v2H15zm2-8h30v2H17zm0 16h30v2H17zM31 14h2v34h-2zm-9 2h2v30h-2zm18 0h2v30h-2z",
  canape: "M10 26a4 4 0 014-4h36a4 4 0 014 4v6H10zm-4 8a4 4 0 018 0v4h36v-4a4 4 0 018 0v14H6zm4 16h4v4h-4zm40 0h4v4h-4z",
  parapluie: "M32 8c13 0 23 9 24 22H8C9 17 19 8 32 8zm-1.5 22h3v18a6 6 0 01-12 0h3a3 3 0 006 0z",
  velo: "M14 50a8 8 0 1116 0 8 8 0 01-16 0zm4 0a4 4 0 108 0 4 4 0 00-8 0zM22 42l8-26h12v5h-8l-6 21zm10-8h18l4 16h-5l-3-11H31z",
  raclette: "M8 34h48v6H8zm4 8h40l-4 8H16zM14 22h36l-6 10H20z",
  cafe: "M16 14h28v8H16zm2 10h24l-3 22H21zM40 28h6a5 5 0 010 10h-5l1-4h4a1 1 0 000-2h-6zM14 50h32v4H14z",
} as const;
type ArtName = keyof typeof ART;

interface Ad { id: string; title: string; price: number; place: string; at: string; art: ArtName; hue: [string, string]; sold?: boolean; desc?: string }

const MINE: Ad = {
  id: "tapis", title: "Tapis de course pliable, très peu servi", price: 120, place: "Valmont-sur-Deûle", at: "15/11/2026", art: "tapis", hue: ["#3d4a5c", "#1d242e"],
  desc: "Tapis de course pliable. Très peu servi : trois fois, dont une pour le monter. Vitesse maximale 12 km/h, jamais atteinte. Fait aussi séchoir à linge, et il le fait très bien. À venir chercher au 3e étage. Pas d’échange contre des cartes.",
};

const SAVED: Ad[] = [
  { id: "s1", title: "Carte dragon holographique, 1re édition", price: 220, place: "Lille", at: "Hier, 19:40", art: "carte", hue: ["#ff9a3c", "#b3401b"] },
  { id: "s2", title: "Lot de 40 cartes dont dragon brillant", price: 35, place: "Roubaix", at: "Jeu. 26 nov.", art: "carte", hue: ["#7a5cff", "#35207a"] },
  { id: "s3", title: "Dragon holo gradé, sous coque rigide", price: 340, place: "Tourcoing", at: "Mer. 25 nov.", art: "carte", hue: ["#ffd60a", "#9c6b00"] },
];

const NEAR: Ad[] = [
  { id: "n1", title: "Canapé 3 places convertible", price: 150, place: "Valmont-sur-Deûle", at: "Hier, 18:20", art: "canape", hue: ["#8e6c4c", "#4a3726"], desc: "Cause déménagement. Quelques poils de chien, le chien part avec nous." },
  { id: "n2", title: "Parapluie XXL anti-retournement", price: 10, place: "Valmont-sur-Deûle", at: "Hier, 17:05", art: "parapluie", hue: ["#2f6db5", "#173a66"], desc: "Testé 280 jours par an. Toujours dans le bon sens." },
  { id: "n3", title: "Vélo d’appartement, servi deux fois", price: 60, place: "Marquette-lez-Lille", at: "Jeu. 26 nov.", art: "velo", hue: ["#4c8c5a", "#1f4a2a"], desc: "Bonne résolution de janvier. Vendu avec sa housse, posée en février." },
  { id: "n4", title: "Appareil à raclette 8 poêlons", price: 15, place: "Wambrechies", at: "Mer. 25 nov.", art: "raclette", hue: ["#c9792b", "#6e3a10"], desc: "Complet. Un poêlon légèrement tordu par la tradition." },
];

const FAVS: Ad[] = [
  { id: "f1", title: "Perceuse sans fil 18 V, jamais prêtée", price: 35, place: "Valmont-sur-Deûle", at: "Mar. 24 nov.", art: "perceuse", hue: ["#d9a400", "#6b5000"], desc: "Avec deux batteries. Jamais prêtée, c’est pour ça qu’elle est encore là." },
  { id: "f2", title: "Veilleuse chat, à retirer sur place", price: 9, place: "Valmont-sur-Deûle", at: "Dim. 22 nov.", art: "lampe", hue: ["#ffb347", "#a3521a"], desc: "Lumière douce. Disponible tout de suite, pas besoin d’attendre un colis." },
  { id: "f3", title: "Boule à facettes 30 cm avec moteur", price: 18, place: "Lille", at: "Ven. 20 nov.", art: "boule", hue: ["#8a8a9e", "#2c2c38"], desc: "Tourne à 1 tour par minute. Ambiance garantie, même dans une cuisine." },
  { id: "f4", title: "Machine à café à grain", price: 90, place: "Lomme", at: "Lun. 9 nov.", art: "cafe", hue: ["#5a4636", "#2a1f17"], sold: true },
];

type Msg = { me?: boolean; text: string; at: string };
interface Conv { id: string; who: string; color: string; ad: string; unread?: boolean; msgs: Msg[] }

const CONVS: Conv[] = [
  { id: "c1", who: "Sandrine_59", color: "#d35400", ad: MINE.title, unread: true, msgs: [{ text: "Bonjour, toujours dispo ?", at: "Hier, 12:14" }] },
  { id: "c2", who: "Thierry R.", color: "#2e86c1", ad: MINE.title, unread: true, msgs: [
    { text: "Bonjour. Vous faites 50 ?", at: "Jeu. 26 nov., 19:02" },
    { me: true, text: "Bonjour. 120 €, c’est déjà le prix d’un tapis qui n’a jamais couru.", at: "Jeu. 26 nov., 19:40" },
    { text: "60 et je passe ce soir avec la remorque.", at: "Jeu. 26 nov., 19:41" },
    { text: "Allô ?", at: "Hier, 8:03" },
  ] },
  { id: "c3", who: "Ludo de Lomme", color: "#7d3c98", ad: MINE.title, msgs: [
    { text: "Bonjour, possible de me le livrer à Lomme ? Je participe à l’essence.", at: "Mar. 24 nov., 18:22" },
    { me: true, text: "Bonjour, pas de livraison, désolé. 3e étage, l’ascenseur marche un jour sur deux : venez avec un ami.", at: "Mar. 24 nov., 20:05" },
    { text: "Et si je viens le jour où il marche ?", at: "Mar. 24 nov., 20:06" },
  ] },
  { id: "c4", who: "CollecFan62", color: "#16a085", ad: "Carte rare dragon holographique", msgs: [
    { text: "Bonjour, 60 € pour la carte, c’est possible ?", at: "05/06/2025, 10:12" },
    { me: true, text: "C’est possible. C’est même douloureux, mais c’est possible.", at: "05/06/2025, 12:30" },
    { text: "Merci, je cherchais une bonne affaire", at: "07/06/2025, 17:48" },
  ] },
  { id: "c5", who: "holo_passion", color: "#b9770e", ad: "Carte rare dragon holographique, état parfait", msgs: [
    { me: true, text: "Bonjour, elle est toujours disponible ? Je prends à 180.", at: "06/04/2024, 9:31" },
    { text: "Oui. Envoi soigné sous étui rigide. Bonne collection !", at: "06/04/2024, 9:40" },
  ] },
];

const REVIEWS = [
  { who: "CollecFan62", at: "juin 2025", n: 5, text: "Vendeur sympa, carte conforme. Prix très correct." },
  { who: "holo_passion", at: "avril 2024", n: 5, text: "Acheteur rapide, paiement sécurisé. Merci !" },
  { who: "Steph.V", at: "octobre 2022", n: 4, text: "Un peu en retard, mais il s’est excusé trois fois." },
  { who: "Nath_Roubaix", at: "mars 2021", n: 5, text: "Table basse récupérée en bon état. Merci." },
  { who: "Bernard59", at: "mai 2019", n: 5, text: "Acheteur ponctuel. A essayé la voiture sous la pluie sans se plaindre." },
];

type Tab = "rechercher" | "favoris" | "publier" | "messages" | "compte";

export default function BonRecoinDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("rechercher");
  const [ad, setAd] = useState<Ad | null>(null);
  const [conv, setConv] = useState<Conv | null>(null);
  const [read, setRead] = useState<string[]>([]);
  const [price, setPrice] = useState(MINE.price);
  const [acct, setAcct] = useState<"annonces" | "transactions" | "avis">("annonces");
  const unread = CONVS.filter((c) => c.unread && !read.includes(c.id)).length;
  const openConv = (c: Conv) => { setConv(c); setRead((r) => (r.includes(c.id) ? r : [...r, c.id])); };
  const mine = { ...MINE, price };

  const editMine = async () => {
    const r = await actionSheet({ title: MINE.title, actions: [
      { id: "prix", label: price === 120 ? "Baisser le prix à 100 €" : "Remettre le prix à 120 €" },
      { id: "partager", label: "Partager l’annonce" },
    ] });
    if (r === "prix") { setPrice(price === 120 ? 100 : 120); hud({ icon: "check", text: "Prix modifié" }); }
    if (r === "partager") hud({ icon: "copy", text: "Lien copié" });
  };
  const contact = async (a: Ad) => {
    const r = await actionSheet({ title: t("Envoyer un message au vendeur ?"), actions: [
      { id: "dispo", label: t("Bonjour, toujours disponible ?") },
      { id: "prix", label: t("Quel est votre dernier prix ?") },
    ] });
    if (r) hud({ icon: "send", text: "Message envoyé", sub: a.title });
  };

  return (
    <DcScreen className="br" tabs={<DcTabs accent="#ff6e14" value={tab} onChange={setTab} tabs={[
      { id: "rechercher", label: "Rechercher", icon: "search" },
      { id: "favoris", label: "Favoris", icon: "heart" },
      { id: "publier", label: "Publier", icon: "plusSquare" },
      { id: "messages", label: "Messages", icon: "chat", badge: unread },
      { id: "compte", label: "Mon compte", icon: "user" },
    ]} />}>
      {tab === "rechercher" && (
        <>
          <header className="br-top">
            <span className="br-logo">le bon <b>recoin</b></span>
            <button className="br-search" onClick={() => void actionSheet({ title: "Recherches récentes", actions: [
              { id: "a", label: "carte dragon holographique" }, { id: "b", label: "perceuse" }, { id: "c", label: "boule à facettes" },
            ] })}><Glyph name="search" size={18} color="#8e8e93" />Rechercher sur le bon recoin</button>
          </header>
          <div className="br-chips">{["Immobilier", "Véhicules", "Maison", "Loisirs", "Multimédia", "Mode", "Sport"].map((c) => <span key={c}>{c}</span>)}</div>
          <section className="br-alert">
            <div className="br-alert-h"><Glyph name="bell" size={18} color="#ff6e14" /><span className="grow"><b>{t("« carte dragon holographique »")}</b><small>Toute la France · Alerte activée</small></span><em>3 nouvelles</em></div>
            <div className="br-hscroll">{SAVED.map((a) => <AdCard key={a.id} a={a} onOpen={setAd} small />)}</div>
          </section>
          <h2 className="br-h2">Près de chez vous</h2>
          <div className="br-grid">{NEAR.map((a) => <AdCard key={a.id} a={a} onOpen={setAd} />)}</div>
        </>
      )}

      {tab === "favoris" && (
        <>
          <h1 className="dc-h1">Favoris</h1>
          <div className="dc-seg"><button aria-selected="true">Annonces</button><button aria-selected="false" onClick={() => setTab("rechercher")}>Recherches</button></div>
          <div className="br-list">{FAVS.map((a) => <AdRow key={a.id} a={a} onOpen={setAd} />)}</div>
        </>
      )}

      {tab === "publier" && (
        <>
          <h1 className="dc-h1">Publier</h1>
          <div className="br-pub">
            <Thumb a={MINE} big />
            <b>Que souhaitez-vous vendre ?</b>
            <button className="br-cta" onClick={() => void actionSheet({ title: "Choisissez une catégorie", actions: ["Maison", "Loisirs", "Multimédia", "Mode", "Sport"].map((c) => ({ id: c, label: c })) }).then((r) => r && hud({ icon: "check", text: "Brouillon enregistré" }))}>Déposer une annonce</button>
          </div>
          <p className="dc-sec">Brouillon</p>
          <div className="dc-group"><div className="dc-row"><span className="grow"><b>Machine à café à capsules</b><small>{t("Description : « Finalement non. » · Enregistré le mar. 24 nov.")}</small></span></div></div>
          <p className="dc-note">{t("Astuce : une annonce avec trois photos nettes se vend deux fois plus vite.")}</p>
        </>
      )}

      {tab === "messages" && (
        <>
          <h1 className="dc-h1">Messages</h1>
          <div className="br-list">
            {CONVS.map((c) => {
              const last = c.msgs[c.msgs.length - 1];
              const isNew = c.unread && !read.includes(c.id);
              return (
                <button key={c.id} className={`br-conv${isNew ? " new" : ""}`} onClick={() => openConv(c)}>
                  <Initials text={c.who[0].toUpperCase()} color={c.color} size={46} />
                  <span className="grow"><span className="br-cv-h"><b>{c.who}</b><small>{last.at.split(",")[0]}</small></span><em>{c.ad}</em><small className="br-cv-l">{last.me ? "Vous\u00a0: " : ""}{t(last.text)}</small></span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "compte" && (
        <>
          <div className="br-prof">
            <Initials text="MD" color="#ff6e14" size={64} />
            <b>Maxime D.</b>
            <span className="br-stars" aria-label="4,8 sur 5">★★★★★ <small>4,8 · 5 avis</small></span>
            <span className="br-badge"><Glyph name="info" size={14} color="#30d158" />Pièce d’identité vérifiée</span>
            <small>Membre depuis mai 2019 · Répond généralement dans la journée</small>
          </div>
          <div className="dc-seg">{(["annonces", "transactions", "avis"] as const).map((k) => <button key={k} aria-selected={acct === k} onClick={() => setAcct(k)}>{k === "annonces" ? "Annonces" : k === "transactions" ? "Transactions" : "Avis"}</button>)}</div>
          {acct === "annonces" && <><div className="br-list"><AdRow a={mine} onOpen={setAd} /></div><p className="dc-note">{t("1 annonce en ligne · expire le 14 janvier.")}</p></>}
          {acct === "transactions" && (
            <div className="dc-group">
              <div className="dc-row"><span className="grow"><b>Carte rare dragon holographique</b><small>Vente · 7 juin 2025 · Terminée</small></span><span className="end num br-pos">{prix(60)}</span></div>
              <div className="dc-row"><span className="grow"><b>Carte rare dragon holographique, état parfait</b><small>Achat · 6 avril 2024 · Reçu</small></span><span className="end num">{prix(180)}</span></div>
            </div>
          )}
          {acct === "avis" && <div className="br-list">{REVIEWS.map((r) => <div key={r.who} className="br-rev"><span className="br-cv-h"><b>{r.who}</b><small>{r.at}</small></span><span className="br-stars">{"★".repeat(r.n)}<i>{"★".repeat(5 - r.n)}</i></span><p>{t(r.text)}</p></div>)}</div>}
          <p className="dc-sec">Portefeuille</p>
          <div className="dc-group"><div className="dc-row"><span className="grow"><b>Solde disponible</b><small>Virement vers Crédit Nordique ·· 4417 le 9 juin 2025</small></span><span className="end num">0,00&nbsp;€</span></div></div>
        </>
      )}

      {ad && (
        <div className="dc-sheet-bg" onClick={() => setAd(null)}>
          <div className="dc-sheet br-detail" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={ad.title}>
            <div className="dc-grab" />
            <Thumb a={ad} big />
            <div className="br-d-body">
              <b className="br-d-t">{ad.title}</b>
              <span className="br-d-p num">{ad.sold ? "Vendu" : prix(ad.id === MINE.id ? price : ad.price)}</span>
              <small>{ad.place} · {ad.at}</small>
              {ad.id === MINE.id && <div className="br-stats"><span><b className="num">86</b>vues</span><span><b className="num">3</b>favoris</span><span><b className="num">3</b>messages</span></div>}
              {ad.desc && <><p className="dc-sec br-d-sec">Description</p><p className="br-d-desc">{t(ad.desc)}</p></>}
              {ad.id === MINE.id && <div className="dc-group br-d-crit"><div className="dc-row"><span className="grow"><small>État</small><b>Très bon état</b></span></div><div className="dc-row"><span className="grow"><small>Remise</small><b>En main propre uniquement</b></span></div></div>}
              {ad.id === MINE.id
                ? <button className="br-cta" onClick={() => void editMine()}>Modifier l’annonce</button>
                : !ad.sold && <button className="br-cta" onClick={() => void contact(ad)}>Envoyer un message</button>}
            </div>
          </div>
        </div>
      )}

      {conv && (
        <div className="dc-sheet-bg" onClick={() => setConv(null)}>
          <div className="dc-sheet br-chat" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Conversation avec ${conv.who}`}>
            <div className="dc-grab" />
            <div className="br-chat-h"><b>{conv.who}</b><small>{conv.ad}</small></div>
            {conv.msgs.map((m, i) => (
              <div key={i} className={`br-bub${m.me ? " me" : ""}`}><p>{t(m.text)}</p><small>{m.at}</small></div>
            ))}
          </div>
        </div>
      )}
    </DcScreen>
  );
}

function Thumb({ a, big }: { a: Ad; big?: boolean }) {
  return (
    <span className={`br-th${big ? " big" : ""}${a.sold ? " sold" : ""}`} style={{ background: `linear-gradient(150deg, ${a.hue[0]}, ${a.hue[1]})` }} aria-hidden>
      <svg viewBox="0 0 64 64" width={big ? 120 : 54} height={big ? 120 : 54}><path d={ART[a.art]} fill="#fff" fillOpacity=".85" fillRule="evenodd" /></svg>
    </span>
  );
}

function AdCard({ a, onOpen, small }: { a: Ad; onOpen: (a: Ad) => void; small?: boolean }) {
  return (
    <button className={`br-card${small ? " sm" : ""}`} onClick={() => onOpen(a)}>
      <Thumb a={a} />
      <b>{a.title}</b>
      <span className="num">{prix(a.price)}</span>
      <small>{a.place}</small>
      <small>{a.at}</small>
    </button>
  );
}

function AdRow({ a, onOpen }: { a: Ad; onOpen: (a: Ad) => void }) {
  return (
    <button className="br-row" onClick={() => onOpen(a)}>
      <Thumb a={a} />
      <span className="grow"><b>{a.title}</b><span className="num">{a.sold ? "Vendu" : prix(a.price)}</span><small>{a.place} · {a.at}</small></span>
      <Glyph name="heart" size={20} color={a.id === MINE.id ? "#636366" : "#ff6e14"} />
    </button>
  );
}
