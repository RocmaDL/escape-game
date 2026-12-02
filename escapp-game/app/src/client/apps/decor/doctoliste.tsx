"use client";

// Rendez-vous médicaux (Doctoliste, bible §6.4). Bible : le dentiste, Dr El Yazidi, rue Pasteur,
// jeudi 26 novembre à 14:30 (§1.2, rappels mardi 24 et mercredi 25) ; le médecin traitant,
// Dr Vandamme, place du Marché, le seul à qui Max avoue ses cafés (§5) ; Mutuelle Nord-Sourire.
// Montant aligné sur le relevé Crédit Nordique : 30 € réglés au cabinet le 26. [Ajout] : le
// rendez-vous annulé d’octobre, la consultation du 2 février 2026, le contenu de l’ordonnance et
// du compte rendu, Camille en proche. Rien de la nuit. Appli de décor : rien qui ressemble à une
// énigme ; la date de naissance de Max n’apparaît nulle part (c’est le code du téléphone).
import "./doctoliste.css";
import { useState } from "react";
import { actionSheet, hud, sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, Glyph, Initials, t } from "./kit";
import type { DecorProps } from "./index";

interface Appt { id: string; day: string; time: string; who: string; spec: string; place: string; motif: string; state: "passé" | "annulé"; note?: string; color: string; ini: string }

const APPTS: Appt[] = [
  { id: "dent", day: "Jeudi 26 novembre 2026", time: "14:30", who: "Dr El Yazidi", spec: "Chirurgien-dentiste", place: "Cabinet dentaire El Yazidi, rue Pasteur, Valmont-sur-Deûle", motif: "Consultation de contrôle", state: "passé", note: "Pris le 15 octobre · Réglé au cabinet : 30,00 €", color: "#0596de", ini: "EY" },
  { id: "dent-oct", day: "Jeudi 15 octobre 2026", time: "17:45", who: "Dr El Yazidi", spec: "Chirurgien-dentiste", place: "Cabinet dentaire El Yazidi, rue Pasteur, Valmont-sur-Deûle", motif: "Consultation de contrôle", state: "annulé", note: "Annulé par vous · Motif : « Imprévu professionnel »", color: "#0596de", ini: "EY" },
  { id: "gen", day: "Lundi 2 février 2026", time: "18:30", who: "Dr Vandamme", spec: "Médecin généraliste", place: "Cabinet médical, place du Marché, Valmont-sur-Deûle", motif: "Consultation · Fatigue", state: "passé", note: "Médecin traitant", color: "#34a37a", ini: "V" },
];

/** Mois abrégés à la française, pour la pastille de date. */
const MOIS: Record<string, string> = { février: "févr.", octobre: "oct.", novembre: "nov." };

type Msg = { text: string; at: string; me?: boolean };
const THREADS: { id: string; who: string; color: string; ini: string; msgs: Msg[] }[] = [
  { id: "t-dent", who: "Cabinet dentaire El Yazidi", color: "#0596de", ini: "EY", msgs: [
    { text: "Votre rendez-vous approche : jeudi 26 novembre à 14:30 avec Dr El Yazidi.", at: "Mar. 24 nov., 9:00" },
    { text: "Le cabinet vous demande de confirmer votre présence. Sans réponse, le créneau pourra être proposé à un autre patient.", at: "Mar. 24 nov., 16:10" },
    { text: "Rappel : demain, jeudi 26 novembre à 14:30. Pensez à apporter votre carte Vitale et votre carte de mutuelle.", at: "Mer. 25 nov., 10:00" },
    { me: true, text: "Présence confirmée.", at: "Mer. 25 nov., 12:41" },
  ] },
  { id: "t-gen", who: "Dr Vandamme", color: "#34a37a", ini: "V", msgs: [
    { text: "Le cabinet sera fermé du jeudi 24 décembre au samedi 2 janvier inclus. En cas d’urgence, composez le 15.", at: "Lun. 16 nov., 8:30" },
  ] },
  { id: "t-doc", who: "Doctoliste", color: "#0b6aa2", ini: "D", msgs: [
    { text: "Vaccination contre la grippe : la campagne a commencé. Prenez rendez-vous chez votre médecin ou en pharmacie.", at: "Lun. 12 oct., 11:00" },
  ] },
];

