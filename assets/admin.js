import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import { getFirestore, collection, doc, onSnapshot, addDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
const cfg = window.STOPER;
const app = initializeApp(cfg.firebase);
const auth = getAuth(app);
const db = getFirestore(app);
let categories = [], items = [], settings = { ...cfg.defaultSettings };

function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3400); }
function sorted(arr) { return [...arr].sort((a, b) => (Number(a.sort || 999) - Number(b.sort || 999)) || String(a.name).localeCompare(String(b.name), "ar")); }
function catName(id) { const c = categories.find((x) => x.id === id); return c ? c.name : "بدون قسم"; }
function loginError(msg) { const w = $("loginWarn"); w.hidden = false; w.textContent = msg; }

function compressImage(file, maxDim) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("اختر ملف صورة صالحًا."));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, (maxDim || 900) / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      let data = canvas.toDataURL("image/jpeg", 0.82);
      if (data.length > 700000) data = canvas.toDataURL("image/jpeg", 0.6);
      if (data.length > 900000) return reject(new Error("الصورة كبيرة جدًا حتى بعد الضغط — استخدم رابط صورة بدلًا من الرفع."));
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("تعذّرت قراءة الصورة.")); };
    img.src = url;
  });
}
function bindImageField(inputId, fileId, previewId, maxDim) {
  const input = $(inputId), preview = $(previewId);
  const show = () => { preview.src = window.imgUrl(input.value) || window.FALLBACK_IMG; preview.onerror = () => preview.src = window.FALLBACK_IMG; };
  input.addEventListener("input", show); show();
  $(fileId).addEventListener("change", async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { input.value = await compressImage(file, maxDim); show(); toast("تم تجهيز الصورة المضغوطة — احفظ النموذج لتطبيقها."); }
    catch (err) { toast(err.message); }
    e.target.value = "";
  });
  return show;
}
const refreshItemPreview = bindImageField("itemImage", "itemFile", "itemPreview", 900);
const refreshCatPreview = bindImageField("catImage", "catFile", "catPreview", 900);
const refreshLogoPreview = bindImageField("setLogo", "logoFile", "logoPreview", 500);
const refreshCoverPreview = bindImageField("setCover", "coverFile", "coverPreview", 1400);

// ---- Auth: admin email only (also enforced by Firestore rules) ----
// Mobile browsers and in-app browsers often block the Google popup, so on
// touch devices we use the full-page redirect flow; desktop uses a popup
// and falls back to redirect if the popup is blocked or closed.
function googleProvider() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account", login_hint: cfg.adminEmail });
  return p;
}
async function startSignIn() {
  $("loginWarn").hidden = true;
  const btn = $("googleBtn"); btn.disabled = true; btn.textContent = "جارٍ تحويلك إلى جوجل…";
  try { await setPersistence(auth, browserLocalPersistence); } catch (e) {}
  const isTouch = window.matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isTouch) {
    try { await signInWithRedirect(auth, googleProvider()); return; }
    catch (e) { btn.disabled = false; loginError("تعذّر بدء تسجيل الدخول: " + (e.code || e.message) + " — جرّب فتح الرابط في متصفح كروم مباشرة."); return; }
  }
  try { await signInWithPopup(auth, googleProvider()); }
  catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") {
      try { await signInWithRedirect(auth, googleProvider()); return; } catch (e2) {}
    }
    btn.disabled = false; btn.textContent = "الدخول بحساب جوجل";
    loginError("تعذّر تسجيل الدخول: " + (e.code || e.message));
  }
}
$("googleBtn").onclick = startSignIn;
$("signOutBtn").onclick = () => signOut(auth);
getRedirectResult(auth).catch((e) => {
  if (e && e.code) loginError("تعذّر إكمال تسجيل الدخول: " + e.code + " — تأكد أنك اخترت حساب الأدمن " + cfg.adminEmail);
});
onAuthStateChanged(auth, async (user) => {
  if (user && (user.email || "").toLowerCase() === cfg.adminEmail.toLowerCase()) {
    $("loginBox").hidden = true; $("dashboard").hidden = false;
    $("adminEmail").textContent = "مسجّل كـ " + user.email + " — التعديلات تظهر على المنيو العام مباشرة.";
    startListeners(); initQr();
  } else {
    $("dashboard").hidden = true; $("loginBox").hidden = false;
    const btn = $("googleBtn"); btn.disabled = false;
    if (user) {
      loginError("دخلت بحساب " + user.email + " وهو غير مصرّح له. اضغط الزر واختر حساب الأدمن: " + cfg.adminEmail);
      await signOut(auth);
    }
  }
});

