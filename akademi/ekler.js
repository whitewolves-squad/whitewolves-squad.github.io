/* WHITEWOLVES · Akademi'nin yan başlıkları: Fraksiyonlar ve Cephanelik.
   Furkan, 2026-12-20: "fraksiyon ve cephaneliği kitaptan çıkar, yan başlık aç; interaktif oldukları için kitap şeklinde
   olmuyor, diğerleri iyi". Kitabın (akademi/kitap.js) yanında, sayfa çevrilmeden okunan ve seçilerek gezilen iki sayfa.
   Hiçbir ayrıntı aç-kapa arkasına saklanmaz: seçilen fraksiyonun her kiti bütün teçhizatıyla, her alayı bütün araç ve
   avantajlarıyla, her silah bütün değerleriyle açıkta durur. Seçim yalnız neyin gösterileceğini belirler.
   Adresler: #akademi/fraksiyonlar/(manga|alaylar)/<fraksiyon>, #akademi/fraksiyonlar/tier,
   #akademi/cephanelik/silahlar[/<kategori>], #akademi/cephanelik/(balistik|zirh|hesap).
   Veri: WW_AKADEMI (icerik.js: konular ve manga), WW_AKADEMI_VERI (arac-veri.js), yazılar ve araçlar WW_AKADEMI_ARAC'tan
   (araclar.js). Biri yüklenemezse yalnız ona bağlı sayfa uyarı gösterir; manga rehberi ve tier list yine açılır.
   Stil: akademi/ekler.css (bütün kurallar .ak-ek-bolum altında; sitenin geri kalanına dokunmaz). */
