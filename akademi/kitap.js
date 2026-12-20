/* WHITEWOLVES · Akademi kitabı (Furkan, 2026-12-15: "Evet, kur"; 2026-12-19: "Evet, devam et").
   Akademi sekmesinin içi, sayfaları çevrilen bir kitaptır. Sitenin üst menüsü, renkleri, yazı tipleri ve dokusu
   değişmez; kitabın kendi stili yalnız akademi/kitap.css'te ve yalnız Akademi açılınca yüklenir.
   Sayfa çevirme: StPageFlip (page-flip 2.0.7, MIT, akademi/vendor/).
   İki düzen var: yatay (kap 800 px ve üstü, iki sayfa yan yana) ve dikey (telefon, tek sayfa). Sayfalama, gerçek
   sayfayla aynı boydaki görünmez bir ölçüm sayfasında yapılır. Yatay düzende sayfanın içi bu ölçüm boyunda (500×708)
   dizilir ve ekrandaki sayfa boyuna ölçeklenir; pencere büyüyüp küçülünce yeniden sayfalama gerekmez. Dikey düzende
   ölçüm telefondaki sayfa genişliğiyle yapılır; genişlik değişince kitap yeniden dizilir.
   Kapsam: Temeller, Taktik, Rekabetçi, Araç ve Yapı ve Referans bölümlerinin bütün konuları. Fraksiyonlar ve Cephanelik
   kitabın dışındadır (Furkan, 2026-12-20: "interaktif oldukları için kitap şeklinde olmuyor"); Akademi'nin yan
   başlıklarıdır, akademi/ekler.js çizer. */
