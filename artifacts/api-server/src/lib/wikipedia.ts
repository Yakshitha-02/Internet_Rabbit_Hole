const REST = "https://en.wikipedia.org/api/rest_v1";
const ACTION = "https://en.wikipedia.org/w/api.php";
const UA = "InternetRabbitHole/1.0 (educational knowledge explorer)";

export interface WikiSummary {
  title: string;
  description: string;
  extract: string;
}

export interface WikiSearchResult {
  title: string;
  snippet: string;
}

/** Resolve the best-matching Wikipedia title for a free-text query. */
export async function searchTitle(query: string): Promise<string> {
  const url = `${ACTION}?action=opensearch&search=${encodeURIComponent(query)}&limit=1&namespace=0&format=json&origin=*`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const text = await res.text();
    const data = JSON.parse(text) as [string, string[]];
    return data[1]?.[0] ?? query;
  } catch {
    // Wikipedia rate limited or bad response — use query as-is
    return query;
  }
}

/** Get the summary for a single article via REST API. */
export async function getSummary(title: string): Promise<WikiSummary> {
  const url = `${REST}/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  try {
    const res = await fetch(url, { headers: { "Api-User-Agent": UA } });
    if (res.ok) {
      const d = await res.json() as { title: string; description?: string; extract?: string };
      return {
        title: d.title,
        description: d.description ?? "",
        extract: d.extract ?? `Explore ${d.title} on Wikipedia.`,
      };
    }
  } catch { /* fall through */ }
  return { title, description: "", extract: `Explore ${title} on Wikipedia.` };
}

/**
 * Search Wikipedia for articles related to `topic`.
 * Returns up to `limit` results with title + plain-text snippet.
 */
export async function searchRelated(topic: string, limit = 10): Promise<WikiSearchResult[]> {
  const url =
    `${ACTION}?action=query&list=search&srsearch=${encodeURIComponent(topic)}` +
    `&srlimit=${limit}&srnamespace=0&srprop=snippet&format=json&origin=*`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const text = await res.text();
    const data = JSON.parse(text) as { query?: { search?: { title: string; snippet: string }[] } };
    return (data.query?.search ?? []).map((r) => ({
      title: r.title,
      snippet: r.snippet.replace(/<[^>]+>/g, "").trim(),
    }));
  } catch {
    return [];
  }
}

/**
 * Batch-fetch 1-sentence descriptions for up to 20 titles using extracts.
 * Returns a Map<title, description>.
 */
export async function batchDescriptions(titles: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (titles.length === 0) return result;

  const joined = titles.map((t) => encodeURIComponent(t)).join("%7C"); // |
  const url =
    `${ACTION}?action=query&titles=${joined}` +
    `&prop=extracts&exintro=1&exsentences=2&explaintext=1&format=json&origin=*`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return result;
    const data = await res.json() as { query?: { pages?: Record<string, { title: string; extract?: string }> } };
    for (const page of Object.values(data.query?.pages ?? {})) {
      if (page.extract) result.set(page.title, page.extract.trim());
    }
  } catch { /* ignore */ }
  return result;
}

/** Get article sections for learning path construction. */
export async function getSections(title: string): Promise<{ heading: string; text: string }[]> {
  const url =
    `${ACTION}?action=parse&page=${encodeURIComponent(title)}` +
    `&prop=sections&format=json&origin=*`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return [];
    const data = await res.json() as { parse?: { sections?: { line: string; toclevel: number }[] } };
    return (data.parse?.sections ?? [])
      .filter((s) => s.toclevel === 1)
      .slice(0, 8)
      .map((s) => ({ heading: s.line.replace(/<[^>]+>/g, ""), text: "" }));
  } catch { return []; }
}

/** Get a random Wikipedia article summary. */
export async function getRandomSummary(): Promise<WikiSummary> {
  const url = `${REST}/page/random/summary`;
  try {
    const res = await fetch(url, { headers: { "Api-User-Agent": UA } });
    if (res.ok) {
      const d = await res.json() as { title: string; description?: string; extract?: string };
      return {
        title: d.title,
        description: d.description ?? "",
        extract: d.extract ?? `A fascinating article: ${d.title}`,
      };
    }
  } catch { /* fall through */ }
  // Fallback
  const fallbacks = ["Quantum mechanics", "Renaissance", "Mycology", "Byzantine Empire", "String theory"];
  const topic = fallbacks[Math.floor(Math.random() * fallbacks.length)];
  return { title: topic, description: "", extract: `Explore ${topic} on Wikipedia.` };
}

/** Return at most 2 sentences from an extract string. */
export function shortExtract(extract: string): string {
  const sentences = extract.split(/(?<=[.!?])\s+/);
  return sentences.slice(0, 2).join(" ").slice(0, 280);
}