let listening = false;
function startListeners() {
  if (listening) return; listening = true;
  onSnapshot(collection(db, "categories"), (s) => { categories = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderAll(); });
  onSnapshot(collection(db, "menuItems"), (s) => { items = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderAll(); });
  onSnapshot(doc(db, "settings", "main"), (s) => {
    if (s.exists()) settings = { ...cfg.defaultSettings, ...s.data() };
    fillSettings(); renderStats();
  });
}

function renderStats() {
  $("statItems").textContent = items.length;
  $("statCats").textContent = categories.length;
  $("statOffers").textContent = items.filter((i) => Number(i.oldPrice) > Number(i.price)).length;
  $("statAvailable").textContent = items.filter((i) => i.available).length;
  $("seedCard").hidden = !(categories.length === 0 && items.length === 0);
}
function renderAll() { renderStats(); renderCatOptions(); renderItems(); renderCats(); }

function renderCatOptions() {
  const sel = $("itemCategory"); const current = sel.value;
  sel.innerHTML = sorted(categories).map((c) => `<option value="${window.esc(c.id)}">${window.esc(c.name)}</option>`).join("") || `<option value="">— أضف قسمًا أولًا —</option>`;
  if (current) sel.value = current;
}

function renderItems() {
  const q = ($("itemSearch").value || "").trim().toLowerCase();
  const list = sorted(items).filter((i) => !q || i.name.toLowerCase().includes(q));
  $("itemsList").innerHTML = list.length ? list.map((i) => `<div class="admin-line">
    <img src="${window.esc(window.imgUrl(i.image) || window.FALLBACK_IMG)}" onerror="this.src='${window.FALLBACK_IMG}'" alt="">
    <div class="admin-line-main"><h4>${window.esc(i.name)} ${i.available ? "" : "<span class='warn'>(غير متاح)</span>"}</h4>
    <div class="muted small">${window.esc(catName(i.categoryId))} • ${window.fmtPrice(i.price, settings.currency)}${Number(i.oldPrice) > Number(i.price) ? " • قبل العرض " + window.fmtPrice(i.oldPrice, settings.currency) : ""}</div>
    <div class="row-actions">
      <button class="btn ghost" data-edit-item="${window.esc(i.id)}">تعديل</button>
      <button class="btn ghost" data-toggle-item="${window.esc(i.id)}">${i.available ? "جعله غير متاح" : "جعله متاحًا"}</button>
      <button class="btn danger" data-del-item="${window.esc(i.id)}">حذف</button>
    </div></div></div>`).join("") : `<p class="muted">لا توجد أصناف بعد.</p>`;
  document.querySelectorAll("[data-edit-item]").forEach((b) => b.onclick = () => editItem(b.dataset.editItem));
  document.querySelectorAll("[data-del-item]").forEach((b) => b.onclick = async () => {
    const it = items.find((x) => x.id === b.dataset.delItem);
    if (confirm("حذف الصنف «" + (it ? it.name : "") + "» نهائيًا؟")) { await deleteDoc(doc(db, "menuItems", b.dataset.delItem)); toast("تم حذف الصنف."); }
  });
  document.querySelectorAll("[data-toggle-item]").forEach((b) => b.onclick = async () => {
    const it = items.find((x) => x.id === b.dataset.toggleItem);
    await updateDoc(doc(db, "menuItems", b.dataset.toggleItem), { available: !it.available });
    toast("تم تحديث توفر الصنف.");
  });
}
$("itemSearch").addEventListener("input", renderItems);

