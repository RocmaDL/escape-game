"use client";

import { useEffect, useRef, useState } from "react";
import type { ArticleItem, Attachment, DocItem, Item, StoryItem, VideoItem } from "@/shared/types";
import { fmtAgo } from "@/shared/fiction-date";
import { fictionMin, useGame, useView } from "../game";
import { close, go } from "../router";
import { NavBar, StatusBar } from "./common";
import { Ico } from "./icons";
import { typo } from "./typo";
import { Block } from "../apps/navigateur";

export function Paper({ doc }: { doc: DocItem }) {
  return (
    <article className={`paper${doc.face === "typewriter" ? " typewriter" : ""}`} aria-label={doc.title}>
      <div className="hd">{doc.header}</div>
      {doc.stamp && <div className="stampmark">{doc.stamp}</div>}
      <h3>{doc.title}</h3>
      {doc.subheader && <div className="sub">{doc.subheader}</div>}
      {doc.blocks.map((b, i) => {
        if (b.k === "p") return <p key={i}>{typo(b.text)}</p>;
        if (b.k === "h") return <h4 key={i}>{typo(b.text)}</h4>;
        if (b.k === "quote") return <blockquote key={i}>{typo(`« ${b.text} »`)}</blockquote>;
        if (b.k === "list") return <ul key={i}>{b.items.map((x) => <li key={x}>{typo(x)}</li>)}</ul>;
        return (
          <dl key={i}>
            {b.rows.map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt>
                <dd>{typo(v)}</dd>
              </div>
            ))}
          </dl>
        );
      })}
      {doc.signature && <div className="sig">{doc.signature}</div>}
    </article>
  );
}

export function VideoPlayer({ video, autoPlay = false }: { video: VideoItem; autoPlay?: boolean }) {
  const { media } = useGame();
  const [broken, setBroken] = useState(false);
  useView(video.id);
  if (video.mp4 && !broken) {
    return (
      <video className="vreal" src={media(`video:${video.id}`)} poster={media(video.poster)} controls playsInline autoPlay={autoPlay} preload="metadata" aria-label={`Vidéo : ${video.title}`} onError={() => setBroken(true)}>
        <track kind="captions" srcLang="fr" label="Français" default src={media(`vtt:${video.id}`)} />
      </video>
    );
  }
  return <FramePlayer video={video} autoPlay={autoPlay} />;
}

function FramePlayer({ video, autoPlay }: { video: VideoItem; autoPlay: boolean }) {
  const { media } = useGame();
  const [playing, setPlaying] = useState(autoPlay);
  const [i, setI] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const total = video.frames.reduce((a, f) => a + f.ms, 0);
  useEffect(() => {
    if (!playing) return;
    const start = Date.now() - elapsed;
    const t = setInterval(() => {
      const e = Date.now() - start;
      if (e >= total) {
        setPlaying(false);
        setElapsed(total);
        clearInterval(t);
        return;
      }
      setElapsed(e);
      let acc = 0;
      for (let k = 0; k < video.frames.length; k++) {
        acc += video.frames[k].ms;
        if (e < acc) {
          setI(k);
          break;
        }
      }
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);
  // préchargement
  useEffect(() => {
    video.frames.forEach((f) => {
      const im = new Image();
      im.src = media(f.media);
    });
  }, [video, media]);
  const f = video.frames[i];
  const toggle = () => {
    if (!playing && elapsed >= total) {
      setElapsed(0);
      setI(0);
    }
    setPlaying((p) => !p);
  };
  return (
    <div className="vplayer" role="group" aria-label={`Vidéo : ${video.title}`}>
      <img key={f.media + i} src={media(f.media)} alt={f.sub ?? video.title} />
      {video.audioOnly && playing && (
        <div className="audio-wave" aria-hidden>
          {[0, 1, 2, 3, 4].map((k) => <i key={k} style={{ animationDelay: `${k * 0.12}s` }} />)}
        </div>
      )}
      {(playing || elapsed > 0) && f.sub && <div className="sub" aria-live="polite">{f.sub}</div>}
      <div className="bar"><b style={{ width: `${(elapsed / total) * 100}%` }} /></div>
      <button className="ctrl" onClick={toggle} aria-label={playing ? "Pause" : "Lire la vidéo"}>
        {playing ? "" : elapsed >= total ? "↻" : "▶"}
      </button>
    </div>
  );
}

export function StoryViewer({ story, onClose }: { story: StoryItem; onClose: () => void }) {
  const { media, markSeen, state, now } = useGame();
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  useView(story.id);
  useEffect(() => markSeen(`story:${story.id}`), [story.id, markSeen]);
  useEffect(() => {
    setP(0);
    const start = Date.now();
    const t = setInterval(() => {
      const v = (Date.now() - start) / 6000;
      if (v >= 1) {
        clearInterval(t);
        if (i < story.frames.length - 1) setI(i + 1);
        else onClose();
      } else setP(v);
    }, 60);
    return () => clearInterval(t);
  }, [i, story.frames.length, onClose]);
  const f = story.frames[i];
  return (
    <div className="story" role="dialog" aria-label={`Story de ${story.account}`}>
      <div className="bars">
        {story.frames.map((_, k) => <i key={k}><b style={{ width: k < i ? "100%" : k === i ? `${p * 100}%` : 0 }} /></i>)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 12px 8px" }}>
        <span className="av" style={{ background: "#ff9f0a" }}>{story.account.charAt(0).toUpperCase()}</span>
        <b style={{ fontSize: 15 }}>{story.account}</b>
        <span className="small">{fmtAgo(story.at, fictionMin(state, now()))}</span>
        <button style={{ marginLeft: "auto", minWidth: 44, minHeight: 44 }} onClick={onClose} aria-label="Fermer la story"><Ico name="x" size={26} /></button>
      </div>
      <div className="img">
        <img src={media(f.media)} alt={f.caption ?? "Story"} />
        {f.sticker && <span className="stk">{f.sticker}</span>}
        {f.caption && <div className="cap">{f.caption}</div>}
        <button aria-label="Précédent" onClick={() => setI(Math.max(0, i - 1))} style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "35%" }} />
        <button aria-label="Suivant" onClick={() => (i < story.frames.length - 1 ? setI(i + 1) : onClose())} style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "65%" }} />
      </div>
    </div>
  );
}

