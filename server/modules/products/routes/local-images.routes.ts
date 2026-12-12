import express from "express";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import type { AuthenticatedRequest } from "../../auth/auth.middleware.js";

export const localImageDirectory = path.resolve(".local/uploads/products");
export const localImagesRouter = express.Router();

localImagesRouter.post("/", express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "5mb" }), async (req, res, next) => {
  try {
    const bytes: Buffer = req.body;
    if (!Buffer.isBuffer(bytes) || bytes.length < 12) return res.status(400).json({ message: "Imagen inválida." });
    const extension = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png"
      : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ? "jpg"
      : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp" : null;
    if (!extension) return res.status(400).json({ message: "La imagen debe ser JPG, PNG o WEBP." });
    const companyId = (req as AuthenticatedRequest).auth!.companyId;
    const directory = path.join(localImageDirectory, companyId);
    await mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(path.join(directory, filename), bytes, { flag: "wx" });
    res.status(201).json({ path: filename, publicUrl: `/local-images/${companyId}/${filename}` });
  } catch (error) { next(error); }
});

localImagesRouter.delete("/:filename", async (req, res, next) => {
  if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(req.params.filename)) return res.status(400).json({ message: "Ruta inválida." });
  try {
    await unlink(path.join(localImageDirectory, (req as AuthenticatedRequest).auth!.companyId, req.params.filename));
    res.sendStatus(204);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return res.sendStatus(204);
    next(error);
  }
});

localImagesRouter.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if ((error as { type?: string }).type === "entity.too.large") {
    return res.status(413).json({ message: "La imagen no puede superar los 5 MB." });
  }
  next(error);
});
