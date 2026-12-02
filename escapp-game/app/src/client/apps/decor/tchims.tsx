"use client";

// Messagerie d’entreprise de Synergex (Tchims). Repris de la bible : JB Hautecœur et ses
// « quick call » / « C’est un sujet » (§5), Nadège des RH (§5), Kelly de la compta et ses 😂😂,
// Steven « pour le LinkedIn », la machine à café du 4e en panne (§2.3), les Jeudis Synergie du
// jeudi 17 h toujours refusés (§2.3), la Synergie Disco Night du vendredi 20 h à la Colombière
// (§7, n° 57), le dentiste du jeudi 14:30 (§1.2), le licenciement par mail à 18:47 (§8.1).
// [Ajout] : le compte coupé vendredi à 19:00 (« fin de collaboration »), le message de Nadège
// de 18:50, les autres messages du cache, Gilles du plateau, l’agenda de la semaine.
// Appli de décor : un seul écran crédible, tout est grisé, rien qui ressemble à une énigme.
import "./tchims.css";
import { useState } from "react";
import { sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, Initials, t } from "./kit";
import type { DecorProps } from "./index";

type Tab = "activite" | "conv" | "equipes" | "agenda";

const CONVS: { ini: string; color: string; name: string; last: string; at: string; group?: boolean; unread?: boolean }[] = [
  { ini: "N", color: "#862e9c", name: "Nadège · RH", last: "Merci de restituer votre badge et votre ordinateur à l’accueil. Votre accès sera coupé à 19 h. Bonne continuation.", at: "Ven. 18:50", unread: true },
  { ini: "ÉT", color: "#5b5fc7", name: "Équipe Transverse", last: "JB : On se fait un quick call à 17 h ? C’est un sujet.", at: "Ven. 16:12", group: true },
  { ini: "K", color: "#c2255c", name: "Kelly (Comptabilité)", last: "t’as vu le flyer ?? tenue disco OBLIGATOIRE 😂😂", at: "Ven. 15:31" },
  { ini: "JB", color: "#5f3dc4", name: "JB Hautecœur", last: "Tu peux me renvoyer les slides de mardi ? En version alignée. ASAP.", at: "Ven. 10:04" },
  { ini: "S", color: "#e8590c", name: "Steven (stagiaire)", last: "Je peux te filmer demain pour une vidéo « Une journée avec un chargé de synergie » ? C’est pour le LinkedIn 🚀", at: "Jeu. 11:20" },
  { ini: "4e", color: "#495057", name: "Plateau 4e étage", last: "Gilles : La machine du 4e est encore en panne. J’ai mis un mot dessus.", at: "Jeu. 9:14", group: true },
  { ini: "JS", color: "#e67700", name: "Jeudis Synergie 🧱", last: "Rappel : atelier briques ce jeudi à 17 h. Présence vivement encouragée.", at: "Jeu. 8:30", group: true },
  { ini: "N", color: "#862e9c", name: "Nadège · RH", last: "Votre badge a été réinitialisé. Merci de ne plus le passer deux fois.", at: "Lun. 8:55" },
];

const ACTIVITY: { ini: string; color: string; who: string; what: string; quote: string; at: string }[] = [
  { ini: "N", color: "#862e9c", who: "Nadège · RH", what: "vous a envoyé un message", quote: "Merci de restituer votre badge et votre ordinateur à l’accueil.", at: "Ven. 18:50" },
  { ini: "JB", color: "#5f3dc4", who: "JB Hautecœur", what: "vous a mentionné dans Équipe Transverse", quote: "@Max tu prends le compte rendu ? Version courte. Enfin, version alignée.", at: "Ven. 14:05" },
  { ini: "K", color: "#c2255c", who: "Kelly (Comptabilité)", what: "a réagi 😂 à votre message", quote: "La machine du 4e est en panne. Je ne commente plus.", at: "Ven. 12:40" },
  { ini: "JS", color: "#e67700", who: "Jeudis Synergie 🧱", what: "a publié dans Annonces", quote: "Blind test corporate jeudi prochain : révisez vos valeurs.", at: "Jeu. 17:02" },
  { ini: "S", color: "#e8590c", who: "Steven (stagiaire)", what: "vous a mentionné dans Plateau 4e étage", quote: "@Max t’es dans ma story de la semaine, on dit merci qui ? 🚀", at: "Mer. 16:48" },
];

const TEAMS: { ini: string; color: string; name: string; channels: string[] }[] = [
  { ini: "S", color: "#1f4e8c", name: "Synergex · Tous", channels: ["Général", "Annonces de la Direction", "Synergie Disco Night"] },
  { ini: "PT", color: "#5b5fc7", name: "Pôle Transverse", channels: ["Général", "Slides", "Comptes rendus"] },
  { ini: "JS", color: "#e67700", name: "Jeudis Synergie 🧱", channels: ["Annonces", "Photos des ateliers"] },
];

