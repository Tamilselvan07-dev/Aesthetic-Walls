// Data layer: Supabase when configured, otherwise browser localStorage (demo)
const CATEGORIES = ["Cinema", "Sports", "Art", "Retro and cars"];

const DEMO = !(CONFIG.supabaseUrl && CONFIG.supabaseKey);
const db = DEMO ? null : window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
const KEY = "aw-posters";
const check = ({ data, error }) => { if (error) throw error; return data; };

function readLocal() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function writeLocal(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); }
  catch { throw new Error("Browser storage is full or blocked."); }
}
const toDataUrl = blob => new Promise(res => {
  const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob);
});

// All photos of a post (older posts have only image_url)
const photosOf = p => p.images && p.images.length ? p.images : [p.image_url];

const Store = {
  async list() {
    if (DEMO) return readLocal();
    return check(await db.from("posters").select("*").order("created_at", { ascending: false }));
  },
  async add({ code, name, category }, blobs) {
    if (DEMO) {
      const images = await Promise.all(blobs.map(toDataUrl));
      const item = { id: String(Date.now()), code, name, category, image_url: images[0], images };
      return writeLocal([item, ...readLocal()]);
    }
    const images = [];
    for (const [i, blob] of blobs.entries()) {
      const path = `${Date.now()}-${i}.jpg`;
      check(await db.storage.from("posters").upload(path, blob, { contentType: "image/jpeg" }));
      images.push(db.storage.from("posters").getPublicUrl(path).data.publicUrl);
    }
    check(await db.from("posters").insert({ code, name, category, image_url: images[0], images }));
  },
  async update(id, changes) {
    if (DEMO) return writeLocal(readLocal().map(p => p.id === id ? { ...p, ...changes } : p));
    check(await db.from("posters").update(changes).eq("id", id));
  },
  async remove(p) {
    if (DEMO) return writeLocal(readLocal().filter(x => x.id !== p.id));
    check(await db.from("posters").delete().eq("id", p.id));
    const files = photosOf(p).map(u => u.split("/storage/v1/object/public/posters/")[1]).filter(Boolean);
    if (files.length) await db.storage.from("posters").remove(files);
  }
};