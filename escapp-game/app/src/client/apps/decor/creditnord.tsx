"use client";

// Banque (Crédit Nordique, bible §6.4). Le relevé suit la bible et les autres applis : le Self
// de la Tour chaque midi de semaine (6,40 €, fermé le 11 novembre), les lunettes disco
// (Disco & Paillettes, 9,90 €, ven. 11:02), le solde de tout compte de Synergex (audit 01 §3.1),
// les commandes Ubair Eats des soirs de garde de Camille, le dentiste de jeudi, le loyer de
// 980 € prélevé le 5 (Agence Deûle Immo) dont Camille vire la moitié, l’abonnement Stravaille
// jamais résilié. Montants, enseignes et conseillère : [Ajout]. Aucune opération après le
// vendredi soir. Le solde affiché, le découvert et le plafond utilisé se calculent à partir
// des opérations : ils ne peuvent pas se contredire.
// Appli de décor : un seul écran crédible, rien qui ressemble à une énigme.
import "./creditnord.css";
import { useState } from "react";
import { sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, euros, Glyph, t, type GlyphName } from "./kit";
import type { DecorProps } from "./index";

type Kind = "carte" | "web" | "prlv" | "vir" | "dab";
type Cat = "resto" | "courses" | "sante" | "logement" | "revenu" | "abo" | "auto" | "shopping" | "beaute" | "especes" | "tel";
type Op = { d: string; label: string; kind: Kind; cat: Cat; n: number; note?: string };

const KIND: Record<Kind, string> = {
  carte: "Paiement par carte",
  web: "Paiement en ligne",
  prlv: "Prélèvement",
  vir: "Virement reçu",
  dab: "Retrait d’espèces",
};
const CAT: Record<Cat, { name: string; icon: GlyphName; color: string }> = {
  resto: { name: "Restauration", icon: "receipt", color: "#ff9f0a" },
  courses: { name: "Courses", icon: "card", color: "#64d2ff" },
  sante: { name: "Santé", icon: "heart", color: "#ff375f" },
  logement: { name: "Logement", icon: "home", color: "#0a84ff" },
  revenu: { name: "Revenus", icon: "arrows", color: "#30d158" },
  abo: { name: "Abonnements", icon: "record", color: "#5e5ce6" },
  auto: { name: "Auto et transports", icon: "bolt", color: "#ffd60a" },
  shopping: { name: "Shopping", icon: "gift", color: "#bf5af2" },
  beaute: { name: "Beauté", icon: "user", color: "#ac8e68" },
  especes: { name: "Espèces", icon: "euro", color: "#8e8e93" },
  tel: { name: "Téléphonie", icon: "bolt", color: "#ff9f0a" },
};

// Le Self de la Tour, chaque midi de semaine (le 11 novembre est férié).
const SELF_DAYS = ["30/10", "02/11", "03/11", "04/11", "05/11", "06/11", "09/11", "10/11", "12/11", "13/11", "16/11", "17/11", "18/11", "19/11", "20/11", "23/11", "24/11", "25/11", "26/11", "27/11"];
const SELF: Op[] = SELF_DAYS.map((d) => ({ d, label: "Le Self de la Tour", kind: "carte", cat: "resto", n: -6.4 }));

