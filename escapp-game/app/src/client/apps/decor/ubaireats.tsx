"use client";

// Livraison de repas (Ubair Eats, bible §6.4). Les commandes suivent le relevé du Crédit
// Nordique au centime : Friterie Chez Momo les soirs de garde de Camille (lun. 23 et jeu. 26,
// bible §4.3), Pizza Beffroi le sam. 14, Sushi Deûle le ven. 6 novembre. Toutes livrées vers
// 20 h ; rien pendant la soirée du 27. Adresse : Résidence du Beffroi (bible §2.1). [Ajout] : le
// détail des commandes, les livreurs, la note pour l’interphone, la carte des restaurants. À
// 7 h un samedi, presque tout est fermé, sauf la boulangerie. Appli de décor : un seul écran
// crédible, rien qui ressemble à une énigme.
import "./ubaireats.css";
import { useState } from "react";
import { hud, sysAlert } from "../../ui/alert";
import { DcScreen, DcTabs, euros, Glyph, t } from "./kit";
import type { DecorProps } from "./index";

interface Resto { id: string; name: string; kind: string; note: string; eta: string; fee: string; open: string; isOpen?: boolean; hue: [string, string]; emoji: string }

const RESTOS: Resto[] = [
  { id: "momo", name: "Friterie Chez Momo", kind: "Friterie · Spécialités du Nord", note: "4,7", eta: "15–25 min", fee: "Livraison 0,99 €", open: "Ouvre à 11:30", hue: ["#f2b33d", "#a35d00"], emoji: "🍟" },
  { id: "levain", name: "Boulangerie Au Levain", kind: "Boulangerie · Viennoiseries", note: "4,9", eta: "10–20 min", fee: "Livraison 1,49 €", open: "Ouvert · 7:00–19:30", isOpen: true, hue: ["#d9a066", "#7a4a1d"], emoji: "🥐" },
  { id: "pizza", name: "Pizza Beffroi", kind: "Pizzas · Au feu de bois", note: "4,5", eta: "25–35 min", fee: "Livraison 0,99 €", open: "Ouvre à 11:00", hue: ["#e04b2f", "#7d1d0e"], emoji: "🍕" },
  { id: "sushi", name: "Sushi Deûle", kind: "Japonais · Sushis", note: "4,6", eta: "30–40 min", fee: "Livraison 1,49 €", open: "Ouvre à 11:30", hue: ["#ff7a8a", "#8c2540"], emoji: "🍣" },
  { id: "beffroi", name: "Le P’tit Beffroi", kind: "Bistrot · Cuisine du marché", note: "4,8", eta: "30–45 min", fee: "Livraison 2,49 €", open: "Ouvre à 12:00", hue: ["#6b8f71", "#2b4a30"], emoji: "🍲" },
  { id: "poke", name: "Poké Valmont", kind: "Bowls · Healthy", note: "4,3", eta: "20–30 min", fee: "Livraison 0,99 €", open: "Ouvre à 11:00", hue: ["#3ec7a8", "#176b5a"], emoji: "🥗" },
];

type Line = { q: number; label: string; opt?: string; n: number };
interface Order { id: string; resto: string; day: string; date: string; delivered: string; courier: string; lines: Line[]; delivery: number; service: number; tip: number; total: number }

/** Commandes : totaux identiques au relevé Crédit Nordique (creditnord.tsx). */
const ORDERS: Order[] = [
  { id: "o4", resto: "momo", day: "Jeu. 26 nov.", date: "jeudi 26 novembre", delivered: "20:31", courier: "Samir", total: 16.8, delivery: 0.99, service: 1.51, tip: 1,
    lines: [{ q: 1, label: "Mitraillette fricadelle", opt: "Pain baguette, frites dedans", n: 7.5 }, { q: 1, label: "Frites moyennes", n: 3.2 }, { q: 1, label: "Sauce andalouse", n: 0.6 }, { q: 1, label: "Boisson 33 cl", opt: "Thé glacé pêche", n: 2 }] },
  { id: "o3", resto: "momo", day: "Lun. 23 nov.", date: "lundi 23 novembre", delivered: "20:22", courier: "Nadia", total: 14.4, delivery: 0.99, service: 1.71, tip: 1,
    lines: [{ q: 1, label: "Fricadelle", n: 2.9 }, { q: 1, label: "Grandes frites", n: 4.2 }, { q: 1, label: "Croquette au fromage", n: 2.4 }, { q: 1, label: "Sauce samouraï", n: 0.6 }, { q: 1, label: "Sauce américaine", n: 0.6 }] },
  { id: "o2", resto: "pizza", day: "Sam. 14 nov.", date: "samedi 14 novembre", delivered: "20:48", courier: "Théo", total: 24.9, delivery: 0.99, service: 1.51, tip: 0,
    lines: [{ q: 1, label: "Pizza Maroilles", opt: "Crème, maroilles, oignons", n: 12.5 }, { q: 1, label: "Pizza Reine", opt: "Sans champignons", n: 9.9 }] },
  { id: "o1", resto: "sushi", day: "Ven. 6 nov.", date: "vendredi 6 novembre", delivered: "20:05", courier: "Kevin", total: 31.5, delivery: 1.49, service: 2.61, tip: 0,
    lines: [{ q: 1, label: "Plateau Duo, 18 pièces", opt: "Pour deux", n: 24.9 }, { q: 2, label: "Soupe miso", n: 1.25 }] },
];

