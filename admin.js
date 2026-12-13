const $ = s => document.querySelector(s);
  const add = $("#add");
  const say = t => $("#status").textContent = t;

  // Categories: the default ones plus any used by a poster
  const NEW = "__new";
  let categories = [...CATEGORIES];
  const tidy = name => categories.find(c => c.toLowerCase() === name.trim().toLowerCase()) || name.trim();

  function fill(select, selected) {
    select.replaceChildren(...categories.map(c => new Option(c)), new Option("+ New category", NEW));
    select.value = categories.includes(selected) ? selected : categories[0];
  }
  function toggleNew() {
    const isNew = add.category.value === NEW;
    $("#newbox").hidden = !isNew;
    add.newcategory.required = isNew;
  }
  add.category.onchange = toggleNew;

  // Resize the photo before uploading
  async function shrink(file) {
    const img = await createImageBitmap(file);
    const max = DEMO ? 600 : 1400;
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement("canvas"), { width: img.width * s, height: img.height * s });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, "image/jpeg", .82));
  }

  async function run(task, done) {
    say("Working…");
    try { await task(); await load(); say(done); }
    catch (e) { say("Could not finish: " + e.message); }
  }

  async function load() {
    const list = await Store.list();
    const next = Math.max(100, ...list.map(p => +p.code.replace(/\D/g, "") || 0)) + 1;
    add.code.value = "AW" + next;
    categories = [...new Set([...CATEGORIES, ...list.map(p => p.category)])];
    fill(add.category, add.category.value);
    toggleNew();
    $("#rows").replaceChildren(...list.map(row));
  }

  function row(p) {
    const div = Object.assign(document.createElement("div"), { className: "row glass" });
    const img = Object.assign(new Image(), { src: p.image_url, alt: p.code, title: photosOf(p).length + " photo(s)" });
    const name = Object.assign(document.createElement("input"), { value: p.name, ariaLabel: "Name of " + p.code });
    const cat = document.createElement("select");
    cat.ariaLabel = "Category of " + p.code;
    fill(cat, p.category);
    cat.onchange = () => {
      if (cat.value !== NEW) return;
      const name = tidy(prompt("New category name") || "");
      if (!name) return (cat.value = p.category);
      if (!categories.includes(name)) cat.add(new Option(name), cat.options.length - 1);
      cat.value = name;
    };
    const save = Object.assign(document.createElement("button"), { className: "btn", textContent: "Save" });
    save.onclick = () => run(() => Store.update(p.id, { name: name.value.trim() || p.name, category: cat.value }), "Saved");
    const del = Object.assign(document.createElement("button"), { className: "btn ghost", textContent: "Delete" });
    del.onclick = () => run(() => Store.remove(p), "Deleted");
    div.append(img, name, cat, save, del);
    return div;
  }

  add.onsubmit = e => {
    e.preventDefault();
    run(async () => {
      const data = { code: add.code.value.trim(), name: add.name.value.trim(), category: add.category.value === NEW ? tidy(add.newcategory.value) : add.category.value };
      if (!data.category) throw new Error("Type a category name.");
      const files = [...add.photo.files];
    if (files.length > 10) throw new Error("Choose 10 photos or fewer.");
    await Store.add(data, await Promise.all(files.map(shrink)));
      add.reset();
    }, "Poster added");
  };

  function show(loggedIn) {
    $("#login").hidden = loggedIn;
    $("#panel").hidden = !loggedIn;
    $("#logout").hidden = !loggedIn || DEMO;
    if (loggedIn) load().catch(e => say("Could not load: " + e.message));
  }

  $("#login").onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    const { error } = await db.auth.signInWithPassword({ email: f.email.value, password: f.password.value });
    if (error) return say("Login failed: " + error.message);
    say(""); f.reset(); show(true);
  };
  $("#logout").onclick = async () => { await db.auth.signOut(); show(false); };

  if (DEMO) { $("#demo").hidden = false; show(true); }
  else db.auth.getSession().then(({ data }) => show(!!data.session));