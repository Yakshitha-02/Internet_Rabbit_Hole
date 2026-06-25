import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, savedMapsTable } from "@workspace/db";
import {
  SaveMapBody,
  GetMapParams,
  DeleteMapParams,
  ShareMapParams,
  GetSharedMapParams,
  ListMapsResponse,
  SaveMapResponse,
  GetMapResponse,
  ShareMapResponse,
  GetSharedMapResponse,
} from "@workspace/api-zod";
import crypto from "node:crypto";

const router: IRouter = Router();

router.get("/maps", async (_req, res): Promise<void> => {
  const maps = await db
    .select()
    .from(savedMapsTable)
    .orderBy(savedMapsTable.createdAt);

  const result = ListMapsResponse.parse(
    maps.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    }))
  );
  res.json(result);
});

router.post("/maps", async (req, res): Promise<void> => {
  const parsed = SaveMapBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [map] = await db
    .insert(savedMapsTable)
    .values({
      title: parsed.data.title,
      rootTopic: parsed.data.rootTopic ?? null,
      graphData: parsed.data.graphData,
    })
    .returning();

  const result = SaveMapResponse.parse({
    ...map,
    createdAt: map.createdAt.toISOString(),
    updatedAt: map.updatedAt.toISOString(),
  });
  res.status(201).json(result);
});

router.get("/maps/shared/:token", async (req, res): Promise<void> => {
  const params = GetSharedMapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [map] = await db
    .select()
    .from(savedMapsTable)
    .where(eq(savedMapsTable.shareToken, params.data.token));

  if (!map) {
    res.status(404).json({ error: "Map not found" });
    return;
  }

  const result = GetSharedMapResponse.parse({
    ...map,
    createdAt: map.createdAt.toISOString(),
    updatedAt: map.updatedAt.toISOString(),
  });
  res.json(result);
});

router.get("/maps/:id", async (req, res): Promise<void> => {
  const params = GetMapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [map] = await db
    .select()
    .from(savedMapsTable)
    .where(eq(savedMapsTable.id, params.data.id));

  if (!map) {
    res.status(404).json({ error: "Map not found" });
    return;
  }

  const result = GetMapResponse.parse({
    ...map,
    createdAt: map.createdAt.toISOString(),
    updatedAt: map.updatedAt.toISOString(),
  });
  res.json(result);
});

router.delete("/maps/:id", async (req, res): Promise<void> => {
  const params = DeleteMapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(savedMapsTable)
    .where(eq(savedMapsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Map not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/maps/:id/share", async (req, res): Promise<void> => {
  const params = ShareMapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(savedMapsTable)
    .where(eq(savedMapsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Map not found" });
    return;
  }

  const token = existing.shareToken ?? crypto.randomBytes(12).toString("hex");

  if (!existing.shareToken) {
    await db
      .update(savedMapsTable)
      .set({ shareToken: token })
      .where(eq(savedMapsTable.id, params.data.id));
  }

  const domains = process.env.REPLIT_DOMAINS?.split(",")[0] ?? "localhost";
  const url = `https://${domains}/shared/${token}`;

  const result = ShareMapResponse.parse({ token, url });
  res.json(result);
});

export default router;
