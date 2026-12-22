/* WHITEWOLVES klan sitesi · tek sayfa, bağımlılıksız
   Veri: iki sunucunun (HARP, Anatolian) yalnız ortak istatistikleri, ölçüm (snapshot) bazında. */
(function () {
  "use strict";

  const V = window.WW_VERI;
  const METIN = window.WW_METIN;
  const P = V.puan;
  const KAYNAKLAR = ["harp", "anatolian"];
  const SECIMLER = ["hepsi", ...KAYNAKLAR];
  const ALAN = V.alanlar;
  const icerik = document.getElementById("icerik");
  const ipucu = document.getElementById("ipucu");

  const depoOku = (k, v) => { try { return localStorage.getItem(k) || v; } catch (e) { return v; } };
  const depoYaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* depolama yok */ } };
  // İlk açılış İngilizce (Furkan, 2026-12-02); ziyaretçi TR'ye geçerse seçimi tarayıcısında hatırlanır (ww-dil).
  let dil = depoOku("ww-dil", "en");
  if (!METIN[dil]) dil = "en";
  let kaynak = depoOku("ww-kaynak", "hepsi");
  if (!SECIMLER.includes(kaynak)) kaynak = "hepsi";
  const DONEM_SECIM = ["tum", "sezon", "ay"];
  let donem = depoOku("ww-donem", "tum");
  if (!DONEM_SECIM.includes(donem)) donem = "tum";

  /* ---------- yardımcılar ---------- */
  const t = (k, v) => {
    let s = (METIN[dil] && METIN[dil][k]) ?? METIN.tr[k] ?? k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.split("{" + a + "}").join(b);
    return s;
  };
  const yerel = () => (dil === "tr" ? "tr-TR" : "en-US");
  const say = (n, ond = 0) => {
    const m = Number(n).toLocaleString(yerel(), { minimumFractionDigits: ond, maximumFractionDigits: ond });
    return /^-0([.,]0+)?$/.test(m) ? m.slice(1) : m.replace(/^-/, "−");
  };
  const kac = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // adrese içerik özeti (veri_derle → kurt_surum): görsel değişince tarayıcı eskisini önbellekten kullanmaz
  const resim = (id) => { const v = (V.kurt_surum || {})[id]; return `img/kurt/${encodeURIComponent(id)}.webp${v ? `?v=${v}` : ""}`; };
  const tarihOku = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const tarihYaz = (s) => tarihOku(s).toLocaleDateString(yerel(), { day: "numeric", month: "short", year: "numeric" });
  const yuzde = (n, ond = 0) => (dil === "tr" ? "%" + say(n, ond) : say(n, ond) + "%");
  const OYUNCU = new Map(V.oyuncular.map((o) => [o.id, o]));
  const ad = (id) => (OYUNCU.get(id) ? OYUNCU.get(id).ad : id);
  // arama için: Türkçe küçült, ı → i, nokta/aksan işaretlerini at (DIARRHEA, diarrhea, dıarrhea aynı sayılır)
  const aramaMetni = (s) => String(s).toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const OLCUMLER = [...V.olcumler].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  const SON = OLCUMLER[OLCUMLER.length - 1];
  const kaynaklari = (sec) => (sec === "hepsi" ? KAYNAKLAR : [sec]);
  const kaynakAdi = (k) => V.kaynaklar[k].ad;

  /* Bir oyuncunun bir ölçümdeki (bas verilirse iki ölçüm farkındaki) kaydı, seçili kaynakların toplamı.
     Bir kaynakta bilinmeyen alan (null) toplama girmez, r.bilinmez[alan] işaretlenir. */
  function tabanYedek(bit, bas, k, id, a) {
    const i0 = OLCUMLER.indexOf(bas), i1 = OLCUMLER.indexOf(bit);
    if (i0 < 0 || i1 < 0) return null;
    for (let i = i0 + 1; i <= i1; i++) {
      const z = OLCUMLER[i][k] && OLCUMLER[i][k][id];
      if (z && z[a] != null) return z[a];
    }
    return null;
  }
  function kayit(bit, bas, id, sec) {
    const r = { id, kaynak: {}, bilinmez: {}, bilinen: {}, slo_pay: 0, slo_payda: 0 };
    ALAN.forEach((a) => { r[a] = 0; });
    let bulundu = false;
    for (const k of kaynaklari(sec)) {
      const x = bit && bit[k] && bit[k][id];
      if (!x) continue;
      const y = bas && bas[k] && bas[k][id];
      // iki ölçüm arasında: önceki ölçümde olmayan kaydın tabanı bilinmez, bütün geçmişi tek döneme yazılmasın diye o dönemde sayılmaz
      if (bas && !y) continue;
      bulundu = true;
      r.kaynak[k] = true;
      // dönem tabanında bilinmeyen (null) alan: dönem içinde o alanın ilk okunduğu ölçüm taban olur. İlk okunan
      // "tüm zamanlar" değeri döneme kaymaz; tabandan önceki birkaç maç sayılmaz (Furkan, 2026-12-03: bıçak ödülü
      // Aralık'tan, 3 Aralık okumasından sayılır; HARP profili sonradan açılan üyelerin SL maçı da böyle).
      const taban = (a) => (!y ? 0 : y[a] != null ? y[a] : tabanYedek(bit, bas, k, id, a));
      const d = (a) => { if (x[a] == null) return null; const tb = taban(a); return tb == null ? null : x[a] - tb; };
      for (const a of ALAN) {
        const v = d(a);
        if (v == null) r.bilinmez[a] = true; else { r[a] += v; r.bilinen[a] = true; }
      }
      // SL oranı (SL olarak oynanan maç / oynanan maç) yalnız SL maçı bilinen kaynaklardan
      const slm = d("sl_mac"), mc = d("mac");
      if (slm != null && mc != null) { r.slo_pay += slm; r.slo_payda += mc; }
    }
    // HARP galibiyeti oran × maç tahminidir; dönem farkında 0..maç dışına taşmasın
    r.galibiyet = Math.min(Math.max(r.galibiyet, 0), r.mac);
    // araç patlatma puana girmez (füzeyle mi araçtan mı olduğu HARP'ta bilinmiyor; Furkan, 2026-12-01).
    // Araçtan (mekanize) kill P.kill_m puan, öteki bütün kill'ler P.kill puan; araçta ölüm P.olum_m, öteki bütün ölümler P.olum
    // (katsayılar ayar.json → puan; Furkan, 2026-12-02).
    // Türü kayıtsız kill ve ölümler ile mekanize ayrımı bilinmeyen kaynaklar yaya (P.kill, P.olum) sayılır.
    r.puan = (r.kill - r.kill_m) * P.kill + r.kill_m * (P.kill_m ?? P.kill) + r.revive * P.revive
      + (r.olum - r.olum_m) * P.olum + r.olum_m * (P.olum_m ?? P.olum) + r.tk * P.tk;
    r.kd = r.olum ? r.kill / r.olum : r.kill;
    r.kd_p = r.olum_p ? r.kill_p / r.olum_p : r.kill_p;
    r.kd_m = r.olum_m ? r.kill_m / r.olum_m : r.kill_m;
    r.sl_orani = r.slo_payda > 0 ? r.slo_pay / r.slo_payda : 0;
    r.revive_mac = r.mac > 0 ? r.revive / r.mac : 0;
    r.tk_mac = r.mac > 0 ? r.tk / r.mac : 0;
    r.oran = r.mac ? r.galibiyet / r.mac : 0;
    r.saat = r.dakika / 60;
    r.aktif = bulundu && r.mac > 0;
    return r;
  }
  /* MVP = performans + süreklilik + SL.
     Performans: maç başı ağırlıklı puan; az oynayanın puanı dönemin klan ortalamasına çekilir
     (çekme payı = aktif üyelerin ortanca maç sayısının yarısı). Süreklilik: oynanan saat × P.saat.
     SL: SL olarak oynanan maç × P.sl (Furkan, 2026-12-02 20:06: 0,05; saat 0,10); SL maçı bilinmeyen kaynak katkı vermez.
     Aylık yarışta (tur "ay") ay_puan'daki katsayı geçerli: SL 0,5 (Furkan, 2026-12-11); Kuruluş, mevsim ve tüm zamanlar P.sl. */
  function liste(bit, bas, sec, tur) {
    const AP = (tur === "ay" && V.ay_puan) || {};
    const slK = AP.sl != null ? AP.sl : P.sl || 0;
    const l = V.oyuncular.map((o) => kayit(bit, bas, o.id, sec));
    const aktif = l.filter((o) => o.aktif);
    const topMac = aktif.reduce((t0, o) => t0 + o.mac, 0);
    const ort = topMac ? aktif.reduce((t0, o) => t0 + o.puan, 0) / topMac : 0;
    const m = aktif.map((o) => o.mac).sort((a, b) => a - b);
    const ortanca = !m.length ? 0 : m.length % 2 ? m[(m.length - 1) / 2] : (m[m.length / 2 - 1] + m[m.length / 2]) / 2;
    const C = Math.max(1, ortanca / 2);
    for (const o of l) {
      o.performans = o.aktif ? (o.puan + C * ort) / (o.mac + C) : 0;
      o.sureklilik = o.aktif ? o.saat * (P.saat || 0) : 0;
      o.liderlik = o.aktif ? o.slo_pay * slK : 0;
      o.mvp = o.performans + o.sureklilik + o.liderlik;
    }
    return l.sort((a, b) => b.aktif - a.aktif || b.mvp - a.mvp || b.kill - a.kill);
  }
  const ONBELLEK = new Map();
  const tum = (sec = kaynak) => {
    if (!ONBELLEK.has(sec)) ONBELLEK.set(sec, liste(SON, null, sec));
    return ONBELLEK.get(sec);
  };
  const siraHaritasi = (l) => new Map(l.filter((o) => o.aktif).map((o, i) => [o.id, i + 1]));
  // bilinmeyen alan: hiçbir kaynakta yoksa "–"
  const bilinmezMi = (r, alanlar) => alanlar.some((a) => r.bilinmez && r.bilinmez[a]);
  const hepsiBilinmez = (r, alanlar) => alanlar.some((a) => !(r.bilinen && r.bilinen[a]));
  const isaretli = (r, alanlar, metin) => (hepsiBilinmez(r, alanlar) ? "–" : metin);

  /* Son maçlar: üyelerin profillerindeki son maçlar, aynı maçta olanlar tek satırda toplanır. */
  const zaman = (m) => m.t + (m.s ? " " + m.s : "");
  const MAC_ILK = 12, MAC_ADIM = 25; // oyuncu sayfasındaki Son maçları: ilk görünen ve her "Daha fazla göster"de açılan
  const GRUPLAR = (() => {
    const g = new Map();
    for (const k of KAYNAKLAR) {
      const kay = (V.son_maclar && V.son_maclar[k]) || {};
      for (const [id, l] of Object.entries(kay)) {
        l.forEach((m, i) => {
          const anahtar = k === "anatolian" ? ["a", m.t, m.s, m.h, m.m].join("|") : ["h", m.t, m.h, m.m, m.taraf, m.r].join("|");
          if (!g.has(anahtar)) g.set(anahtar, { k, t: m.t, s: m.s, h: m.h, m: m.m, r: m.r, sira: i, oy: [] });
          const x = g.get(anahtar);
          x.sira = Math.min(x.sira, i);
          if (!x.oy.some((o) => o.id === id)) x.oy.push({ id, k: m.k, o: m.o, r: m.r });
        });
      }
    }
    // aynı maçta farklı takımlarda olan üyeler: satırın tek bir sonucu yoktur
    for (const x of g.values()) {
      const sonuclar = new Set(x.oy.map((o) => o.r));
      x.r = sonuclar.size === 1 ? x.oy[0].r : null;
      x.karisik = sonuclar.size > 1;
    }
    return [...g.values()].sort((a, b) => zaman(b).localeCompare(zaman(a)) || a.sira - b.sira);
  })();
  const gruplar = (sec) => GRUPLAR.filter((x) => sec === "hepsi" || x.k === sec);

  /* ---------- dönemler ve ödüller ----------
     Kuruluş Dönemi: kuruluş ölçümüne (ayar: kurulus.tarih, 1 Ara 2026) kadarki bütün zamanlar; bir kerelik ödül,
     Süper Lig öncesi şampiyonluklar gibi ayrı sayılır. Ondan sonra her takvim ayı ve her mevsim ayrı yarıştır
     (kış 1 Aralık–Şubat sonu, ilkbahar Mart–Mayıs, yaz Haziran–Ağustos, sonbahar Eylül–Kasım).
     Dönem değeri = dönemin ilk ölçümü ile sonraki dönemin ilk ölçümü arasındaki fark; ölçüm sınırdan 14 günden
     geç alınırsa o dönemde ödül verilmez. Her kategoride 1. kupa + altın, 2. gümüş, 3. bronz madalya alır
     (eşitlikte aynı sıra). Ödüller her zaman iki kaynağın toplamıyla hesaplanır. */
  const MADALYALAR = V.madalyalar || [];
  const AY_MIN = V.ay_min_carpan || 0.5; // aylık yarışta "en az N maç" gibi şartlar bu katsayıyla küçülür
  const MEVSIM_AD = { 12: "kis", 3: "ilkbahar", 6: "yaz", 9: "sonbahar" };
  const iki = (n) => String(n).padStart(2, "0");
  function mevsimBasi(tarih) {
    const [y, m] = tarih.split("-").map(Number);
    if (m === 12) return `${y}-12-01`;
    if (m <= 2) return `${y - 1}-12-01`;
    return `${y}-${iki(m - ((m - 3) % 3))}-01`;
  }
  const gunFarki = (a, b) => {
    const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number);
    return (Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 864e5;
  };
  const sonrakiMevsim = (bas) => { const [y, m] = bas.split("-").map(Number); return m === 12 ? `${y + 1}-03-01` : `${y}-${iki(m + 3)}-01`; };
  const mevsimAdi = (bas) => {
    const [y, m] = bas.split("-").map(Number);
    return m === 12 ? `${t("kis")} ${y}–${String(y + 1).slice(2)}` : `${t(MEVSIM_AD[m])} ${y}`;
  };
  const ayBasi = (tarih) => tarih.slice(0, 8) + "01";
  const sonrakiAy = (bas) => { const [y, m] = bas.split("-").map(Number); return m === 12 ? `${y + 1}-01-01` : `${y}-${iki(m + 1)}-01`; };
  const ayAdi = (bas) => { const [y, m] = bas.split("-").map(Number); return `${t("aylar")[m - 1]} ${y}`; };
  function donemKur(tur, bas, bit) {
    const basO = OLCUMLER.find((o) => o.tarih >= bas && o.tarih < bit) || null;
    const bitO = OLCUMLER.find((o) => o.tarih >= bit) || null;
    // kapanış ölçümü 14 günden geç alındıysa sonraki dönemin maçları karışır; başlangıç geç alındıysa dönemin bir kısmı ölçülmemiştir
    const gec = !!(bitO && gunFarki(bitO.tarih, bit) > 14);
    const basGec = !!(basO && gunFarki(basO.tarih, bas) > 14);
    return { tur, anahtar: `${tur}-${bas.slice(0, 7)}`, bas, bit, basO, bitO, gec, basGec, bitti: !!(basO && bitO && !gec && !basGec) };
  }
  const KURULUS = (() => {
    const k = V.kurulus, o = k && OLCUMLER.find((x) => x.tarih === k.tarih);
    return o ? { tur: "kurulus", anahtar: "kurulus", bas: null, bit: k.tarih, basO: null, bitO: o, bitti: true, ad: k } : null;
  })();
  function donemDizisi(tur, basi, sonraki) {
    const out = [];
    const ilk = KURULUS ? KURULUS.bit : OLCUMLER.length ? OLCUMLER[0].tarih : null;
    if (!ilk) return out;
    for (let bas = basi(ilk); bas <= basi(SON.tarih); bas = sonraki(bas)) out.push(donemKur(tur, bas, sonraki(bas)));
    return out;
  }
  const AYLAR = donemDizisi("ay", ayBasi, sonrakiAy);
  const SEZONLAR = donemDizisi("sezon", mevsimBasi, sonrakiMevsim);
  const SIMDIKI_AY = AYLAR[AYLAR.length - 1] || null, SIMDIKI_SEZON = SEZONLAR[SEZONLAR.length - 1] || null;
  const donemAdi = (d) => (d.tur === "kurulus" ? d.ad[dil] || d.ad.tr : d.tur === "ay" ? ayAdi(d.bas) : mevsimAdi(d.bas));
  const donemBitO = (d) => d.bitO || SON;
  const veriVar = (d) => !!d && (d.tur === "kurulus" || (!!d.basO && donemBitO(d).tarih > d.basO.tarih));
  const minCarpan = (d) => (d && d.tur === "ay" ? AY_MIN : 1);
  // sekmede gösterilecek dönem: verisi varsa içinde bulunulan dönem, yoksa son biten dönem
  function guncelDonem(dizi) {
    const simdi = dizi[dizi.length - 1];
    if (veriVar(simdi)) return simdi;
    return [...dizi].reverse().find((d) => d.bitti && veriVar(d)) || simdi || null;
  }
  const madalyaAdi = (md) => md[dil] || md.tr;
  const odulTemelAdi = (md) => md["odul_" + dil] || md.odul_tr || madalyaAdi(md);
  const minSart = (md, carpan = 1) => {
    const m = md.min || (md.min_mac ? { alan: "mac", deger: md.min_mac } : null);
    // sabit: true olan şart aylık yarışta küçülmez (En çok TK: her dönemde en az 10 TK, Furkan 2026-12-08)
    return md.tur === "oran" && m ? { alan: m.alan, deger: m.sabit ? m.deger : Math.ceil(m.deger * carpan) } : null;
  };
  const sartYazisi = (md, carpan = 1) => {
    const s = minSart(md, carpan);
    const parca = [];
    if (s) parca.push(t("min_sart_" + s.alan, { n: s.deger }));
    if (md.esik != null) parca.push(t("esik_" + md.alan, { n: say(md.esik, 2) }));
    return parca.join(" · ");
  };
  // eşik dahil (eşit ya da büyük), ekranda görünen iki basamaklı değerle karşılaştırılır: "0,20" görünen de alır (Furkan 2026-12-02)
  const esigiGecer = (md, o) => md.esik == null || Math.round(o[md.alan] * 100) / 100 >= md.esik;
  function madalyaHesap(md, l, carpan = 1) {
    // oran türünde şart: min.alan >= min.deger; K/D'lerde kill ve ölüm pozitif, SL oranında payda pozitif olmalı
    const min = minSart(md, carpan);
    const koruma = { kd: (o) => o.kill > 0 && o.olum > 0, kd_p: (o) => o.kill_p > 0 && o.olum_p > 0, kd_m: (o) => o.kill_m > 0 && o.olum_m > 0, sl_orani: (o) => o.slo_payda > 0, revive_mac: (o) => o.mac > 0, tk_mac: (o) => o.mac > 0 }[md.alan] || (() => true);
    const sartli = l.filter((o) => (min ? o[min.alan] >= min.deger : true) && koruma(o));
    const aday = sartli.filter((o) => o[md.alan] > 0 && esigiGecer(md, o)).sort((a, b) => b[md.alan] - a[md.alan] || a.mac - b.mac);
    if (!aday.length) return { md, kazanan: [], ilkUc: [], sartli: sartli.length };
    const en = aday[0][md.alan];
    const sira = (o) => aday.filter((x) => x[md.alan] > o[md.alan]).length + 1; // eşitler aynı sırayı alır
    return {
      md, sartli: sartli.length,
      kazanan: aday.filter((o) => o[md.alan] === en),
      // her kategoride ilk üç sıra ödül alır; eşikli kategoride (esik) sayı sınırı yok, eşiğe ulaşan herkes alır
      // (En çok TK: dönemde en az 10 TK atmış ve maç başına 0,20 TK ve üzeri olan herkes Bumerang Kurşun alır, Furkan 2026-12-02 ve 2026-12-08); tek: true yalnız görselin tek sürümlü olduğunu söyler
      ilkUc: aday.filter((o) => md.esik != null || sira(o) <= 3).map((o) => ({ o, sira: sira(o) })),
    };
  }
  /* dönemin sonucu: biten dönemde kesin, süren dönemde son ölçüme kadar; veri yoksa null */
  function donemSonucu(d) {
    if (!veriVar(d)) return null;
    const l = liste(donemBitO(d), d.basO, "hepsi", d.tur);
    const aktif = l.filter((o) => o.aktif);
    // "baslangic" (YYYY-AA-GG) olan kategori o tarihten önce başlayan dönemlerde (Kuruluş dahil) verilmez (bıçak: 2026-12-01)
    const gecerli = MADALYALAR.filter((md) => !md.baslangic || (d.bas && d.bas >= md.baslangic));
    return { l, aktif, sonuc: gecerli.map((md) => madalyaHesap(md, aktif, minCarpan(d))) };
  }
  // ödül verilen dönemler: Kuruluş + biten aylar ve mevsimler
  const TOREN = [KURULUS, ...AYLAR.filter((d) => d.bitti), ...SEZONLAR.filter((d) => d.bitti)]
    .filter(Boolean).map((d) => ({ d, s: donemSonucu(d) })).filter((x) => x.s);
  const TUR_SIRA = { sezon: 0, ay: 1, kurulus: 2 }; // aynı gün biten dönemlerde mevsim önce
  const yeniOnce = (a, b) => (a.bit < b.bit ? 1 : a.bit > b.bit ? -1 : TUR_SIRA[a.tur] - TUR_SIRA[b.tur]);
  const SON_TOREN = (() => {
    const en = TOREN.reduce((m, x) => (x.d.bit > m ? x.d.bit : m), "");
    return TOREN.filter((x) => x.d.bit === en).sort((a, b) => yeniOnce(a.d, b.d));
  })();
  // arşiv: kapanmış bütün dönemler (ödül verilmeyenler dahil), en yeni önce
  const ARSIV = [KURULUS, ...AYLAR.filter((d) => d.basO && d.bitO), ...SEZONLAR.filter((d) => d.basO && d.bitO)].filter(Boolean).sort(yeniOnce);
  /* oyuncu id → ödülleri [{ d, md, sira }] */
  const KAZANILAN = (() => {
    const m = new Map();
    for (const { d, s } of TOREN) for (const r of s.sonuc) for (const { o, sira } of r.ilkUc) {
      if (!m.has(o.id)) m.set(o.id, []);
      m.get(o.id).push({ d, md: r.md, sira });
    }
    return m;
  })();
  const SIRA_TUR = ["", "altin", "gumus", "bronz"];
  const madalyaDeger = (md, o) => {
    if (md.alan === "kd" || md.alan === "kd_p" || md.alan === "kd_m") return `${say(o[md.alan], 2)} K/D`;
    if (md.alan === "sl_orani") return `${yuzde(o.sl_orani * 100)} ${t("u_sl_orani", { a: say(o.slo_pay), b: say(o.slo_payda) })}`;
    if (md.alan === "revive_mac") return `${say(o.revive_mac, 2)} ${t("u_revive_mac")}`;
    if (md.alan === "tk_mac") return `${say(o.tk_mac, 2)} ${t("u_tk_mac")}`;
    if (md.alan === "dakika") return `${say(o.saat, 1)} ${t("u_saat")}`;
    if (md.alan === "mvp") return `${say(o.mvp, 1)} ${t("mvp")}`;
    const birim = { kill: "u_kill", kill_p: "u_piyade", kill_m: "u_mekanize", arac: "u_arac", revive: "u_revive", sl: "u_sl", sl_mac: "u_sl_mac", bicak: "u_bicak" }[md.alan];
    return `${say(o[md.alan])}${birim ? " " + t(birim) : ""}`;
  };
  /* Ödül nesneleri (Lovable'da çizildi, betikler/odul_hazirla.py hazırlar): her kategorinin kendi nesnesi var,
     1. altın, 2. gümüş, 3. bronz sürümünü alır; tek kişilik kategoride (En çok TK) tek sürüm. */
  const odulGorsel = (md, sira) => {
    const ad = `${md.gorsel}${md.tek ? "" : "-" + SIRA_TUR[Math.min(sira, 3)]}.webp`;
    const v = (V.odul_surum || {})[ad];
    return `img/odul/${ad}${v ? "?v=" + v : ""}`;
  };
  /* Sıralama rozetleri (Lovable'da çizildi, betikler/rozet_hazirla.py hazırlar): klan sırası 1–22 için ABD ordusu
     rütbelerinden uyarlanmış birer arma. Rozet dönem dönem verilir ve kalır (Furkan 2026-12-03): Kuruluş Dönemi'nin
     son sırası ilk rozettir; sonra her ay ve her mevsim kapanınca (ödüllerle aynı ölçümde) o dönemin klan sırası
     (Hepsi, MVP) yeni rozet olarak eskilerin yanına eklenir (mevsim: Furkan 2026-12-03). Süren dönemin rozeti olmaz.
     En yeni rozet önde ve büyük; aynı gün biten mevsim ile ay yan yana gelirse mevsim önde (ödül rafındaki gibi).
     Rozetin altında yazı yok (Furkan 2026-12-02); dönem, sıra ve rütbe yalnız ipucunda ve alt metinde.
     Görseli olmayan sıralarda (23 ve sonrası) o dönemin rozeti çıkmaz. */
  const ROZET_TURLERI = new Set(["kurulus", "ay", "sezon"]);
  const ROZETLER = (() => {
    const m = new Map();
    for (const { d, s } of TOREN) {
      if (!ROZET_TURLERI.has(d.tur)) continue;
      s.aktif.forEach((o, i) => {
        if (!m.has(o.id)) m.set(o.id, []);
        m.get(o.id).push({ d, n: i + 1 });
      });
    }
    for (const l of m.values()) l.sort((a, b) => yeniOnce(a.d, b.d));
    return m;
  })();
  const siraRozeti = (id) => {
    const parcalar = (ROZETLER.get(id) || []).map(({ d, n }) => {
      const ad = `sira-${String(n).padStart(2, "0")}.webp`;
      const v = (V.rozet_surum || {})[ad];
      if (!v) return "";
      const etiket = `${donemAdi(d)} · ${t("d_sira", { n })} · ${t("rutbe_" + n)}`;
      return `<span class="rozet-tek" role="img" aria-label="${kac(etiket)}" data-ipucu="${ipu(etiket)}"><img src="img/rozet/${ad}?v=${v}" width="96" height="144" alt="" loading="lazy"></span>`;
    }).filter(Boolean);
    return parcalar.length ? `<div class="sira-rozet">${parcalar.join("")}</div>` : "";
  };
  const odulAdi = (md, sira) => (md.tek ? odulTemelAdi(md) : `${t("sira_" + Math.min(sira, 3))} ${odulTemelAdi(md)}`);
  const odulResmi = (md, sira, en) => `<img class="odul-img" src="${odulGorsel(md, sira)}" width="${en}" height="${en}" alt="" loading="lazy">`;
  const odulSar = (icerik, baslik) => `<span class="madalya-kucuk" role="img" aria-label="${kac(baslik)}" data-ipucu="${ipu(baslik)}">${icerik}</span>`;
  // oyuncunun ödülleri: resmî dönemler Kuruluş'tan önce, yeni dönem önce, altın önce
  function odulRafi(id, en = 40) {
    const l = [...(KAZANILAN.get(id) || [])].sort((a, b) => (a.d.tur === "kurulus") - (b.d.tur === "kurulus") || yeniOnce(a.d, b.d) || a.sira - b.sira);
    return l.map((x) => odulSar(odulResmi(x.md, x.sira, en), `${donemAdi(x.d)} · ${odulAdi(x.md, x.sira)} · ${madalyaAdi(x.md)}`)).join("");
  }
  function dolapSayilari(id) {
    const l = KAZANILAN.get(id) || [], resmi = l.filter((x) => x.d.tur !== "kurulus");
    const n = (s) => resmi.filter((x) => !x.md.tek && x.sira === s).length;
    return { altin: n(1), gumus: n(2), bronz: n(3), kotu: resmi.filter((x) => x.md.tek).length, kurulus: l.length - resmi.length };
  }
  const donemAraligi = (d) => (d.tur === "kurulus"
    ? t("kurulus_aralik", { t: tarihYaz(d.bitO.tarih) })
    : t("donem_aralik", { a: tarihYaz(d.basO.tarih), b: tarihYaz(donemBitO(d).tarih) }));
  /* Ödül ve yıldız kartları (Furkan, 2026-12-03): 3 sütun; satırlar 1. en çok (piyade, mekanize, sıhhiye), 2. oran (piyade K/D,
     mekanize K/D, en iyi sıhhiyeci), 3. bıçak, liderlik, TK (sıra ayar.json → madalyalar ve yildiz_sirasi). MVP varsa üstte tek başına,
     tam genişlikte, yatay ve büyük ("önemli ödül"); eksik son satır ortalanır, düzen simetrik kalır. 6 sütunlu ızgarada her kart
     2 sütun kaplar; tablette 4 sütun (iki kart yan yana, tek kalan ortada), telefonda tek sütun. */
  function kartDuzeni(mdler) {
    const genis = !!mdler[0] && mdler[0].alan === "mvp" && mdler.length > 1;
    const ilk = genis ? 1 : 0, k = mdler.length - ilk;
    const siniflar = mdler.map((md, i) => {
      if (genis && i === 0) return "mvp-genis";
      const j = i - ilk, s = [];
      if (k % 3 === 1 && j === k - 1) s.push("orta-1");
      if (k % 3 === 2 && j === k - 2) s.push("orta-2a");
      if (k % 3 === 2 && j === k - 1) s.push("orta-2b");
      if (k % 2 === 1 && j === k - 1) s.push("orta-t");
      return s.join(" ");
    });
    return { sinif: "izgara-6", siniflar };
  }
  // tamamlanmış dönemin ödül kartları; MVP (Kurt) ilk sırada ama ötekilerle aynı boyda: 9 kart 3×3 simetrik ızgara (Furkan, 2026-12-02)
  function odulKartlari(d, s) {
    const duzen = kartDuzeni(s.sonuc.map((r) => r.md));
    return `<div class="izgara ${duzen.sinif} odul-izgara">${s.sonuc.map((r, i) => {
      const sart = sartYazisi(r.md, minCarpan(d));
      const genis = duzen.siniflar[i] === "mvp-genis";
      return `<div class="panel odul${duzen.siniflar[i] ? " " + duzen.siniflar[i] : ""}">
        <div class="odul-ust">${odulResmi(r.md, 1, genis ? 150 : 88)}<div><span class="kupa-adi">${kac(odulTemelAdi(r.md))}</span><span class="unvan">${kac(madalyaAdi(r.md))}</span><span class="sart">${sart}</span></div></div>
        ${r.ilkUc.length ? `<ol class="yildiz-sira">${r.ilkUc.map(({ o, sira }) => `<li>${odulSar(odulResmi(r.md, sira, genis ? 54 : 38), odulAdi(r.md, sira))}
          <a href="#oyuncu/${encodeURIComponent(o.id)}"><img src="${resim(o.id)}" alt="" loading="lazy"><span><b>${kac(ad(o.id))}</b><small>${madalyaDeger(r.md, o)}</small></span></a></li>`).join("")}</ol>`
          : `<p class="bos" style="padding:10px">${sart ? t("sart_yok", { s: sart }) : "–"}</p>`}
      </div>`;
    }).join("")}</div>`;
  }

  /* ---------- ipucu ---------- */
  function ipucuGoster(e, html) {
    ipucu.innerHTML = html;
    ipucu.hidden = false;
    const r = ipucu.getBoundingClientRect();
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    ipucu.style.left = Math.max(4, x) + "px"; ipucu.style.top = Math.max(4, y) + "px";
  }
  const ipucuGizle = () => { ipucu.hidden = true; };
  function ipucuBagla(kok) {
    kok.querySelectorAll("[data-ipucu]").forEach((el) => {
      el.addEventListener("mousemove", (e) => ipucuGoster(e, el.getAttribute("data-ipucu")));
      el.addEventListener("mouseleave", ipucuGizle);
    });
  }

  /* ---------- parçalar ---------- */
  const kutu = (etk, deger, ek = "", sinif = "") =>
    `<div class="kutu${sinif ? " " + sinif : ""}"><span class="etk">${etk}</span><span class="deger">${deger}</span>${ek ? `<span class="ek">${ek}</span>` : ""}</div>`;
  const cip = (k) => `<span class="rozet-k ${k}" title="${kac(kaynakAdi(k))}">${k === "harp" ? "HARP" : "ANA"}</span>`;
  const sonucKutu = (r, karisik = false) => {
    const s = r === "G" ? "g" : r === "M" ? "m" : "b";
    const baslik = r === "G" ? t("galibiyet_t") : r === "M" ? t("maglubiyet_t") : karisik ? t("karisik") : t("bilinmiyor");
    return `<span class="sonuc ${s}" title="${baslik}">${r === "G" ? t("g") : r === "M" ? t("m") : "–"}</span>`;
  };
  // data-ipucu değeri ipucuna innerHTML olarak basılır: metin parçaları iki kez kaçırılır
  const ipu = (s) => kac(kac(s));

  function kaynakSecici(not) {
    return `<div class="kaynak-serit">
      <div class="kaynak-sec" role="group" aria-label="${t("kaynak")}">${SECIMLER.map((s) =>
        `<button type="button" data-kaynak="${s}" aria-pressed="${s === kaynak}"${s === "hepsi" ? "" : ' lang="en"'}>${t("k_" + s)}</button>`).join("")}</div>
      ${not ? `<span class="kaynak-not">${not}</span>` : ""}
    </div>`;
  }
  function donemSecici() {
    return `<div class="kaynak-sec" role="group" aria-label="${t("donem")}">${DONEM_SECIM.map((d) =>
      `<button type="button" data-donem="${d}" aria-pressed="${d === donem}">${t("d_" + d)}</button>`).join("")}</div>`;
  }
  function donemBagla(kok) {
    kok.querySelectorAll("[data-donem]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.donem === donem) return;
      donem = b.dataset.donem;
      depoYaz("ww-donem", donem);
      ciz();
    }));
  }
  /* seçili döneme göre oyuncu listesi: tüm zamanlar, ya da içinde bulunulan (verisi yoksa son biten) mevsim / ay */
  function secilenDonem(sec) {
    if (donem === "tum") return { l: tum(sec), carpan: 1, etiket: t("kaynak_not", { t: tarihYaz(SON.tarih) }) };
    const d = guncelDonem(donem === "ay" ? AYLAR : SEZONLAR);
    if (!d) return { l: null, etiket: "", bos: t("donem_olcumsuz") };
    if (!veriVar(d)) {
      return { d, l: null, etiket: donemAdi(d), bos: d.basO ? t("donem_bos", { d: donemAdi(d), t: tarihYaz(d.basO.tarih) }) : t("donem_olcumsuz") };
    }
    return { d, l: liste(donemBitO(d), d.basO, sec, d.tur), carpan: minCarpan(d), etiket: `${donemAdi(d)} · ${donemAraligi(d)}${d.bitO ? "" : " · " + t("suruyor")}` };
  }
  function kaynakBagla(kok) {
    kok.querySelectorAll("[data-kaynak]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.kaynak === kaynak) return;
      kaynak = b.dataset.kaynak;
      depoYaz("ww-kaynak", kaynak);
      ciz();
    }));
  }

  function ozetKutulari(l) {
    const a = l.filter((o) => o.aktif);
    const top = (f) => a.reduce((s, o) => s + o[f], 0);
    const mac = top("mac");
    return `<div class="izgara izgara-5">
      ${kutu(t("ozet_sure"), say(top("dakika") / 60), t("saat"))}
      ${kutu(t("ozet_kill"), say(top("kill")))}
      ${kutu(t("ozet_revive"), say(top("revive")))}
      ${kutu(t("ozet_arac"), say(top("arac")))}
      ${kutu(t("ozet_galibiyet"), mac ? yuzde((top("galibiyet") / mac) * 100) : "–")}
    </div>`;
  }

  function kursu(l) {
    const ilk = l.filter((o) => o.aktif).slice(0, 3);
    if (!ilk.length) return `<p class="bos">${t("r_bos")}</p>`;
    const sinif = ["s1", "s2", "s3"];
    const kartlar = ilk.map((o, i) => `
      <a class="kursu-kart ${sinif[i]}" href="#oyuncu/${encodeURIComponent(o.id)}">
        <span class="madalya m${i + 1}">${i + 1}</span>
        <img src="${resim(o.id)}" alt="${kac(ad(o.id))}" loading="lazy">
        <span class="kursu-ad">${kac(ad(o.id))}</span>
        <span class="kursu-mvp">${t("mvp")}<b>${say(o.mvp, 1)}</b></span>
        <div class="mini-sayilar">
          <div><span>${t("s_kill")}</span><b>${say(o.kill)}</b></div>
          <div><span>${t("s_kd")}</span><b>${say(o.kd, 2)}</b></div>
          <div><span>${t("s_revive")}</span><b>${say(o.revive)}</b></div>
          <div><span>${t("s_saat")}</span><b>${say(o.saat)}</b></div>
        </div>
      </a>`);
    // masaüstünde 2-1-3 dizilimi
    const dizi = kartlar.length === 3 ? [kartlar[1], kartlar[0], kartlar[2]] : kartlar;
    return `<div class="kursu">${dizi.join("")}</div>`;
  }

  // ana sayfadaki Yıldızlar (MVP'siz) kendi sırasıyla: ayar.json → yildiz_sirasi (Furkan, 2026-12-02);
  // MVP'li yarış kartları Madalyalar'daki ödül sırasını izler
  const YILDIZ_MADALYALARI = (V.yildiz_sirasi || []).map((id) => MADALYALAR.find((m) => m.id === id)).filter(Boolean);
  function yildizlar(l, { carpan = 1, mvpDahil = false } = {}) {
    const aktif = l.filter((o) => o.aktif);
    if (!aktif.length) return "";
    const liste = mvpDahil || !YILDIZ_MADALYALARI.length ? MADALYALAR : YILDIZ_MADALYALARI;
    // kazananı olmayan kategori de yerinde durur ("–"): satırlar her zaman piyade / mekanize / sıhhiye kalır (Furkan, 2026-12-03)
    const kalemler = liste.filter((md) => mvpDahil || md.alan !== "mvp").map((md) => madalyaHesap(md, aktif, carpan));
    const duzen = kartDuzeni(kalemler.map((r) => r.md));
    return `<div class="izgara ${duzen.sinif} yildiz-izgara">${kalemler.map((r, i) => {
      // şart satırı boşken de yer kaplar: kartlardaki 1-2-3 satırları aynı hizada durur
      const sart = `<span class="sart">${sartYazisi(r.md, carpan)}</span>`;
      return `<div class="panel yildiz${duzen.siniflar[i] ? " " + duzen.siniflar[i] : ""}"><div class="unvan">${kac(madalyaAdi(r.md))}</div>${sart}
        ${r.ilkUc.length ? `<ol class="yildiz-sira">${r.ilkUc.map(({ o, sira }) => `<li><span class="no m${Math.min(sira, 3)}">${sira}</span>
          <a href="#oyuncu/${encodeURIComponent(o.id)}"><img src="${resim(o.id)}" alt="" loading="lazy"><span><b>${kac(ad(o.id))}</b><small>${madalyaDeger(r.md, o)}</small></span></a></li>`).join("")}</ol>`
          : `<p class="bos" style="padding:10px">–</p>`}
      </div>`;
    }).join("")}</div>`;
  }

  function katkiCubuklari(l) {
    // bütün aktif üyeler; pay = ağırlıklı puan ÷ artı puanların toplamı, eksi puanlı üye kırmızı ve eksi payla görünür
    const aktif = l.filter((o) => o.aktif).sort((a, b) => b.puan - a.puan);
    const top = aktif.reduce((a, o) => a + Math.max(o.puan, 0), 0) || 1;
    const enBuyuk = Math.max(...aktif.map((o) => Math.abs(o.puan)), 1);
    const pay = (y) => (y < 0 && Math.abs(y) >= 0.05 ? "−" : "") + yuzde(Math.abs(y), 1);
    const puanYaz = (p) => (p < 0 ? "−" : "") + say(Math.abs(p));
    return `<div class="cubuklar" role="list">${aktif.map((o) => {
      const y = (o.puan / top) * 100;
      return `<div class="cubuk${o.puan < 0 ? " eksi" : ""}" role="listitem" data-ipucu="${ipu(ad(o.id))} · ${puanYaz(o.puan)} ${ipu(t("u_puan"))} · ${pay(y)}">
        <span class="ad">${kac(ad(o.id))}</span>
        <span class="iz"><span class="dolgu" style="width:${(Math.abs(o.puan) / enBuyuk) * 100}%"></span></span>
        <span class="yuzde">${pay(y)}</span>
      </div>`;
    }).join("")}</div>`;
  }

  function sonMacListesi(l) {
    if (!l.length) return `<p class="bos">${t("mac_yok")}</p>`;
    return `<ul class="son-maclar">${l.map((m) => {
      // maçtaki üyeler kill'e göre; karşı takımlarda oynanan maçta her üyenin kendi sonucu kenar rengiyle
      const oy = [...m.oy].sort((a, b) => b.k - a.k || a.o - b.o);
      const kimler = oy.map((o) => {
        const sinif = m.karisik ? (o.r === "G" ? " g" : o.r === "M" ? " m" : "") : "";
        return `<a class="mac-oy${sinif}" href="#oyuncu/${encodeURIComponent(o.id)}"><span class="oy-ad">${kac(ad(o.id))}</span><b title="${kac(t("ko_t", { k: o.k, o: o.o }))}">${o.k}/${o.o}</b></a>`;
      }).join("");
      return `<li><div class="mac-ust"><span class="tarih">${tarihYaz(m.t)}${m.s ? ` <small>${kac(m.s)}</small>` : ""}</span>
        <span class="harita">${cip(m.k)}${kac(m.h)}${m.m ? ` · ${kac(m.m)}` : ""}</span>${sonucKutu(m.r, m.karisik)}</div>
        <div class="mac-oyuncular">${kimler}</div></li>`;
    }).join("")}</ul>`;
  }

  /* sıralanabilir oyuncu tablosu */
  function oyuncuTablosu(kap, l, sira) {
    // Furkan, 2026-12-02: toplam kill ve K/D yerine piyade ve mekanize ayrı ayrı (kill, ölüm, K/D)
    const sutunlar = [
      ["mac", "s_mac"], ["saat", "s_saat"],
      ["kill_p", "s_p_kill"], ["olum_p", "s_p_olum"], ["kd_p", "s_p_kd"],
      ["kill_m", "s_m_kill"], ["olum_m", "s_m_olum"], ["kd_m", "s_m_kd"],
      ["revive", "s_revive"], ["sl_orani", "s_sl_orani"], ["oran", "s_galibiyet"], ["mvp", "s_mvp"],
    ];
    let anahtar = "mvp", yon = -1, arama = "";
    kap.innerHTML = `
      <div class="arac-cubugu"><input class="girdi" type="search" placeholder="${t("ara")}" aria-label="${t("ara")}"></div>
      <div class="tablo-sar"><table class="siralama-tablo"><thead></thead><tbody></tbody></table></div>`;
    const thead = kap.querySelector("thead"), tbody = kap.querySelector("tbody");
    kap.querySelector("input").addEventListener("input", (e) => { arama = aramaMetni(e.target.value.trim()); yenile(); });
    function yenile() {
      thead.innerHTML = `<tr><th class="sol">${t("s_oyuncu")}</th>${sutunlar.map(([k, et]) =>
        `<th ${k === anahtar ? `aria-sort="${yon < 0 ? "descending" : "ascending"}"` : ""}><button type="button" data-k="${k}">${t(et)}${k === anahtar ? (yon < 0 ? " ▼" : " ▲") : ""}</button></th>`).join("")}</tr>`;
      thead.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        const k = b.dataset.k;
        if (k === anahtar) yon = -yon; else { anahtar = k; yon = -1; }
        yenile();
      }));
      const satirlar = l.filter((o) => o.aktif)
        .filter((o) => !arama || aramaMetni(ad(o.id)).includes(arama))
        .sort((a, b) => (a[anahtar] - b[anahtar]) * yon || b.mvp - a.mvp);
      tbody.innerHTML = satirlar.length ? satirlar.map((o) => `
        <tr data-id="${kac(o.id)}">
          <td><span class="sira">${sira.get(o.id) || "–"}</span><a class="oy" href="#oyuncu/${encodeURIComponent(o.id)}"><img src="${resim(o.id)}" alt="" loading="lazy">${kac(ad(o.id))}</a></td>
          <td>${say(o.mac)}</td><td>${say(o.saat)}</td>
          <td>${isaretli(o, ["kill_p"], say(o.kill_p))}</td><td>${isaretli(o, ["olum_p"], say(o.olum_p))}</td><td>${isaretli(o, ["kill_p", "olum_p"], say(o.kd_p, 2))}</td>
          <td>${isaretli(o, ["kill_m"], say(o.kill_m))}</td><td>${isaretli(o, ["olum_m"], say(o.olum_m))}</td><td>${isaretli(o, ["kill_m", "olum_m"], say(o.kd_m, 2))}</td>
          <td>${say(o.revive)}</td><td>${o.slo_payda ? yuzde(o.sl_orani * 100) : "–"}</td><td>${yuzde(o.oran * 100)}</td><td class="mvp">${say(o.mvp, 1)}</td>
        </tr>`).join("") : `<tr><td colspan="${sutunlar.length + 1}" class="bos">–</td></tr>`;
      tbody.querySelectorAll("tr[data-id]").forEach((tr) => tr.addEventListener("click", (e) => {
        if (e.target.closest("a")) return;
        location.hash = "#oyuncu/" + encodeURIComponent(tr.dataset.id);
      }));
    }
    yenile();
  }

  /* ---------- sayfalar ---------- */
  // ana sayfa şeridi: son verilen ödüller ve sıradaki tören tarihleri
  function odulSeridi() {
    const siradaki = [SIMDIKI_AY, SIMDIKI_SEZON].filter(Boolean).map((d) => t("siradaki_tek", { d: donemAdi(d), c: tarihYaz(d.bit) })).join(" · ");
    const baslik = SON_TOREN.length ? t("toren_verildi", { d: SON_TOREN.map((x) => donemAdi(x.d)).join(" + ") }) : t("toren_yok");
    return `<section class="bolum panel sezon-serit">${MADALYALAR[0] ? odulResmi(MADALYALAR[0], 1, 64) : ""}
      <div><b>${kac(baslik)}</b>${siradaki ? `<span>${t("siradaki", { l: siradaki })}</span>` : ""}</div>
      <a class="dugme" href="#madalyalar">${t("m_madalyalar")}</a></section>`;
  }

  function sayfaAna() {
    const L = tum();
    const D = secilenDonem(kaynak);
    icerik.innerHTML = `
      <section class="bolum">${kaynakSecici(t("kaynak_not", { t: tarihYaz(SON.tarih) }))}${ozetKutulari(L)}</section>
      <section class="bolum">
        <div class="baslik-serit"><h1 class="bolum-baslik">${t("onur")}</h1>${donemSecici()}</div>
        ${D.etiket ? `<p class="donem-etiket">${kac(D.etiket)}</p>` : ""}
        ${D.l ? kursu(D.l) : `<p class="bos panel">${kac(D.bos)}</p>`}
      </section>
      ${D.l ? `<section class="bolum"><h2 class="bolum-baslik">${t("yildizlar")}</h2>${yildizlar(D.l, { carpan: D.carpan })}</section>` : ""}
      ${MADALYALAR.length ? odulSeridi() : ""}
      <section class="bolum panel"><h3 class="panel-baslik">${t("katki")}</h3>${katkiCubuklari(L)}</section>
      <section class="bolum panel"><h3 class="panel-baslik">${t("son_maclar")}</h3>${sonMacListesi(gruplar(kaynak).slice(0, 50))}</section>`;
    kaynakBagla(icerik);
    donemBagla(icerik);
    ipucuBagla(icerik);
  }

  /* Sıralama: bütün oyuncular, sıralanabilir tablo (Furkan, 2026-12-02: ana sayfadan ayrı sekmeye) */
  function sayfaSiralama() {
    const D = secilenDonem(kaynak);
    icerik.innerHTML = `
      <section class="bolum"><div class="baslik-serit"><h1 class="bolum-baslik">${t("m_siralama")}</h1>${donemSecici()}</div>
        ${kaynakSecici(kac(D.etiket))}
        ${D.l ? `<div class="panel" id="tablo"></div>` : `<p class="bos panel">${kac(D.bos)}</p>`}</section>`;
    if (D.l) oyuncuTablosu(icerik.querySelector("#tablo"), D.l, siraHaritasi(D.l));
    kaynakBagla(icerik);
    donemBagla(icerik);
  }

  function sayfaOyuncular() {
    const L = tum("hepsi");
    icerik.innerHTML = `
      <section class="bolum"><h1 class="bolum-baslik">${t("m_oyuncular")}</h1>
        <div class="arac-cubugu"><input class="girdi" type="search" placeholder="${t("ara")}" aria-label="${t("ara")}"></div>
        <div class="oyuncu-izgara" id="izgara"></div></section>`;
    const izgara = icerik.querySelector("#izgara");
    const yenile = (q) => {
      const s = L.filter((o) => !q || aramaMetni(ad(o.id)).includes(q));
      izgara.innerHTML = s.map((o) => `
        <a class="oyuncu-kutu${o.aktif ? "" : " veri-yok"}" href="#oyuncu/${encodeURIComponent(o.id)}">
          <img src="${resim(o.id)}" alt="" loading="lazy"><b>${kac(ad(o.id))}</b>
          <span>${o.aktif ? `${say(o.mvp, 1)} ${t("mvp")}` : t("veri_yok")}</span>
          <span class="cipler">${KAYNAKLAR.filter((k) => o.kaynak[k]).map(cip).join("")}</span>
        </a>`).join("") || `<p class="bos">–</p>`;
    };
    icerik.querySelector("input").addEventListener("input", (e) => yenile(aramaMetni(e.target.value.trim())));
    yenile("");
  }

  /* MVP kartı (sıra numarası yok); sayfada gösterilmez, "MVP kartını indir" ile PNG olarak iner.
     Etiketler arayüz dilinde (TR: Öldürme, Canlandırma; Furkan 2026-12-02), büyük harfe o dilin kuralıyla çevrilir. */
  function mvpKart(o) {
    const d = (x) => (o.aktif ? x : "–");
    return `<div class="mvp-kart">
      <div class="ust-serit"><span>WHITEWOLVES</span></div>
      <div class="resim"><img src="${resim(o.id)}" alt="${kac(ad(o.id))}"></div>
      <div class="ad-serit">${kac(ad(o.id))}</div>
      <div class="kart-sayilar">
        <div><span>${t("s_kill")}</span><b>${d(say(o.kill))}</b></div>
        <div><span>${t("s_kd")}</span><b>${d(say(o.kd, 2))}</b></div>
        <div><span>${t("s_revive")}</span><b>${d(say(o.revive))}</b></div>
        <div><span>${t("s_kill_m_kisa")}</span><b>${d(say(o.kill_m))}</b></div>
        <div><span>${t("s_mac")}</span><b>${d(say(o.mac))}</b></div>
        <div><span>${t("s_galibiyet")}</span><b>${d(yuzde(o.oran * 100))}</b></div>
      </div>
      <div class="kart-mvp"><span>${t("mvp")}</span><b>${d(say(o.mvp, 1))}</b></div>
    </div>`;
  }
  /* "MVP kartını indir": altın kart sayfada görünmez; sayfa dışında kurulur, yerleşimi ölçülür,
     aynı ölçülerle tuvale (canvas) 3 kat çözünürlükte çizilir ve PNG olarak indirilir. */
  const KART_OLCEK = 3;
  const cssRenk = (s) => (s && s !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(s) ? s : null);
  function yuvarlakYol(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  // CSS "linear-gradient(160deg, rgb(..), rgb(..) 45%, ...)" → tuval geçişi
  function cssGecis(c, metin, x, y, w, h) {
    const m = /^linear-gradient\((.*)\)$/.exec(metin.trim());
    if (!m) return null;
    const parca = [];
    let derin = 0, bas = 0;
    for (let i = 0; i < m[1].length; i++) {
      const ch = m[1][i];
      if (ch === "(") derin++;
      else if (ch === ")") derin--;
      else if (ch === "," && derin === 0) { parca.push(m[1].slice(bas, i).trim()); bas = i + 1; }
    }
    parca.push(m[1].slice(bas).trim());
    let aci = 180;
    if (/deg$/.test(parca[0])) aci = parseFloat(parca.shift());
    else if (/^to /.test(parca[0])) aci = { "to bottom": 180, "to top": 0, "to right": 90, "to left": 270 }[parca.shift()] ?? 180;
    const rad = (aci * Math.PI) / 180, dx = Math.sin(rad), dy = -Math.cos(rad);
    const uz = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
    const g = c.createLinearGradient(cx - (dx * uz) / 2, cy - (dy * uz) / 2, cx + (dx * uz) / 2, cy + (dy * uz) / 2);
    parca.forEach((p, i) => {
      const k = /^(.*\))\s*([\d.]+)%$/.exec(p);
      g.addColorStop(k ? parseFloat(k[2]) / 100 : i / Math.max(1, parca.length - 1), k ? k[1] : p);
    });
    return g;
  }
  // kenar + zemin (düz renk ya da geçiş); iç kutuyu döndürür
  function kutuCiz(c, el, kok) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const x = r.left - kok.left, y = r.top - kok.top;
    const bw = parseFloat(cs.borderTopWidth) || 0, rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const kenar = bw && cs.borderTopStyle !== "none" ? cssRenk(cs.borderTopColor) : null;
    if (kenar) { yuvarlakYol(c, x, y, r.width, r.height, rad); c.fillStyle = kenar; c.fill(); }
    const ic = { x: x + bw, y: y + bw, w: r.width - 2 * bw, h: r.height - 2 * bw, r: Math.max(0, rad - bw) };
    const zemin = cssRenk(cs.backgroundColor);
    if (zemin) { yuvarlakYol(c, ic.x, ic.y, ic.w, ic.h, ic.r); c.fillStyle = zemin; c.fill(); }
    if (cs.backgroundImage && cs.backgroundImage !== "none") {
      const g = cssGecis(c, cs.backgroundImage, ic.x, ic.y, ic.w, ic.h);
      if (g) { yuvarlakYol(c, ic.x, ic.y, ic.w, ic.h, ic.r); c.fillStyle = g; c.fill(); }
    }
    return ic;
  }
  const yaziFontu = (cs) => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  // yazı, tarayıcının dizdiği yerde (Range ölçüsü) ve aynı yazı tipiyle çizilir
  function yaziCiz(c, el, kok) {
    const metin = el.innerText.trim();
    if (!metin) return;
    const cs = getComputedStyle(el);
    const aralik = document.createRange();
    aralik.selectNodeContents(el);
    const r = aralik.getBoundingClientRect();
    c.font = yaziFontu(cs);
    c.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    c.fillStyle = cs.color;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillText(metin, r.left - kok.left, r.top - kok.top + c.measureText(metin).fontBoundingBoxAscent);
  }
  function resimCiz(c, img, ic, kok) {
    const r = img.getBoundingClientRect();
    const g = /drop-shadow\((rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\)/.exec(getComputedStyle(img).filter || "");
    c.save();
    yuvarlakYol(c, ic.x, ic.y, ic.w, ic.h, ic.r);
    c.clip();
    if (g) { // gölge uzunlukları dönüşümden etkilenmez: ölçekle çarpılır
      c.shadowColor = g[1]; c.shadowOffsetX = +g[2] * KART_OLCEK; c.shadowOffsetY = +g[3] * KART_OLCEK; c.shadowBlur = +g[4] * KART_OLCEK;
    }
    c.drawImage(img, r.left - kok.left, r.top - kok.top, r.width, r.height);
    c.restore();
  }
  async function mvpKartTuvali(o) {
    const sar = document.createElement("div");
    sar.className = "kart-uretim";
    sar.setAttribute("aria-hidden", "true");
    sar.innerHTML = mvpKart(o);
    document.body.append(sar);
    try {
      const kart = sar.querySelector(".mvp-kart"), img = kart.querySelector(".resim img");
      // img.decode() sayfa o an çizilmiyorsa bekleyip kalabiliyor; yüklenmeyi doğrudan bekle
      if (!(img.complete && img.naturalWidth)) {
        await new Promise((tamam, hata) => {
          img.addEventListener("load", tamam, { once: true });
          img.addEventListener("error", () => hata(new Error("kart resmi yüklenemedi")), { once: true });
        });
      }
      const yazilar = [...kart.querySelectorAll(".ust-serit span, .ad-serit, .kart-sayilar span, .kart-sayilar b, .kart-mvp span, .kart-mvp b")];
      await Promise.all(yazilar.map((el) => document.fonts.load(yaziFontu(getComputedStyle(el)), el.innerText)));
      const kok = kart.getBoundingClientRect();
      const tuval = document.createElement("canvas");
      tuval.width = Math.ceil(kok.width * KART_OLCEK);
      tuval.height = Math.ceil(kok.height * KART_OLCEK);
      const c = tuval.getContext("2d");
      c.scale(KART_OLCEK, KART_OLCEK);
      kutuCiz(c, kart, kok);
      yaziCiz(c, kart.querySelector(".ust-serit span"), kok);
      resimCiz(c, img, kutuCiz(c, kart.querySelector(".resim"), kok), kok);
      kutuCiz(c, kart.querySelector(".ad-serit"), kok);
      yaziCiz(c, kart.querySelector(".ad-serit"), kok);
      kart.querySelectorAll(".kart-sayilar > div").forEach((d) => {
        kutuCiz(c, d, kok);
        d.querySelectorAll("span, b").forEach((el) => yaziCiz(c, el, kok));
      });
      kart.querySelectorAll(".kart-mvp span, .kart-mvp b").forEach((el) => yaziCiz(c, el, kok));
      return tuval;
    } finally {
      sar.remove();
    }
  }
  async function mvpKartIndir(o, dugme) {
    const yazi = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = t("kart_hazirlaniyor");
    try {
      const tuval = await mvpKartTuvali(o);
      const blob = await new Promise((r) => tuval.toBlob(r, "image/png"));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${o.id}-mvp-kart.png`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      dugme.textContent = yazi;
    } catch (e) {
      console.error(e);
      dugme.textContent = t("kart_hata");
      setTimeout(() => { dugme.textContent = yazi; }, 3000);
    } finally {
      dugme.disabled = false;
    }
  }

  function sayfaOyuncu(id) {
    const oy = OYUNCU.get(id);
    if (!oy) { location.hash = "#oyuncular"; return; }
    const o = tum("hepsi").find((x) => x.id === id);
    const parca = Object.fromEntries(KAYNAKLAR.map((k) => [k, tum(k).find((x) => x.id === id)]));
    /* Son maçları: maç arşivindeki bütün maçlar (gece HARP okumaları ve ölçümler birikir; Furkan 2026-12-03).
       Önce MAC_ILK kadarı görünür, "Daha fazla göster" her basışta MAC_ADIM kadar açar. Arşivde "bosluk" işaretli maçtan
       sonra (daha eski maçla arasında) kayıt eksik olabilir: altına yazısız ince bir "⋯" satırı, açıklaması ipucunda. */
    const maclar = KAYNAKLAR.flatMap((k) => (((V.son_maclar || {})[k] || {})[id] || []).map((m, i) => ({ ...m, kay: k, i })))
      .sort((a, b) => zaman(b).localeCompare(zaman(a)) || a.i - b.i);
    const macSatiri = (m, n) => {
      const gizli = n >= MAC_ILK ? ' class="gizli"' : "";
      const satir = `<tr data-n="${n}"${gizli}><td class="sol">${tarihYaz(m.t)}</td><td class="sol">${cip(m.kay)}${kac(m.h)}${m.m ? ` · ${kac(m.m)}` : ""}</td><td>${say(m.k)}</td><td>${say(m.o)}</td><td>${sonucKutu(m.r)}</td></tr>`;
      return m.bosluk && n < maclar.length - 1
        ? satir + `<tr data-n="${n}"${gizli ? ' class="gizli mac-bosluk"' : ' class="mac-bosluk"'}><td colspan="5" role="img" aria-label="${kac(t("d_bosluk"))}" data-ipucu="${ipu(t("d_bosluk"))}">⋯</td></tr>`
        : satir;
    };
    const linkler = KAYNAKLAR.filter((k) => oy[k]).map((k) =>
      `<a class="kaynak-link" href="${kac(V.kaynaklar[k].profil.replace("{id}", encodeURIComponent(oy[k])))}" target="_blank" rel="noopener">${t("d_profil", { k: kac(kaynakAdi(k)) })}</a>`).join("");
    const mb = (x) => `${say(x / o.mac, 1)} / ${t("u_mac")}`;
    // alan hiçbir kaynakta bilinmiyorsa "maç başına" satırı da yazılmaz
    const mbB = (alan) => (hepsiBilinmez(o, [alan]) ? "" : mb(o[alan]));
    // yalnız HARP profilinde olan alanlar (bıçak, alınan canlandırma; Furkan 2026-12-03): maç başı HARP maçına bölünür
    const mbH = (alan) => (hepsiBilinmez(o, [alan]) || !parca.harp.aktif || !parca.harp.mac ? "" : `${say(o[alan] / parca.harp.mac, 2)} / ${t("u_mac")}`);
    // [etiket, gerekli alanlar, biçim]: alan bilinmiyorsa "–"
    const satirlar = [
      ["s_mac", ["mac"], (r) => say(r.mac)], ["s_sure", ["dakika"], (r) => `${say(r.saat)} ${t("u_saat")}`],
      ["s_kill", ["kill"], (r) => say(r.kill)], ["s_kill_p", ["kill_p"], (r) => say(r.kill_p)], ["s_kill_m", ["kill_m"], (r) => say(r.kill_m)],
      ["s_olum", ["olum"], (r) => say(r.olum)], ["s_olum_p", ["olum_p"], (r) => say(r.olum_p)], ["s_olum_m", ["olum_m"], (r) => say(r.olum_m)],
      ["s_kd", ["kill", "olum"], (r) => say(r.kd, 2)], ["s_kd_p", ["kill_p", "olum_p"], (r) => say(r.kd_p, 2)], ["s_kd_m", ["kill_m", "olum_m"], (r) => say(r.kd_m, 2)],
      ["s_yaralama", ["yaralama"], (r) => say(r.yaralama)], ["s_revive", ["revive"], (r) => say(r.revive)], ["l_arac", ["arac"], (r) => say(r.arac)],
      ["s_bicak", ["bicak"], (r) => say(r.bicak)], ["s_alinan", ["canlandirilma"], (r) => say(r.canlandirilma)],
      ["s_sl_mac", ["sl_mac"], (r) => say(r.sl_mac)],
      ["s_sl_orani", ["sl_mac"], (r) => (r.slo_payda ? yuzde(r.sl_orani * 100) : "–")],
      ["s_galibiyet", ["mac"], (r) => yuzde(r.oran * 100)], ["s_tk", ["tk"], (r) => say(r.tk)],
      ["s_performans", [], (r) => say(r.performans, 1)], ["s_mvp", [], (r) => say(r.mvp, 1)],
    ];
    const hucre = (r, alanlar, f, toplam) => {
      if (!r || !r.aktif) return "–";
      if (!toplam) return bilinmezMi(r, alanlar) ? "–" : f(r);
      return hepsiBilinmez(r, alanlar) ? "–" : f(r);
    };
    icerik.innerHTML = `
      <a class="geri" href="#oyuncular">${t("geri")}</a>
      <section class="bolum dosya">
        <div class="dosya-portre">
          <img src="${resim(id)}" alt="${kac(ad(id))}">
          <h1 class="gizli-ekran">${kac(ad(id))}</h1><h2>${kac(ad(id))}</h2>
          <button type="button" class="dugme kart-indir">${t("kart_indir")}</button>
          ${linkler ? `<div class="kaynak-linkler">${linkler}</div>` : ""}
        </div>
        <div class="izgara" style="align-content:start">
          ${o.aktif ? `<div class="izgara izgara-4">
            ${kutu(t("s_mvp"), say(o.mvp, 1), t("mvp_ek", { p: say(o.performans, 1), s: say(o.sureklilik, 1), l: say(o.liderlik, 1) }))}
            ${kutu(t("s_mac"), say(o.mac), KAYNAKLAR.filter((k) => parca[k].aktif).map((k) => `${kac(kaynakAdi(k))} ${say(parca[k].mac)}`).join(" · "))}
            ${kutu(t("s_sure"), say(o.saat), t("saat"))}
            ${kutu(t("s_galibiyet"), yuzde(o.oran * 100), parca.harp.aktif ? "" : `${say(o.galibiyet)} / ${say(o.mac)}`)}
            ${kutu(t("s_kill_p"), isaretli(o, ["kill_p"], say(o.kill_p)), mbB("kill_p"))}
            ${kutu(t("s_olum_p"), isaretli(o, ["olum_p"], say(o.olum_p)), mbB("olum_p"))}
            ${kutu(t("s_kd_p"), isaretli(o, ["kill_p", "olum_p"], say(o.kd_p, 2)), isaretli(o, ["kill_p", "olum_p"], `${say(o.kill_p)} / ${say(o.olum_p)}`).replace(/^–$/, ""))}
            ${kutu(t("s_revive"), say(o.revive), mb(o.revive))}
            ${kutu(t("s_kill_m"), isaretli(o, ["kill_m"], say(o.kill_m)), mbB("kill_m"))}
            ${kutu(t("s_olum_m"), isaretli(o, ["olum_m"], say(o.olum_m)), mbB("olum_m"))}
            ${kutu(t("s_kd_m"), isaretli(o, ["kill_m", "olum_m"], say(o.kd_m, 2)), isaretli(o, ["kill_m", "olum_m"], `${say(o.kill_m)} / ${say(o.olum_m)}`).replace(/^–$/, ""))}
            ${kutu(t("s_sl_orani"), o.slo_payda ? yuzde(o.sl_orani * 100) : "–", o.slo_payda ? t("u_sl_orani", { a: say(o.slo_pay), b: say(o.slo_payda) }) : "")}
            ${kutu(t("s_yaralama"), isaretli(o, ["yaralama"], say(o.yaralama)), mbB("yaralama"))}
            ${kutu(t("s_tk"), isaretli(o, ["tk"], say(o.tk)), mbB("tk"))}
            ${kutu(t("s_bicak"), isaretli(o, ["bicak"], say(o.bicak)), mbH("bicak"))}
            ${kutu(t("s_alinan"), isaretli(o, ["canlandirilma"], say(o.canlandirilma)), mbH("canlandirilma"))}
          </div>
          <p class="kapsam" style="margin:0">${t("d_not", { k: KAYNAKLAR.filter((k) => parca[k].aktif).map((k) => kac(kaynakAdi(k))).join(" + "), t: tarihYaz(SON.tarih) })}</p>`
          : `<div class="panel"><p class="bos">${oy.siralama_bas ? t("yok_bekliyor", { c: tarihYaz(oy.siralama_bas) }) : t("yok")}</p></div>`}
        </div>
      </section>
      <section class="bolum panel odul-panel"><div class="odul-sol"><h3 class="panel-baslik">${t("d_madalya")}</h3>${KAZANILAN.has(id)
        ? `<div class="madalya-sira">${odulRafi(id, 44)}</div>`
        : `<p class="kapsam soluk" style="margin:0">${SIMDIKI_AY ? t("d_madalya_yok", { c: tarihYaz(SIMDIKI_AY.bit) }) : t("d_madalya_yok_yalin")}</p>`}</div>${siraRozeti(id)}</section>
      ${o.aktif ? `<section class="bolum izgara izgara-2">
        <div class="panel"><h3 class="panel-baslik">${t("d_kaynak")}</h3><div class="tablo-sar"><table class="duz" style="min-width:380px"><thead><tr>
          <th class="sol"></th>${KAYNAKLAR.map((k) => `<th><span class="rozet-k ${k}" lang="en" style="margin:0">${kac(kaynakAdi(k))}</span></th>`).join("")}<th>${t("s_toplam")}</th></tr></thead>
          <tbody>${satirlar.map(([et, alanlar, f]) => `<tr><td class="sol">${t(et)}</td>${KAYNAKLAR.map((k) => `<td>${hucre(parca[k], alanlar, f, false)}</td>`).join("")}<td class="mvp">${hucre(o, alanlar, f, true)}</td></tr>`).join("")}</tbody></table></div>
          </div>
        <div class="panel"><h3 class="panel-baslik">${t("d_son")}</h3><div class="tablo-sar"><table class="duz" style="min-width:420px"><thead><tr>
          <th class="sol">${t("s_tarih")}</th><th class="sol">${t("s_harita")}</th><th>${t("s_kill")}</th><th>${t("s_olum")}</th><th>${t("s_sonuc")}</th></tr></thead>
          <tbody>${maclar.map(macSatiri).join("") || `<tr><td colspan="5" class="bos">–</td></tr>`}</tbody></table></div>
          ${maclar.length > MAC_ILK ? `<button type="button" class="dugme ikincil mac-daha">${t("d_daha", { n: say(maclar.length - MAC_ILK) })}</button>` : ""}
          </div>
      </section>` : ""}`;
    icerik.querySelector(".kart-indir").addEventListener("click", (e) => mvpKartIndir(o, e.currentTarget));
    const daha = icerik.querySelector(".mac-daha");
    if (daha) {
      let acik = MAC_ILK;
      daha.addEventListener("click", () => {
        acik += MAC_ADIM;
        icerik.querySelectorAll("tr.gizli[data-n]").forEach((tr) => { if (+tr.dataset.n < acik) tr.classList.remove("gizli"); });
        const kalan = maclar.length - acik;
        if (kalan > 0) daha.textContent = t("d_daha", { n: say(kalan) }); else daha.remove();
      });
    }
    ipucuBagla(icerik);
  }

  function sayfaKafa(a, b) {
    const L = tum();
    const aktif = L.filter((o) => o.aktif);
    if (aktif.length < 2) {
      icerik.innerHTML = `<section class="bolum"><h1 class="bolum-baslik">${t("m_kafa")}</h1>${kaynakSecici("")}<p class="bos">${t("kk_bos")}</p></section>`;
      kaynakBagla(icerik);
      return;
    }
    if (!aktif.some((o) => o.id === a)) a = aktif[0].id;
    if (!aktif.some((o) => o.id === b) || b === a) b = aktif.find((o) => o.id !== a).id;
    const A = L.find((o) => o.id === a), B = L.find((o) => o.id === b);
    const sirali = [...aktif].sort((x, y) => ad(x.id).localeCompare(ad(y.id), yerel()));
    const secenek = (sec) => sirali.map((o) => `<option value="${kac(o.id)}"${o.id === sec ? " selected" : ""}>${kac(ad(o.id))}</option>`).join("");
    const bol = (x, n) => (n ? x / n : 0);
    const olcu = [
      [t("kk_mvp"), A.mvp, B.mvp, 1, ""], [t("kk_mac"), A.mac, B.mac, 0, ""], [t("kk_saat"), A.saat, B.saat, 0, ""],
      [t("kk_kill"), bol(A.kill, A.mac), bol(B.kill, B.mac), 1, ""], [t("kk_kd"), A.kd, B.kd, 2, ""],
      [t("kk_kill_m"), bol(A.kill_m, A.mac), bol(B.kill_m, B.mac), 2, ""], [t("kk_kd_m"), A.kd_m, B.kd_m, 2, ""],
      [t("kk_revive"), bol(A.revive, A.mac), bol(B.revive, B.mac), 1, ""],
      [t("kk_sl_orani"), A.sl_orani * 100, B.sl_orani * 100, 0, "%", !A.slo_payda, !B.slo_payda],
      [t("kk_galibiyet"), A.oran * 100, B.oran * 100, 0, "%"],
    ];
    const ortak = gruplar(kaynak).filter((m) => m.oy.some((r) => r.id === a) && m.oy.some((r) => r.id === b));
    let aOnde = 0, bOnde = 0;
    ortak.forEach((m) => {
      const ra = m.oy.find((r) => r.id === a), rb = m.oy.find((r) => r.id === b);
      if (ra.k > rb.k) aOnde++; else if (rb.k > ra.k) bOnde++;
    });
    const ortakYazi = !ortak.length ? t("kk_ortak_yok")
      : aOnde === bOnde ? t("kk_ortak_esit", { n: ortak.length })
        : t("kk_ortak", { n: ortak.length, k: kac(ad(aOnde > bOnde ? a : b)), a: Math.max(aOnde, bOnde) });
    icerik.innerHTML = `
      <section class="bolum"><h1 class="bolum-baslik">${t("m_kafa")}</h1>
        ${kaynakSecici(t("kaynak_not", { t: tarihYaz(SON.tarih) }))}
        <div class="kk-secim">
          <select class="girdi" id="kk-a" aria-label="1">${secenek(a)}</select>
          <span class="vs">VS</span>
          <select class="girdi" id="kk-b" aria-label="2">${secenek(b)}</select>
        </div>
        <div class="kk-yuzler">
          <a class="kk-yuz a" href="#oyuncu/${encodeURIComponent(a)}"><img src="${resim(a)}" alt=""><b>${kac(ad(a))}</b></a>
          <a class="kk-yuz b" href="#oyuncu/${encodeURIComponent(b)}"><img src="${resim(b)}" alt=""><b>${kac(ad(b))}</b></a>
        </div>
        <div class="panel">${olcu.map(([et, x0, y0, o, on, xYok, yYok]) => {
          // bilinmeyen değer "–" yazılır, çubuğu boş kalır, kazanan sayılmaz
          const x = xYok ? 0 : x0, y = yYok ? 0 : y0;
          const m = Math.max(x, y) || 1;
          const yaz = (v, yok) => (yok ? "–" : on ? yuzde(v, o) : say(v, o));
          const ka = !xYok && !yYok && x > y, kb = !xYok && !yYok && y > x;
          return `<div class="kk-satir">
            <span class="sayi a ${ka ? "kazanan" : ""}">${yaz(x, xYok)}</span>
            <span class="iz a"><span class="dolgu" style="width:${(Math.max(0, x) / m) * 100}%"></span></span>
            <span class="olcu">${et}</span>
            <span class="iz b"><span class="dolgu" style="width:${(Math.max(0, y) / m) * 100}%"></span></span>
            <span class="sayi ${kb ? "kazanan" : ""}">${yaz(y, yYok)}</span>
          </div>`;
        }).join("")}
        <p class="bolum-alt" style="color:var(--krem-2);margin:14px 0 0">${ortakYazi}</p>
        </div>
      </section>`;
    const git = () => { location.hash = `#kafa/${encodeURIComponent(icerik.querySelector("#kk-a").value)}/${encodeURIComponent(icerik.querySelector("#kk-b").value)}`; };
    icerik.querySelector("#kk-a").addEventListener("change", git);
    icerik.querySelector("#kk-b").addEventListener("change", git);
    kaynakBagla(icerik);
  }

  function sayfaMadalyalar() {
    const tamam = SON_TOREN.map(({ d, s }) => `<div class="panel sezon">
        <div class="sezon-baslik"><h2>${kac(donemAdi(d))}</h2><span class="sezon-etiket">${t("toren_tamam")}</span></div>
        <p class="kapsam" style="margin:4px 0 12px">${donemAraligi(d)}</p>
        ${odulKartlari(d, s)}
      </div>`).join("");
    const yaris = [SIMDIKI_AY, SIMDIKI_SEZON].filter(Boolean).map((d) => {
      const s = donemSonucu(d);
      const durum = !d.basO ? t("donem_olcumsuz")
        : s ? t("yaris_durum", { a: tarihYaz(d.basO.tarih), b: tarihYaz(SON.tarih), c: tarihYaz(d.bit) })
          : t("yaris_bos", { a: tarihYaz(d.basO.tarih), c: tarihYaz(d.bit) });
      return `<div class="panel sezon">
        <div class="sezon-baslik"><h2>${kac(donemAdi(d))}</h2><span class="sezon-etiket devam">${t(d.tur === "ay" ? "yaris_ay" : "yaris_sezon")}</span></div>
        <p class="kapsam" style="margin:4px 0 0">${durum}${d.basGec ? " " + t("yaris_gec") : ""}</p>
        ${s ? `<div style="margin-top:12px">${yildizlar(s.l, { carpan: minCarpan(d), mvpDahil: true })}</div>` : ""}
      </div>`;
    }).join("");
    const satirlar = [...KAZANILAN.keys()].map((id) => ({ id, ...dolapSayilari(id) }))
      .sort((a, b) => b.altin - a.altin || b.gumus - a.gumus || b.bronz - a.bronz || b.kurulus - a.kurulus || ad(a.id).localeCompare(ad(b.id), yerel()));
    const dolap = satirlar.length
      ? `<div class="tablo-sar"><table class="duz dolap" style="min-width:560px"><thead><tr><th class="sol">${t("s_oyuncu")}</th><th>${t("s_altin")}</th><th>${t("s_gumus")}</th><th>${t("s_bronz")}</th><th>${t("s_kotu")}</th><th>${t("s_kurulus")}</th><th class="sol">${t("s_oduller")}</th></tr></thead><tbody>${satirlar.map((x) => `
          <tr><td class="sol"><a class="oy" href="#oyuncu/${encodeURIComponent(x.id)}"><img src="${resim(x.id)}" alt="" loading="lazy">${kac(ad(x.id))}</a></td>
          <td>${say(x.altin)}</td><td>${say(x.gumus)}</td><td>${say(x.bronz)}</td><td>${say(x.kotu)}</td><td>${say(x.kurulus)}</td>
          <td class="sol"><div class="madalya-sira">${odulRafi(x.id, 28)}</div></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="bos">${t("dolap_bos")}</p>`;
    icerik.innerHTML = `
      <section class="bolum"><h1 class="bolum-baslik">${t("m_madalyalar")}</h1>${tamam}${yaris}</section>
      <section class="bolum"><h2 class="bolum-baslik">${t("dolap")}</h2><div class="panel">${dolap}</div></section>`;
    ipucuBagla(icerik);
  }

  /* Arşiv: kapanmış dönemler (Kuruluş, aylar, mevsimler); kürsü, ödüller ve o dönemin sıralaması */
  function sayfaArsiv(anahtar) {
    const baslik = `<h1 class="bolum-baslik">${t("m_arsiv")}</h1>`;
    if (!ARSIV.length) { icerik.innerHTML = `<section class="bolum">${baslik}<p class="bos panel">${t("arsiv_bos")}</p></section>`; return; }
    const d = ARSIV.find((x) => x.anahtar === anahtar) || ARSIV[0];
    const s = donemSonucu(d);
    const neden = d.bitti ? "" : [d.basGec && t("gec_baslangic"), d.gec && t("gec_bitis")].filter(Boolean).map((x) => " · " + x).join("");
    icerik.innerHTML = `
      <section class="bolum">${baslik}
        <nav class="arsiv-sec" aria-label="${t("m_arsiv")}">${ARSIV.map((x) =>
          `<a href="#arsiv/${x.anahtar}"${x === d ? ' class="secili" aria-current="page"' : ""}>${kac(donemAdi(x))}</a>`).join("")}</nav>
      </section>
      <section class="bolum">
        <div class="baslik-serit"><h2 class="bolum-baslik">${kac(donemAdi(d))}</h2><span class="sezon-etiket${d.bitti ? "" : " devam"}">${t(d.bitti ? "toren_tamam" : "odul_verilmedi")}</span></div>
        <p class="donem-etiket">${donemAraligi(d)}${neden}</p>
        ${s ? kursu(s.l) : `<p class="bos panel">${t("r_bos")}</p>`}
      </section>
      ${s && d.bitti ? `<section class="bolum"><h2 class="bolum-baslik">${t("oduller")}</h2>${odulKartlari(d, s)}</section>` : ""}
      ${s ? `<section class="bolum"><h2 class="bolum-baslik">${t("m_siralama")}</h2><div class="panel" id="tablo"></div></section>` : ""}`;
    if (s) oyuncuTablosu(icerik.querySelector("#tablo"), s.l, siraHaritasi(s.l));
    ipucuBagla(icerik);
  }

  /* ---------- Akademi (Squad rehberi) ----------
     Furkan, 2026-12-07: tam düzenlenince yayınlanacak; 2026-12-11: çerçevesiz, sitenin tasarımıyla (tasarım belgesi:
     Foro → WhiteWolves Klan Afişi → Akademi Tasarımı); 2026-12-14: "yayınla, zaten revize ederiz", yayında.
     AKADEMI_YAYINDA false olursa sekme yalnız yerelde (localhost ya da dosyadan açılınca) görünür.
     İçerik site/akademi/ altında ve yalnız Akademi açılınca yüklenir:
     icerik.js (konular, betikler/akademi_cevir.py üretir), arac-veri.js (rehberin araç verisi, aynı betik) ve araclar.js
     (manga rehberi, alaylar, silahlar, balistik, zırh, hesap araçları). Akademi'nin içi sayfaları çevrilen bir kitap
     (kitap.js); Fraksiyonlar ve Cephanelik kitabın yanında ayrı başlık (ekler.js). Adres #akademi/<grup>/<konu>[/<parça>];
     parça seçimdir (ör. manga rehberinde fraksiyon). Geri çekmek için: AKADEMI_YAYINDA = false ve
     betikler/yayinla.py → TASLAK'a "akademi". */
  const AKADEMI_YAYINDA = true;
  const AKADEMI = AKADEMI_YAYINDA || ["localhost", "127.0.0.1", ""].includes(location.hostname);
  // kitabın dışındaki bölümler: Akademi'nin yan başlıkları (akademi/ekler.js; Furkan, 2026-12-20)
  const AKADEMI_YAN = ["fraksiyonlar", "cephanelik"];
  let akademiDurum = "yok"; // yok | yukleniyor | hazir | hata
  let akademiSonKonu = null;
  // bozuk yüzde kodlamalı adres (ör. "#akademi/%E0") URIError fırlatmasın: çözülemeyen adres olduğu gibi kullanılır
  const adresCoz = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const aktifSayfa = () => adresCoz(location.hash.slice(1)).split("/")[0] || "ana";
  function akademiYukle() {
    if (akademiDurum !== "yok") return;
    akademiDurum = "yukleniyor";
    // yayında app.js'in sürüm damgası, yerelde her açılışta taze dosya (önbellekten eski içerik gelmesin)
    const app = document.querySelector('script[src*="js/app.js"]');
    const v = AKADEMI_YAYINDA && app ? (app.src.match(/[?&]v=([^&]+)/) || [])[1] || "" : String(Date.now());
    // üç dosya birbirinden bağımsız yüklenir; araç dosyaları yüklenemezse yazı konuları yine açılır, araç konusu uyarı gösterir
    const yukle = (ad) => new Promise((bitti) => {
      const s = document.createElement("script");
      s.src = `akademi/${ad}?v=${v}`;
      s.onload = () => bitti(true);
      s.onerror = () => bitti(false);
      document.head.appendChild(s);
    });
    // Akademi kitabı: kitabın stili ve kapak yazısı (Yellowtail) yalnız Akademi açılınca yüklenir.
    const stil = (href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); };
    stil("https://fonts.googleapis.com/css2?family=Yellowtail&display=swap");
    stil(`akademi/kitap.css?v=${v}`);
    stil(`akademi/ekler.css?v=${v}`);
    Promise.all(["icerik.js", "arac-veri.js", "araclar.js", "vendor/page-flip.browser.js", "kitap.js", "ekler.js"].map(yukle)).then(() => {
      akademiDurum = akademiGecerli(window.WW_AKADEMI) ? "hazir" : "hata";
      if (aktifSayfa() === "akademi") ciz();
    });
  }
  // içerik dosyası beklenen biçimde mi: bozuk dosya sayfayı çökertmesin, boş durum görünsün
  const metinMi = (x) => typeof x === "string";
  const akademiGecerli = (A) => !!A && Array.isArray(A.gruplar) && !!A.konular && typeof A.konular === "object"
    && A.gruplar.every((g) => g && metinMi(g.id) && metinMi(g.tr) && metinMi(g.en) && Array.isArray(g.konular))
    && Object.values(A.konular).every((k) => k && k.tr && metinMi(k.tr.baslik) && k.en && metinMi(k.en.baslik)
      && (metinMi(k.arac) || (metinMi(k.tr.html) && (k.en.html === null || metinMi(k.en.html)))));
  // araç konusu hazır mı: araclar.js yüklü ve aracın kendi verisi var (manga icerik.js'ten, ötekiler arac-veri.js'ten)
  const aracHazir = (ad, A) => !!window.WW_AKADEMI_ARAC && !!window.WW_AKADEMI_ARAC[ad]
    && typeof window.WW_AKADEMI_ARAC[ad].ciz === "function"
    && (ad === "manga" ? Array.isArray(A.manga) && A.manga.length > 0 : !!window.WW_AKADEMI_VERI);
  function sayfaAkademi(grupId, konuId, parca) {
    let baslik = `<h1 class="bolum-baslik">${t("m_akademi")}</h1>`;
    const bos = () => { icerik.innerHTML = `<section class="bolum">${baslik}<p class="bos panel">${t("akademi_yok")}</p></section>`; };
    if (akademiDurum === "yok" || akademiDurum === "yukleniyor") {
      akademiYukle();
      icerik.innerHTML = `<section class="bolum">${baslik}</section>`;
      return;
    }
    if (akademiDurum !== "hazir") { bos(); return; }
    // çizim hatası yalnız bu açılışı etkiler; durum "hazir" kalır, başka konu açılabilir
    try {
      if (window.WW_AKADEMI_KITAP && window.St) {
        // Fraksiyonlar ve Cephanelik kitabın yanında ayrı başlıktır (Furkan, 2026-12-20; akademi/ekler.js). Akademi
        // başlığının yanında üç yan başlık durur: Kitap, Fraksiyonlar, Cephanelik.
        const EK = window.WW_AKADEMI_EK;
        const yan = AKADEMI_YAN.includes(grupId);
        if (EK) baslik = EK.ust(dil, yan ? grupId : "", t("m_akademi"));
        if (yan) {
          window.WW_AKADEMI_KITAP.kapat();
          // yan başlık dosyası yüklenemediyse bu bölüm eski Akademi düzeniyle açılır: içerik kitabın kapağına düşmez
          if (!EK) { if (!akademiCiz(baslik, grupId, konuId, parca)) bos(); return; }
          if (!EK.ciz(icerik, { baslik, dil, grupId, konuId, parca, bosYazi: t("akademi_yok") })) bos();
          return;
        }
        window.WW_AKADEMI_KITAP.ciz(icerik, { baslik, dil, grupId, konuId, parca })
          .then((tamam) => { if (!tamam) bos(); }, () => bos());
        return;
      }
      // kitap kurulamadıysa (sayfa çevirme dosyası yüklenmedi) eski Akademi gösterilir; kitabın stili ona karışmasın
      document.querySelectorAll('link[href*="akademi/kitap.css"]').forEach((l) => l.remove());
      if (!akademiCiz(baslik, grupId, konuId, parca)) bos();
    } catch (e) {
      bos();
    }
  }
  function akademiCiz(baslik, grupId, konuId, parca) {
    const A = window.WW_AKADEMI;
    const dolu = (g) => g.konular.some((k) => A.konular[k]);
    const ilk = A.gruplar.find(dolu);
    if (!ilk) return false;
    // bilinmeyen grup ya da konu: ilk dolu grubun ilk konusu; adres düzeltilir
    const g = A.gruplar.find((x) => x.id === grupId && dolu(x)) || ilk;
    const konular = g.konular.filter((k) => A.konular[k]);
    const k = konular.includes(konuId) ? konuId : konular[0];
    let dogru = `#akademi/${g.id}/${k}`;
    const dilde = (o) => (dil === "en" ? o.en : o.tr);
    const K = A.konular[k];
    const enMetin = !K.arac && dil === "en" && K.en.html;
    icerik.innerHTML = `
      <section class="bolum">${baslik}
        <nav class="arsiv-sec akademi-gruplar" aria-label="${kac(t("m_akademi"))}">${A.gruplar.map((x) => (dolu(x)
          ? `<a href="#akademi/${encodeURIComponent(x.id)}"${x === g ? ' class="secili" aria-current="page"' : ""}>${kac(dilde(x))}</a>`
          : `<span class="pasif" aria-disabled="true">${kac(dilde(x))}</span>`)).join("")}</nav>
      </section>
      <section class="bolum akademi-duzen">
        <nav class="akademi-konular" aria-label="${kac(dilde(g))}">${konular.map((x) =>
          `<a href="#akademi/${encodeURIComponent(g.id)}/${encodeURIComponent(x)}"${x === k ? ' class="secili" aria-current="page"' : ""}>${kac(dilde(A.konular[x]).baslik)}</a>`).join("")}</nav>
        <article class="panel akademi-konu" lang="${K.arac ? dil : enMetin ? "en" : "tr"}">
          <h2 class="panel-baslik">${kac(dilde(K).baslik)}</h2>
          <div class="ak-govde${K.arac ? " ak-arac" : ""}">${K.arac ? "" : enMetin ? K.en.html : K.tr.html}</div>
        </article>
      </section>`;
    if (K.arac) {
      // araç kendi içeriğini çizer; seçimi (ör. fraksiyon) adresin dördüncü parçasıdır. Aracın hatası yalnız kendi
      // alanında uyarı olarak görünür; Akademi'nin öteki konuları etkilenmez.
      const kok = icerik.querySelector(".ak-arac");
      let secim = null;
      if (aracHazir(K.arac, A)) {
        try {
          secim = window.WW_AKADEMI_ARAC[K.arac].ciz(kok, {
            dil, parca: parca || null, git: (p) => { location.hash = `#akademi/${g.id}/${k}/${encodeURIComponent(p)}`; },
          });
        } catch (e) {
          secim = null;
          kok.innerHTML = "";
        }
      }
      if (!kok.firstChild) kok.innerHTML = `<p class="bos">${t("akademi_yok")}</p>`;
      if (secim) dogru += `/${encodeURIComponent(secim)}`;
    }
    if (adresCoz(location.hash) !== adresCoz(dogru)) history.replaceState(null, "", dogru);
    // telefonda konu listesi yana kayan bir şerit: seçili konu görünür kalsın (sayfa yeniden çizilince şerit başa döner)
    const serit = icerik.querySelector(".akademi-konular"), secili = serit.querySelector(".secili");
    if (secili && serit.scrollWidth > serit.clientWidth) {
      serit.scrollLeft += secili.getBoundingClientRect().left - serit.getBoundingClientRect().left - (serit.clientWidth - secili.offsetWidth) / 2;
    }
    // aynı sayfada konu değişince içeriğin başına çık (sayfa değişiminde hashchange zaten en üste çıkarır)
    if (akademiSonKonu && akademiSonKonu !== k) {
      const ust = icerik.querySelector(".akademi-duzen").getBoundingClientRect().top + window.scrollY - 150;
      if (window.scrollY > ust) window.scrollTo(0, Math.max(0, ust));
    }
    akademiSonKonu = k;
    return true;
  }
  if (AKADEMI) document.querySelector('.menu a[data-sayfa="akademi"]').hidden = false;

  /* ---------- yönlendirme ---------- */
  function ciz() {
    ipucuGizle();
    if (window.WW_AKADEMI_KITAP && aktifSayfa() !== "akademi") window.WW_AKADEMI_KITAP.kapat();
    const [sayfa, x, y, z] = adresCoz(location.hash.slice(1)).split("/");
    const sayfalar = {
      ana: sayfaAna, siralama: sayfaSiralama, oyuncular: sayfaOyuncular, oyuncu: () => sayfaOyuncu(x),
      kafa: () => sayfaKafa(x, y), madalyalar: sayfaMadalyalar, arsiv: () => sayfaArsiv(x),
      ...(AKADEMI ? { akademi: () => sayfaAkademi(x, y, z) } : {}),
    };
    let anahtar = sayfa || "ana";
    if (!sayfalar[anahtar]) {
      anahtar = "ana";
      history.replaceState(null, "", "#ana");
    }
    const menu = anahtar === "oyuncu" ? "oyuncular" : anahtar;
    document.querySelectorAll(".menu a").forEach((a) => {
      const s = a.dataset.sayfa === menu;
      a.classList.toggle("secili", s);
      if (s) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    sayfalar[anahtar]();
    const sayfaAdi = anahtar === "oyuncu" && OYUNCU.has(x) ? ad(x) : t("m_" + menu);
    document.title = `${sayfaAdi} · WHITEWOLVES`;
  }

  function dilUygula() {
    document.documentElement.lang = dil;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll(".dil button").forEach((b) => b.classList.toggle("secili", b.dataset.dil === dil));
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
    const uyari = document.getElementById("ornek-uyari");
    uyari.hidden = !V.ornek; uyari.textContent = t("ornek");
    document.getElementById("alt-not").textContent = SON ? t("alt_not", { t: tarihYaz(SON.tarih) }) : "";
  }

  document.querySelectorAll(".dil button").forEach((b) => b.addEventListener("click", () => {
    dil = b.dataset.dil;
    depoYaz("ww-dil", dil);
    dilUygula(); ciz();
  }));
  let oncekiSayfa = null;
  window.addEventListener("hashchange", () => {
    const s = location.hash.slice(1).split("/")[0];
    ciz();
    if (s !== oncekiSayfa) window.scrollTo(0, 0);
    oncekiSayfa = s;
  });
  dilUygula();
  ciz();
  oncekiSayfa = location.hash.slice(1).split("/")[0];
})();