interface Doc { id: string; title: string; from: string; at: string; kind: string; lines: string[] }
const DOCS: Doc[] = [
  { id: "cr", title: "Compte rendu de consultation", from: "Dr El Yazidi", at: "26 nov. 2026", kind: "Compte rendu", lines: [
    "Contrôle annuel. Détartrage effectué.",
    "Colorations importantes de l’émail, liées au café. Pas de carie.",
    "Conseil : réduire le café, ou au moins le boire avec une paille.",
    "Prochain contrôle dans six mois.",
  ] },
  { id: "fac", title: "Facture", from: "Cabinet dentaire El Yazidi", at: "26 nov. 2026", kind: "Facture", lines: [
    "Consultation et détartrage : 30,00 €.",
    "Réglé par carte au cabinet.",
    "Remboursement Mutuelle Nord-Sourire : en cours de traitement.",
  ] },
  { id: "ord", title: "Ordonnance", from: "Dr Vandamme", at: "2 févr. 2026", kind: "Ordonnance", lines: [
    "M. Maxime Duroc, 31 ans.",
    "1. Réduire la consommation de café. Le patient déclare 47 tasses par jour. Objectif : moins de dix.",
    "2. Vitamine D : une ampoule par mois pendant trois mois.",
    "3. Se coucher avant minuit, y compris le vendredi.",
    "Moins de café.",
  ] },
];

type Tab = "rdv" | "messages" | "documents" | "compte";

