import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import { getFirestore, collection, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const cfg = window.STOPER;
let settings = { ...cfg.defaultSettings };
let categories = [];
let items = [];
let liveSettings = false, liveCats = false, liveItems = false;
let activeCat = "all";
let search = "";
let cart = [];
try { cart = JSON.parse(localStorage.getItem("stoper-cart") || "[]"); } catch (e) { cart = []; }
let orderType = "delivery";
let sheetItem = null, sheetQty = 1;

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2600);
}
function isSample() { return !liveCats || categories.length === 0; }
function effectiveCats() { return categories.length ? categories : cfg.sampleCategories; }
function effectiveItems() { return items.length ? items : cfg.sampleItems; }
function cur() { return settings.currency || "ج.م"; }

function renderSettings() {
  document.title = settings.name + " | المنيو — STOPER";
  $("restName").textContent = settings.name;
  $("restTagline").textContent = settings.tagline || "";
  $("coverImg").src = window.imgUrl(settings.coverUrl) || window.FALLBACK_IMG;
  $("coverImg").onerror = () => { $("coverImg").src = window.FALLBACK_IMG; };
  const logo = $("logoImg");
  if (settings.logoUrl) { logo.src = window.imgUrl(settings.logoUrl); logo.hidden = false; }
  else { logo.src = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='#f2b33d'/><text x='50' y='68' font-size='56' text-anchor='middle' fill='#123528' font-family='Arial' font-weight='bold'>S</text></svg>"); logo.hidden = false; }
  const pill = $("openPill");
  pill.textContent = settings.isOpen ? "🟢 مفتوح الآن" : "🔴 مغلق الآن";
  pill.className = "pill " + (settings.isOpen ? "open" : "closed");
  $("hoursPill").textContent = "🕒 " + (settings.hours || "");
  $("deliveryPill").textContent = "🛵 توصيل " + window.fmtPrice(settings.deliveryFee, cur()) + (Number(settings.minOrder) > 0 ? " • حد أدنى " + window.fmtPrice(settings.minOrder, cur()) : "");
  $("closedBanner").hidden = !!settings.isOpen;
  $("sampleBanner").hidden = !isSample();
}

function sorted(arr) { return [...arr].sort((a, b) => (Number(a.sort || 999) - Number(b.sort || 999)) || String(a.name).localeCompare(String(b.name), "ar")); }

function renderCats() {
  const cats = sorted(effectiveCats());
  if (activeCat !== "all" && !cats.some((c) => c.id === activeCat)) activeCat = "all";
  $("catTabs").innerHTML = `<button class="cat-tab ${activeCat === "all" ? "active" : ""}" data-cat="all">الكل</button>` +
    cats.map((c) => `<button class="cat-tab ${activeCat === c.id ? "active" : ""}" data-cat="${window.esc(c.id)}">${window.esc(c.name)}</button>`).join("");
  $("catCards").innerHTML = cats.map((c) =>
    `<button class="cat-card" data-cat="${window.esc(c.id)}"><img loading="lazy" src="${window.esc(window.imgUrl(c.image) || window.FALLBACK_IMG)}" onerror="this.src='${window.FALLBACK_IMG}'" alt=""><span>${window.esc(c.name)}</span></button>`).join("");
  document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    activeCat = b.dataset.cat; renderCats(); renderItems();
    const sec = document.querySelector(`[data-section="${CSS.escape(activeCat)}"]`);
    if (sec && activeCat !== "all") sec.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

function itemCard(it) {
  const off = Number(it.oldPrice) > Number(it.price) && Number(it.oldPrice) > 0;
  const pct = off ? Math.round((1 - Number(it.price) / Number(it.oldPrice)) * 100) : 0;
  return `<article class="item ${it.available ? "" : "unavailable"}" data-item="${window.esc(it.id)}">
    <div class="item-img-wrap"><img class="item-img" loading="lazy" src="${window.esc(window.imgUrl(it.image) || window.FALLBACK_IMG)}" onerror="this.src='${window.FALLBACK_IMG}'" alt="${window.esc(it.name)}">
    ${off ? `<span class="badge">خصم ${pct}٪</span>` : ""}${it.available ? "" : `<span class="badge unavail">غير متاح</span>`}</div>
    <div class="item-body"><h3>${window.esc(it.name)}</h3><p class="item-desc">${window.esc(it.description || "")}</p>
    <div class="item-foot"><div><span class="price">${window.fmtPrice(it.price, cur())}</span>${off ? `<span class="old-price">${window.fmtPrice(it.oldPrice, cur())}</span>` : ""}</div>
    <button class="add-btn" data-add="${window.esc(it.id)}" ${it.available ? "" : "disabled"}>${it.available ? "+ أضف" : "غير متاح"}</button></div></div></article>`;
}

function renderItems() {
  const cats = sorted(effectiveCats());
  const all = sorted(effectiveItems());
  const q = search.trim().toLowerCase();
  const match = (it) => !q || (it.name + " " + (it.description || "")).toLowerCase().includes(q);
  let html = "", shown = 0;
  const showCats = activeCat === "all" ? cats : cats.filter((c) => c.id === activeCat);
  for (const c of showCats) {
    const list = all.filter((it) => it.categoryId === c.id && match(it));
    if (!list.length) continue;
    shown += list.length;
    html += `<section data-section="${window.esc(c.id)}"><h2 class="section-title">${window.esc(c.name)}</h2><div class="grid">${list.map(itemCard).join("")}</div></section>`;
  }
  const orphans = all.filter((it) => !cats.some((c) => c.id === it.categoryId) && match(it) && activeCat === "all");
  if (orphans.length) { shown += orphans.length; html += `<section><h2 class="section-title">أصناف أخرى</h2><div class="grid">${orphans.map(itemCard).join("")}</div></section>`; }
  $("menuSections").innerHTML = html;
  $("emptyState").hidden = shown > 0;
  $("loading").hidden = true;
  document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); addToCart(b.dataset.add, 1, ""); }));
  document.querySelectorAll("[data-item]").forEach((card) => card.addEventListener("click", () => openSheet(card.dataset.item)));
}

