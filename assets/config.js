// STOPER Menu — shared configuration, sample data and helpers.
// Firebase web config is a public client identifier (not a secret);
// access is controlled by Firestore security rules + admin email check.
window.STOPER = {
  adminEmail: "kareememad12007925@gmail.com",
  publicUrl: "https://kareememad01.github.io/stoper-menu/",
  firebase: {
    apiKey: "AIzaSyAIcze_mmgGK0vU-UU-UJ4B1WzlEGqoHmc",
    authDomain: "stoper-menu.firebaseapp.com",
    projectId: "stoper-menu",
    storageBucket: "stoper-menu.firebasestorage.app",
    messagingSenderId: "1056100002198",
    appId: "1:1056100002198:web:2f06d5dbbc981ad23d95b7"
  },
  defaultSettings: {
    name: "مطعم وكافيه STOPER (تجريبي)",
    tagline: "أطباق شهية ومشروبات مميزة — اطلب من طاولتك عبر QR",
    logoUrl: "",
    coverUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80",
    whatsapp: "201000000000",
    deliveryFee: 30,
    minOrder: 100,
    hours: "يوميًا من 10 صباحًا حتى 2 بعد منتصف الليل",
    isOpen: true,
    currency: "ج.م"
  },
  sampleCategories: [
    { id: "burgers", name: "برجر وساندويتش", sort: 1, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80" },
    { id: "pizza", name: "بيتزا وباستا", sort: 2, image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80" },
    { id: "grill", name: "مشويات وأطباق رئيسية", sort: 3, image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80" },
    { id: "salads", name: "سلطات ومقبلات", sort: 4, image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80" },
    { id: "drinks", name: "مشروبات وقهوة", sort: 5, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80" },
    { id: "desserts", name: "حلويات", sort: 6, image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=800&q=80" }
  ],
  sampleItems: [
    { id: "classic-burger", categoryId: "burgers", name: "كلاسيك برجر لحم", description: "لحم بقري مشوي، جبن شيدر، خس وطماطم وصوص خاص في خبز بريوش.", price: 145, oldPrice: 180, available: true, sort: 1, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80" },
    { id: "chicken-burger", categoryId: "burgers", name: "تشيكن كرسبي برجر", description: "صدور دجاج مقرمشة، صوص رانش، مخلل وخس.", price: 120, oldPrice: 0, available: true, sort: 2, image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80" },
    { id: "club-sandwich", categoryId: "burgers", name: "كلوب ساندويتش", description: "دجاج مشوي، بيض، جبن وخضار طازجة مع بطاطس مقلية.", price: 110, oldPrice: 0, available: true, sort: 3, image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80" },
    { id: "margherita", categoryId: "pizza", name: "بيتزا مارجريتا", description: "صوص طماطم إيطالي، موزاريلا طازجة وريحان.", price: 160, oldPrice: 200, available: true, sort: 1, image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80" },
    { id: "alfredo", categoryId: "pizza", name: "باستا ألفريدو بالدجاج", description: "بيني بصوص كريمي، دجاج مشوي وبارميزان.", price: 155, oldPrice: 0, available: true, sort: 2, image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80" },
    { id: "mix-grill", categoryId: "grill", name: "ميكس جريل مشكل", description: "كباب وكفتة وشيش طاووق مع أرز وسلطة وطحينة.", price: 320, oldPrice: 380, available: true, sort: 1, image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80" },
    { id: "grilled-chicken", categoryId: "grill", name: "نصف فرخة مشوية", description: "متبلة على الفحم، تقدم مع أرز وخضار سوتيه.", price: 190, oldPrice: 0, available: false, sort: 2, image: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80" },
    { id: "caesar", categoryId: "salads", name: "سلطة سيزر بالدجاج", description: "خس روماني، دجاج مشوي، كروتون وبارميزان وصوص سيزر.", price: 95, oldPrice: 0, available: true, sort: 1, image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80" },
    { id: "fries", categoryId: "salads", name: "بطاطس مقلية بالجبن", description: "بطاطس ذهبية بصوص الجبن والهالبينو.", price: 65, oldPrice: 80, available: true, sort: 2, image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80" },
    { id: "latte", categoryId: "drinks", name: "آيس لاتيه", description: "إسبريسو مع حليب بارد وثلج.", price: 70, oldPrice: 0, available: true, sort: 1, image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80" },
    { id: "orange-juice", categoryId: "drinks", name: "عصير برتقال فريش", description: "برتقال طبيعي يعصر عند الطلب.", price: 55, oldPrice: 0, available: true, sort: 2, image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80" },
    { id: "mojito", categoryId: "drinks", name: "موهيتو ليمون نعناع", description: "ليمون ونعناع طازج مع صودا.", price: 60, oldPrice: 75, available: true, sort: 3, image: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=800&q=80" },
    { id: "cheesecake", categoryId: "desserts", name: "تشيز كيك فراولة", description: "تشيز كيك كريمي بصوص الفراولة.", price: 85, oldPrice: 0, available: true, sort: 1, image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80" },
    { id: "chocolate-cake", categoryId: "desserts", name: "كيكة شوكولاتة", description: "كيكة شوكولاتة غنية تقدم دافئة.", price: 75, oldPrice: 90, available: true, sort: 2, image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=800&q=80" }
  ]
};

// --- Helpers shared by menu + admin ---
window.esc = function (s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
// Accept direct image URLs and Google Drive share links.
window.imgUrl = function (u) {
  if (!u) return "";
  u = String(u).trim();
  var m = u.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/) || u.match(/drive\.google\.com\/open\?id=([A-Za-z0-9_-]+)/) || u.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
  if (u.indexOf("drive.google.com") > -1 && m) return "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1000";
  return u;
};
window.fmtPrice = function (n, currency) {
  var v = Number(n || 0);
  var s = (Math.round(v * 100) / 100).toLocaleString("ar-EG", { maximumFractionDigits: 2 });
  return s + " " + (currency || "ج.م");
};
window.FALLBACK_IMG = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80";