const DAYS: { d: string; ev: { h: string; title: string; st: string; cls?: string }[] }[] = [
  { d: "Lundi 23 novembre", ev: [{ h: "9:00", title: "Point hebdo Transverse", st: "Accepté" }] },
  { d: "Mardi 24 novembre", ev: [{ h: "14:00", title: "Revue des slides du comité", st: "Accepté" }] },
  { d: "Mercredi 25 novembre", ev: [{ h: "10:00", title: "Atelier : donner du sens à son poste", st: "Provisoire", cls: "tent" }] },
  { d: "Jeudi 26 novembre", ev: [{ h: "14:30", title: "Absent : rendez-vous dentiste", st: "Absent du bureau", cls: "ooo" }, { h: "17:00", title: "Jeudi Synergie : atelier briques", st: "Refusé", cls: "no" }] },
  { d: "Vendredi 27 novembre", ev: [{ h: "17:00", title: "Quick call (JB)", st: "Accepté" }, { h: "20:00", title: "Synergie Disco Night · Domaine de la Colombière", st: "Accepté" }] },
  { d: "Jeudi 3 décembre", ev: [{ h: "17:00", title: "Jeudi Synergie : blind test corporate", st: "Non synchronisé", cls: "no" }] },
];

export default function TchimsDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("conv");
  const locked = () => void sysAlert({ title: "Compte désactivé", message: t("Vous n’avez plus accès à cette conversation. Pour toute question, contactez votre administrateur.") });
  const title = { activite: "Activité", conv: "Conversations", equipes: "Équipes", agenda: "Calendrier" }[tab];

  return (
    <DcScreen
      className="tc"
      tabs={
        <DcTabs
          accent="#a9abf0"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "activite", label: "Activité", icon: "bell", badge: 5 },
            { id: "conv", label: "Conversations", icon: "chat", badge: 1 },
            { id: "equipes", label: "Équipes", icon: "people" },
            { id: "agenda", label: "Calendrier", icon: "calendar" },
          ]}
        />
      }
    >
      <header className="tc-head">
        <button className="tc-me" aria-label="Statut : hors ligne" onClick={() => void sysAlert({ title: "Hors ligne", message: t("Votre statut ne peut pas être modifié : votre compte est désactivé.") })}>
          <Initials text="MD" color="#6c757d" size={34} />
          <i aria-hidden />
        </button>
        <h1>{title}</h1>
        <button className="tc-hbtn" aria-label="Rechercher" onClick={locked}><Glyph name="search" size={22} color="#c8c8cc" /></button>
      </header>

      <div className="tc-ban" role="alert">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M12 2.8l10 17.4H2z" fill="#ff9f0a" /><path d="M11 9.5h2v5.5h-2zm0 7h2v2h-2z" fill="#1c1c1e" /></svg>
        <p>{t("Votre compte a été désactivé par l’administrateur le vendredi 27 novembre à 19:00. Motif : fin de collaboration. Pour toute question, contactez Nadège (RH).")}</p>
      </div>
      <p className="tc-off"><span aria-hidden />{t("Hors ligne · Dernière synchronisation : vendredi 18:59")}</p>

      {tab === "conv" && (
        <div className="tc-list">
          {CONVS.map((c, i) => (
            <button key={i} className={`tc-row${c.unread ? " unread" : ""}`} onClick={locked}>
              <span className={c.group ? "tc-sq" : ""}><Initials text={c.ini} color={c.color} size={44} /></span>
              <span className="grow"><span className="tc-l1"><b>{c.name}</b><small>{c.at}</small></span><span className="tc-l2">{t(c.last)}</span></span>
            </button>
          ))}
        </div>
      )}

      {tab === "activite" && (
        <div className="tc-list">
          {ACTIVITY.map((a, i) => (
            <button key={i} className="tc-row" onClick={locked}>
              <Initials text={a.ini} color={a.color} size={44} />
              <span className="grow">
                <span className="tc-l1"><b>{a.who}</b><small>{a.at}</small></span>
                <span className="tc-what">{t(a.what)}</span>
                <span className="tc-l2">{t(a.quote)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {tab === "equipes" && (
        <div className="tc-teams">
          {TEAMS.map((tm) => (
            <section key={tm.name} className="tc-team">
              <button className="tc-tname" onClick={locked}><span className="tc-sq"><Initials text={tm.ini} color={tm.color} size={36} /></span><b>{tm.name}</b><Glyph name="more" size={20} color="#8e8e93" /></button>
              {tm.channels.map((ch) => <button key={ch} className="tc-ch" onClick={locked}>{ch}</button>)}
            </section>
          ))}
        </div>
      )}

      {tab === "agenda" && (
        <div className="tc-cal">
          {DAYS.map((d) => (
            <section key={d.d}>
              <h3>{d.d}</h3>
              {d.ev.map((e) => (
                <button key={e.title} className={`tc-ev ${e.cls ?? ""}`} onClick={locked}>
                  <span className="num">{e.h}</span>
                  <span className="grow"><b>{t(e.title)}</b><small>{e.st}</small></span>
                </button>
              ))}
            </section>
          ))}
          <p className="dc-note">{t("Les événements postérieurs au vendredi 27 novembre ne sont plus synchronisés.")}</p>
        </div>
      )}
    </DcScreen>
  );
}
