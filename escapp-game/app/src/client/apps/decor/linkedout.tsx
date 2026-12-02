"use client";

// Réseau professionnel (LinkedOut, bible §2.7 et §6.4). Repris de la bible : le poste de Max,
// Sup de Co Métropole (promo 2017), l’entrée chez Synergex le 20 nov. 2017, le profil vu 41 fois
// dont 38 par la DRH [Jeu], Steven « Growth Mindset 🚀 » et sa mention de la veille (mail Gmaille
// de 23:47, montrée ici en âge relatif et sans contenu), Rachid parti maraîcher à Bondues,
// Baptiste papa de jumeaux, la phrase fétiche du PDG (patron et golfeur, rien d’autre).
// [Ajout] : les textes des publications, les offres d’emploi, le brouillon de Max, le nombre de
// relations (186). Appli de décor : un seul écran crédible, rien qui ressemble à une énigme.
import "./linkedout.css";
import { useState } from "react";
import { actionSheet, hud, sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, Initials, t } from "./kit";
import type { DecorProps } from "./index";

type Tab = "accueil" | "reseau" | "publier" | "notifs" | "emplois";

interface Post { who: string; ini: string; color: string; head: string; age: string; text: string; tags?: string; likes: number; comments: number }

const FEED: Post[] = [
  {
    who: "Steven", ini: "S", color: "#e8590c", head: "Stagiaire · Growth Mindset 🚀 chez Synergex", age: "2 j",
    text: "Ce que 12 semaines de stage chez Synergex m’ont appris sur le leadership 🚀\n\n1. La synergie n’est pas un mot. C’est un état d’esprit.\n2. Une machine à café en panne est une opportunité de networking.\n3. Un « non » au Jeudi Synergie est un « oui » qui s’ignore.\n\nAgree ?",
    tags: "#onboarding #synergie #mindset #growth", likes: 34, comments: 6,
  },
  {
    who: "Philippe-Henri Vanderbeck", ini: "PV", color: "#495057", head: "Président-directeur général chez Synergex", age: "4 j",
    text: "Ce matin, practice au golf de Valmont avant le comité de direction. Un drive à 190 mètres, puis trois heures de décisions.\n\nLa performance, c’est de la régularité. Je le répète souvent à mes 400 collaborateurs : on n’est pas là pour être bien, on est là pour être mieux.",
    tags: "#leadership #golf #excellence", likes: 88, comments: 14,
  },
  {
    who: "Rachid Benali", ini: "RB", color: "#2b8a3e", head: "Maraîcher bio à Bondues · ex-Synergex", age: "5 j",
    text: "Bientôt deux ans que j’ai quitté l’open space.\n\nCe matin : 140 poireaux, zéro réunion, une seule slide (la boue). Je ne reviendrai pas.\n\nÀ mes anciens collègues du 4e : la porte est ouverte. Le poireau aussi.",
    likes: 61, comments: 9,
  },
  {
    who: "Baptiste Lemaire", ini: "BL", color: "#1971c2", head: "Key Account Manager · Lille", age: "6 j",
    text: "Retour au bureau après mon congé parental.\n\nCe que mes jumeaux m’ont appris sur la négociation : tout. On ne négocie pas avec quelqu’un qui a faim à 4 h du matin. On s’aligne.",
    tags: "#paternité #softskills", likes: 112, comments: 21,
  },
  {
    who: "Kelly", ini: "K", color: "#c2255c", head: "Comptabilité chez Synergex", age: "1 sem.",
    text: "Trop fière d’avoir validé mon habilitation « Notes de frais, niveau 2 » 😂😂 Merci à toute l’équipe compta, et merci la machine du 4e de ne pas avoir marché de la semaine, on a gagné un temps fou 😂",
    likes: 27, comments: 4,
  },
];

const NOTIFS: { ini: string; color: string; text: string; age: string; dot?: boolean; kind?: "mention" | "police" }[] = [
  { ini: "K", color: "#c2255c", text: "Félicitez Kelly pour son nouveau poste : Chargée de synergie transverse junior chez Synergex.", age: "12 h", dot: true },
  { ini: "S", color: "#e8590c", text: "Steven vous a mentionné dans une publication.", age: "Hier", dot: true, kind: "mention" },
  { ini: "", color: "#343a40", text: "Un commandant de police a consulté votre profil.", age: "1 h", dot: true, kind: "police" },
  { ini: "JB", color: "#5f3dc4", text: "Jean-Baptiste Hautecœur a réagi à votre ancienneté : 9 ans chez Synergex.", age: "1 sem." },
  { ini: "RB", color: "#2b8a3e", text: "Rachid Benali a publié : « Bientôt deux ans que j’ai quitté l’open space. »", age: "5 j" },
  { ini: "", color: "#0a66c2", text: "Vous êtes apparu dans 4 recherches cette semaine.", age: "6 j" },
];

