import { Router, type IRouter } from "express";
import { openai } from "../lib/openai";
import {
  ExploreTopicBody,
  ExploreTopicResponse,
  ExpandNodeBody,
  ExpandNodeResponse,
  GetRandomTopicResponse,
  GenerateLearningPathBody,
  GenerateLearningPathResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function radialLayout(
  centerX: number,
  centerY: number,
  count: number,
  radius: number,
  offset: number = 0
): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count + offset;
    return {
      x: Math.round(centerX + radius * Math.cos(angle)),
      y: Math.round(centerY + radius * Math.sin(angle)),
    };
  });
}

const CATEGORIES = [
  "science", "history", "technology", "culture", "philosophy",
  "nature", "arts", "society", "mathematics", "geography"
];

function pickCategory(label: string): string {
  const hash = [...label].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return CATEGORIES[hash % CATEGORIES.length];
}

router.post("/explore", async (req, res): Promise<void> => {
  const parsed = ExploreTopicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { topic } = parsed.data;

  const prompt = `You are a knowledge graph generator. For the topic "${topic}", generate a central node and exactly 8 related subtopic nodes.

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "central": {
    "label": "${topic}",
    "description": "2-sentence overview of ${topic}"
  },
  "related": [
    { "label": "Subtopic Name", "description": "1-2 sentence description", "relationship": "short relationship label" },
    ... (8 items)
  ]
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  let data: { central?: { label: string; description: string }; related?: { label: string; description: string; relationship: string }[] };
  try {
    data = JSON.parse(raw);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  const centralId = `node-central-${Date.now()}`;
  const centralNode = {
    id: centralId,
    label: data.central?.label ?? topic,
    description: data.central?.description ?? `Explore the topic of ${topic}`,
    x: 0,
    y: 0,
    level: 0,
    category: pickCategory(topic),
  };

  const related = data.related ?? [];
  const positions = radialLayout(0, 0, related.length, 350);

  const relatedNodes = related.map((r, i) => ({
    id: `node-${Date.now()}-${i}`,
    label: r.label,
    description: r.description,
    x: positions[i].x,
    y: positions[i].y,
    level: 1,
    category: pickCategory(r.label),
  }));

  const edges = relatedNodes.map((n, i) => ({
    id: `edge-${centralId}-${n.id}`,
    source: centralId,
    target: n.id,
    label: related[i]?.relationship ?? "related to",
  }));

  const result = ExploreTopicResponse.parse({
    nodes: [centralNode, ...relatedNodes],
    edges,
  });

  res.json(result);
});

router.post("/explore/expand", async (req, res): Promise<void> => {
  const parsed = ExpandNodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { nodeId, nodeLabel, parentTopic, existingNodeLabels = [] } = parsed.data;

  const existingList = existingNodeLabels.slice(0, 20).join(", ");
  const prompt = `You are a knowledge graph generator. Expand the node "${nodeLabel}" (part of a graph about "${parentTopic}").

Already existing nodes (do NOT repeat these): ${existingList}

Generate exactly 5 NEW related subtopics that are NOT already listed above.

Return ONLY valid JSON (no markdown):
{
  "related": [
    { "label": "Subtopic Name", "description": "1-2 sentence description", "relationship": "short relationship label" },
    ... (5 items)
  ]
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1200,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  let data: { related?: { label: string; description: string; relationship: string }[] };
  try {
    data = JSON.parse(raw);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  const related = data.related ?? [];
  const ts = Date.now();
  const positions = radialLayout(0, 0, related.length, 280, Math.random() * Math.PI);

  const newNodes = related.map((r, i) => ({
    id: `node-${ts}-exp-${i}`,
    label: r.label,
    description: r.description,
    x: positions[i].x,
    y: positions[i].y,
    level: 2,
    category: pickCategory(r.label),
  }));

  const edges = newNodes.map((n, i) => ({
    id: `edge-${nodeId}-${n.id}`,
    source: nodeId,
    target: n.id,
    label: related[i]?.relationship ?? "related to",
  }));

  const result = ExpandNodeResponse.parse({ nodes: newNodes, edges });
  res.json(result);
});

const RANDOM_TOPICS = [
  "Quantum Entanglement", "The Silk Road", "Mycorrhizal Networks", "Stoic Philosophy",
  "Black Holes", "The Byzantine Empire", "CRISPR Gene Editing", "Game Theory",
  "The Renaissance", "Dark Matter", "Alchemy", "The Mongol Empire",
  "Consciousness", "The Library of Alexandria", "Nuclear Fusion", "Cryptography",
  "The Ottoman Empire", "Bioluminescence", "String Theory", "The Industrial Revolution",
  "Artificial Neural Networks", "Ancient Egyptian Religion", "Plate Tectonics",
  "The Enlightenment", "Fermentation", "The Cold War", "Quantum Computing",
  "Ancient Roman Architecture", "Epigenetics", "The Space Race"
];

router.get("/explore/random", async (_req, res): Promise<void> => {
  const topic = RANDOM_TOPICS[Math.floor(Math.random() * RANDOM_TOPICS.length)];

  const prompt = `Give a 1-sentence teaser description for the topic "${topic}" that would make someone curious to explore it. Be vivid and intriguing. Return ONLY valid JSON: { "description": "..." }`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 150,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? '{"description":""}';
  let data: { description?: string };
  try {
    data = JSON.parse(raw);
  } catch {
    data = { description: `Discover the fascinating world of ${topic}` };
  }

  const result = GetRandomTopicResponse.parse({
    topic,
    description: data.description ?? `Discover the fascinating world of ${topic}`,
  });

  res.json(result);
});

router.post("/explore/learning-path", async (req, res): Promise<void> => {
  const parsed = GenerateLearningPathBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { topic } = parsed.data;

  const prompt = `Create a structured learning path for "${topic}" from absolute beginner to expert level.

Return ONLY valid JSON (no markdown):
{
  "steps": [
    {
      "step": 1,
      "title": "Step title",
      "description": "2-3 sentence description of what to learn and why",
      "level": "Beginner",
      "resources": ["Resource 1", "Resource 2"]
    },
    ... (6-8 steps total, progressing from Beginner through Intermediate to Advanced/Expert)
  ]
}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2500,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  let data: { steps?: { step: number; title: string; description: string; level: string; resources?: string[] }[] };
  try {
    data = JSON.parse(raw);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  const result = GenerateLearningPathResponse.parse({
    topic,
    steps: (data.steps ?? []).map((s) => ({
      step: s.step,
      title: s.title,
      description: s.description,
      level: s.level,
      resources: s.resources ?? [],
    })),
  });

  res.json(result);
});

export default router;