(function () {
  "use strict";

  const kac = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const YAZI = {
    tr: { kitap: "Kitap", tier: "Tier list", oyuncu: "oyuncu", veya: "veya", ara: "Ad ya da kalibre", ara_etiket: "Silah ara", alaylar: "Alaylar",
      akademi: "Akademi", fraksiyon: "Fraksiyon" },
    en: { kitap: "Book", tier: "Tier list", oyuncu: "players", veya: "or", ara: "Name or caliber", ara_etiket: "Search weapons", alaylar: "Regiments",
      akademi: "Academy", fraksiyon: "Faction" },
  };
  // Ülke bayrakları img/bayrak/ altında (açık lisanslı set); CRF, IMF, WPMC ve MEI devlet değil, kısaltmaları kutu içinde
  const BAYRAK = {
    usa: "us.svg", usmc: "us.svg", rgf: "ru.svg", vdv: "ru.svg", pla: "cn.svg", plaagf: "cn.svg", caf: "ca.svg",
    baf: "gb.svg", adf: "au.svg", afu: "ua.svg", tlf: "tr.svg", gfi: "ir.svg",
  };
  // yan başlıklar ve sekmeleri (konu kimlikleri icerik.js'teki gibi)
  const BOLUM = { fraksiyonlar: ["manga", "alaylar", "tier"], cephanelik: ["silahlar", "balistik", "zirh", "hesap"] };
  // sayfalar arasında hatırlanan seçimler: son bakılan fraksiyon ve silah süzgeçlerinin üçü (kategori, fraksiyon, arama)
  const durum = { fraksiyon: null, kat: "all", fak: "all", q: "" };

  const bayrakHtml = (id, kod, ek = "") => (BAYRAK[id]
    ? `<img class="ak-bayrak${ek}" src="img/bayrak/${BAYRAK[id]}" alt="">`
    : `<span class="ak-bayrak ak-bayrak-yok${ek}" lang="en">${kac(kod)}</span>`);
  const coz = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  // verideki İngilizce açıklamaların Türkçesi (araclar.js; Furkan, 2026-12-20: "çoğu yer İngilizce … hepsine bak")
  const CV = () => (window.WW_AKADEMI_ARAC && window.WW_AKADEMI_ARAC._kitap && window.WW_AKADEMI_ARAC._kitap.ceviri) || {};
  const sure = (dil, s) => (CV().sureTr ? CV().sureTr(dil, s) : s);
  /* Kit değerleri (manga rehberi araclar.js yüklenemese de açılır, bu yüzden burada): Türkçede birimler ("(6 mags)" → "(6 şarjör)",
     sayıdan sonra tekil) ve açıklayıcı sözcükler ("underbarrel", "(Optic)"); İngilizcede "veya" → "or" ve tekil/çoğul uyumu
     ("(6 round)" → "(6 rounds)"). araclar.js'teki kopyası (eski görünüm) aynı sonucu vermeli; ek_denetle.py denetler. */
  // Türkçe sözcükler lang="tr" taşır: kit değeri İngilizce teçhizat adlarıyla lang="en" kutuda durur, ekran okuyucu doğru okusun
  const KIT_BIRIM_TR = [[/\bveya\b/g, '<span lang="tr">veya</span>'], [/\b(\d+) mags\b/g, '<span lang="tr">$1 şarjör</span>'],
    [/\b(\d+) rounds?\b/g, '<span lang="tr">$1 mermi</span>'], [/\b(\d+) rockets?\b/g, '<span lang="tr">$1 roket</span>'],
    [/\b(\d+) mines\b/g, '<span lang="tr">$1 mayın</span>'], [/\b(\d+) block\b/g, '<span lang="tr">$1 blok</span>'],
    [/\s*\bunderbarrel\b/g, ' <span lang="tr">(namlu altı)</span>'], [/\(Optic\)/g, '<span lang="tr">(optikli)</span>']];
  const kitDeger = (dil, v) => {
    const d = String(v).replace(/ · veya /g, " veya ");
    if (dil !== "en") return KIT_BIRIM_TR.reduce((s, [a, b]) => s.replace(a, b), d);
    return d.replace(/\bveya\b/g, "or").replace(/\b1 (round|mag|rocket|mine|block|grenade)s\b/g, "1 $1")
      .replace(/\b(\d+) (round|mag|rocket|mine|block|grenade)\b(?!s)/g, (m, n, b) => (n === "1" ? m : `${n} ${b}s`));
  };
  // alay adları oyundaki gibi kalır; "(Team 2)" açıklamadır (araclar.js'te tanımlı; o dosya yoksa alaylar sayfası zaten açılmaz)
  const alayAdi = (dil, s) => (CV().alayAdi ? CV().alayAdi(dil, s) : s);
  // alay adı lang="en" başlıkta; Türkçe eki "(2. takım)" lang="tr" taşır
  const alayAdiHtml = (dil, s) => kac(alayAdi(dil, s)).replace(/\((\d+)\. takım\)/g, '<span lang="tr">($1. takım)</span>');

  /* ---------- Akademi başlığı ve yan başlıklar (kitapta da aynı) ---------- */
  function ust(dil, secili, baslik) {
    const A = window.WW_AKADEMI, L = YAZI[dil === "en" ? "en" : "tr"];
    const grupAdi = (id) => { const g = A && A.gruplar.find((x) => x.id === id); return g ? (dil === "en" ? g.en : g.tr) : id; };
    const b = baslik || L.akademi;
    const sec = [["", L.kitap], ["fraksiyonlar", grupAdi("fraksiyonlar")], ["cephanelik", grupAdi("cephanelik")]];
    return `<div class="baslik-serit ak-akademi-ust"><h1 class="bolum-baslik">${kac(b)}</h1>`
      + `<nav class="arsiv-sec ak-yan" aria-label="${kac(b)}">${sec.map(([id, yazi]) =>
        `<a href="#akademi${id ? `/${id}` : ""}"${id === (secili || "") ? ' class="secili" aria-current="page"' : ""}>${kac(yazi)}</a>`).join("")}</nav></div>`;
  }

  /* ---------- manga rehberi: her kit bütün teçhizatıyla ---------- */
  function rozetTuru(r) {
    const on = r.split(" · ")[0];
    if (on === "FIXED") return "sabit";
    if (/PRIORITY$/.test(on)) return "oncelikli";
    if (on === "FALLBACK") return "yedek";
    if (/^IF /.test(on)) return "kosullu";
    if (on === "OPTIONAL") return "istege";
    if (/OPTION$/.test(on)) return "secenek";
    return "sabit";
  }
  // satırlar her kitte aynı sırada: birincil, sis, tanksavar, ikincil, tıbbi, patlayıcı, ekipman (rehberde sıra kitten kite değişiyordu)
  const SIRA = ["Primary", "Smoke", "Anti-Tank", "Secondary", "Medical", "Explosives", "Equipment"];
  const sira = (a) => { const i = SIRA.indexOf(a); return i < 0 ? 99 : i; };
  function kitKarti(y, dil) {
    const H = (window.WW_AKADEMI_ARAC && window.WW_AKADEMI_ARAC._hesap) || {};
    const alanAd = (a) => (dil === "en" || !H.ALAN_TR ? a : H.ALAN_TR[a] || a);
    const deger = (v) => kitDeger(dil, v);
    // rozetteki İngilizce kit adı (Rifleman) Türkçe sayfada büyük harfe "RİFLEMAN" diye çevrilmesin
    let rozet = kac(H.rozetCevir ? H.rozetCevir(dil, y.rozet) : y.rozet);
    if (dil !== "en") rozet = rozet.replace(/\bRifleman\b/g, '<span lang="en">Rifleman</span>');
    const no = parseInt(y.no, 10);
    const alanlar = y.alanlar.slice().sort((a, b) => sira(a[0]) - sira(b[0]))
      .map(([a, v]) => `<dt>${kac(alanAd(a))}</dt><dd lang="en">${deger(v)}</dd>`).join("");
    return `<article class="ak-kit" data-no="${kac(y.no)}"><header class="ak-kit-bas">${y.no !== String(no) ? `<span class="ak-kit-kod">${kac(y.no)}</span>` : ""}`
      + `<h3 class="ak-kit-ad" lang="en">${kac(y.kit)}</h3><span class="ak-rozet ak-rozet-${rozetTuru(y.rozet)}">${rozet}</span></header>`
      + `<dl class="ak-kit-alanlar">${alanlar}</dl></article>`;
  }
  function mangaHtml(f, dil, L) {
    // aynı yuvanın seçenekleri ("veya"): kaynakta aynı bloktaki kitler (ör. 7A/7B). Bloksuz kit (ör. "İSTEĞE BAĞLI" 8C
    // Rifleman) rehberde olduğu gibi kendi numarasıyla ayrı durur
    const gruplar = [];
    f.gruplar.forEach((g) => g.yuvalar.forEach((y) => {
      const no = parseInt(y.no, 10), blok = y.blok != null ? y.blok : null, son = gruplar[gruplar.length - 1];
      if (son && son.no === no && blok !== null && son.blok === blok) son.kitler.push(y);
      else gruplar.push({ no, blok, kitler: [y] });
    }));
    return `<div class="ak-manga">${gruplar.map((g) => `<div class="ak-yuva-grup" data-yuva="${g.no}"><span class="ak-yuva-no">${g.no}</span>`
      + `<div class="ak-yuva-kitler">${g.kitler.map((y) => kitKarti(y, dil)).join(`<div class="ak-veya">${kac(L.veya)}</div>`)}</div></div>`).join("")}</div>`;
  }

  /* ---------- alaylar: komutan yetenekleri, bütün alaylar, araçları ve avantajları ---------- */
  function alaylarHtml(fid, Lt, L, dil) {
    const D = window.WW_AKADEMI_VERI, d = D.REGS_DATA[fid], x = D.REG_X[fid], KOL = D.REG_COLS;
    const kod = fid.toUpperCase();
    let h = x
      ? `<section class="ak-komutan-kutu"><h3 class="ak-ek-etiket">${kac(Lt.komutan)}</h3><ul class="ak-komutan">${x.cmd.map((a) => {
        // yetenek adları oyundaki adıyla kalır; iki açıklama satırı Türkçede çevrilir
        const tr = dil !== "en" && (CV().KOMUTAN_TR || {})[a[0]];
        return `<li><span${tr ? "" : ' lang="en"'}>${kac(tr || a[0])}</span>${a[1] ? `<span class="ak-pul">${kac(sure(dil, a[1]))}</span>` : ""}</li>`;
      }).join("")}</ul></section>`
      : `<p class="ak-ek-dipnot">${kac(Lt.komutan_bos)}: —</p>`;
    if (!d || !d.regs || !d.regs.length) return `${h}<p class="ak-ek-dipnot">${kac(Lt.alay_yok(kod))}</p>`;
    // alaylar arasında hızlı geçiş: hepsi aşağıda açık durur, düğme yalnız oraya götürür
    if (d.regs.length > 1) {
      h += `<nav class="ak-alay-git ak-yana-kayar" aria-label="${kac(L.alaylar)}">${d.regs.map((r) =>
        `<button type="button" data-hedef="${kac(r.id)}" lang="en">${alayAdiHtml(dil, r.name)}</button>`).join("")}</nav>`;
    }
    const satir = (v) => `<li><span class="ak-alay-adet">${kac(v.c)}×</span><span class="ak-alay-arac" lang="en">${kac(v.n)}</span>`
      + `${v.tk !== "" ? `<span class="ak-pul">${kac(Lt.ticket(v.tk))}</span>` : ""}${v.rs !== "" ? `<span class="ak-pul">${kac(sure(dil, v.rs))}</span>` : ""}`
      + `${v.dl !== "" ? `<span class="ak-pul ak-pul-uyari">${kac(Lt.gecikme(sure(dil, v.dl)))}</span>` : ""}</li>`;
    h += d.regs.map((r) => {
      const kolonlar = KOL.map((kol, i) => {
        const vs = r.vehicles.filter((v) => kol.cats.includes(v.cat));
        return `<div class="ak-alay-kolon"><h4 class="ak-ek-etiket">${kac(Lt.kolonlar[i] || kol.t)}</h4>`
          + `${vs.length ? `<ul class="ak-arac-liste">${vs.map(satir).join("")}</ul>` : `<p class="ak-alay-bos">—</p>`}</div>`;
      }).join("");
      const pk = x && x.perks[r.id];
      const avantaj = pk && pk.length
        ? `<div class="ak-alay-kolon ak-alay-avantajlar"><h4 class="ak-ek-etiket">${kac(Lt.perk)}</h4><ul class="ak-avantaj">${pk.map((t) => {
          const tr = dil !== "en" && (CV().AVANTAJ_TR || {})[t];
          return `<li${tr ? "" : ' lang="en"'}>${kac(tr || t)}</li>`;
        }).join("")}</ul></div>`
        : "";
      // başlık odaklanabilir: alay düğmesi klavyeyle basılınca odak buraya gelir
      return `<section class="ak-alay" data-id="${kac(r.id)}"><h3 class="ak-alay-ad" lang="en" tabindex="-1">${alayAdiHtml(dil, r.name)}</h3>`
        + `${r.desc ? `<p class="ak-alay-acik">${kac(r.desc)}</p>` : ""}<div class="ak-alay-kolonlar">${kolonlar}${avantaj}</div></section>`;
    }).join("");
    return h;
  }

  /* ---------- silahlar: her silahın bütün değerleri açıkta ---------- */
  // silah sınıfının Türkçe adı (kısaltmalar kalır); adreste ve süzgeçte İngilizce kimlik kullanılır
  const katAdi = (dil, k) => (dil !== "en" && (CV().KATEGORI_TR || {})[k]) || k;
  function silahKarti(w, Lt, dil) {
    const D = window.WW_AKADEMI_VERI, s = D.WEAPON_STATS[w.n], h = D.HANDLING[w.n];
    // değerler ve biçimleri araclar.js'te (silahSatirlari: Türkçede ondalık virgül, "sn", "atım/dk"; bozuk veri "—")
    const hucre = ([l, v]) => `<div class="ak-sk-hucre"><span>${kac(l)}</span><b>${v}</b></div>`;
    const ss = CV().silahSatirlari(dil, s, h);
    const deg = ss.deg.map(hucre).join(""), kul = ss.kul.map(hucre).join("");
    const govde = deg || kul
      ? `${deg ? `<div class="ak-sk-degerler">${deg}</div>` : ""}${kul ? `<div class="ak-sk-kul"><span class="ak-sk-kul-et">${kac(Lt.kullanim)}</span><div class="ak-sk-degerler">${kul}</div></div>` : ""}`
      : `<p class="ak-sk-yok">${kac(Lt.not_yok)}</p>`;
    return `<article class="ak-silah-kart" data-n="${kac(w.n)}"><header class="ak-sk-bas"><h3 class="ak-sk-ad" lang="en">${kac(w.n)}</h3>`
      + `<span class="ak-sk-tur"${katAdi(dil, w.t) === w.t ? ' lang="en"' : ""}>${kac(katAdi(dil, w.t))}</span><span class="ak-sk-kalibre"${CV().kalibre(dil, w.c) === w.c ? ' lang="en"' : ""}>${kac(CV().kalibre(dil, w.c))}</span>`
      + `<span class="ak-sk-fak" lang="en">${w.f.map((f) => `<span class="ak-pul">${kac(f)}</span>`).join("")}</span></header>${govde}</article>`;
  }
  // etiket sıranın üstünde, düğmeler altında (telefonda düğme sırası yana kayar, etiket yerinde kalır)
  const secici = (sinif, etiket, secenekler, secili) => `<div class="ak-secici-grup"><span class="ak-secici-etiket">${kac(etiket)}</span>`
    + `<div class="ak-secici ${sinif} ak-yana-kayar" role="group" aria-label="${kac(etiket)}">${secenekler.map(([d, yazi, on, en]) =>
      `<button type="button" data-d="${kac(d)}"${en ? ' lang="en"' : ""} aria-pressed="${d === secili}">${on || ""}${kac(yazi)}</button>`).join("")}</div></div>`;
  function silahlarHtml(Lt, L, dil) {
    const D = window.WW_AKADEMI_VERI;
    const katlar = D.CATEGORIES.map((c) => [c, c === "all" ? Lt.tumu : katAdi(dil, c), "", c !== "all" && katAdi(dil, c) === c]);
    const faklar = D.FACTIONS.map((f) => [f, f === "all" ? Lt.tumu : f, f === "all" ? "" : bayrakHtml(f.toLowerCase(), f, " ak-bayrak-mini"), f !== "all"]);
    return `<div class="ak-silah-suzgec ak-arac">${secici("ak-silah-kat", Lt.kategori, katlar, durum.kat)}${secici("ak-silah-fak", Lt.fraksiyon, faklar, durum.fak)}`
      + `<div class="ak-silah-ara-satir"><input type="search" class="ak-silah-ara" placeholder="${kac(L.ara)}" aria-label="${kac(L.ara_etiket)}" autocomplete="off" spellcheck="false" value="${kac(durum.q)}">`
      + `<span class="ak-silah-say" aria-live="polite"></span></div>`
      + `<p class="ak-silah-not">${kac(Lt.not_kullanim)} ${kac(Lt.not_av)}</p></div>`
      + `<p class="ak-silah-tur" hidden></p>`
      + `<div class="ak-silah-izgara">${D.WEAPONS.map((w) => silahKarti(w, Lt, dil)).join("")}</div>`
      + `<p class="ak-silah-bos ak-ek-dipnot" hidden>${kac(Lt.silah_yok)}</p>`;
  }
  // Arama: büyük-küçük harf, Türkçe İ/ı ve aksan duyarsız; × yerine x, ondalıkta virgül yazılabilir ("7.62x39", "5,56");
  // baştaki/sondaki boşluk sayılmaz; her kelime adda ya da kalibrede geçmeli, tire ve boşluk yok sayılarak da ("ak74",
  // "RPG 7") (bağımsız denetim, 2026-12-20)
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en").replace(/ı/g, "i")
    .replace(/×/g, "x").replace(/,/g, ".");
  function uyar(w, kelimeler) {
    if (!kelimeler.length) return true;
    const m = norm(`${w.n} ${w.c}`), m2 = m.replace(/[\s-]/g, "");
    return kelimeler.every((k) => m.includes(k) || m2.includes(k.replace(/-/g, "")));
  }
  function silahBagla(kok, Lt, dil) {
    const D = window.WW_AKADEMI_VERI, AR = window.WW_AKADEMI_ARAC;
    const T = AR._kitap.TUR_ACIKLAMA[dil === "en" ? "en" : "tr"];
    const kartlar = [...kok.querySelectorAll(".ak-silah-kart")];
    const sayac = kok.querySelector(".ak-silah-say"), tur = kok.querySelector(".ak-silah-tur"), bos = kok.querySelector(".ak-silah-bos");
    const uygula = () => {
      const kelimeler = norm(durum.q).split(/\s+/).filter(Boolean);
      let n = 0;
      kartlar.forEach((k, i) => {
        const w = D.WEAPONS[i];
        const gor = (durum.kat === "all" || w.t === durum.kat) && (durum.fak === "all" || w.f.includes(durum.fak)) && uyar(w, kelimeler);
        k.hidden = !gor;
        if (gor) n++;
      });
      sayac.textContent = Lt.silah_say(n);
      bos.hidden = n > 0;
      const acik = durum.kat !== "all" && T[durum.kat];
      tur.hidden = !acik;
      tur.innerHTML = acik ? `<b${katAdi(dil, durum.kat) === durum.kat ? ' lang="en"' : ""}>${kac(katAdi(dil, durum.kat))}</b> ${kac(T[durum.kat])}` : "";
      kok.querySelectorAll(".ak-silah-kat button[data-d]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === durum.kat)));
      kok.querySelectorAll(".ak-silah-fak button[data-d]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === durum.fak)));
      // Silahlar sekmesi seçili kategoriye götürür (sekmeden dönünce süzgeçlerin üçü birden yerinde)
      const sekme = kok.querySelector('nav.ak-ek-sekme a[data-konu="silahlar"]');
      if (sekme) sekme.setAttribute("href", silahAdresi());
    };
    kok.querySelectorAll(".ak-silah-kat button[data-d]").forEach((b) => b.addEventListener("click", () => {
      durum.kat = b.dataset.d;
      // kategori adreste durur (bağlantıyla paylaşılabilir); sayfa yeniden çizilmez
      history.replaceState(null, "", silahAdresi());
      uygula();
    }));
    kok.querySelectorAll(".ak-silah-fak button[data-d]").forEach((b) => b.addEventListener("click", () => { durum.fak = b.dataset.d; uygula(); }));
    kok.querySelector(".ak-silah-ara").addEventListener("input", (e) => { durum.q = e.target.value; uygula(); });
    uygula();
    // telefonda süzgeç sıraları yana kayar: adresle ya da önceki ziyaretten gelen seçim görünür kalsın
    kok.querySelectorAll(".ak-silah-suzgec .ak-secici").forEach((s) => ortala(s, s.querySelector('button[aria-pressed="true"]')));
  }
  const silahAdresi = () => (durum.kat === "all" ? "#akademi/cephanelik/silahlar" : `#akademi/cephanelik/silahlar/${encodeURIComponent(durum.kat)}`);
  // yana kayan bir sıranın içindeki öğeyi sıranın ortasına getirir (sıra taşmıyorsa dokunmaz)
  function ortala(serit, oge) {
    if (!serit || !oge || serit.scrollWidth <= serit.clientWidth) return;
    serit.scrollLeft += oge.getBoundingClientRect().left - serit.getBoundingClientRect().left - (serit.clientWidth - oge.offsetWidth) / 2;
  }

  /* ---------- klavye odağı ---------- */
  // Sayfa yeniden çizilince basılan denetim (bayrak, sekme, yan başlık) yeni sayfada yeniden odaklanır; klavyeyle gezen
  // kullanıcı yerini kaybetmez (eski araçlardaki odakGeri gibi)
  function odakAl(icerik) {
    const o = document.activeElement;
    if (!o || !icerik.contains(o)) return null;
    if (o.closest(".ak-fk-sec") && o.dataset.f) return { tur: "f", d: o.dataset.f };
    if (o.closest("nav.ak-ek-sekme") && o.dataset.konu) return { tur: "sekme", d: o.dataset.konu };
    if (o.closest("nav.ak-yan")) return { tur: "yan", d: (o.getAttribute("href") || "").split("/")[1] || "" };
    return null;
  }
  function odakVer(kok, a) {
    if (!a) return;
    let el = null;
    if (a.tur === "f") el = kok.querySelector(`.ak-fk-sec a[data-f="${CSS.escape(a.d)}"]`);
    if (a.tur === "sekme") el = kok.querySelector(`nav.ak-ek-sekme a[data-konu="${CSS.escape(a.d)}"]`);
    if (a.tur === "yan") el = [...kok.querySelectorAll("nav.ak-yan a")].find((x) => ((x.getAttribute("href") || "").split("/")[1] || "") === a.d);
    if (el) el.focus({ preventScroll: true });
  }

  /* ---------- çizim ---------- */
  // o: { dil, grupId, konuId, parca, baslik, bosYazi } → çizildiyse true
  function ciz(icerik, o) {
    const A = window.WW_AKADEMI, V = window.WW_AKADEMI_VERI, AR = window.WW_AKADEMI_ARAC;
    const bolum = o.grupId;
    if (!A || !BOLUM[bolum]) return false;
    const dil = o.dil === "en" ? "en" : "tr";
    const L = YAZI[dil];
    // araç yazıları araclar.js'te: yüklenemediyse yalnız ona bağlı sayfalar (alaylar, silahlar, araçlar) uyarı gösterir
    const Lt = AR && AR._kitap ? AR._kitap.yz(dil) : null;
    const dilde = (x) => (dil === "en" ? x.en : x.tr);
    const konular = BOLUM[bolum].filter((k) => A.konular[k]);
    if (!konular.length) return false;
    const konu = konular.includes(o.konuId) ? o.konuId : konular[0];
    const F = A.manga || [];
    const fraksiyonlu = konu === "manga" || konu === "alaylar";
    let f = null;
    if (fraksiyonlu) {
      f = F.find((x) => x.id === o.parca) || F.find((x) => x.id === durum.fraksiyon) || F[0];
      if (!f) return false;
      durum.fraksiyon = f.id;
    }
    // kategori adreste yoksa (Silahlar sekmesi, Cephanelik yan başlığı) hatırlanan kategori; geçersizse hepsi
    if (konu === "silahlar" && o.parca) durum.kat = o.parca !== "all" && V && V.CATEGORIES.includes(o.parca) ? o.parca : "all";
    let dogru = `#akademi/${bolum}/${konu}`;
    if (f) dogru += `/${encodeURIComponent(f.id)}`;
    if (konu === "silahlar") dogru = silahAdresi();
    const bosHtml = `<p class="bos panel">${kac(o.bosYazi || "—")}</p>`;
    const hazir = konu === "manga" || konu === "tier" ? true
      : konu === "alaylar" ? !!(V && Lt && V.REGS_DATA)
        : konu === "silahlar" ? !!(V && Lt && AR._kitap.TUR_ACIKLAMA)
          : !!(V && AR && AR[konu] && typeof AR[konu].ciz === "function");

    const grup = A.gruplar.find((g) => g.id === bolum);
    const sekmeAdres = (k) => (bolum === "fraksiyonlar" && k !== "tier" ? `#akademi/${bolum}/${k}/${encodeURIComponent(durum.fraksiyon || (F[0] && F[0].id) || "")}`
      : k === "silahlar" ? silahAdresi() : `#akademi/${bolum}/${k}`);
    const sekmeAdi = (k) => (k === "tier" ? L.tier : dilde(A.konular[k]).baslik);
    let h = `<nav class="ak-ek-sekme ak-yana-kayar" aria-label="${kac(grup ? dilde(grup) : bolum)}">${konular.map((k) =>
      `<a href="${sekmeAdres(k)}" data-konu="${k}"${k === konu ? ' aria-current="page"' : ""}${k === "tier" ? ' lang="en"' : ""}>${kac(sekmeAdi(k))}</a>`).join("")}</nav>`;
    if (fraksiyonlu) {
      // fraksiyon seçici: bayraklı kutular (telefonda 4 sütun, 16'sı birden görünür)
      h += `<nav class="ak-fk-sec" aria-label="${kac(Lt ? Lt.fraksiyon : L.fraksiyon)}">${F.map((x) =>
        `<a href="#akademi/${bolum}/${konu}/${encodeURIComponent(x.id)}" data-f="${kac(x.id)}"${x.id === f.id ? ' aria-current="true"' : ""}>`
        + `${bayrakHtml(x.id, x.dugme)}<span lang="en">${kac(x.dugme)}</span></a>`).join("")}</nav>`;
      // manga rehberinde "USA · United States Army · 9 Players" → "United States Army · 9 oyuncu"; alaylarda alay verisindeki
      // fraksiyon adı (ör. "Ground Forces of Iran"); oyuncu sayısı manga içindir (İngilizce adlar büyük harfte "İ" olmasın)
      let etiket;
      if (konu === "alaylar" && V && V.REGS_DATA && V.REGS_DATA[f.id]) etiket = `<span lang="en">${kac(V.REGS_DATA[f.id].name)}</span>`;
      else {
        const m = f.etiket.match(/^(.*) · (\d+) Players$/);
        etiket = m
          ? `<span lang="en">${kac(m[1].split(" · ").filter((x) => x !== f.ad).join(" · "))}</span> · <span class="ak-ek-tek">${m[2]} ${kac(L.oyuncu)}</span>`
          : `<span lang="en">${kac(f.etiket)}</span>`;
      }
      h += `<header class="ak-fk-bas">${bayrakHtml(f.id, f.dugme, " ak-bayrak-buyuk")}<div><h2 class="ak-fk-ad" lang="en">${kac(f.ad)}</h2><div class="ak-fk-etiket">${etiket}</div></div></header>`;
      h += !hazir ? bosHtml : konu === "manga" ? mangaHtml(f, dil, L) : alaylarHtml(f.id, Lt, L, dil);
    } else if (konu === "tier") {
      const K = A.konular.tier, en = dil === "en" && K.en.html;
      h += `<article class="ak-ek-metin"><div class="ak-sg" lang="${en ? "en" : "tr"}"><div class="ak-konu-bas"><h2 class="ak-konu-ad" lang="${dil}">${kac(dilde(K).baslik)}</h2></div>${en ? K.en.html : K.tr.html}</div></article>`;
    } else {
      // silahlar ve araçlar: sayfanın konusu ekran okuyucu için başlık (görünmez; sekme zaten gösteriyor)
      h += `<h2 class="gizli-ekran">${kac(sekmeAdi(konu))}</h2>`;
      if (!hazir) h += bosHtml;
      else if (konu === "silahlar") h += silahlarHtml(Lt, L, dil);
      // araçlar eski Akademi'deki yerlerinde (.ak-govde.ak-arac) nasıl görünüyorsa öyle: etiketler, pullar, boşluklar aynı
      else h += `<div class="ak-arac-kart ak-govde ak-arac"><div class="ak-arac-yer" data-arac="${kac(konu)}"></div></div>`;
    }
    const odak = odakAl(icerik);
    icerik.innerHTML = `<section class="bolum ak-ek-bolum" data-bolum="${bolum}" data-konu="${konu}">${o.baslik || ust(dil, bolum)}${h}</section>`;
    const kok = icerik.querySelector(".ak-ek-bolum");
    // kaynak metindeki dış bağlantılar yeni sekmede
    kok.querySelectorAll('.ak-ek-metin a[href^="http"]').forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
    if (hazir && konu === "silahlar") silahBagla(kok, Lt, dil);
    const yer = kok.querySelector(".ak-arac-yer");
    if (yer) {
      try {
        AR[konu].ciz(yer, { dil, parca: null, git: () => {} });
      } catch (e) {
        yer.innerHTML = "";
      }
      // aracın hatası yalnız aracın yerini etkiler: sekmeler ve başlık kalır
      if (!yer.firstChild) yer.closest(".ak-arac-kart").outerHTML = bosHtml;
    }
    kok.querySelectorAll(".ak-alay-git button").forEach((b) => b.addEventListener("click", () => {
      const hedef = [...kok.querySelectorAll(".ak-alay[data-id]")].find((x) => x.dataset.id === b.dataset.hedef);
      if (!hedef) return;
      // sitenin üst şeridi yapışkan: alay başlığı onun altında kalmasın; odak alayın başlığına geçer
      const ustSerit = document.querySelector(".ust");
      const pay = (ustSerit ? ustSerit.getBoundingClientRect().height : 0) + 12;
      window.scrollTo({ top: Math.max(0, hedef.getBoundingClientRect().top + window.scrollY - pay) });
      const bas = hedef.querySelector(".ak-alay-ad");
      if (bas) bas.focus({ preventScroll: true });
    }));
    // telefonda yana kayan sekmelerde seçili sekme görünür kalsın
    const sekme = kok.querySelector(".ak-ek-sekme");
    ortala(sekme, sekme && sekme.querySelector('[aria-current="page"]'));
    odakVer(kok, odak);
    if (coz(location.hash) !== coz(dogru)) history.replaceState(null, "", dogru);
    return true;
  }

  window.WW_AKADEMI_EK = { bolumler: Object.keys(BOLUM), ciz, ust, _bicim: { kitDeger } };
})();
