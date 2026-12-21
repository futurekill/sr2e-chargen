/** Jobs in their own process (docs/PLAN-sheet.md draft 3, docs/PLAN-portrait.md): one job, one answer, then exit. */
import { sheetModel, cardModel } from "./model.mjs";
import { renderSheet, SheetError, MAX_PAGES } from "./render.mjs";
import { stripModel } from "./strip.mjs";
import { vehicleSheetModel } from "./vehicle-model.mjs";
import { processPortrait, portraitJpeg } from "../portrait/process.mjs";
import { PortraitError } from "../portrait/check.mjs";

export const MAX_BYTES = 10 * 1024 * 1024;
export { MAX_PAGES };   // the cap itself is enforced while rendering (render.mjs)
const reply = (m) => process.send(m, () => process.exit(0));

process.once("message", async (msg) => {
  if (msg.job === "portrait") {
    try { const { webp, sha256 } = await processPortrait(Buffer.from(msg.input), msg.mime); reply({ webp, sha256, maxRSS: process.resourceUsage().maxRSS }); }
    catch (err) { reply(err instanceof PortraitError ? { error: err.message, status: err.status, code: err.code, user: true } : { error: "That image couldn't be read.", status: 422, code: "portrait-unreadable", user: true }); }
    return;
  }
  if (msg.job === "strips") {   // docs/PLAN-strip-sheet.md 2
    try {
      const out = await renderSheet({ title: "NPC strips", strips: msg.items.map(stripModel) }, { paper: msg.paper, font: msg.font, layout: "strips" });
      if (out.pdf.length > MAX_BYTES) throw new SheetError("These strips are too big to print — print fewer at a time.");
      reply({ pdf: out.pdf, pages: out.pages });
    } catch (err) { reply({ error: err instanceof SheetError ? err.message : "The strips couldn't be drawn.", user: err instanceof SheetError }); }
    return;
  }
  const { body, kind, paper, font, style, card, fitOnly, portrait } = msg;
  try {
    const vehicle = kind === "vehicle";   // docs/PLAN-vehicle-sheet.md 2
    const model = vehicle ? vehicleSheetModel(body) : card ? cardModel(body, card) : sheetModel(body);
    if (portrait && !card && !vehicle) model.portrait = await portraitJpeg(Buffer.from(portrait));
    const out = await renderSheet(model, { paper, font, style, layout: vehicle ? "vehicle" : null });
    if (out.pages > MAX_PAGES) throw new SheetError(`This sheet would be ${out.pages} pages; the limit is ${MAX_PAGES}.`);
    if (out.pdf.length > MAX_BYTES) throw new SheetError("This sheet is too big to print.");
    reply(fitOnly ? { fits: true, overflow: [] } : { pdf: out.pdf, pages: out.pages });
  } catch (err) {
    const user = err instanceof SheetError;
    if (fitOnly && user && err.overflow) reply({ fits: false, overflow: err.overflow, message: err.message });
    else reply({ error: user ? err.message : "The sheet couldn't be drawn.", user, overflow: err.overflow ?? null });
  }
});