function resetItemForm() {
  $("itemForm").reset(); $("itemId").value = ""; $("itemAvailable").checked = true; $("itemSort").value = 99;
  $("itemFormTitle").textContent = "إضافة صنف جديد"; $("itemCancelBtn").hidden = true; refreshItemPreview();
}
function editItem(id) {
  const i = items.find((x) => x.id === id); if (!i) return;
  $("itemId").value = i.id; $("itemName").value = i.name || ""; $("itemCategory").value = i.categoryId || "";
  $("itemPrice").value = i.price ?? ""; $("itemOldPrice").value = i.oldPrice || "";
  $("itemDesc").value = i.description || ""; $("itemSort").value = i.sort ?? 99;
  $("itemAvailable").checked = !!i.available; $("itemImage").value = i.image || ""; refreshItemPreview();
  $("itemFormTitle").textContent = "تعديل: " + i.name; $("itemCancelBtn").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("itemCancelBtn").onclick = resetItemForm;
$("itemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const warn = $("itemWarn"); warn.hidden = true;
  const data = {
    name: $("itemName").value.trim(), categoryId: $("itemCategory").value,
    price: Number($("itemPrice").value), oldPrice: Number($("itemOldPrice").value || 0),
    description: $("itemDesc").value.trim(), sort: Number($("itemSort").value || 99),
    available: $("itemAvailable").checked, image: $("itemImage").value.trim(), updatedAt: serverTimestamp()
  };
  if (!data.name || !data.categoryId || !(data.price >= 0)) { warn.hidden = false; warn.textContent = "اكتب الاسم والقسم والسعر."; return; }
  if (data.oldPrice && data.oldPrice <= data.price) { warn.hidden = false; warn.textContent = "سعر ما قبل العرض يجب أن يكون أكبر من السعر الحالي، أو اتركه فارغًا."; return; }
  try {
    const id = $("itemId").value;
    if (id) await updateDoc(doc(db, "menuItems", id), data);
    else await addDoc(collection(db, "menuItems"), data);
    toast("تم حفظ الصنف ويظهر الآن على المنيو العام"); resetItemForm();
  } catch (err) { warn.hidden = false; warn.textContent = "تعذّر الحفظ: " + err.message; }
});

function renderCats() {
  $("catsList").innerHTML = categories.length ? sorted(categories).map((c) => `<div class="admin-line">
    <img src="${window.esc(window.imgUrl(c.image) || window.FALLBACK_IMG)}" onerror="this.src='${window.FALLBACK_IMG}'" alt="">
    <div class="admin-line-main"><h4>${window.esc(c.name)}</h4>
    <div class="muted small">${items.filter((i) => i.categoryId === c.id).length} صنف</div>
    <div class="row-actions">
      <button class="btn ghost" data-edit-cat="${window.esc(c.id)}">تعديل</button>
      <button class="btn danger" data-del-cat="${window.esc(c.id)}">حذف</button>
    </div></div></div>`).join("") : `<p class="muted">لا توجد أقسام بعد.</p>`;
  document.querySelectorAll("[data-edit-cat]").forEach((b) => b.onclick = () => {
    const c = categories.find((x) => x.id === b.dataset.editCat); if (!c) return;
    $("catId").value = c.id; $("catName").value = c.name || ""; $("catSort").value = c.sort ?? 99;
    $("catImage").value = c.image || ""; refreshCatPreview();
    $("catFormTitle").textContent = "تعديل قسم: " + c.name; $("catCancelBtn").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.querySelectorAll("[data-del-cat]").forEach((b) => b.onclick = async () => {
    const c = categories.find((x) => x.id === b.dataset.delCat);
    const count = items.filter((i) => i.categoryId === b.dataset.delCat).length;
    if (confirm("حذف القسم «" + (c ? c.name : "") + "»؟" + (count ? " يحتوي على " + count + " صنف سيظهرون في «أصناف أخرى»." : ""))) {
      await deleteDoc(doc(db, "categories", b.dataset.delCat)); toast("تم حذف القسم.");
    }
  });
}
function resetCatForm() {
  $("catForm").reset(); $("catId").value = ""; $("catSort").value = 99;
  $("catFormTitle").textContent = "إضافة قسم جديد"; $("catCancelBtn").hidden = true; refreshCatPreview();
}
$("catCancelBtn").onclick = resetCatForm;
$("catForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const warn = $("catWarn"); warn.hidden = true;
  const data = { name: $("catName").value.trim(), sort: Number($("catSort").value || 99), image: $("catImage").value.trim(), updatedAt: serverTimestamp() };
  if (!data.name) { warn.hidden = false; warn.textContent = "اكتب اسم القسم."; return; }
  try {
    const id = $("catId").value;
    if (id) await updateDoc(doc(db, "categories", id), data);
    else await addDoc(collection(db, "categories"), data);
    toast("تم حفظ القسم"); resetCatForm();
  } catch (err) { warn.hidden = false; warn.textContent = "تعذّر الحفظ: " + err.message; }
});

function fillSettings() {
  if (document.activeElement && $("settingsForm").contains(document.activeElement)) return;
  $("setName").value = settings.name || ""; $("setTagline").value = settings.tagline || "";
  $("setWhatsapp").value = settings.whatsapp || ""; $("setCurrency").value = settings.currency || "ج.م";
  $("setDelivery").value = settings.deliveryFee ?? 0; $("setMin").value = settings.minOrder ?? 0;
  $("setHours").value = settings.hours || ""; $("setOpen").checked = !!settings.isOpen;
  $("setLogo").value = settings.logoUrl || ""; $("setCover").value = settings.coverUrl || "";
  $("waPlaceholderWarn").hidden = String(settings.whatsapp || "").replace(/[^0-9]/g, "") !== "201000000000";
  refreshLogoPreview(); refreshCoverPreview();
  $("qrTitle").textContent = "امسح لعرض منيو " + (settings.name || "");
}
$("settingsForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const warn = $("settingsWarn"); warn.hidden = true;
  const wa = $("setWhatsapp").value.replace(/[^0-9]/g, "");
  if (wa.length < 10) { warn.hidden = false; warn.textContent = "اكتب رقم واتساب بصيغة دولية كاملة، مثال: 2010xxxxxxxx"; return; }
  const data = {
    name: $("setName").value.trim(), tagline: $("setTagline").value.trim(), whatsapp: wa,
    currency: $("setCurrency").value.trim() || "ج.م", deliveryFee: Number($("setDelivery").value || 0),
    minOrder: Number($("setMin").value || 0), hours: $("setHours").value.trim(), isOpen: $("setOpen").checked,
    logoUrl: $("setLogo").value.trim(), coverUrl: $("setCover").value.trim(), updatedAt: serverTimestamp()
  };
  try { await setDoc(doc(db, "settings", "main"), data, { merge: true }); toast("تم حفظ الإعدادات وتظهر على المنيو مباشرة"); }
  catch (err) { warn.hidden = false; warn.textContent = "تعذّر الحفظ: " + err.message; }
});