/** Opérations du compte courant depuis le salaire d’octobre (dans l’ordre chronologique). */
const RAW: Op[] = [
  { d: "30/10", label: "Nuage+ 50 Go", kind: "prlv", cat: "abo", n: -0.99 },
  { d: "31/10", label: "Hyper Nordis", kind: "carte", cat: "courses", n: -52.18 },
  { d: "02/11", label: "Hyper Nordis Carburants", kind: "carte", cat: "auto", n: -61.4 },
  { d: "03/11", label: "Camille Delattre", kind: "vir", cat: "revenu", n: 490, note: "« loyer moitié ❤️ »" },
  { d: "05/11", label: "Agence Deûle Immo", kind: "prlv", cat: "logement", n: -980, note: "Loyer novembre" },
  { d: "06/11", label: "Ubair Eats · Sushi Deûle", kind: "web", cat: "resto", n: -31.5 },
  { d: "07/11", label: "DAB Valmont Beffroi", kind: "dab", cat: "especes", n: -40 },
  { d: "09/11", label: "Hyper Nordis", kind: "carte", cat: "courses", n: -71.35 },
  { d: "10/11", label: "Mutuelle Nord-Sourire", kind: "prlv", cat: "sante", n: -32.5 },
  { d: "12/11", label: "Mousse & Moi", kind: "web", cat: "courses", n: -38.4, note: "Capsules" },
  { d: "14/11", label: "Ubair Eats · Pizza Beffroi", kind: "web", cat: "resto", n: -24.9 },
  { d: "16/11", label: "Stravaille Premium", kind: "prlv", cat: "abo", n: -7.99 },
  { d: "18/11", label: "Hyper Nordis", kind: "carte", cat: "courses", n: -46.12 },
  { d: "19/11", label: "Pharmacie du Beffroi", kind: "carte", cat: "sante", n: -7.8 },
  { d: "20/11", label: "Orangina Mobile", kind: "prlv", cat: "tel", n: -19.99 },
  { d: "21/11", label: "Kev Barbier", kind: "carte", cat: "beaute", n: -18 },
  { d: "23/11", label: "Ubair Eats · Friterie Chez Momo", kind: "web", cat: "resto", n: -14.4 },
  { d: "24/11", label: "Hyper Nordis", kind: "carte", cat: "courses", n: -38.62 },
  { d: "25/11", label: "Spotifaille Premium", kind: "prlv", cat: "abo", n: -11.99 },
  { d: "26/11", label: "Cabinet dentaire El Yazidi", kind: "carte", cat: "sante", n: -30 },
  { d: "26/11", label: "Ubair Eats · Friterie Chez Momo", kind: "web", cat: "resto", n: -16.8 },
  { d: "27/11", label: "Disco & Paillettes", kind: "web", cat: "shopping", n: -9.9, note: "Location" },
  { d: "27/11", label: "Synergex SAS", kind: "vir", cat: "revenu", n: 312.4, note: "Solde de tout compte" },
];

const BALANCE = 12.47;
const key = (d: string) => Number(d.slice(3, 5)) * 100 + Number(d.slice(0, 2));
/** Toutes les opérations, de la plus ancienne à la plus récente (tri stable : l’ordre du jour est gardé). */
const CHRONO: Op[] = [...SELF, ...RAW].map((o, i) => ({ o, i })).sort((a, b) => key(a.o.d) - key(b.o.d) || a.i - b.i).map((x) => x.o);
/** Solde au soir du 28 octobre, après le salaire (déduit du solde d’aujourd’hui). */
const OPENING = Math.round((BALANCE - CHRONO.reduce((s, o) => s + o.n, 0)) * 100) / 100;

/** Premier et dernier jour à découvert, d’après le solde de fin de journée. */
const OVERDRAFT = (() => {
  let bal = OPENING;
  let from: string | null = null;
  let to: string | null = null;
  const days = [...new Set(CHRONO.map((o) => o.d))];
  for (const d of days) {
    for (const o of CHRONO) if (o.d === d) bal += o.n;
    if (bal < 0) {
      from ??= d;
      to = d;
    }
  }
  return from && to ? { from, to } : null;
})();

/** Total payé par carte et en ligne en novembre (plafond de paiement). */
const CARD_NOV = -CHRONO.filter((o) => (o.kind === "carte" || o.kind === "web") && o.d.endsWith("/11")).reduce((s, o) => s + o.n, 0);

const WD = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MO = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « 26/11 » → « Jeudi 26 novembre » (année de la fiction : 2026). */
function dayLabel(d: string): string {
  const day = Number(d.slice(0, 2));
  const mo = Number(d.slice(3, 5));
  return `${WD[new Date(Date.UTC(2026, mo - 1, day)).getUTCDay()]} ${day === 1 ? "1er" : day} ${MO[mo - 1]}`;
}
const longDay = (d: string) => dayLabel(d).replace(/^\S+ /, "");
/** « 30 nov. » : la ligne « à venir » tient sur la largeur d’un téléphone. */
const MOIS_COURTS: Record<string, string> = { janvier: "janv.", février: "févr.", avril: "avr.", juillet: "juil.", septembre: "sept.", octobre: "oct.", novembre: "nov.", décembre: "déc." };
const shortDay = (d: string) => longDay(d).replace(/\p{L}+$/u, (m) => MOIS_COURTS[m] ?? m);

/** Journées d’opérations, de la plus récente à la plus ancienne. */
const DAYS: { day: string; ops: Op[] }[] = [];
for (const o of [...CHRONO].reverse()) {
  const label = dayLabel(o.d);
  const last = DAYS[DAYS.length - 1];
  if (last?.day === label) last.ops.push(o);
  else DAYS.push({ day: label, ops: [o] });
}

const UPCOMING: Op[] = [
  { d: "30/11", label: "Nuage+ 50 Go", kind: "prlv", cat: "abo", n: -0.99 },
  { d: "05/12", label: "Agence Deûle Immo", kind: "prlv", cat: "logement", n: -980, note: "Loyer décembre" },
];

