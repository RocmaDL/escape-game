import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { AutoTextarea } from "@/components/AutoTextarea";
import { SuggestRequest, requestSuggestion, useAiEnabled } from "@/utils/ai-client";

type WritingFieldProps = {
  label: string;
  /** Question guide affichée sous le libellé : elle aide à écrire sans IA. */
  question?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minRows?: number;
  /** Type de texte demandé à l’IA. */
  kind: SuggestRequest["kind"];
  /** Contexte de l’histoire envoyé à l’IA, calculé au moment de la demande. */
  getContext: () => string;
  /** Libellé précis de ce qu’il faut rédiger, si différent du libellé du champ. */
  task?: string;
  className?: string;
};

const TWEAKS = ["Plus court", "Plus mystérieux", "Plus concret", "Plus drôle"];

type Panel =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "result"; text: string }
  | { state: "error"; message: string };

export function WritingField({
  label,
  question,
  value,
  onChange,
  placeholder,
  minRows = 2,
  kind,
  getContext,
  task,
  className = "",
}: WritingFieldProps) {
  const id = useId();
  const aiEnabled = useAiEnabled();
  const [panel, setPanel] = useState<Panel>({ state: "idle" });
  const latest = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const ask = useCallback(
    async (instruction?: string) => {
      const ticket = ++latest.current;
      setPanel({ state: "loading" });
      const result = await requestSuggestion({
        kind,
        label: task ?? label,
        question,
        current: value,
        instruction,
        context: getContext(),
      });
      // Une réponse arrivée après une nouvelle demande, ou après la fermeture, est ignorée
      if (!mounted.current || ticket !== latest.current) return;
      setPanel(result.ok ? { state: "result", text: result.text } : { state: "error", message: result.error });
    },
    [kind, task, label, question, value, getContext]
  );

  const dismiss = () => {
    latest.current++;
    setPanel({ state: "idle" });
  };

  const accept = (mode: "replace" | "append") => {
    if (panel.state !== "result") return;
    onChange(mode === "append" && value.trim() ? `${value.trimEnd()} ${panel.text}` : panel.text);
    dismiss();
  };

  const busy = panel.state === "loading";

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-stone-800">
          {label}
        </label>
        <button
          type="button"
          onClick={() => ask()}
          disabled={!aiEnabled || busy}
          title={aiEnabled ? "Proposer un texte (rien n’est modifié sans votre accord)" : "L’aide par IA n’est pas activée sur ce site"}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-600 disabled:cursor-not-allowed disabled:text-stone-500 disabled:hover:bg-transparent"
        >
          {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
          {busy ? "Réflexion…" : "Suggérer"}
        </button>
      </div>

      {question && (
        <p id={`${id}-hint`} className="mt-0.5 text-xs leading-relaxed text-stone-600">
          {question}
        </p>
      )}

      <AutoTextarea
        id={id}
        value={value}
        minRows={minRows}
        placeholder={placeholder}
        aria-describedby={question ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm leading-relaxed text-stone-900 placeholder:text-stone-500 focus:border-amber-600 focus:outline-2 focus:outline-amber-600/30"
      />

      <div aria-live="polite">
        {panel.state === "result" && (
          <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-amber-900">Suggestion</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-stone-900">{panel.text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => accept("replace")}
                className="rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                {value.trim() ? "Remplacer mon texte" : "Utiliser"}
              </button>
              {value.trim() && (
                <button
                  type="button"
                  onClick={() => accept("append")}
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-600"
                >
                  Ajouter à la suite
                </button>
              )}
              <button
                type="button"
                onClick={() => ask()}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-600"
              >
                Autre idée
              </button>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Ignorer la suggestion"
                className="ml-auto inline-flex size-7 items-center justify-center rounded-lg text-stone-600 hover:bg-white focus-visible:outline-2 focus-visible:outline-amber-600"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Ajuster la suggestion">
              {TWEAKS.map((tweak) => (
                <button
                  key={tweak}
                  type="button"
                  onClick={() => ask(tweak)}
                  className="rounded-full border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-600"
                >
                  {tweak}
                </button>
              ))}
            </div>
          </div>
        )}

        {panel.state === "error" && (
          <div role="alert" className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">
            <span>{panel.message}</span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Fermer le message"
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-rose-700"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