$("seedBtn").onclick = async () => {
  if (!confirm("نسخ البيانات التجريبية إلى قاعدة البيانات لتعديلها؟")) return;
  try {
    const batch = writeBatch(db);
    cfg.sampleCategories.forEach((c) => { const { id, ...rest } = c; batch.set(doc(db, "categories", id), rest); });
    cfg.sampleItems.forEach((i) => { const { id, ...rest } = i; batch.set(doc(db, "menuItems", id), rest); });
    batch.set(doc(db, "settings", "main"), { ...cfg.defaultSettings }, { merge: true });
    await batch.commit();
    toast("تم استيراد البيانات التجريبية — عدّلها الآن من الأقسام والإعدادات");
  } catch (err) { toast("تعذّر الاستيراد: " + err.message); }
};

document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
  document.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("active", x === b));
  document.querySelectorAll("[data-panel]").forEach((p) => p.hidden = p.dataset.panel !== b.dataset.tab);
  if (b.dataset.tab === "qr") drawQr();
});

function drawQr() {
  const url = $("qrUrl").value.trim() || cfg.publicUrl;
  $("qrUrlText").textContent = url;
  if (window.QRCode) window.QRCode.toCanvas($("qrCanvas"), url, { width: 560, margin: 2, color: { dark: "#123528", light: "#ffffff" } }, (err) => { if (err) toast("تعذّر إنشاء رمز QR"); });
}
function initQr() {
  const here = location.href.replace(/admin\.html.*$/, "");
  $("qrUrl").value = here.includes("github.io") || here.includes("pages.dev") ? here : cfg.publicUrl;
  drawQr();
}
$("qrUrl").addEventListener("input", drawQr);
$("qrDownload").onclick = () => {
  const a = document.createElement("a");
  a.download = "stoper-menu-qr.png"; a.href = $("qrCanvas").toDataURL("image/png"); a.click();
};
$("qrPrintBtn").onclick = () => window.print();
$("qrCopy").onclick = async () => { try { await navigator.clipboard.writeText($("qrUrl").value); toast("تم نسخ رابط المنيو"); } catch (e) { toast($("qrUrl").value); } };