export function ImageViewer({ src, alt, title, onClose }: { src: string; alt: string; title?: string; onClose: () => void }) {
  return (
    <div className="media-view" role="dialog" aria-label={alt}>
      <StatusBar />
      <NavBar title={title} onBack={onClose} backLabel="Fermer" />
      <div style={{ flex: 1, minHeight: 0, display: "grid", placeItems: "center" }}>
        <img src={src} alt={alt} style={{ maxHeight: "100%" }} />
      </div>
      <div className="home-ind" />
    </div>
  );
}

export function ArticleView({ a }: { a: ArticleItem }) {
  const { state, media } = useGame();
  useView(a.id);
  const also = Object.values(state.items)
    .filter((i): i is ArticleItem => i.kind === "article" && i.id !== a.id && i.site === a.site)
    .slice(0, 3);
  return (
    <article className="article">
      <div className="site">{a.site}</div>
      <div className="small">{a.section} · {a.date}</div>
      <h1>{a.title}</h1>
      {a.byline && <p className="byline">{a.byline}</p>}
      {a.lead && <p className="lead">{a.lead}</p>}
      {a.media && (
        <figure>
          <img src={media(a.media)} alt={a.mediaCaption ?? a.title} />
          {a.mediaCaption && <figcaption>{a.mediaCaption}</figcaption>}
        </figure>
      )}
      {a.blocks?.length ? <div className="nv-art">{a.blocks.map((b, i) => <Block key={i} b={b} />)}</div> : a.body.map((p, i) => <p key={i}>{p}</p>)}
      {also.length > 0 && (
        <section className="also" aria-label="À lire aussi">
          <h2>À lire aussi</h2>
          {also.map((o) => (
            <button key={o.id} type="button" onClick={() => go(`#/navigateur/${o.id}`)}>
              <b>{o.title}</b>
              <span>{o.section} · {o.date}</span>
            </button>
          ))}
        </section>
      )}
    </article>
  );
}

