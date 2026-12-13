const $ = s => document.querySelector(s);
const waLink = msg => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids); return n;
};

function enquire(p, index = 0) {
  const photos = photosOf(p);
  const which = photos.length > 1 ? `\nPhoto number: ${index + 1} of ${photos.length}` : "";
  const url = new URL(photos[index], location.href);
  const link = url.protocol.startsWith("http") ? `\nPhoto: ${url.href}` : "";
  window.open(waLink(`Hi, I am interested in this poster.\n${p.name} (${p.code})${which}${link}`), "_blank", "noopener");
}

function card(p) {
  const count = photosOf(p).length;
  const pic = el("button", { className: "pic", onclick: () => showPoster(p), ariaLabel: "View " + p.name },
    el("img", { src: p.image_url, alt: p.name, loading: "lazy" }));
  if (count > 1) pic.append(el("span", { className: "count", textContent: count + " photos" }));
  return el("article", { className: "card glass" }, pic,
    el("h3", { textContent: p.name }),
    el("small", { textContent: "Code " + p.code }),
    el("button", { className: "btn wa", textContent: "Enquire", onclick: () => enquire(p) }));
}

let posters = [], filter = "All";

function render() {
  const categories = [...new Set(posters.map(p => p.category))];
  if (!categories.includes(filter)) filter = "All";
  const list = posters.filter(p => filter === "All" || p.category === filter);
  $("#grid").replaceChildren(...list.map(card));
  if (!list.length) $("#grid").textContent = "New posters are coming soon. Message us on WhatsApp to ask.";
  $("#filters").replaceChildren(...["All", ...categories].map(c => el("button", {
    textContent: c, ariaPressed: String(c === filter),
    onclick: () => { filter = c; render(); }
  })));
}

  const viewer = $("#viewer"), deck = $("#viewer .deck");
const prev = $("#viewer .prev"), next = $("#viewer .next");
let current, index = 0, busy = false, startX = null, dragX = 0;

function layout() {
  const cards = [...deck.children], total = cards.length;
  cards.forEach((c, n) => {
    const depth = (n - index + total) % total;
    c.dataset.depth = Math.min(depth, 3);
    c.style.transform = "";
    c.setAttribute("aria-hidden", depth !== 0);
  });
  $("#viewer .hint").textContent = total > 1 ? `${index + 1} of ${total}. Swipe the card to see more.` : "";
}
const throwTo = (c, side) => c.style.transform = `translateX(${side * 130}%) rotate(${side * 20}deg)`;

function forward(side = -1) {
  const total = deck.children.length;
  if (busy || total < 2) return;
  busy = true;
  const top = deck.children[index];
  throwTo(top, side);
  top.classList.add("leaving");
  setTimeout(() => {
    top.classList.remove("leaving");
    index = (index + 1) % deck.children.length;
    layout(); busy = false;
  }, 260);
}
function back() {
  const total = deck.children.length;
  if (busy || total < 2) return;
  index = (index - 1 + total) % total;
  const card = deck.children[index];
  card.classList.add("still");
  card.dataset.depth = 0;
  throwTo(card, -1);
  card.offsetWidth;
  card.classList.remove("still");
  layout();
}

function showPoster(p) {
  current = p; index = 0; busy = false;
  const photos = photosOf(p);
  deck.replaceChildren(...photos.map(src =>
    el("figure", { className: "swipe" }, el("img", { src, alt: p.name, draggable: false }))));
  $("#viewer h3").textContent = p.name;
  $("#viewer small").textContent = `${p.category}, code ${p.code}`;
  prev.hidden = next.hidden = photos.length < 2;
  layout();
  viewer.showModal();
}

deck.onpointerdown = e => {
  if (busy || deck.children.length < 2) return;
  startX = e.clientX; dragX = 0;
  deck.setPointerCapture(e.pointerId);
  deck.children[index].classList.add("still");
};
deck.onpointermove = e => {
  if (startX === null) return;
  dragX = e.clientX - startX;
  deck.children[index].style.transform = `translateX(${dragX}px) rotate(${dragX / 18}deg)`;
};
deck.onpointerup = deck.onpointercancel = e => {
  if (startX === null) return;
  startX = null;
  deck.children[index].classList.remove("still");
  if (e.type === "pointerup" && Math.abs(dragX) > 80) forward(Math.sign(dragX));
  else layout();
};

prev.onclick = back;
next.onclick = () => forward();
viewer.onkeydown = e => { if (e.key === "ArrowLeft") back(); if (e.key === "ArrowRight") forward(); };
$("#viewer .close").onclick = () => viewer.close();
viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
$("#viewer .wa").onclick = () => enquire(current, index);

function decorate() {
  document.querySelectorAll("[data-wa]").forEach(a => {
    a.href = waLink(a.dataset.wa); a.target = "_blank"; a.rel = "noopener";
  });
  $("#insta").href = CONFIG.instagram;
  $("#city").textContent = CONFIG.city;
  $("#year").textContent = new Date().getFullYear();
  const menu = $(".menu"), links = $("#links");
  menu.onclick = () => menu.setAttribute("aria-expanded", links.classList.toggle("open"));
  links.onclick = () => { links.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); };
}
decorate();

Store.list()
  .then(data => { posters = data; render(); })
  .catch(err => { console.error(err); $("#grid").textContent = "Posters could not load: " + err.message; });