const sub = (o: Op) => [KIND[o.kind], o.note ?? CAT[o.cat].name].join(" · ");

type Tab = "comptes" | "virements" | "cartes" | "conseiller";

export default function CreditNordDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("comptes");
  const [op, setOp] = useState<Op | null>(null);
  const [frozen, setFrozen] = useState(false);
  return (
    <DcScreen
      className="cn"
      tabs={
        <DcTabs
          accent="#e8c56a"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "comptes", label: "Comptes", icon: "euro" },
            { id: "virements", label: "Virements", icon: "arrows" },
            { id: "cartes", label: "Cartes", icon: "card" },
            { id: "conseiller", label: "Conseiller", icon: "chat", badge: 1 },
          ]}
        />
      }
    >
      <header className="cn-head">
        <span className="cn-logo" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 2l4.5 10.5h-9z" fill="#e8c56a" /><path d="M5 15h14v2H5zm1.5 3.5h11v2h-11z" fill="#e8c56a" opacity=".75" /></svg>
        </span>
        <span className="cn-hello">Bonjour Maxime</span>
        <Glyph name="bell" size={22} color="#fff" />
      </header>

      {tab === "comptes" && (
        <>
          <div className="cn-card">
            <small>Compte courant ·· 4417</small>
            <b className="num">{euros(BALANCE)}</b>
            <span>Solde disponible · M. Maxime Duroc</span>
            <div className="cn-acts">
              {(["Virement", "RIB", "Carte", "Plus"] as const).map((a, i) => (
                <button key={a} onClick={() => (i === 2 ? setTab("cartes") : i === 0 ? setTab("virements") : undefined)}>
                  <i><Glyph name={(["arrows", "doc", "card", "more"] as GlyphName[])[i]} size={20} color="#e8c56a" /></i>
                  {a}
                </button>
              ))}
            </div>
          </div>
          {OVERDRAFT && (
            <div className="cn-alert" role="note">
              <Glyph name="info" size={20} color="#ff9f0a" />
              <p>{t(`Votre compte a été débiteur du ${longDay(OVERDRAFT.from)} au ${longDay(OVERDRAFT.to)}. Des frais d’intervention peuvent s’appliquer.`)}</p>
            </div>
          )}

          <h3 className="cn-sec">À venir</h3>
          <div className="cn-list">
            {UPCOMING.map((o) => <OpRow key={o.d + o.label} o={o} onOpen={setOp} upcoming />)}
          </div>
          {DAYS.map((g) => (
            <section key={g.day}>
              <h3 className="cn-sec">{g.day}</h3>
              <div className="cn-list">
                {g.ops.map((o, i) => <OpRow key={i} o={o} onOpen={setOp} />)}
              </div>
            </section>
          ))}

          <h3 className="cn-sec">Épargne</h3>
          <div className="cn-list">
            <div className="cn-op"><span className="cn-ic" style={{ background: "#30d158" }}><Glyph name="euro" size={18} color="#fff" /></span><span className="grow"><b>Livret A ·· 0921</b><small>Taux 2,40 %</small></span><span className="cn-amt num">{euros(0.03)}</span></div>
          </div>
          <p className="dc-note">{t(`Opérations depuis le salaire d’octobre (solde ce soir-là : ${euros(OPENING)}). Solde au samedi 28 novembre.`)}</p>
        </>
      )}

      {tab === "virements" && (
        <>
          <h1 className="dc-h1">Virements</h1>
          <div className="dc-group">
            <button className="dc-row" onClick={() => void sysAlert({ title: "Solde insuffisant", message: t("Le solde disponible ne permet pas ce virement.") })}><span className="grow"><b>Nouveau virement</b></span><Glyph name="chevron" size={16} color="#636366" /></button>
            <div className="dc-row"><span className="grow"><b>Bénéficiaires</b><small>❤️ Camille Delattre · Maman · Agence Deûle Immo</small></span></div>
          </div>
          <p className="dc-sec">Derniers virements</p>
          <div className="dc-group">
            <div className="dc-row"><span className="grow"><b>Maman</b><small>{t("12 octobre · « pour les cierges 🙏 »")}</small></span><span className="end num">{euros(-20)}</span></div>
            <div className="dc-row"><span className="grow"><b>Jordan Vasseur</b><small>{t("5 septembre · « moules + vinyle »")}</small></span><span className="end num">{euros(-14)}</span></div>
          </div>
        </>
      )}

      {tab === "cartes" && (
        <>
          <h1 className="dc-h1">Cartes</h1>
          <div className={`cn-plastic${frozen ? " frozen" : ""}`} role="img" aria-label="Carte Nordique Classic se terminant par 4417">
            <span className="cn-pl-top"><b>CRÉDIT NORDIQUE</b><svg width="34" height="26" viewBox="0 0 34 26" aria-hidden><rect x="1" y="1" width="32" height="24" rx="5" fill="#d9b86a" /><path d="M1 9h10M1 17h10M23 9h10M23 17h10M11 1v24M23 1v24" stroke="#b8954a" strokeWidth="1.2" /></svg></span>
            <span className="cn-pl-num num">•••• •••• •••• 4417</span>
            <span className="cn-pl-bot"><span>M. MAXIME DUROC</span><span className="num">03/28</span></span>
          </div>
          <div className="dc-group" style={{ marginTop: 18 }}>
            <button className="dc-row" onClick={() => setFrozen(!frozen)}><span className="grow"><b>{frozen ? "Déverrouiller la carte" : "Verrouiller temporairement"}</b><small>{frozen ? "Carte verrouillée" : "Carte active"}</small></span><span className={`cn-sw${frozen ? " on" : ""}`} aria-hidden><i /></span></button>
            <div className="dc-row"><span className="grow"><b>Plafond de paiement</b><small>{t(`Utilisé ce mois-ci : ${euros(CARD_NOV)} sur 1\u202f500 €`)}</small></span></div>
            <div className="dc-row"><span className="grow"><b>Paiements en ligne</b><small>Activés</small></span></div>
          </div>
        </>
      )}

      {tab === "conseiller" && (
        <>
          <h1 className="dc-h1">Conseiller</h1>
          <div className="cn-adv">
            <span className="dc-av" style={{ width: 52, height: 52, fontSize: 19, background: "#3a5a8c" }}>SD</span>
            <span><b>Sophie Dufresnoy</b><small>Agence Valmont Beffroi · 03 53 01 61 10</small></span>
          </div>
          <div className="cn-msg">
            <small>Vendredi 27 novembre · 9:12</small>
            <p>{t(`Bonjour Monsieur Duroc, votre compte présente un solde débiteur depuis le ${OVERDRAFT ? longDay(OVERDRAFT.from) : "début du mois"}. Je vous propose un rendez-vous pour faire le point sur votre budget. Bien cordialement, Sophie Dufresnoy.`)}</p>
          </div>
          <div className="cn-msg old">
            <small>Mardi 13 octobre · 14:40</small>
            <p>{t("Bonjour Monsieur Duroc, avez-vous pensé à alimenter votre Livret A ? Même 10 € par mois, c’est un début ! Bien cordialement.")}</p>
          </div>
        </>
      )}

      {op && (
        <div className="dc-sheet-bg" onClick={() => setOp(null)}>
          <div className="dc-sheet cn-detail" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Détail de l’opération">
            <div className="dc-grab" />
            <span className="cn-ic big" style={{ background: CAT[op.cat].color }}><Glyph name={CAT[op.cat].icon} size={26} color="#fff" /></span>
            <b className="cn-dl">{op.label}</b>
            <span className={`cn-damt num${op.n > 0 ? " pos" : ""}`}>{euros(op.n, true)}</span>
            <div className="dc-group">
              <div className="dc-row"><span className="grow"><small>Date</small><b>{dayLabel(op.d)} 2026</b></span></div>
              <div className="dc-row"><span className="grow"><small>Type</small><b>{KIND[op.kind]}</b></span></div>
              <div className="dc-row"><span className="grow"><small>Catégorie</small><b>{CAT[op.cat].name}</b></span></div>
              {op.note && <div className="dc-row"><span className="grow"><small>Libellé</small><b>{t(op.note)}</b></span></div>}
              <div className="dc-row"><span className="grow"><small>Compte</small><b>Compte courant ·· 4417</b></span></div>
            </div>
          </div>
        </div>
      )}
    </DcScreen>
  );
}

function OpRow({ o, onOpen, upcoming }: { o: Op; onOpen: (o: Op) => void; upcoming?: boolean }) {
  return (
    <button className="cn-op" onClick={() => onOpen(o)}>
      <span className="cn-ic" style={{ background: CAT[o.cat].color }}><Glyph name={CAT[o.cat].icon} size={18} color="#fff" /></span>
      <span className="grow"><b>{o.label}</b><small>{t(upcoming ? `${KIND[o.kind]} à venir · ${shortDay(o.d)}` : sub(o))}</small></span>
      <span className={`cn-amt num${o.n > 0 ? " pos" : ""}`}>{euros(o.n, o.n > 0)}</span>
    </button>
  );
}