/** Pièce jointe dans un message ou un mail. */
export function AttachmentView({ a }: { a: Attachment }) {
  const { state, media } = useGame();
  if (a.type === "image") {
    return (
      <button className="att" onClick={() => go(`#/view/${a.item ?? `media:${a.media}`}`)} aria-label="Ouvrir la photo">
        <img src={media(a.media)} alt={a.caption ?? "Photo"} loading="lazy" />
      </button>
    );
  }
  if (a.type === "video") {
    const v = state.items[a.video] as VideoItem | undefined;
    if (!v) return null;
    return (
      <button className="att" onClick={() => go(`#/view/${v.id}`)} aria-label={`Lire la vidéo ${v.title}`}>
        <span className="play"><img src={media(v.poster)} alt="" loading="lazy" /></span>
        <span className="cap"><Ico name="play" size={18} /> {v.title} · {v.duration}</span>
      </button>
    );
  }
  if (a.type === "doc") {
    const d = state.items[a.doc] as DocItem | undefined;
    if (!d) return null;
    return (
      <button className="att doc" onClick={() => go(`#/view/${d.id}`)}>
        <span className="cap"><Ico name="doc" size={18} /> {d.title}</span>
      </button>
    );
  }
  if (a.type === "article") {
    const ar = state.items[a.article] as ArticleItem | undefined;
    if (!ar) return null;
    return (
      <button className="att link" onClick={() => go(`#/navigateur/${ar.id}`)}>
        {ar.media && <img src={media(ar.media)} alt="" loading="lazy" />}
        <span className="cap"><b>{ar.title}</b><span className="small">{ar.url}</span></span>
      </button>
    );
  }
  if (a.type === "story") {
    const s = state.items[a.story] as StoryItem | undefined;
    if (!s) return null;
    return (
      <button className="att" onClick={() => go(`#/instagrim/story/${s.id}`)}>
        <span className="play"><img src={media(s.frames[0].media)} alt="" loading="lazy" style={{ maxHeight: 200 }} /></span>
        <span className="cap">Story de {s.account} · {s.at}</span>
      </button>
    );
  }
  return null;
}

/** Visionneuse générique : #/view/<ref> (pièce du dossier, pièce jointe…). */
export function ItemViewer({ refId }: { refId: string }) {
  const { state, media } = useGame();
  const done = useRef(false);
  useView(refId.startsWith("media:") ? null : refId);

  useEffect(() => {
    if (done.current) return;
    if (refId.startsWith("thread:")) {
      done.current = true;
      const th = state.threads.find((t) => `thread:${t.id}` === refId);
      window.location.replace(`#/${th?.app ?? "messages"}/${refId.slice(7)}`);
    } else if (refId.startsWith("profile:")) {
      done.current = true;
      window.location.replace(`#/instagrim/profile/${refId.slice(8)}`);
    } else if (refId.startsWith("place:")) {
      done.current = true;
      window.location.replace(`#/mapz`);
    } else {
      const it = state.items[refId];
      const redirect: Partial<Record<Item["kind"], string>> = {
        story: `#/instagrim/story/${refId}`,
        mail: `#/gmaille/${refId}`,
        post: `#/facebouc/${refId}`,
        article: `#/navigateur/${refId}`,
        wifi: "#/reglages/wifi",
        gps: "#/mapz",
        note: "#/notes",
      };
      if (it && redirect[it.kind]) {
        done.current = true;
        window.location.replace(redirect[it.kind]!);
      }
    }
  }, [refId, state.items, state.threads]);

  if (refId.startsWith("media:")) {
    return <ImageViewer src={media(refId.slice(6))} alt="Photo" onClose={() => close()} />;
  }
  const it = state.items[refId];
  if (!it) {
    return (
      <div className="screen">
        <StatusBar />
        <NavBar onBack={() => close()} backLabel="Retour" />
        <p className="empty">Cette pièce n’est pas (encore) dans le téléphone.</p>
      </div>
    );
  }
  if (it.kind === "photo") return <ImageViewer src={media(it.media)} alt={it.title} title={it.title} onClose={() => close()} />;
  if (it.kind === "doc") {
    // Sans origine connue (lien direct, rechargement), Retour mène au mail qui porte la pièce.
    const mail = Object.values(state.items).find((m) => m.kind === "mail" && (m as { att?: { type: string; doc?: string }[] }).att?.some((a) => a.type === "doc" && a.doc === it.id));
    const docBack = () => close(mail ? `#/gmaille/${mail.id}` : "#/");
    return (
      <div className="screen" style={{ background: "#111" }}>
        <StatusBar />
        <NavBar title="Pièce" onBack={docBack} backLabel="Retour" />
        <div className="scroll" style={{ paddingTop: 8 }}>
          <Paper doc={it} />
        </div>
        <div className="home-ind" />
      </div>
    );
  }
  if (it.kind === "video") {
    return (
      <div className="screen">
        <StatusBar />
        <NavBar title={it.title} onBack={() => close()} backLabel="Retour" />
        <div className="scroll">
          <VideoPlayer video={it} autoPlay />
          <p className="small pad" style={{ marginTop: 12 }}>{it.at} · {it.duration}{it.audioOnly ? " · son et images fixes" : ""}</p>
        </div>
        <div className="home-ind" />
      </div>
    );
  }
  return <div className="screen"><div className="loading">…</div></div>;
}