function renderAll() { renderSettings(); renderCats(); renderItems(); renderCart(); }

// ---- Cart ----
function saveCart() { localStorage.setItem("stoper-cart", JSON.stringify(cart)); }
function cartTotals() {
  const sub = cart.reduce((s, l) => s + Number(l.price) * l.qty, 0);
  const fee = orderType === "delivery" && cart.length ? Number(settings.deliveryFee || 0) : 0;
  return { sub, fee, total: sub + fee, count: cart.reduce((s, l) => s + l.qty, 0) };
}
function addToCart(id, qty, note) {
  const it = effectiveItems().find((x) => x.id === id);
  if (!it || !it.available) return;
  const key = id + "|" + (note || "");
  const line = cart.find((l) => l.key === key);
  if (line) line.qty += qty;
  else cart.push({ key, id, name: it.name, price: Number(it.price), image: it.image || "", qty, note: note || "" });
  saveCart(); renderCart(); toast("تمت إضافة " + it.name + " إلى السلة ✅");
}
function renderCart() {
  const t = cartTotals();
  $("cartFab").hidden = t.count === 0;
  $("cartCount").textContent = t.count;
  $("cartFabTotal").textContent = window.fmtPrice(t.sub, cur());
  $("cartEmpty").hidden = cart.length > 0;
  $("checkoutBox").hidden = cart.length === 0;
  $("cartItems").innerHTML = cart.map((l, i) => `<div class="cart-line">
    <img src="${window.esc(window.imgUrl(l.image) || window.FALLBACK_IMG)}" onerror="this.src='${window.FALLBACK_IMG}'" alt="">
    <div class="cart-line-main"><h4>${window.esc(l.name)}</h4>
    ${l.note ? `<div class="muted small">📝 ${window.esc(l.note)}</div>` : ""}
    <div class="price">${window.fmtPrice(l.price * l.qty, cur())}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
      <div class="qty"><button data-dec="${i}" aria-label="إنقاص">−</button><span>${l.qty}</span><button data-inc="${i}" aria-label="زيادة">+</button></div>
      <button class="remove-btn" data-remove="${i}">حذف</button></div></div></div>`).join("");
  $("subTotal").textContent = window.fmtPrice(t.sub, cur());
  $("deliveryRow").hidden = orderType !== "delivery";
  $("deliveryFeeVal").textContent = window.fmtPrice(t.fee, cur());
  $("grandTotal").textContent = window.fmtPrice(t.total, cur());
  const min = Number(settings.minOrder || 0);
  const warn = $("minOrderWarn");
  if (cart.length && min > 0 && t.sub < min) { warn.hidden = false; warn.textContent = "الحد الأدنى للطلب " + window.fmtPrice(min, cur()) + " — أضف أصنافًا بقيمة " + window.fmtPrice(min - t.sub, cur()) + " على الأقل."; }
  else warn.hidden = true;
  document.querySelectorAll("[data-inc]").forEach((b) => b.onclick = () => { cart[+b.dataset.inc].qty++; saveCart(); renderCart(); });
  document.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => { const i = +b.dataset.dec; cart[i].qty--; if (cart[i].qty < 1) cart.splice(i, 1); saveCart(); renderCart(); });
  document.querySelectorAll("[data-remove]").forEach((b) => b.onclick = () => { cart.splice(+b.dataset.remove, 1); saveCart(); renderCart(); });
}