const CATS = [["🍟", "Friteries"], ["🍕", "Pizzas"], ["🍣", "Japonais"], ["🥐", "Boulangerie"], ["🥗", "Healthy"], ["🍰", "Desserts"], ["☕", "Café"]];
const byId = (id: string) => RESTOS.find((r) => r.id === id)!;

type Tab = "accueil" | "rechercher" | "commandes" | "compte";

export default function UbairEatsDecor({ args = [] }: DecorProps) {
  void args;
  const [tab, setTab] = useState<Tab>("accueil");
  const [order, setOrder] = useState<Order | null>(null);
  const [resto, setResto] = useState<Resto | null>(null);

  const reorder = (o: Order) => {
    const r = byId(o.resto);
    void sysAlert({ title: `${r.name} est fermé`, message: t(`${r.open}. Vous pouvez programmer votre commande pour plus tard.`), actions: [
      { id: "ok", label: "OK", bold: true },
    ] });
  };

  return (
    <DcScreen className="ue" tabs={<DcTabs accent="#06c167" value={tab} onChange={setTab} tabs={[
      { id: "accueil", label: "Accueil", icon: "home" },
      { id: "rechercher", label: "Rechercher", icon: "search" },
      { id: "commandes", label: "Commandes", icon: "receipt" },
      { id: "compte", label: "Compte", icon: "user" },
    ]} />}>
      <button className="ue-addr" onClick={() => setTab("compte")}>
        <small>Livrer maintenant</small>
        <b>Domicile · 27 rue des Tanneurs <span aria-hidden>▾</span></b>
      </button>

      {tab === "accueil" && (
        <>
          <button className="ue-search" onClick={() => setTab("rechercher")}><Glyph name="search" size={18} color="#8e8e93" />Plats, restaurants, cuisines</button>
          <div className="ue-cats">{CATS.map(([e, l]) => <span key={l}><i aria-hidden>{e}</i>{l}</span>)}</div>
          <div className="ue-promo">
            <b>Livraison offerte</b>
            <span>{t("Dès 15 € chez Friterie Chez Momo, jusqu’à dimanche.")}</span>
          </div>
          <h2 className="ue-h2">Commander à nouveau</h2>
          <div className="ue-hscroll">
            {ORDERS.slice(0, 3).map((o) => { const r = byId(o.resto); return (
              <button key={o.id} className="ue-again" onClick={() => setOrder(o)}>
                <span className="ue-ban" style={{ background: `linear-gradient(140deg, ${r.hue[0]}, ${r.hue[1]})` }} aria-hidden>{r.emoji}</span>
                <b>{r.name}</b><small>{o.day} · {euros(o.total)}</small>
              </button>
            ); })}
          </div>
          <h2 className="ue-h2">Près de chez vous</h2>
          {RESTOS.map((r) => <RestoCard key={r.id} r={r} onOpen={setResto} />)}
        </>
      )}

      {tab === "rechercher" && (
        <>
          <h1 className="dc-h1">Rechercher</h1>
          <button className="ue-search" onClick={() => hud({ icon: "info", text: "Aucun résultat à proximité" })}><Glyph name="search" size={18} color="#8e8e93" />Plats, restaurants, cuisines</button>
          <p className="dc-sec">Recherches récentes</p>
          <div className="dc-group">{["fricadelle", "pâtes au beurre", "sushi deûle", "gratin"].map((q) => <div key={q} className="dc-row"><Glyph name="search" size={16} color="#636366" /><span className="grow"><b>{q}</b></span></div>)}</div>
          <p className="dc-sec">Catégories</p>
          <div className="ue-grid">{CATS.map(([e, l]) => <span key={l}><i aria-hidden>{e}</i>{l}</span>)}</div>
        </>
      )}

      {tab === "commandes" && (
        <>
          <h1 className="dc-h1">Commandes</h1>
          <p className="dc-sec">Commandes passées</p>
          {ORDERS.map((o) => { const r = byId(o.resto); return (
            <div key={o.id} className="ue-order">
              <button className="ue-o-main" onClick={() => setOrder(o)}>
                <span className="ue-ban sm" style={{ background: `linear-gradient(140deg, ${r.hue[0]}, ${r.hue[1]})` }} aria-hidden>{r.emoji}</span>
                <span className="grow"><b>{r.name}</b><small>{o.lines.reduce((s, l) => s + l.q, 0)} articles · {euros(o.total)}</small><small>{o.day} · Livrée à {o.delivered}</small></span>
              </button>
              <div className="ue-o-acts"><button onClick={() => setOrder(o)}>Voir le reçu</button><button className="go" onClick={() => reorder(o)}>Commander à nouveau</button></div>
            </div>
          ); })}
          <p className="dc-note">{t("Les commandes des 90 derniers jours sont affichées.")}</p>
        </>
      )}

      {tab === "compte" && (
        <>
          <div className="ue-me"><b>Maxime</b><span>4 commandes ce mois-ci</span></div>
          <p className="dc-sec">Adresses enregistrées</p>
          <div className="dc-group">
            <div className="dc-row"><Glyph name="home" size={20} color="#06c167" /><span className="grow"><b>Domicile</b><small>{t("Résidence du Beffroi, bât. B, apt 32, 27 rue des Tanneurs, Valmont-sur-Deûle")}</small><small className="ue-inst">{t("Instructions : interphone en panne, appelez en bas, je descends. Ne pas sonner chez Mme Khelifi.")}</small></span></div>
            <div className="dc-row"><Glyph name="briefcase" size={20} color="#8e8e93" /><span className="grow"><b>Travail</b><small>Tour Synergie, parvis de la Synergie, 4e étage</small></span></div>
          </div>
          <p className="dc-sec">Paiement</p>
          <div className="dc-group">
            <div className="dc-row"><Glyph name="card" size={20} color="#e8c56a" /><span className="grow"><b>Crédit Nordique ·· 4417</b><small>Par défaut</small></span></div>
            <button className="dc-row" onClick={() => hud({ icon: "info", text: "Aucun code promo actif" })}><Glyph name="gift" size={20} color="#06c167" /><span className="grow"><b>Codes promo</b></span><Glyph name="chevron" size={16} color="#636366" /></button>
          </div>
          <p className="dc-sec">Compte</p>
          <div className="dc-group">
            {["Favoris", "Inviter des amis", "Aide", "Confidentialité"].map((l) => <div key={l} className="dc-row"><span className="grow"><b>{l}</b></span><Glyph name="chevron" size={16} color="#636366" /></div>)}
          </div>
        </>
      )}

      {order && (
        <div className="dc-sheet-bg" onClick={() => setOrder(null)}>
          <div className="dc-sheet ue-receipt" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Reçu de la commande">
            <div className="dc-grab" />
            <b className="ue-r-t">{byId(order.resto).name}</b>
            <small className="ue-r-s">{t(`Livrée le ${order.date} à ${order.delivered} par ${order.courier}`)}</small>
            <div className="dc-group">
              {order.lines.map((l, i) => <div key={i} className="dc-row"><span className="ue-q num">{l.q}×</span><span className="grow"><b>{l.label}</b>{l.opt && <small>{l.opt}</small>}</span><span className="end num">{euros(l.q * l.n)}</span></div>)}
            </div>
            <div className="ue-sum">
              <span><i>Sous-total</i><b className="num">{euros(order.lines.reduce((s, l) => s + l.q * l.n, 0))}</b></span>
              <span><i>Frais de livraison</i><b className="num">{euros(order.delivery)}</b></span>
              <span><i>Frais de service</i><b className="num">{euros(order.service)}</b></span>
              {order.tip > 0 && <span><i>Pourboire</i><b className="num">{euros(order.tip)}</b></span>}
              <span className="tot"><i>Total</i><b className="num">{euros(order.total)}</b></span>
              <small>Payé avec Crédit Nordique ·· 4417</small>
            </div>
            <button className="ue-cta" onClick={() => reorder(order)}>Commander à nouveau</button>
          </div>
        </div>
      )}

      {resto && (
        <div className="dc-sheet-bg" onClick={() => setResto(null)}>
          <div className="dc-sheet ue-resto" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={resto.name}>
            <span className="ue-ban big" style={{ background: `linear-gradient(140deg, ${resto.hue[0]}, ${resto.hue[1]})` }} aria-hidden>{resto.emoji}</span>
            <b className="ue-r-t">{resto.name}</b>
            <small className="ue-r-s">{resto.kind} · ★ {resto.note} · {resto.fee}</small>
            <span className={`ue-open${resto.isOpen ? " on" : ""}`}>{resto.open}</span>
            {resto.isOpen
              ? <button className="ue-cta" onClick={() => void sysAlert({ title: "Panier vide", message: "Ajoutez des articles pour passer commande." })}>Voir la carte</button>
              : <button className="ue-cta ghost" onClick={() => hud({ icon: "bell", text: "On vous prévient à l’ouverture" })}>Me prévenir à l’ouverture</button>}
          </div>
        </div>
      )}
    </DcScreen>
  );
}

function RestoCard({ r, onOpen }: { r: Resto; onOpen: (r: Resto) => void }) {
  return (
    <button className={`ue-resto-c${r.isOpen ? "" : " closed"}`} onClick={() => onOpen(r)}>
      <span className="ue-ban wide" style={{ background: `linear-gradient(140deg, ${r.hue[0]}, ${r.hue[1]})` }} aria-hidden>{r.emoji}{!r.isOpen && <em>{r.open}</em>}</span>
      <span className="ue-rc-h"><b>{r.name}</b><span className="ue-note">{r.note}</span></span>
      <small>{r.fee} · {r.eta}</small>
    </button>
  );
}