const JOBS: { title: string; org: string; place: string; note: string; color: string; ini: string }[] = [
  { title: "Animateur de réunions sans ordre du jour (H/F)", org: "Alignement & Conseil", place: "Valmont-sur-Deûle · CDI", note: "Profil recherché : sait dire « c’est un sujet »", color: "#5f3dc4", ini: "AC" },
  { title: "Technicien boissons chaudes (H/F)", org: "Commissariat central de Valmont", place: "Valmont-sur-Deûle · Intervention urgente", note: "Machine hors service depuis 2019", color: "#1864ab", ini: "CV" },
  { title: "Conseiller commercial en vérandas (H/F)", org: "Vérandas des Flandres", place: "Roubaix · CDI", note: "1 relation travaille ici : Frédéric Duroc", color: "#e67700", ini: "VF" },
  { title: "Ouvrier maraîcher (H/F)", org: "Les Jardins de Bondues", place: "Bondues · Saisonnier", note: "Rachid Benali recrute", color: "#2b8a3e", ini: "JdB" },
  { title: "Chef de projet transformation joyeuse (H/F)", org: "Valmont Mobilité", place: "Valmont-sur-Deûle · Hybride", note: "Candidature simplifiée", color: "#0b7285", ini: "VM" },
];

export default function LinkedOutDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("accueil");
  const [profile, setProfile] = useState(false);
  const [frame, setFrame] = useState(false);
  const [later, setLater] = useState(false);
  const [liked, setLiked] = useState<Record<number, boolean>>({});
  const [invites, setInvites] = useState<Record<string, "ok" | "no">>({});

  const addFrame = async () => {
    const r = await actionSheet({
      title: "Ajouter le cadre « En recherche d’emploi » ?",
      message: t("Le cadre s’affiche sur votre photo de profil."),
      actions: [{ id: "all", label: "Visible par tous les membres" }, { id: "rec", label: "Recruteurs uniquement" }],
    });
    if (!r) return;
    setFrame(true);
    hud({ icon: "check", text: "Profil mis à jour" });
  };

  return (
    <DcScreen
      className="lo"
      tabs={
        <DcTabs
          accent="#fff"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "accueil", label: "Accueil", icon: "home" },
            { id: "reseau", label: "Réseau", icon: "people", badge: 2 },
            { id: "publier", label: "Publier", icon: "plusSquare" },
            { id: "notifs", label: "Notifications", icon: "bell", badge: 3 },
            { id: "emplois", label: "Emplois", icon: "briefcase" },
          ]}
        />
      }
    >
      <header className="lo-head">
        <button className={`lo-me${frame ? " framed" : ""}`} onClick={() => setProfile(true)} aria-label="Mon profil"><Initials text="MD" color="#6c757d" size={34} /></button>
        <div className="lo-search"><Glyph name="search" size={17} color="#9aa0a6" /><span>Rechercher</span></div>
        <button className="lo-hbtn" aria-label="Messagerie" onClick={() => void sysAlert({ title: "Messagerie", message: t("Aucun nouveau message.") })}><Glyph name="chat" size={24} color="#c9ccd1" /></button>
      </header>

      {tab === "accueil" && (
        <>
          <button className="lo-card lo-stats" onClick={() => setProfile(true)}>
            <b className="num">41</b>
            <span>{t("vues de votre profil depuis hier soir, dont 38 par une personne de Synergex (Ressources humaines)")}</span>
            <Glyph name="chevron" size={16} color="#6c757d" />
          </button>
          {!frame && !later && (
            <div className="lo-card lo-sugg">
              <p>{t("Faites savoir que vous êtes disponible : ajoutez le cadre « En recherche d’emploi » à votre photo.")}</p>
              <div className="lo-sugg-b">
                <button className="lo-ghost" onClick={() => setLater(true)}>Plus tard</button>
                <button className="lo-solid" onClick={() => void addFrame()}>Ajouter</button>
              </div>
            </div>
          )}
          {FEED.map((p, i) => (
            <article key={p.who} className="lo-card lo-post">
              <div className="lo-ph">
                <Initials text={p.ini} color={p.color} size={46} />
                <span className="grow"><b>{p.who}</b><small>{t(p.head)}</small><small>{p.age} · Public</small></span>
                <button className="lo-more" aria-label="Options" onClick={() => void actionSheet({ actions: [{ id: "save", label: "Enregistrer" }, { id: "hide", label: "Je ne veux pas voir ceci" }, { id: "rep", label: "Signaler la publication", style: "destructive" }] })}><Glyph name="more" size={20} color="#9aa0a6" /></button>
              </div>
              <p className="lo-txt">{t(p.text)}</p>
              {p.tags && <p className="lo-tags">{p.tags}</p>}
              <div className="lo-count"><span className="lo-rx" aria-hidden><i>👍</i><i>👏</i></span><span className="num">{p.likes + (liked[i] ? 1 : 0)}</span><span className="grow" /><span>{p.comments} commentaires</span></div>
              <div className="lo-acts">
                <button className={liked[i] ? "on" : ""} onClick={() => setLiked({ ...liked, [i]: !liked[i] })}>J’aime</button>
                <button onClick={() => void sysAlert({ title: "Commenter", message: t("Les commentaires sont limités pendant la mise à jour de votre profil.") })}>Commenter</button>
                <button onClick={() => hud({ icon: "send", text: "Lien copié" })}>Partager</button>
              </div>
            </article>
          ))}
          <p className="dc-note">Vous êtes à jour.</p>
        </>
      )}

      {tab === "reseau" && (
        <>
          <h1 className="dc-h1">Réseau</h1>
          <div className="dc-group"><div className="dc-row"><span className="grow"><b>Gérer mon réseau</b><small>186 relations</small></span><Glyph name="chevron" size={16} color="#636366" /></div></div>
          <p className="dc-sec">Invitations (2)</p>
          <div className="lo-card lo-flat">
            {[
              { k: "hugo", ini: "HD", color: "#f08c00", name: "Hugo Delcourt", head: "Investisseur · Web3 · Dubaï", note: "Invitation reçue il y a 1 an" },
              { k: "sophie", ini: "SD", color: "#3a5a8c", name: "Sophie Dufresnoy", head: "Conseillère clientèle chez Crédit Nordique", note: "Valmont Beffroi" },
            ].map((p) => (
              <div key={p.k} className="lo-inv">
                <Initials text={p.ini} color={p.color} size={52} />
                <span className="grow"><b>{p.name}</b><small>{p.head}</small><small>{invites[p.k] === "ok" ? "Vous êtes maintenant en relation" : invites[p.k] === "no" ? "Invitation ignorée" : p.note}</small></span>
                {!invites[p.k] && (
                  <span className="lo-inv-b">
                    <button aria-label={`Ignorer ${p.name}`} onClick={() => setInvites({ ...invites, [p.k]: "no" })}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="#c9ccd1" strokeWidth="2.2" strokeLinecap="round" /></svg></button>
                    <button className="ok" aria-label={`Accepter ${p.name}`} onClick={() => setInvites({ ...invites, [p.k]: "ok" })}><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="dc-sec">Personnes que vous connaissez peut-être</p>
          <div className="lo-grid">
            {[
              ["JB", "#5f3dc4", "Jean-Baptiste Hautecœur", "Head of Transverse Synergy chez Synergex"],
              ["N", "#862e9c", "Nadège", "Ressources humaines chez Synergex"],
              ["SC", "#2f9e44", "Sébastien Caron", "Responsable logistique · Foot à cinq le jeudi"],
              ["IH", "#0c8599", "Inès Haddad", "Infirmière au CHU de Valmont"],
            ].map(([ini, c, n, h]) => (
              <div key={n} className="lo-pymk">
                <Initials text={ini} color={c} size={64} />
                <b>{n}</b>
                <small>{h}</small>
                <button className="lo-ghost" onClick={() => hud({ icon: "check", text: "Invitation envoyée" })}>Se connecter</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "publier" && (
        <>
          <div className="lo-compose">
            <div className="lo-ph"><Initials text="MD" color="#6c757d" size={46} /><span className="grow"><b>Max Duroc</b><small>Publier pour : Tout le monde</small></span></div>
            <p className="lo-draft">{t("Après neuf ans de synergie transverse chez Synergex, j’ai décidé de (à compléter)")}</p>
            <small className="lo-draft-d">Brouillon enregistré mercredi</small>
          </div>
          <div className="dc-group">
            {["Ajouter une photo", "Célébrer une occasion", "Je recrute", "Créer un sondage"].map((l) => (
              <button key={l} className="dc-row" onClick={() => void sysAlert({ title: l, message: t("Terminez d’abord votre brouillon.") })}><span className="grow"><b>{l}</b></span><Glyph name="chevron" size={16} color="#636366" /></button>
            ))}
          </div>
          <button className="lo-solid lo-pub" onClick={() => void sysAlert({ title: "Brouillon incomplet", message: t("Terminez votre publication avant de la partager.") })}>Publier</button>
        </>
      )}

      {tab === "notifs" && (
        <>
          <h1 className="dc-h1">Notifications</h1>
          <div className="lo-card lo-flat">
            {NOTIFS.map((n) => (
              <button key={n.text} className={`lo-nt${n.dot ? " new" : ""}`} onClick={() => n.kind === "mention" ? void sysAlert({ title: "Publication indisponible", message: t("Cette publication n’est plus disponible.") }) : n.kind === "police" ? void sysAlert({ title: "Vues du profil", message: t("Ce membre a choisi d’apparaître en mode privé.") }) : undefined}>
                {n.ini ? <Initials text={n.ini} color={n.color} size={48} /> : <span className="lo-nt-ic" style={{ background: n.color }}><Glyph name={n.kind === "police" ? "user" : "search"} size={24} color="#fff" /></span>}
                <span className="grow">{t(n.text)}</span>
                <small>{n.age}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "emplois" && (
        <>
          <h1 className="dc-h1">Emplois</h1>
          <div className="dc-group"><div className="dc-row"><span className="grow"><b>{t("Alerte : « synergie » · Valmont-sur-Deûle")}</b><small>Aucune nouvelle offre</small></span></div></div>
          <p className="dc-sec">Recommandées pour vous</p>
          <div className="lo-card lo-flat">
            {JOBS.map((j) => (
              <button key={j.title} className="lo-job" onClick={() => void sysAlert({ title: "Candidature simplifiée", message: t("Ajoutez un CV à votre profil pour postuler.") })}>
                <span className="lo-logo" style={{ background: j.color }}>{j.ini}</span>
                <span className="grow"><b>{t(j.title)}</b><small>{j.org}</small><small>{j.place}</small><em>{t(j.note)}</em></span>
              </button>
            ))}
          </div>
        </>
      )}

      {profile && (
        <div className="dc-sheet-bg" onClick={() => setProfile(false)}>
          <div className="dc-sheet lo-prof" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Profil de Max Duroc">
            <div className="dc-grab" />
            <div className="lo-cover" />
            <span className={`lo-big${frame ? " framed" : ""}`}><Initials text="MD" color="#6c757d" size={92} /></span>
            <div className="lo-pi">
              <h2>Max Duroc</h2>
              <p>Chargé de synergie transverse junior chez Synergex</p>
              <small>Valmont-sur-Deûle, Hauts-de-France · 186 relations</small>
            </div>
            <p className="dc-sec">Expérience</p>
            <div className="dc-group"><div className="dc-row"><span className="lo-logo sm" style={{ background: "#1f4e8c" }}>S</span><span className="grow"><b>Chargé de synergie transverse junior</b><small>Synergex · CDI</small><small>{t("nov. 2017 – aujourd’hui · 9 ans 1 mois")}</small></span></div></div>
            <p className="dc-sec">Formation</p>
            <div className="dc-group"><div className="dc-row"><span className="lo-logo sm" style={{ background: "#a61e4d" }}>SC</span><span className="grow"><b>Sup de Co Métropole</b><small>Master, management · 2014 – 2017</small></span></div></div>
            <p className="dc-sec">Compétences</p>
            <div className="dc-group">
              <div className="dc-row"><span className="grow"><b>Synergie</b><small>Validée par 1 personne : Steven</small></span></div>
              <div className="dc-row"><span className="grow"><b>Présentations</b><small>Slides vers réunions, réunions vers slides</small></span></div>
              <div className="dc-row"><span className="grow"><b>Espagnol</b><small>Notions</small></span></div>
            </div>
          </div>
        </div>
      )}
    </DcScreen>
  );
}