// ---- Sheets ----
function showSheet(id) { $("overlay").hidden = false; $(id).hidden = false; document.body.style.overflow = "hidden"; }
function closeSheets() { $("overlay").hidden = true; $("itemSheet").hidden = true; $("cartSheet").hidden = true; document.body.style.overflow = ""; }
function openSheet(id) {
  sheetItem = effectiveItems().find((x) => x.id === id); if (!sheetItem) return;
  sheetQty = 1; $("qtyVal").textContent = "1"; $("sheetNote").value = "";
  $("sheetImg").src = window.imgUrl(sheetItem.image) || window.FALLBACK_IMG;
  $("sheetImg").onerror = () => { $("sheetImg").src = window.FALLBACK_IMG; };
  $("sheetName").textContent = sheetItem.name;
  $("sheetDesc").textContent = sheetItem.description || "";
  const off = Number(sheetItem.oldPrice) > Number(sheetItem.price);
  $("sheetPrice").innerHTML = window.fmtPrice(sheetItem.price, cur()) + (off ? ` <span class="old-price">${window.fmtPrice(sheetItem.oldPrice, cur())}</span>` : "");
  const btn = $("addToCartBtn");
  btn.disabled = !sheetItem.available;
  btn.textContent = sheetItem.available ? "أضف إلى السلة" : "غير متاح حاليًا";
  showSheet("itemSheet");
}
$("qtyPlus").onclick = () => { sheetQty = Math.min(99, sheetQty + 1); $("qtyVal").textContent = sheetQty; };
$("qtyMinus").onclick = () => { sheetQty = Math.max(1, sheetQty - 1); $("qtyVal").textContent = sheetQty; };
$("addToCartBtn").onclick = () => { if (sheetItem) { addToCart(sheetItem.id, sheetQty, $("sheetNote").value.trim()); closeSheets(); } };
$("cartFab").onclick = () => { renderCart(); showSheet("cartSheet"); };
$("overlay").onclick = closeSheets;
document.querySelectorAll("[data-close]").forEach((b) => b.onclick = closeSheets);

