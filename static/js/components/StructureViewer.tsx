import * as $3Dmol from "3dmol";
import {
  type SubmitEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { fetchModel, type Prediction } from "../alphafold";

import * as styles from "./StructureViewer.module.css";

/** Default - Shown when the URL names no protein: TP53. */
const DEFAULT_ACCESSION = "P04637";

// UniProt accession format, e.g. P04637 or A0A024R1R8.
const ACCESSION =
  /^(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})$/;

/** AlphaFold DB's confidence bands, highest first. A band applies above `above`. */
const CONFIDENCE_BANDS = [
  { above: 90, color: "#0053D6", label: "very high (over 90)" },
  { above: 70, color: "#65CBF3", label: "confident (70 to 90)" },
  { above: 50, color: "#FFDB13", label: "low (50 to 70)" },
] as const;
const LOWEST_BAND = { color: "#FF7D45", label: "very low (under 50)" } as const;

/** AlphaFold writes its per-residue confidence (pLDDT, 0 to 100) into the B-factor column. */
function plddtColor(atom: { b?: number }): string {
  const plddt = atom.b ?? 0;
  const band = CONFIDENCE_BANDS.find(({ above }) => plddt > above);
  return (band ?? LOWEST_BAND).color;
}

/** The query parameter that names the protein: /structure?accession=P04637 */
const ACCESSION_PARAM = "accession";

function accessionFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  const value = params.get(ACCESSION_PARAM)?.trim().toUpperCase();
  return value === undefined || value === "" ? DEFAULT_ACCESSION : value;
}

/** Keep the address bar in step with the model shown, so the page can be linked to. */
function putAccessionInUrl(accession: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set(ACCESSION_PARAM, accession);
  window.history.replaceState(null, "", url);
}

const DARK_SCHEME = "(prefers-color-scheme: dark)";
const FALLBACK_BACKGROUND = "#ffffff";

/**
 * The card colour from main.css, which differs between light and dark mode.
 *
 * 3Dmol 2.5.5 paints white when asked for a transparent canvas
 * (`backgroundAlpha: 0`), so the canvas is given the card's own colour.
 */
function surfaceColor(element: Element): string {
  const color = getComputedStyle(element).getPropertyValue("--surface").trim();
  return color || FALLBACK_BACKGROUND;
}

function describe(prediction: Prediction): string {
  return (
    `${prediction.gene} (${prediction.uniprotAccession}): ` +
    `${prediction.uniprotDescription}, residues ${prediction.uniprotStart} ` +
    `to ${prediction.uniprotEnd}, model v${prediction.latestVersion}`
  );
}

/** Replace whatever the viewer shows with one model, coloured by confidence. */
function show(viewer: $3Dmol.GLViewer, pdb: string): void {
  viewer.removeAllModels();
  viewer.addModel(pdb, "pdb");
  viewer.setStyle({}, { cartoon: { colorfunc: plddtColor } });
  viewer.zoomTo();
  viewer.render();
}

/**
 * Own one 3Dmol viewer for the lifetime of the component.
 *
 * 3Dmol draws into a canvas it adds to `element`; React only owns that element.
 * The viewer is kept in a ref, not in state, because it never drives a render.
 */
function useStructure(initialAccession: string) {
  const element = useRef<HTMLDivElement>(null);
  const viewer = useRef<$3Dmol.GLViewer | null>(null);
  // Counts loads, so that a slow answer cannot overwrite a newer one.
  const latestLoad = useRef(0);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (input: string) => {
    const accession = input.trim().toUpperCase();
    if (!ACCESSION.test(accession)) {
      setStatus(
        `"${accession}" is not a UniProt accession (for example ${DEFAULT_ACCESSION}).`,
      );
      return;
    }
    latestLoad.current += 1;
    const thisLoad = latestLoad.current;
    setLoading(true);
    setStatus(`Loading ${accession}…`);
    let message: string;
    try {
      const { prediction, pdb } = await fetchModel(accession);
      if (thisLoad !== latestLoad.current || !viewer.current) return;
      show(viewer.current, pdb);
      putAccessionInUrl(accession);
      message = describe(prediction);
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    if (thisLoad !== latestLoad.current) return;
    setStatus(message);
    setLoading(false);
  }, []);

  useEffect(() => {
    const container = element.current;
    if (!container) return undefined;
    // 3Dmol resizes the canvas itself when the element changes size.
    const created = $3Dmol.createViewer(container, {
      backgroundColor: surfaceColor(container),
    });
    viewer.current = created;
    const scheme = window.matchMedia(DARK_SCHEME);
    const repaint = () => {
      created.setBackgroundColor(surfaceColor(container), 1);
      created.render();
    };
    scheme.addEventListener("change", repaint);
    void load(initialAccession);
    return () => {
      scheme.removeEventListener("change", repaint);
      latestLoad.current += 1;
      created.clear();
      viewer.current = null;
      container.replaceChildren();
    };
  }, [initialAccession, load]);

  return { element, load, loading, status };
}

function ConfidenceLegend() {
  return (
    <ul className={styles.legend}>
      <li>Model confidence (pLDDT):</li>
      {[...CONFIDENCE_BANDS, LOWEST_BAND].map(({ color, label }) => (
        <li key={label}>
          <span className={styles.swatch} style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

function StructureViewer() {
  const [initialAccession] = useState(accessionFromUrl);
  const [accession, setAccession] = useState(initialAccession);
  const { element, load, loading, status } = useStructure(initialAccession);
  const inputId = useId();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void load(accession);
  };

  return (
    <section className="card">
      <h2>Protein structure</h2>
      <p>
        An AlphaFold model, downloaded from AlphaFold DB by the browser and
        drawn with 3Dmol.js. Drag to rotate, scroll to zoom.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor={inputId}>UniProt accession</label>
        <input
          className={styles.accession}
          id={inputId}
          onChange={(e) => {
            setAccession(e.target.value);
          }}
          spellCheck={false}
          type="text"
          value={accession}
        />
        <button disabled={loading} type="submit">
          Load
        </button>
        <span aria-live="polite" className={styles.status}>
          {status}
        </span>
      </form>

      <div
        className={styles.viewer}
        data-testid="structure-viewer"
        ref={element}
      />
      <ConfidenceLegend />
    </section>
  );
}

export default StructureViewer;