export default function DoctolisteDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("rdv");
  const [appt, setAppt] = useState<Appt | null>(null);
  const [thread, setThread] = useState<(typeof THREADS)[number] | null>(null);
  const [doc, setDoc] = useState<Doc | null>(null);

  const book = async () => {
    const r = await sysAlert({ title: "Aucune disponibilité", message: t("Les créneaux de mai 2027 ne sont pas encore ouverts. Voulez-vous être prévenu à leur ouverture ?"), actions: [
      { id: "non", label: "Plus tard", style: "cancel" }, { id: "oui", label: "Me prévenir", bold: true },
    ] });
    if (r === "oui") hud({ icon: "bell", text: "Alerte activée" });
  };

  return (
    <DcScreen className="dl" tabs={<DcTabs accent="#2fb3ff" value={tab} onChange={setTab} tabs={[
      { id: "rdv", label: "Rendez-vous", icon: "calendar" },
      { id: "messages", label: "Messages", icon: "chat" },
      { id: "documents", label: "Documents", icon: "doc" },
      { id: "compte", label: "Compte", icon: "user" },
    ]} />}>
      {tab === "rdv" && (
        <>
          <header className="dl-hero">
            <span className="dl-brand">Doctoliste</span>
            <b>Bonjour Maxime</b>
            <button className="dl-search" onClick={() => void actionSheet({ title: "Recherches récentes", actions: [
              { id: "dent", label: "Chirurgien-dentiste · Valmont-sur-Deûle" }, { id: "gen", label: "Médecin généraliste · Valmont-sur-Deûle" },
            ] }).then((r) => r && hud({ icon: "info", text: "Aucun créneau ce week-end" }))}><Glyph name="search" size={18} color="#6b7280" />Nom, spécialité, établissement</button>
          </header>
          <h2 className="dl-h2">À venir</h2>
          <div className="dl-empty"><Glyph name="calendar" size={28} color="#2fb3ff" /><span><b>Aucun rendez-vous à venir</b><small>Vos prochains rendez-vous apparaîtront ici.</small></span></div>
          <div className="dl-reco">
            <Initials text="EY" color="#0596de" size={40} />
            <span className="grow"><b>Contrôle dans six mois</b><small>{t("Dr El Yazidi recommande un prochain contrôle en mai 2027.")}</small></span>
            <button onClick={() => void book()}>Prendre RDV</button>
          </div>
          <h2 className="dl-h2">Passés</h2>
          {APPTS.map((a) => (
            <button key={a.id} className={`dl-appt${a.state === "annulé" ? " off" : ""}`} onClick={() => setAppt(a)}>
              <span className="dl-date"><b>{a.day.split(" ")[1]}</b><small>{MOIS[a.day.split(" ")[2]] ?? ""}</small></span>
              <span className="grow"><b>{a.who}</b><small>{a.spec} · {a.time}</small>{a.state === "annulé" && <em>Annulé</em>}</span>
              <Glyph name="chevron" size={16} color="#636366" />
            </button>
          ))}
        </>
      )}

      {tab === "messages" && (
        <>
          <h1 className="dc-h1">Messages</h1>
          <div className="dc-group">
            {THREADS.map((th) => { const last = th.msgs[th.msgs.length - 1]; return (
              <button key={th.id} className="dc-row" onClick={() => setThread(th)}>
                <Initials text={th.ini} color={th.color} size={42} />
                <span className="grow"><b>{th.who}</b><small className="dl-1l">{last.me ? "Vous : " : ""}{t(last.text)}</small></span>
                <span className="dl-when">{last.at.split(",")[0]}</span>
              </button>
            ); })}
          </div>
        </>
      )}

      {tab === "documents" && (
        <>
          <h1 className="dc-h1">Documents</h1>
          <div className="dc-group">
            {DOCS.map((d) => (
              <button key={d.id} className="dc-row" onClick={() => setDoc(d)}>
                <span className="dl-doc" aria-hidden><Glyph name="doc" size={20} color="#2fb3ff" /></span>
                <span className="grow"><b>{d.title}</b><small>{d.from} · {d.at}</small></span>
                <Glyph name="chevron" size={16} color="#636366" />
              </button>
            ))}
          </div>
          <p className="dc-note">{t("Documents partagés par vos soignants. Seuls vous et vos proches autorisés y ont accès.")}</p>
        </>
      )}

      {tab === "compte" && (
        <>
          <div className="dl-me"><Initials text="MD" color="#0596de" size={60} /><span><b>Maxime Duroc</b><small>06 39 98 14 03 · max.duroc@gmaille.fr</small></span></div>
          <p className="dc-sec">Santé</p>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Médecin traitant</b><small>Dr Vandamme · place du Marché</small></span></div>
            <div className="dc-row"><span className="grow"><b>Mutuelle</b><small>Mutuelle Nord-Sourire · Formule Essentielle</small></span></div>
          </div>
          <p className="dc-sec">Mes proches</p>
          <div className="dc-group">
            <div className="dc-row"><Initials text="CD" color="#ff375f" size={36} /><span className="grow"><b>Camille Delattre</b><small>Ajoutée le 1er septembre 2024</small></span></div>
            <button className="dc-row" onClick={() => hud({ icon: "info", text: "Disponible depuis le site" })}><span className="grow"><b className="dl-link">Ajouter un proche</b></span></button>
          </div>
          <p className="dc-sec">Préférences</p>
          <div className="dc-group">
            {["Rappels par SMS et notification", "Confidentialité", "Aide"].map((l) => <div key={l} className="dc-row"><span className="grow"><b>{l}</b></span><Glyph name="chevron" size={16} color="#636366" /></div>)}
          </div>
        </>
      )}

      {appt && (
        <div className="dc-sheet-bg" onClick={() => setAppt(null)}>
          <div className="dc-sheet dl-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Rendez-vous avec ${appt.who}`}>
            <div className="dc-grab" />
            <div className="dl-s-h"><Initials text={appt.ini} color={appt.color} size={56} /><b>{appt.who}</b><small>{appt.spec}</small></div>
            <div className="dc-group">
              <div className="dc-row"><Glyph name="calendar" size={20} color="#2fb3ff" /><span className="grow"><b>{appt.day}</b><small>{appt.time} · {appt.motif}</small></span></div>
              <div className="dc-row"><Glyph name="map" size={20} color="#2fb3ff" /><span className="grow"><b>Adresse</b><small>{appt.place}</small></span></div>
              {appt.note && <div className="dc-row"><Glyph name="info" size={20} color={appt.state === "annulé" ? "#ff453a" : "#2fb3ff"} /><span className="grow"><b>{appt.state === "annulé" ? "Rendez-vous annulé" : "Rendez-vous honoré"}</b><small>{t(appt.note)}</small></span></div>}
            </div>
            <button className="dl-cta" onClick={() => void book()}>Reprendre rendez-vous</button>
          </div>
        </div>
      )}

      {thread && (
        <div className="dc-sheet-bg" onClick={() => setThread(null)}>
          <div className="dc-sheet dl-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={thread.who}>
            <div className="dc-grab" />
            <b className="dl-t-h">{thread.who}</b>
            {thread.msgs.map((m, i) => <div key={i} className={`dl-bub${m.me ? " me" : ""}`}><p>{t(m.text)}</p><small>{m.at}</small></div>)}
          </div>
        </div>
      )}

      {doc && (
        <div className="dc-sheet-bg" onClick={() => setDoc(null)}>
          <div className="dc-sheet dl-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={doc.title}>
            <div className="dc-grab" />
            <div className="dl-paper">
              <span className="dl-p-h"><b>{doc.from}</b><small>Valmont-sur-Deûle · {doc.at}</small></span>
              <b className="dl-p-t">{doc.kind}</b>
              {doc.lines.map((l, i) => <p key={i} className={doc.id === "ord" && i === doc.lines.length - 1 ? "dl-hand" : ""}>{t(l)}</p>)}
            </div>
          </div>
        </div>
      )}
    </DcScreen>
  );
}