// ---- Search / filters ----
$("searchInput").addEventListener("input", (e) => { search = e.target.value; $("clearSearch").hidden = !search; renderItems(); });
$("clearSearch").onclick = () => { search = ""; $("searchInput").value = ""; $("clearSearch").hidden = true; renderItems(); };
$("resetFilters").onclick = () => { search = ""; $("searchInput").value = ""; activeCat = "all"; renderCats(); renderItems(); };

// ---- Order type + WhatsApp ----
function setOrderType(t) {
  orderType = t;
  $("segDelivery").classList.toggle("active", t === "delivery");
  $("segPickup").classList.toggle("active", t === "pickup");
  $("addressField").hidden = t !== "delivery";
  renderCart();
}
$("segDelivery").onclick = () => setOrderType("delivery");
$("segPickup").onclick = () => setOrderType("pickup");

$("whatsappBtn").onclick = () => {
  const warn = $("formWarn"); const fail = (m) => { warn.hidden = false; warn.textContent = m; };
  warn.hidden = true;
  if (!settings.isOpen) return fail("المطعم مغلق حاليًا، لا يمكن إرسال الطلب الآن.");
  if (!cart.length) return fail("سلتك فارغة.");
  const t = cartTotals();
  const min = Number(settings.minOrder || 0);
  if (min > 0 && t.sub < min) return fail("الحد الأدنى للطلب " + window.fmtPrice(min, cur()) + ".");
  const name = $("custName").value.trim();
  const phone = $("custPhone").value.trim();
  const address = $("custAddress").value.trim();
  if (!name) return fail("من فضلك اكتب الاسم.");
  if (!/^[+0-9][0-9\s-]{7,}$/.test(phone)) return fail("من فضلك اكتب رقم هاتف صحيح.");
  if (orderType === "delivery" && !address) return fail("من فضلك اكتب عنوان التوصيل.");
  const wa = String(settings.whatsapp || "").replace(/[^0-9]/g, "");
  if (wa.length < 10) return fail("رقم واتساب المطعم غير مضبوط بعد — تواصل مع المطعم مباشرة.");
  const lines = [];
  lines.push("🧾 طلب جديد من منيو " + settings.name);
  lines.push("--------------------------");
  cart.forEach((l, i) => {
    lines.push(`${i + 1}) ${l.name} × ${l.qty} = ${window.fmtPrice(l.price * l.qty, cur())}`);
    if (l.note) lines.push("   📝 " + l.note);
  });
  lines.push("--------------------------");
  lines.push("المجموع الفرعي: " + window.fmtPrice(t.sub, cur()));
  if (orderType === "delivery") lines.push("رسوم التوصيل: " + window.fmtPrice(t.fee, cur()));
  lines.push("💰 الإجمالي: " + window.fmtPrice(t.total, cur()));
  lines.push("");
  lines.push("👤 الاسم: " + name);
  lines.push("📱 الهاتف: " + phone);
  lines.push(orderType === "delivery" ? "🛵 توصيل إلى: " + address : "🏪 استلام من المحل");
  const note = $("orderNote").value.trim();
  if (note) lines.push("📝 ملاحظات: " + note);
  const url = "https://wa.me/" + wa + "?text=" + encodeURIComponent(lines.join("\n"));
  window.open(url, "_blank");
};

// ---- Live data (falls back to clearly-labelled sample data) ----
renderAll();
try {
  const app = initializeApp(cfg.firebase);
  const db = getFirestore(app);
  onSnapshot(doc(db, "settings", "main"), (snap) => {
    if (snap.exists()) { settings = { ...cfg.defaultSettings, ...snap.data() }; liveSettings = true; }
    renderAll();
  }, () => renderAll());
  onSnapshot(collection(db, "categories"), (snap) => {
    categories = snap.docs.map((d) => ({ id: d.id, ...d.data() })); liveCats = true; renderAll();
  }, () => renderAll());
  onSnapshot(collection(db, "menuItems"), (snap) => {
    items = snap.docs.map((d) => ({ id: d.id, ...d.data() })); liveItems = true; renderAll();
  }, () => renderAll());
} catch (e) { renderAll(); }