(function () {
  "use strict";

  const kac = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const YAZI = {
    tr: {
      icindekiler: "İçindekiler", bolum: "Bölüm", onceki: "Önceki", sonraki: "Sonraki", konu: "konu", kilavuz: "Saha Kılavuzu",
      kapak: "Kapak", arka: "Arka kapak", akademi: "Akademi", bolumler: "bölüm",
    },
    en: {
      icindekiler: "Contents", bolum: "Chapter", onceki: "Previous", sonraki: "Next", konu: "topics", kilavuz: "Field Manual",
      kapak: "Cover", arka: "Back cover", akademi: "Academy", bolumler: "chapters",
    },
  };
  // kitabın dışındaki bölümler: Akademi'nin yan başlıkları (akademi/ekler.js)
  const KITAP_DISI = new Set(["fraksiyonlar", "cephanelik"]);
  const KAPAK_RESIM = "img/akademi-kurt.webp"; // Lovable kitap taslağındaki çizim (wolf_radio.png, Furkan onayıyla indirildi 2026-12-19)
  const YATAY_ESIK = 800; // kap bu genişlikten darsa telefon düzeni (tek sayfa)
  const DUZEN = {
    yatay: { W: 500, H: 708, yazi: 3.15 },
    dikey: { oran: 1.7, yazi: 4 },
  };

  let durum = null; // { pf, kok, kasa, duzen, dil, sayfalar, konuIlk, sayfaKonu, son }
  // Dizilmiş kitap bu sayfa açık kaldıkça saklanır: Akademi'ye geri dönünce (ya da dil iki kez değişince) yeniden
  // ölçülmez. Anahtar dil ve sayfa boyudur; içerik nesnesi değişirse saklanan kullanılmaz.
  const ONBELLEK = new Map();
  // Kitabı dizmek masaüstünde yaklaşık bir saniye, yavaş telefonda birkaç saniye sürer. Bu sırada sayfa kilitlenmesin diye
  // iş ~40 ms'lik parçalara bölünür; aralarda tarayıcı çizer, dokunmaya ve kaydırmaya cevap verir. Kitap artık
  // gerekmiyorsa (başka sayfaya geçildi, dil değişti, yeni kurulum başladı) iş IPTAL ile kesilir.
  const IPTAL = new Error("ak-kitap-iptal");
  let kurulumNo = 0;
  const birak = () => (window.scheduler && typeof window.scheduler.yield === "function" ? window.scheduler.yield()
    : new Promise((r) => { const k = new MessageChannel(); k.port1.onmessage = () => r(); k.port2.postMessage(0); }));
  let boyutZamani = null;

  /* ---------- yardımcılar ---------- */
  const elden = (html) => {
    const k = document.createElement("div");
    k.innerHTML = html.trim();
    return k.firstElementChild;
  };
  // Ekranın küçük görünür yüksekliği (telefonda adres çubuğu açıkken; kaydırırken değişmez, kitap yeniden kurulmaz)
  function ekranYuksekligi() {
    const o = document.createElement("div");
    o.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(o);
    const h = o.getBoundingClientRect().height;
    o.remove();
    return h > 0 ? h : window.innerHeight;
  }
  function duzenSec(genislik) {
    if (genislik >= YATAY_ESIK) return { ad: "yatay", W: DUZEN.yatay.W, H: DUZEN.yatay.H, yazi: DUZEN.yatay.yazi };
    // tek sayfanın boyu ekranı aşmasın (dik tablet, yan çevrilmiş telefon): genişlik ekran yüksekliğine göre de sınırlanır;
    // okunur kalsın diye 300 px'in altına inmez (çok kısa ekranda sayfa kaydırılır)
    const yuksekliktenG = Math.floor((ekranYuksekligi() - 70) / DUZEN.dikey.oran);
    const W = Math.max(260, Math.floor(Math.min(genislik, Math.max(300, yuksekliktenG))));
    return { ad: "dikey", W, H: Math.round(W * DUZEN.dikey.oran), yazi: DUZEN.dikey.yazi };
  }
  const NO = "⁣NO⁣"; // sayfa numarası yer tutucusu (sayfalama bitince yazılır)

  // bir sayfanın dış kabuğu: .ak-sayfa (kütüphanenin taşıdığı öğe) > .ak-sayfa-ic (cqw kabı) > .ak-yazi (taban yazı boyu)
  function kabuk(tur, ic, sert) {
    return `<div class="ak-sayfa ${tur}"${sert ? ' data-density="hard"' : ""}><div class="ak-sayfa-ic"><div class="ak-yazi">${ic}</div></div></div>`;
  }
  // ust: sayfa başı (içindekiler ve bölüm açılışında yok)
  function icSayfa(ust, govde) {
    return `${ust ? `<header class="ak-sayfa-ust">${ust}</header>` : ""}<div class="ak-sg">${govde}</div>`
      + `<footer class="ak-sayfa-alt"><span class="ak-sayfa-marka"><img src="img/amblem.webp" alt="" width="20" height="20"><span>WHITEWOLVES</span></span>`
      + `<span class="ak-sayfa-no">${NO}</span></footer>`;
  }
  const ustSatir = (sol, sag) => `<span>${sol}</span><span>${sag}</span>`;

  /* ---------- sayfalama ---------- */
  // Konunun HTML'ini üst düzey bloklara ayırır. Başlıklar bir sonraki blokla aynı sayfada kalır (birlikte).
  function konuBloklari(html) {
    const k = document.createElement("div");
    k.innerHTML = html;
    // kaynak bağlantıları kitabı kapatmasın: dış adresler yeni sekmede açılır
    k.querySelectorAll('a[href^="http"]').forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
    // kaynak satırları ("Kaynak: Squad Academy …") kitapta gösterilmez (Furkan, 2026-12-20: "kaynakçaları kaldır");
    // veride kaynak kaydı olarak durur
    return [...k.children].filter((el) => !el.classList.contains("ak-kaynak")).map((el) => ({
      html: el.outerHTML,
      birlikte: /^H[1-6]$/.test(el.tagName) || el.classList.contains("ak-alt"),
      bolunur: el.tagName === "UL" || el.tagName === "OL" ? "liste" : el.classList.contains("ak-tablo-kap") ? "tablo"
        : el.classList.contains("ak-kartlar") || el.classList.contains("ak-sayilar") ? "kap" : null,
    }));
  }
  // Sığmayan bir listeyi ya da tabloyu, sayfada kalan yere sığan ilk parçası ve geri kalanı olarak böler.
  function bol(b, govde, tasti, bos) {
    if (!b.bolunur) return null;
    const asil = elden(b.html);
    const kapMi = b.bolunur === "kap";
    const yer = (el) => (b.bolunur === "liste" || kapMi ? el : el.querySelector("tbody") || el.querySelector("table"));
    const ogeMi = (x) => (kapMi ? x.nodeType === 1 : x.tagName === "LI" || (x.tagName === "TR" && !x.querySelector("th")));
    const liste = yer(asil);
    if (!liste) return null;
    const ogeler = [...liste.children].filter(ogeMi);
    const kartKutusu = kapMi && asil.classList.contains("ak-kartlar");
    // tek öğe bölünemez; yalnız kutuda tek kart kaldıysa o kart kendi içinde bölünebilir
    if (ogeler.length < 2 && !(kartKutusu && ogeler.length === 1)) return null;
    const deneme = asil.cloneNode(true);
    const dListe = yer(deneme);
    [...dListe.children].forEach((x) => { if (ogeMi(x)) x.remove(); });
    govde.appendChild(deneme);
    let sigan = 0;
    for (const o of ogeler) {
      dListe.appendChild(o.cloneNode(true));
      if (tasti()) { dListe.lastElementChild.remove(); break; }
      sigan++;
    }
    deneme.remove();
    // kart kutusunda sığmayan ilk kart kendi içinde bölünür (bkz. kartBol): ilk kart bile sığmıyorsa onun başı, birkaç
    // kart sığdıysa sayfada kalan yere sonraki kartın başı konur
    if (kartKutusu && sigan < ogeler.length) {
      const p = kartBol(asil, ogeler[sigan], govde, tasti, bos && sigan === 0, ogeler.slice(0, sigan));
      if (p) return { ilk: { ...b, html: p.ilk }, kalan: { ...b, html: p.kalan } };
    }
    // boş sayfaya ilk öğe bile sığmıyorsa yalnız o öğe kırpılır; geri kalanı sonraki sayfalara akmaya devam eder
    if (sigan === 0 && bos) sigan = 1;
    if (sigan === 0 || sigan === ogeler.length) return null;
    const ilk = asil.cloneNode(true), kalan = asil.cloneNode(true);
    const iL = yer(ilk), kL = yer(kalan);
    [...iL.children].filter(ogeMi).slice(sigan).forEach((x) => x.remove());
    [...kL.children].filter(ogeMi).slice(0, sigan).forEach((x) => x.remove());
    // tablonun devamında başlık satırı yinelenir; denetimde metin karşılaştırması bu satırı saymaz
    kalan.querySelectorAll("tr").forEach((tr) => { if (tr.querySelector("th")) tr.classList.add("ak-tekrar"); });
    kalan.querySelectorAll("thead").forEach((th) => th.classList.add("ak-tekrar"));
    if (kalan.tagName === "OL") kalan.setAttribute("start", String((parseInt(kalan.getAttribute("start") || "1", 10)) + sigan));
    return { ilk: { ...b, html: ilk.outerHTML }, kalan: { ...b, html: kalan.outerHTML } };
  }
  // Bir kartı içindeki sırayla (başlık, listelerin maddeleri, paragraflar) böler: sayfada kalan yere sığan baş kısmı bu
  // sayfada, kalanı (başlığı soluk tekrarlanarak) sonraki sayfada; kalanın arkasından kutudaki öteki kartlar gelir.
  // Dolu bir sayfanın sonunda başlıkla birlikte en az iki madde sığmıyorsa kart bölünmez, bütün olarak sonraki sayfaya geçer.
  function kartBol(asil, kart, govde, tasti, bos, onceki) {
    const listeMi = (x) => x.tagName === "UL" || x.tagName === "OL";
    const birimler = [];
    [...kart.children].forEach((c, ci) => {
      if (listeMi(c)) [...c.children].forEach((li, i) => birimler.push(`${ci}:${i}`));
      else birimler.push(`${ci}:-`);
    });
    if (birimler.length < 2) return null;
    const parca = (kume, tekrar) => {
      const el = kart.cloneNode(true);
      [...el.children].forEach((c, ci) => {
        if (listeMi(c)) {
          let ilk = -1;
          [...c.children].forEach((li, i) => { if (!kume.has(`${ci}:${i}`)) li.remove(); else if (ilk < 0) ilk = i; });
          if (ilk < 0) c.remove();
          else if (c.tagName === "OL" && ilk > 0) c.setAttribute("start", String(parseInt(c.getAttribute("start") || "1", 10) + ilk));
        } else if (!kume.has(`${ci}:-`)) {
          if (tekrar && ci === 0) c.classList.add("ak-tekrar"); else c.remove();
        }
      });
      return el;
    };
    const baslikVar = kart.firstElementChild && !listeMi(kart.firstElementChild);
    const gerekli = (baslikVar ? 2 : 1) + (bos ? 0 : 1);
    const kap = asil.cloneNode(false);
    onceki.forEach((x) => kap.appendChild(x.cloneNode(true)));
    govde.appendChild(kap);
    let m = 0, deneme = null;
    for (let n = 1; n < birimler.length; n++) {
      const yeni = parca(new Set(birimler.slice(0, n)), false);
      if (deneme) kap.replaceChild(yeni, deneme); else kap.appendChild(yeni);
      deneme = yeni;
      if (tasti()) break;
      m = n;
    }
    kap.remove();
    // kartın içindeki ara başlık (ör. "Mayın ve C4") sayfanın sonunda tek kalmaz, maddeleriyle sonraki sayfaya geçer
    const araBaslik = (u) => { const c = kart.children[parseInt(u, 10)]; return u.endsWith(":-") && c && (/^H[1-6]$/.test(c.tagName) || c.classList.contains("ak-alt")); };
    while (m > 1 && araBaslik(birimler[m - 1])) m--;
    if (m < gerekli) return null;
    const ilk = asil.cloneNode(false);
    onceki.forEach((x) => ilk.appendChild(x.cloneNode(true)));
    ilk.appendChild(parca(new Set(birimler.slice(0, m)), false));
    // kalan: önceki kartlar çıkar, bölünen kartın yerine kalan parçası gelir, arkasından öteki kartlar
    const kalan = asil.cloneNode(true);
    const kartlar = [...kalan.children];
    kartlar.slice(0, onceki.length).forEach((x) => x.remove());
    kalan.replaceChild(parca(new Set(birimler.slice(m)), true), kartlar[onceki.length]);
    return { ilk: ilk.outerHTML, kalan: kalan.outerHTML };
  }
  // Blokları sayfa gövdelerine dağıtır; her sayfa gövdesinin HTML'ini döndürür. Ölçüm, gerçek sayfayla aynı boyda
  // görünmez bir sayfada yapılır.
  async function sayfala(bloklar, duzen, ust, nefes) {
    const olcum = document.createElement("div");
    olcum.className = "ak-kitap-olcum";
    olcum.setAttribute("aria-hidden", "true");
    olcum.style.setProperty("--ak-yazi", `${duzen.yazi}cqw`);
    olcum.innerHTML = kabuk("ak-ic", icSayfa(ust, ""));
    const sayfa = olcum.firstElementChild;
    sayfa.style.width = `${duzen.W}px`;
    sayfa.style.height = `${duzen.H}px`;
    document.body.appendChild(olcum);
    const govde = olcum.querySelector(".ak-sg");
    const tasti = () => govde.scrollHeight > govde.clientHeight + 1;
    const sonuc = [];
    let bu = [];
    const ekle = (b) => { govde.insertAdjacentHTML("beforeend", b.html); bu.push(b); };
    const geriAl = () => { govde.lastElementChild.remove(); return bu.pop(); };
    const kapat = () => { if (bu.length) sonuc.push(bu.map((x) => x.html).join("")); bu = []; govde.innerHTML = ""; };
    const kuyruk = bloklar.slice();
    let koruma = 0;
    try {
      while (kuyruk.length && koruma++ < 4000) {
        if (nefes) await nefes();
        const b = kuyruk.shift();
        ekle(b);
        if (!tasti()) continue;
        geriAl();
        // önce bu sayfada kalan yere sığan bir parçasını dene (liste ve tablo)
        const p = bol(b, govde, tasti, !bu.some((x) => !x.birlikte));
        if (p) { ekle(p.ilk); kapat(); kuyruk.unshift(p.kalan); continue; }
        const icerikVar = bu.some((x) => !x.birlikte);
        if (icerikVar) {
          // sayfanın sonundaki başlıklar bloğuyla birlikte sonraki sayfaya geçer
          const tasinan = [];
          while (bu.length && bu[bu.length - 1].birlikte) tasinan.unshift(geriAl());
          kapat();
          kuyruk.unshift(...tasinan, b);
          continue;
        }
        // boş (ya da yalnız başlıklı) sayfaya da sığmıyor ve bölünemiyor: tek başına konur, taşan yer kırpılır
        ekle(b);
        kapat();
      }
      kapat();
    } finally {
      olcum.remove();
    }
    return sonuc;
  }

  /* ---------- sayfaların içeriği ---------- */
  function kapakSayfasi(L) {
    return kabuk("ak-kapak", `
      <div class="ak-kapak-dikis"></div>
      <h2 class="ak-kapak-baslik">${kac(L.akademi)}</h2>
      <div class="ak-kapak-alt">${kac(L.kilavuz)}</div>
      <div class="ak-kapak-resim"><img src="${KAPAK_RESIM}" alt=""></div>
      <div class="ak-kapak-ayak"><span>WHITEWOLVES · SQUAD</span><img src="img/amblem.webp" alt="" width="64" height="64"></div>`, true);
  }
  // iç kapak (kapağı açınca solda, arkada da): saha kılavuzlarının iç kapağı gibi arazi haritası; pusulanın ortasında amblem
  const icKapak = () => kabuk("ak-ic-kapak", `<div class="ak-ickapak-amblem"><img src="img/amblem.webp" alt=""></div>`, true);
  function arkaKapak(L, toplamKonu, bolumSayisi) {
    return kabuk("ak-arka", `
      <div class="ak-kapak-dikis"></div>
      <img class="ak-arka-amblem" src="img/amblem.webp" alt="" width="160" height="160">
      <div class="ak-arka-ad">WHITEWOLVES</div>
      <div class="ak-arka-cizgi"></div>
      <div class="ak-arka-alt">${kac(`${L.akademi} · ${bolumSayisi} ${L.bolumler} · ${toplamKonu} ${L.konu}`)}</div>`, true);
  }
  const bosSayfa = () => kabuk("ak-ic ak-bos", `<div class="ak-bos-amblem"></div><footer class="ak-sayfa-alt ak-sayfa-alt-yalniz"><span></span><span class="ak-sayfa-no">${NO}</span></footer>`);

  function icindekilerSayfasi(gruplar, A, L, dilde, bolumIlk) {
    const satirlar = gruplar.map((g, i) => {
      const n = i + 1, sayfa = bolumIlk[g.id];
      const ad = `<span class="ak-ick-no">${n}</span><span class="ak-ick-ad">${kac(dilde(g))}</span><span class="ak-ick-sayi">${g.konular.filter((k) => A.konular[k] && !A.konular[k].arac).length} ${kac(L.konu)}</span><span class="ak-ick-nokta"></span>`;
      return sayfa !== undefined
        ? `<li><a href="#akademi/${encodeURIComponent(g.id)}">${ad}<span class="ak-ick-sayfa">${sayfa}</span></a></li>`
        : `<li class="ak-soluk"><span class="ak-ick-satir">${ad}<span class="ak-ick-sayfa"></span></span></li>`;
    }).join("");
    return kabuk("ak-ic", icSayfa(null,
      `<h2 class="ak-sayfa-baslik">${kac(L.icindekiler)}</h2><ol class="ak-icindekiler">${satirlar}</ol>`));
  }
  function acilisSayfasi(A, L, dilde, g, n, konuIlk) {
    const satirlar = g.konular.filter((k) => A.konular[k]).map((k, i) => {
      const yer = konuIlk[`${g.id}/${k}`];
      const ad = `<span class="ak-ick-no ak-ick-no-kucuk">${n}.${i + 1}</span><span class="ak-ick-ad">${kac(dilde(A.konular[k]).baslik)}</span><span class="ak-ick-nokta"></span>`;
      return yer !== undefined
        ? `<li><a href="#akademi/${encodeURIComponent(g.id)}/${encodeURIComponent(k)}">${ad}<span class="ak-ick-sayfa">${yer}</span></a></li>`
        : `<li class="ak-soluk"><span class="ak-ick-satir">${ad}<span class="ak-ick-sayfa"></span></span></li>`;
    }).join("");
    return kabuk("ak-ic ak-acilis", icSayfa(null,
      `<div class="ak-acilis-no">${n}</div><div class="ak-acilis-etiket">${kac(L.bolum)} ${n}</div>`
      + `<h2 class="ak-acilis-ad">${kac(dilde(g))}</h2><div class="ak-acilis-cizgi"></div><ol class="ak-icindekiler ak-acilis-liste">${satirlar}</ol>`));
  }

  /* ---------- kitabı kur ---------- */
  async function kitapKur(A, dil, duzen, nefes) {
    const L = YAZI[dil] || YAZI.tr;
    const dilde = (o) => (dil === "en" ? o.en : o.tr);
    // Fraksiyonlar ve Cephanelik kitapta yok: bölümler yeniden numaralanır, içindekiler ve arka kapak yalnız kitabı sayar
    const gruplar = A.gruplar.filter((g) => !KITAP_DISI.has(g.id));
    // { tur: kapak|ickapak|icindekiler|acilis|konu|bos|arkaic|arka, html?, grup?, konu?, ust?, lang? }
    const govdeler = [];
    govdeler.push({ tur: "kapak" }, { tur: "ickapak" }, { tur: "icindekiler" });
    const bolumIlk = {}, konuIlk = {};
    const yatay = duzen.ad === "yatay";
    let toplamKonu = 0;
    for (const [gi, g] of gruplar.entries()) {
      const n = gi + 1;
      // bölüm açılışı yatay düzende sağ sayfaya (çift sıra) düşer
      if (yatay && govdeler.length % 2 === 1) govdeler.push({ tur: "bos" });
      bolumIlk[g.id] = govdeler.length;
      govdeler.push({ tur: "acilis", grup: g.id, n });
      for (const [ki, k] of g.konular.entries()) {
        const K = A.konular[k];
        if (!K || K.arac) continue; // araçlar (manga, silahlar, balistik…) yan başlıklarda
        toplamKonu++;
        const baslik = dilde(K).baslik;
        const ustSol = `${n} · ${kac(dilde(g))}`;
        const konuBasHtml = `<div class="ak-konu-bas"><div class="ak-konu-no">${n}.${ki + 1}</div><h2 class="ak-konu-ad">${kac(baslik)}</h2></div>`;
        const html = dil === "en" && K.en.html ? K.en.html : K.tr.html;
        const lang = dil === "en" && K.en.html ? "en" : "tr";
        konuIlk[`${g.id}/${k}`] = govdeler.length;
        const parcalar = await sayfala([{ html: konuBasHtml, birlikte: true }].concat(konuBloklari(html)), duzen, ustSatir(ustSol, kac(baslik)), nefes);
        parcalar.forEach((h) => govdeler.push({ tur: "konu", grup: g.id, konu: k, html: h, ust: `${ustSol}|${kac(baslik)}`, lang }));
      }
    }
    // yatay düzende arka iç kapak sağ sayfaya düşer, arka kapak tek başına kalır: toplam sayfa sayısı çift olmalı
    if (yatay && govdeler.length % 2 === 1) govdeler.push({ tur: "bos" });
    govdeler.push({ tur: "arkaic" }, { tur: "arka" });

    const sayfalar = govdeler.map((s, i) => {
      const taraf = i === 0 ? "" : i % 2 === 1 ? " sol" : " sag";
      let html;
      const [sol, sag] = (s.ust || "|").split("|");
      switch (s.tur) {
        case "kapak": html = kapakSayfasi(L); break;
        case "ickapak": case "arkaic": html = icKapak(); break;
        case "arka": html = arkaKapak(L, toplamKonu, gruplar.length); break;
        case "icindekiler": html = icindekilerSayfasi(gruplar, A, L, dilde, bolumIlk); break;
        case "acilis": html = acilisSayfasi(A, L, dilde, gruplar.find((g) => g.id === s.grup), s.n, konuIlk); break;
        case "bos": html = bosSayfa(); break;
        default: {
          html = kabuk("ak-ic", icSayfa(ustSatir(sol, sag), s.html));
          if (s.lang) html = html.replace('class="ak-sg"', `class="ak-sg" lang="${s.lang}"`);
        }
      }
      html = html.replace(NO, String(i));
      return html.replace('class="ak-sayfa ', `class="ak-sayfa${yatay ? taraf : i > 0 ? " tek" : ""} `);
    });
    const sayfaKonu = govdeler.map((s) => (s.tur === "konu" ? `${s.grup}/${s.konu}`
      : s.tur === "acilis" ? s.grup : s.tur === "icindekiler" ? "icindekiler" : ""));
    return { sayfalar, konuIlk, bolumIlk, sayfaKonu, L };
  }

  /* ---------- gezinme ---------- */
  function hedefSayfa(grupId, konuId) {
    if (!durum) return 0;
    if (!grupId) return 0;
    if (grupId === "icindekiler") return 2;
    const k = durum.konuIlk;
    if (konuId && k[`${grupId}/${konuId}`] !== undefined) return k[`${grupId}/${konuId}`];
    if (durum.bolumIlk[grupId] !== undefined) return durum.bolumIlk[grupId];
    return 0;
  }
  // bir konunun içinde orana göre sayfa (düzen ya da dil değişince konunun sayfa sayısı değişir; oran korunur)
  function konudakiYer(anahtar, kesir) {
    const [g, k] = (anahtar || "").split("/");
    let i = hedefSayfa(g || null, k || null);
    if (kesir > 0 && durum.sayfaKonu[i]) {
      const ad = durum.sayfaKonu[i];
      const say = durum.sayfaKonu.filter((x) => x === ad).length;
      i += Math.min(say - 1, Math.floor(kesir * say));
    }
    return i;
  }
  const akademideMi = () => /^#akademi(\/|$)/.test(location.hash);
  // Açık iki sayfadan (telefonda tek sayfa) okunanı: adres görünen sayfalardan birini gösteriyorsa o (ör. bağlantıyla gelinen
  // fraksiyon ya da bölüm), yoksa sağ sayfada yeni bir konu başlıyorsa sağdaki, değilse konusu olan ilk sayfa
  function acikSayfa(i) {
    const yan = durum.duzen.ad === "yatay" && i > 0 ? [i, i + 1] : [i];
    const coz = (x) => { try { return decodeURIComponent(x); } catch (e) { return x; } };
    const simdiki = coz(location.hash.slice(1)).split("/").slice(1).join("/");
    const adresteki = yan.find((x) => simdiki && durum.sayfaKonu[x] === simdiki);
    if (adresteki !== undefined) return adresteki;
    const [sol, sag] = yan.map((x) => durum.sayfaKonu[x] || "");
    if (sag && sag !== sol) return yan[1];
    return yan.find((x) => durum.sayfaKonu[x]);
  }
  function adresYaz(i) {
    // kullanıcı bu arada başka bir sayfaya geçtiyse adres geri yazılmaz
    if (!durum || !akademideMi()) return;
    const j = acikSayfa(i);
    const anahtar = j !== undefined ? durum.sayfaKonu[j] : "";
    const hedef = anahtar === "" ? "#akademi" : anahtar === "icindekiler" ? "#akademi/icindekiler" : `#akademi/${anahtar.split("/").map(encodeURIComponent).join("/")}`;
    if (location.hash !== hedef) history.replaceState(null, "", hedef);
  }
  function durumYaz(i) {
    if (!durum) return;
    const n = durum.sayfalar.length, son = n - 1;
    const yatay = durum.duzen.ad === "yatay";
    durum.kasa.classList.toggle("kapali-on", yatay && i === 0);
    durum.kasa.classList.toggle("kapali-arka", yatay && i >= son);
    // telefonda da (tek sayfa) kitap açıkken sayfanın ardında kapak kartonu ve sağda sayfa yığını görünür
    durum.kasa.classList.toggle("acik", i > 0 && i < son);
    durum.kasa.classList.toggle("tek", !yatay);
    const sol = Math.max(0, Math.min(1, i / son)), sag = 1 - sol;
    durum.kasa.style.setProperty("--ak-sol", sol.toFixed(3));
    durum.kasa.style.setProperty("--ak-sag", sag.toFixed(3));
    const etiket = i === 0 ? durum.L.kapak : i >= son ? durum.L.arka : yatay ? `${i}–${i + 1} / ${son}` : `${i} / ${son}`;
    durum.kok.querySelector(".ak-kitap-no").textContent = etiket;
    durum.kok.querySelector(".ak-onceki").disabled = i <= 0;
    durum.kok.querySelector(".ak-sonraki").disabled = i >= son;
  }

  // Okunan yer kitap kapanırken saklanır: yan başlığa gidip dönünce (geri tuşu ya da "Kitap" bağlantısı), Akademi'ye
  // yeniden girince ve dil değişince kitap aynı yerde açılır (bağımsız denetim, 2026-12-20). Aynı kitapsa (dil ve sayfa
  // boyu aynı) aynı sayfa, değilse aynı konunun aynı oranı.
  let sonYer = null; // { anahtar, kesir, i, kitap }
  function yerHesapla() {
    if (!durum || !durum.pf) return null;
    const i = durum.pf.getCurrentPageIndex();
    const j = acikSayfa(i);
    const anahtar = j !== undefined ? durum.sayfaKonu[j] : "";
    let kesir = 0;
    if (anahtar) {
      const ayni = durum.sayfaKonu.reduce((a, x, n) => (x === anahtar ? a.concat(n) : a), []);
      if (ayni.length > 1) kesir = (j - ayni[0]) / ayni.length;
    }
    return { anahtar, kesir, i, kitap: durum.kitapAnahtari };
  }

  function kapat() {
    kurulumNo++; // sürmekte olan dizme işi kesilir
    if (durum) {
      const y = yerHesapla();
      if (y) sonYer = y;
      if (durum.temizle) durum.temizle();
      if (durum.pf) {
        // kütüphanenin çizim döngüsü kendiliğinden durmaz: önce uyutulur, sonra kaldırılır
        try { const r = durum.pf.getRender(); if (r && r.uyu) r.uyu(); durum.pf.destroy(); } catch (e) { /* kütüphane zaten kaldırılmış */ }
      }
    }
    durum = null;
    document.documentElement.classList.remove("ak-kitap-acik");
  }

  function tuslar(e) {
    if (!durum || !durum.pf || !document.body.contains(durum.kok)) return;
    const hedef = e.target;
    if (hedef && (hedef.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(hedef.tagName))) return;
    // Alt+← tarayıcının geri kısayolu, Shift+ok seçimi genişletir: değiştirici tuşla basılınca sayfa çevrilmez
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "ArrowRight") { durum.pf.flipNext(); e.preventDefault(); }
    if (e.key === "ArrowLeft") { durum.pf.flipPrev(); e.preventDefault(); }
  }
  document.addEventListener("keydown", tuslar);
  window.addEventListener("resize", () => {
    clearTimeout(boyutZamani);
    boyutZamani = setTimeout(() => {
      if (!durum || !document.body.contains(durum.kok)) return;
      const yeni = duzenSec(durum.alan.clientWidth);
      const eski = durum.duzen;
      if (yeni.ad === eski.ad && durum.sigdir() && durum.pf) durum.pf.update();
      if (durum.pf) durum.olcekYaz();
      if (yeni.ad !== eski.ad || (yeni.ad === "dikey" && Math.abs(yeni.W - eski.W) > 6)) {
        // okunan yer (açık iki sayfadan konusu olanı ve konunun içindeki oran) kapat() içinde saklanır; yeni düzende
        // konunun sayfa sayısı değişir, oran korunur
        const o = durum.o;
        kapat();
        const y = sonYer || { anahtar: "", kesir: 0 };
        const anahtar = y.anahtar.split("/");
        ciz(o.icerik, { ...o, grupId: anahtar[0] || null, konuId: anahtar[1] || null, zorla: true, kesir: y.kesir });
      }
    }, 220);
  });

  /* ---------- çizim ---------- */
  async function ciz(icerik, o) {
    const A = window.WW_AKADEMI;
    if (!A || !window.St || !window.St.PageFlip) return false;
    // kitap zaten açıksa (içindekilerdeki bağlantı, bölüm düğmesi) yalnız ilgili sayfaya çevrilir
    if (!o.zorla && durum && durum.dil === o.dil && document.body.contains(durum.kok) && icerik.contains(durum.kok)) {
      // yalın #akademi (üst menüdeki Akademi, "Kitap" yan başlığı): kitap olduğu yerde kalır, adres okunan yere döner
      if (!o.grupId) { adresYaz(durum.pf.getCurrentPageIndex()); return true; }
      const h = hedefSayfa(o.grupId, o.konuId);
      if (durum.pf.getCurrentPageIndex() !== h) durum.pf.flip(h);
      return true;
    }
    kapat();
    // Kitap açıkken sağdaki kaydırma çubuğunun yeri hep ayrılır: yoksa kitap çizilince beliren çubuk genişliği ~15 px
    // değiştirir, ölçülen düzen tutmaz ve kitap kendini yeniden kurar (masaüstünde dar pencerede sonsuz döngü olurdu)
    document.documentElement.classList.add("ak-kitap-acik");
    const pencere = `${window.innerWidth}x${window.innerHeight}`;
    const L = YAZI[o.dil] || YAZI.tr;
    icerik.innerHTML = `<section class="bolum ak-kitap-bolum">${o.baslik}
      <div class="ak-kitap-alan"><div class="ak-kitap-kasa"><div class="ak-kenar ak-kenar-sol"></div><div class="ak-kenar ak-kenar-sag"></div><div class="ak-kitap"></div></div></div>
      <div class="ak-kitap-kontrol">
        <button type="button" class="dugme ikincil ak-onceki" aria-label="${kac(L.onceki)}">◀<span class="ak-dugme-yazi"> ${kac(L.onceki)}</span></button>
        <span class="ak-kitap-no" aria-live="polite"></span>
        <button type="button" class="dugme ak-sonraki" aria-label="${kac(L.sonraki)}"><span class="ak-dugme-yazi">${kac(L.sonraki)} </span>▶</button>
        <a class="dugme ikincil ak-icindekiler-git" href="#akademi/icindekiler">${kac(L.icindekiler)}</a>
      </div>
    </section>`;
    const kok = icerik.querySelector(".ak-kitap-bolum");
    const alan = kok.querySelector(".ak-kitap-alan");
    const kasa = kok.querySelector(".ak-kitap-kasa");
    const kitapEl = kok.querySelector(".ak-kitap");
    const duzen = duzenSec(alan.clientWidth);
    kok.classList.add(`ak-${duzen.ad}`);
    kasa.style.setProperty("--ak-yazi", `${duzen.yazi}cqw`);
    kasa.style.setProperty("--ak-sw", `${duzen.W}px`);
    kasa.style.setProperty("--ak-sh", `${duzen.H}px`);
    // tek sayfa ekran genişliğinden dar olabilir (bkz. duzenSec): çerçeve sayfayı sarar, kitap ortada durur
    if (duzen.ad === "dikey") kasa.style.maxWidth = `${duzen.W}px`;
    kasa.classList.add("ak-yukleniyor");
    // yazı tipleri yüklenmeden ölçülürse sayfalama kayar. Türkçe harfler (ş, ğ, İ) yazı tipinin ayrı bir dosyasındadır;
    // örnek metin bu dosyaları da yükletir
    const ornekYazi = "AaĞğŞşİıÇçÖöÜü0123456789·–—…“”’";
    try {
      await Promise.all(["16px Anton", "400 16px Oswald", "500 16px Oswald", "600 16px Oswald", "700 16px Oswald",
        "400 16px Barlow", "500 16px Barlow", "600 16px Barlow", "italic 400 16px Barlow", "16px Yellowtail"]
        .map((f) => document.fonts.load(f, ornekYazi)));
      await document.fonts.ready;
    } catch (e) { /* yazı tipi yüklenemezse yedek yazı tipiyle devam */ }
    if (!document.body.contains(kok) || !akademideMi()) return true; // bu arada başka sayfaya geçildi
    const anahtar = `${o.dil}|${duzen.ad}|${duzen.W}x${duzen.H}`;
    const sakli = ONBELLEK.get(anahtar);
    let kurulan = sakli && sakli.A === A ? sakli.kurulan : null;
    // dizme işi sayfayı birkaç yüz milisaniye (yavaş telefonda birkaç saniye) meşgul eder: önce bekleme işareti çizilsin
    // (arka plandaki sekmede kare çizilmez; en geç 100 ms sonra yine de başlanır)
    if (!kurulan) await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 100); });
    if (!document.body.contains(kok) || !akademideMi()) return true;
    const yukluYazi = () => new Set([...document.fonts].filter((f) => f.status === "loaded"));
    const onceYuklu = yukluYazi();
    const yeni = !kurulan;
    const no = ++kurulumNo;
    let son = performance.now();
    const nefes = async () => {
      if (performance.now() - son < 40) return;
      await birak();
      son = performance.now();
      if (no !== kurulumNo || !document.body.contains(kok) || !akademideMi()) throw IPTAL;
    };
    try {
      if (yeni) kurulan = await kitapKur(A, o.dil, duzen, nefes);
      // ölçüm sırasında ilk kez gereken bir yazı tipi dosyası yüklendiyse o sayfalar yedek yazı tipiyle ölçülmüştür:
      // dosyalar gelince kitap bir kez daha dizilir
      try { await document.fonts.ready; } catch (e) { /* yoksay */ }
      if (no !== kurulumNo || !document.body.contains(kok) || !akademideMi()) return true;
      if (yeni && [...document.fonts].some((f) => f.status === "loaded" && !onceYuklu.has(f))) {
        kurulan = await kitapKur(A, o.dil, duzen, nefes);
      }
    } catch (e) {
      if (e === IPTAL) return true;
      throw e;
    }
    if (yeni) ONBELLEK.set(anahtar, { A, kurulan });
    kitapEl.innerHTML = kurulan.sayfalar.join("");
    // yatay düzende açık kitap ekrana sığar: sayfa yüksekliği pencere yüksekliğinden üst menü, başlık ve düğmelerin yeri
    // düşülerek sınırlanır (çok kısa ekranda sayfa 380 px'in altına inmez, sayfa kaydırılır)
    const sigdir = () => {
      if (duzen.ad !== "yatay") return false;
      // kitabın üst kenarından pencerenin altına kadar olan yer; altta düğmeler için ~95 px bırakılır
      const ust = kasa.getBoundingClientRect().top + window.scrollY;
      const sayfaG = Math.max(380, Math.min(580, Math.floor((window.innerHeight - ust - 95) * duzen.W / duzen.H)));
      const g = `${2 * sayfaG}px`;
      if (kasa.style.maxWidth === g && kitapEl.style.maxWidth === g) return false;
      kasa.style.maxWidth = g;
      kitapEl.style.maxWidth = g;
      return true;
    };
    sigdir();
    const ayar = duzen.ad === "yatay"
      ? { width: duzen.W, height: duzen.H, size: "stretch", minWidth: 380, maxWidth: 580, minHeight: 300, maxHeight: 2000, usePortrait: false }
      : { width: duzen.W, height: duzen.H, size: "fixed", usePortrait: true };
    const pf = new window.St.PageFlip(kitapEl, {
      ...ayar, showCover: true, autoSize: true, drawShadow: true, maxShadowOpacity: 0.55, flippingTime: 850,
      mobileScrollSupport: true, showPageCorners: false, swipeDistance: 30, startZIndex: 2,
    });
    sigdir(); // kütüphane kurulurken kendi en büyük genişliğini yazar; ekrana sığan genişlik geri yazılır
    // yatay düzende sayfanın içi sayfalamanın ölçüldüğü boyda (W×H) dizilir ve ekrandaki sayfa boyuna ölçeklenir
    const olcekYaz = () => {
      if (duzen.ad !== "yatay") return;
      const r = pf.getBoundsRect();
      if (r && r.pageWidth > 0) kasa.style.setProperty("--ak-olcek", (r.pageWidth / duzen.W).toFixed(5));
    };
    durum = { pf, kok, kasa, alan, duzen, sigdir, olcekYaz, dil: o.dil, kitapAnahtari: anahtar, o: { ...o, icerik }, L: kurulan.L, sayfalar: kurulan.sayfalar,
      konuIlk: kurulan.konuIlk, bolumIlk: kurulan.bolumIlk, sayfaKonu: kurulan.sayfaKonu };
    // Kütüphane her karede sayfaları yeniden çizer (boştayken de). Kitap boştayken bu döngü uyutulur; bir şey olunca
    // (çevirme, sürükleme, pencere boyu) uyandırılır. uyu/uyan, vendor/page-flip.browser.js'e eklendi (dosyanın başı).
    let cizici = null; // kütüphane çiziciyi sayfalar yüklenince kurar
    let uykuZamani = null;
    const benimMi = () => !!durum && durum.pf === pf;
    const uyut = () => {
      clearTimeout(uykuZamani);
      uykuZamani = setTimeout(() => {
        if (!benimMi()) return;
        if (!cizici) return;
        if (pf.getState() === "read" && !cizici.animation) { if (cizici.uyu) cizici.uyu(); } else uyut();
      }, 400);
    };
    const uyandir = () => { if (cizici && cizici.uyan) cizici.uyan(); uyut(); };
    ["flipNext", "flipPrev", "flip", "turnToPage", "update"].forEach((ad) => {
      const asil = pf[ad].bind(pf);
      pf[ad] = (...a) => { uyandir(); return asil(...a); };
    });
    const boyutta = () => uyandir();
    window.addEventListener("resize", boyutta);
    durum.temizle = () => { clearTimeout(uykuZamani); window.removeEventListener("resize", boyutta); };
    pf.loadFromHTML(kitapEl.querySelectorAll(".ak-sayfa"));
    cizici = pf.getRender();
    const sayfaEl = [...kitapEl.querySelectorAll(".ak-sayfa")];
    kasa.classList.remove("ak-yukleniyor");
    olcekYaz();
    pf.on("update", olcekYaz);
    // Furkan (2026-12-19): "yazılar kopyalanmıyor", sayfanın ortasına basınca sayfa kıvrılıyor. Kütüphane sayfanın her
    // yerinde fareye basılınca sayfayı tutar ve seçimi engeller (preventDefault). Bu yüzden basma yalnız sayfanın dış
    // kenar boşluğunda (yazının dışında kalan şerit) ve kapaklarda kütüphaneye geçer; yazının olduğu yerde seçilip
    // kopyalanır. Sayfa düğmelerle, ok tuşlarıyla, dış kenardan ve telefonda parmakla kaydırarak çevrilir.
    const kenardaMi = (e) => {
      const hedef = e.target && e.target.closest ? e.target.closest(".ak-sayfa") : null;
      if (hedef && hedef.dataset.density === "hard") return true;
      // hesap, açık duran düz sayfalara göre yapılır (çevrilmekte olan sayfanın kopyası ya da gölgesi değil)
      const i = pf.getCurrentPageIndex();
      const acik = (duzen.ad === "yatay" && i > 0 ? [i, i + 1] : [i]).map((x) => sayfaEl[x]).filter(Boolean);
      const s = acik.find((p) => { const q = p.getBoundingClientRect(); return e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom; });
      if (!s) return false;
      if (s.dataset.density === "hard") return true;
      const r = s.getBoundingClientRect();
      const ic = s.querySelector(".ak-yazi");
      const cs = ic ? getComputedStyle(ic) : null;
      // yatay düzende sayfa içi ölçeklidir: boşluklar ekrandaki boya çevrilir
      const olcek = ic && ic.offsetWidth ? r.width / ic.offsetWidth : 1;
      const solBosluk = cs ? parseFloat(cs.paddingLeft) * olcek - 3 : 20, sagBosluk = cs ? parseFloat(cs.paddingRight) * olcek - 3 : 20;
      if (s.classList.contains("sol")) return e.clientX - r.left <= solBosluk;
      if (s.classList.contains("sag")) return r.right - e.clientX <= sagBosluk;
      return e.clientX - r.left <= solBosluk || r.right - e.clientX <= sagBosluk;
    };
    // sağ ve orta tıklama (sağ tık menüsünden kopyalama) hiçbir yerde sayfayı çevirmez; sol tık yalnız dış kenarda
    kitapEl.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || !kenardaMi(e)) { e.stopPropagation(); return; }
      uyandir();
    }, true);
    // Dokunmatik ekranda sayfa yalnız yatay kaydırmayla, kaydırılan yöne çevrilir. Kütüphanenin kendi dokunma işlemi
    // kullanılmaz: o, yazıyı seçmek için parmağı basılı tutmayı sayfayı tutmak sayıp parmak kalkınca sayfayı çevirir ve
    // yavaş bir kaydırmayı sürükleme sayıp sayfayı ters yöne çevirebilir. Basılı tutmak yazıyı seçer, dikey kaydırmak
    // sayfayı kaydırır, kısa dokunuş yalnız dış kenarda ve kapakta sayfayı çevirir (fare gibi).
    let parmak = null;
    kitapEl.addEventListener("touchstart", (e) => {
      parmak = null;
      e.stopPropagation();
      const t = e.touches && e.touches[0];
      if (!t || e.touches.length > 1) return;
      parmak = { x: t.clientX, y: t.clientY, zaman: Date.now() };
    }, true);
    kitapEl.addEventListener("touchend", (e) => {
      const p = parmak;
      parmak = null;
      const t = e.changedTouches && e.changedTouches[0];
      if (!p || !t || pf.getState() !== "read") return;
      const dx = t.clientX - p.x, dy = Math.abs(t.clientY - p.y);
      const secimVar = !!window.getSelection && !window.getSelection().isCollapsed;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * dy && Date.now() - p.zaman < 800 && !secimVar) { if (dx < 0) pf.flipNext(); else pf.flipPrev(); }
    }, true);
    pf.on("flip", (e) => { if (!benimMi()) return; durumYaz(e.data); adresYaz(e.data); });
    pf.on("changeState", (e) => {
      if (!benimMi()) return;
      if (e.data === "read") uyut(); else uyandir();
      // kapalı kitap ortadadır; kapak çevrilmeye başlayınca açık kitabın yerine kayar, çevirme bitince durum yeniden yazılır
      if (e.data === "flipping" || e.data === "user_fold") {
        kasa.classList.remove("kapali-on", "kapali-arka");
        kasa.classList.add("acik");
      }
      if (e.data === "read") durumYaz(pf.getCurrentPageIndex());
    });
    kok.querySelector(".ak-onceki").addEventListener("click", () => pf.flipPrev());
    kok.querySelector(".ak-sonraki").addEventListener("click", () => pf.flipNext());
    // adres yalın #akademi ya da saklı yerin konusuysa kitap saklı yerde açılır; değilse adresin gösterdiği yerde
    const adresKonu = o.grupId ? [o.grupId, o.konuId].filter(Boolean).join("/") : "";
    let ilk;
    if (!o.zorla && sonYer && (adresKonu === "" || adresKonu === sonYer.anahtar)) {
      ilk = sonYer.kitap === anahtar && sonYer.i < kurulan.sayfalar.length ? sonYer.i : konudakiYer(sonYer.anahtar, sonYer.kesir);
    } else {
      ilk = konudakiYer(adresKonu, o.kesir);
    }
    if (ilk > 0) pf.turnToPage(ilk);
    uyandir();
    durumYaz(pf.getCurrentPageIndex());
    setTimeout(() => kasa.classList.add("gecis"), 60); // kapalı kitabın ilk yeri kaymadan çizilir
    // dizme sürerken pencere boyu değiştiyse (ör. telefon yan çevrildi) düzen yeniden denetlenir. Yalnız pencere boyuna
    // bakılır: kaydırma çubuğunun belirmesi gibi kitabın kendi yol açtığı değişiklik yeniden kurulum başlatmaz.
    if (`${window.innerWidth}x${window.innerHeight}` !== pencere) window.dispatchEvent(new Event("resize"));
    return true;
  }

  window.WW_AKADEMI_KITAP = { ciz, kapat };
})();
