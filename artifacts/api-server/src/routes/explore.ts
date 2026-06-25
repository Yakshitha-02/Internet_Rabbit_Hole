import { Router, type IRouter } from "express";
import {
  ExploreTopicBody,
  ExploreTopicResponse,
  ExpandNodeBody,
  ExpandNodeResponse,
  GetRandomTopicResponse,
  GenerateLearningPathBody,
  GenerateLearningPathResponse,
} from "@workspace/api-zod";
import {
  searchTitle,
  getSummary,
  searchRelated,
  batchDescriptions,
  getSections,
  getRandomSummary,
  shortExtract,
} from "../lib/wikipedia";

const router: IRouter = Router();

const CATEGORIES = [
  "science", "history", "technology", "culture", "philosophy",
  "nature", "arts", "society", "mathematics", "geography",
];

function pickCategory(label: string): string {
  const hash = [...label].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return CATEGORIES[hash % CATEGORIES.length];
}

function radialLayout(count: number, radius: number, angleOffset = 0): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count + angleOffset;
    return { x: Math.round(radius * Math.cos(angle)), y: Math.round(radius * Math.sin(angle)) };
  });
}

// POST /explore
router.post("/explore", async (req, res): Promise<void> => {
  const parsed = ExploreTopicBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { topic } = parsed.data;

  // Resolve best Wikipedia title, then fetch summary + search results in parallel
  const wikiTitle = await searchTitle(topic);
  const [centralSummary, searchResults] = await Promise.all([
    getSummary(wikiTitle),
    searchRelated(topic, 12),
  ]);

  // Remove the central article itself from search results, take 8
  const filtered = searchResults
    .filter((r) => r.title.toLowerCase() !== wikiTitle.toLowerCase())
    .slice(0, 8);

  // Batch-fetch descriptions for all related titles
  const descriptions = await batchDescriptions(filtered.map((r) => r.title));

  const centralId = `node-central-${Date.now()}`;
  const centralNode = {
    id: centralId,
    label: centralSummary.title,
    description: shortExtract(centralSummary.extract),
    x: 0,
    y: 0,
    level: 0,
    category: pickCategory(topic),
  };

  const positions = radialLayout(filtered.length, 350);
  const relatedNodes = filtered.map((r, i) => {
    const desc = descriptions.get(r.title) ?? r.snippet;
    return {
      id: `node-${Date.now()}-${i}`,
      label: r.title,
      description: shortExtract(desc || `Related to ${wikiTitle}.`),
      x: positions[i]?.x ?? 0,
      y: positions[i]?.y ?? 0,
      level: 1,
      category: pickCategory(r.title),
    };
  });

  const edges = relatedNodes.map((n) => ({
    id: `edge-${centralId}-${n.id}`,
    source: centralId,
    target: n.id,
    label: "related to",
  }));

  res.json(ExploreTopicResponse.parse({ nodes: [centralNode, ...relatedNodes], edges }));
});

// POST /explore/expand
router.post("/explore/expand", async (req, res): Promise<void> => {
  const parsed = ExpandNodeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { nodeId, nodeLabel, existingNodeLabels = [] } = parsed.data;
  const existingSet = new Set(existingNodeLabels.map((l) => l.toLowerCase()));

  const searchResults = await searchRelated(nodeLabel, 15);
  const fresh = searchResults
    .filter((r) => !existingSet.has(r.title.toLowerCase()))
    .slice(0, 5);

  const descriptions = await batchDescriptions(fresh.map((r) => r.title));
  const ts = Date.now();
  const positions = radialLayout(fresh.length, 280, Math.random() * Math.PI);

  const newNodes = fresh.map((r, i) => {
    const desc = descriptions.get(r.title) ?? r.snippet;
    return {
      id: `node-${ts}-exp-${i}`,
      label: r.title,
      description: shortExtract(desc || `Related to ${nodeLabel}.`),
      x: positions[i]?.x ?? 0,
      y: positions[i]?.y ?? 0,
      level: 2,
      category: pickCategory(r.title),
    };
  });

  const edges = newNodes.map((n) => ({
    id: `edge-${nodeId}-${n.id}`,
    source: nodeId,
    target: n.id,
    label: "related to",
  }));

  res.json(ExpandNodeResponse.parse({ nodes: newNodes, edges }));
});

// GET /explore/random
router.get("/explore/random", async (_req, res): Promise<void> => {
  const summary = await getRandomSummary();
  res.json(GetRandomTopicResponse.parse({
    topic: summary.title,
    description: shortExtract(summary.extract),
  }));
});

// POST /explore/learning-path
router.post("/explore/learning-path", async (req, res): Promise<void> => {
  const parsed = GenerateLearningPathBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { topic } = parsed.data;
  const wikiTitle = await searchTitle(topic);
  const [summary, sections] = await Promise.all([getSummary(wikiTitle), getSections(wikiTitle)]);

  const LEVELS = ["Beginner", "Beginner", "Intermediate", "Intermediate", "Advanced", "Advanced", "Expert", "Expert"];
  const wikiBase = `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/ /g, "_"))}`;

  const steps = sections.length > 0
    ? sections.map((s, i) => ({
        step: i + 1,
        title: s.heading,
        description: `Study the "${s.heading}" section to deepen your understanding of ${wikiTitle}.`,
        level: LEVELS[i] ?? "Advanced",
        resources: [`${wikiBase}#${encodeURIComponent(s.heading.replace(/ /g, "_"))}`],
      }))
    : [{
        step: 1,
        title: `Introduction to ${topic}`,
        description: shortExtract(summary.extract),
        level: "Beginner",
        resources: [wikiBase],
      }];

  res.json(GenerateLearningPathResponse.parse({ topic: wikiTitle, steps }));
});

export default router;
