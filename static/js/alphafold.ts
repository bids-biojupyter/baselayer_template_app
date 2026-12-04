/** Fetching one model from the AlphaFold Protein Structure Database. */

const API = "https://alphafold.ebi.ac.uk/api/prediction";

/** The fields of an AlphaFold DB prediction entry that this app uses. */
export interface Prediction {
  uniprotAccession: string; // "P04637", or "P04637-2" for an isoform
  entryId: string; // "AF-P04637-F1"
  gene: string;
  uniprotDescription: string;
  latestVersion: number;
  uniprotStart: number;
  uniprotEnd: number;
  pdbUrl: string;
  cifUrl: string;
}

export interface Model {
  prediction: Prediction;
  pdb: string; // the structure file as text
}

/** The two fields the app cannot work without; the rest are only displayed. */
function isPrediction(value: unknown): value is Prediction {
  if (typeof value !== "object" || value === null) return false;
  return (
    "uniprotAccession" in value &&
    typeof value.uniprotAccession === "string" &&
    "pdbUrl" in value &&
    typeof value.pdbUrl === "string"
  );
}

/**
 * Pick the entry for the canonical sequence.
 *
 * The API returns a list: the canonical protein and its isoforms ("P04637-2", ...).
 * Taking the first item is not safe, so match the accession exactly.
 */
export function pickCanonical(
  entries: Prediction[],
  accession: string,
): Prediction | undefined {
  return entries.find((e) => e.uniprotAccession === accession);
}

/** Step 1: ask the API which files exist. Step 2: download the model file. */
export async function fetchModel(accession: string): Promise<Model> {
  const listResponse = await fetch(`${API}/${encodeURIComponent(accession)}`);
  if (listResponse.status === 404) {
    throw new Error(`AlphaFold DB has no model for ${accession}`);
  }
  if (!listResponse.ok) {
    throw new Error(`AlphaFold DB answered ${listResponse.status}`);
  }

  const body: unknown = await listResponse.json();
  const entries = Array.isArray(body) ? body.filter(isPrediction) : [];
  const prediction = pickCanonical(entries, accession);
  if (!prediction) {
    throw new Error(
      `No canonical entry for ${accession} among ${entries.length} results`,
    );
  }

  const fileResponse = await fetch(prediction.pdbUrl);
  if (!fileResponse.ok) {
    throw new Error(
      `Could not download ${prediction.pdbUrl} (${fileResponse.status})`,
    );
  }
  return { prediction, pdb: await fileResponse.text() };
}
