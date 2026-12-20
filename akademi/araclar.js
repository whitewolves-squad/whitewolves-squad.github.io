/* WhiteWolves Akademi araçları (Furkan 2026-12-14'te yayına aldı: "yayınla, zaten revize ederiz").
   Furkan'ın Squad rehberindeki manga rehberi, alaylar, silahlar, balistik, zırh ve hesap araçları, sitenin
   tasarımıyla. Veri: window.WW_AKADEMI_VERI (arac-veri.js, rehberin betiğinden birebir) ve WW_AKADEMI.manga
   (icerik.js). Hesaplar rehberdeki işlevlerin aynısıdır (cDmg, cSolveDist, penAt, hitsFor); arayüz yazıları
   TR/EN; kaynağı belli olmayan İngilizce açıklamalar kendi cümlelerimizle yazıldı (tasarım belgesi, telif).
   Her araç: ciz(kok, { dil, parca, git(parca) }) → seçili parça (adres için) ya da null. */
(function () {
  "use strict";

  const kac = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const V = () => window.WW_AKADEMI_VERI;
  const sayi = (dil, x, ond) => Number(x).toLocaleString(dil === "en" ? "en-US" : "tr-TR", { minimumFractionDigits: ond, maximumFractionDigits: ond });

  /* ---------- arayüz yazıları ---------- */
  const Y = {
    tr: {
      tumu: "Tümü", kategori: "Kategori", fraksiyon: "Fraksiyon", alay: "Alay", silah: "Silah", mermi: "Mermi", hedef: "Hedef", hazir: "Hazır ayar",
      silah_say: (n) => `${n} silah`, silah_yok: "Seçilen süzgeçlere uyan silah yok.", silah_turu: "Silah türü", kapat: "Kapat",
      atis_hizi: "Atış hızı", temel_hasar: "Temel hasar", gogus: "(göğüs)", en_dusuk: "En düşük hasar", kafa: "Kafadan ×3,0",
      namlu_hizi: "Namlu çıkış hızı", hasar_dusus: "Hasar düşüşü", sarjor: "Şarjör", doldurma: "Yeniden doldurma", bos: "boş",
      zirh_delme: "Zırh delme", dogrudan: "Doğrudan hasar", sicrama: "Sıçrama hasarı", yaricap: "Patlama yarıçapı", dusus: "Düşüş",
      hiz: "Hız", not_av: "Tanksavar ve patlayıcı: bu değerleri Hesap aracında deneyebilirsin.",
      not_yok: "Bu silahın ayrıntılı değerleri henüz veride yok.", kullanim: "Kullanım", nisan: "Nişan alma süresi",
      dikey: "Dikey geri tepme", yatay: "Yatay geri tepme", sn: "sn", rpm: "atım/dk",
      not_kullanim: "Nişan alma süresi saniye cinsindendir (az olan daha hızlı). Geri tepme değerleri görelidir (az olan daha az teper).",
      alay_yok: (f) => `${f} için alay verisi yok.`, kolonlar: ["Taşıma ve hava", "Hafif ve destek", "IFV ve zırhlı"],
      gecikme: (d) => `+${d} gecikme`, ticket: (n) => `${n} ticket`, komutan: "Komutan yetenekleri", komutan_bos: "Komutan imkânları",
      perk: "Birlik avantajları",
      balistik_giris: "Bir silah seç, hangi siperi delip geçtiğini gör. Silahın delme değeri (mm) malzemenin zırh değerine eşit ya da büyükse mermi geçer; \"emer\" değeri, geçerken kaybedilen hasardır.",
      deler_bilgi: (w, mm) => `<b>${w}</b> en fazla <span class="ak-vurgu">${mm} mm</span> deler`,
      deler_mesafe: (d) => ` · deldikten sonra ${d} mesafede hâlâ öldürücü`, deler: "DELER", durur: "DURUR",
      mat_bilgi: (mm, abs) => `${mm} mm zırh · ${abs} emer`,
      vurus: "Vuruş tablosu", zirh_detay: "Zırh detayı", isabet: "isabet", isabet1: "isabet", bagisik: "bağışık", bagisik_b: "BAĞIŞIK", etkisiz: "etkisiz",
      isabet_hasar: (d) => `isabet başına hasar ${d}`,
      vurus_not: "Gereken isabet = aracın canı ÷ tam hasar mesafesindeki doğrudan isabet başına hasar. Gerçek çatışmada isabet yeri, açı ve zırh sonucu değiştirir; mühimmat rafı ya da bileşen isabetleri aracı daha çabuk düşürür. Bu tablo yalnız başlangıç noktasıdır.",
      arac_sec: "Araç seç", etkinlik: "Hasar tipine göre etkinlik (gövde)", alt_bilesen: "Alt bileşen: ", bilesen_can: "Bileşen canı",
      zirh_bolge: "Zırh bölgeleri", bolge: "Bölge", kalinlik: "Kalınlık", etkin: "Etkin", hasar_not_baslik: "Hasar tipleri ne demek? (önemli not)",
      bar: ["tam hasar", "orta", "düşük", "çok dirençli"],
      patlama: "Patlama düşüşü", ap_delme: "AP delme", c_temel: "Temel hasar", c_ic: "İç yarıçap", c_dis: "Dış yarıçap", c_dusus: "Düşüş",
      c_can: "Oyuncu canı", mesafe: "Mesafe", mesafe_eksen: "MESAFE (m)", delme_eksen: "DELME (mm)", olum: "ÖLÜM",
      c_cikti: (d, x) => `<span><b class="ak-vurgu">${d} m</b>'de →</span> <b class="ak-buyuk">${x}</b><span>HP hasar</span>`,
      c_karar: ["TEK ATIŞTA ÖLÜR", "YARALAR", "GÜVENLİ"], c_isabet: (hp, n) => `düşürmek için isabet (${hp} HP): <b>${n}</b>`,
      c_tam: "Tam hasar mesafesi", c_tek: "Tek atışla öldürme menzili", c_etkili: "Etkili menzil (~1 HP)",
      ap_giris: "Zırh delici mermilerin mesafeye göre kaç milimetre zırh deldiği. Karşılaştırmak istediğin mermileri seç; grafik seçime göre kendini ölçekler.",
      ap_cikti: (d) => `<span><b class="ak-vurgu">${d} m</b>'de:</span>`, ap_sec: "yukarıdan bir mermi seç",
    },
    en: {
      tumu: "All", kategori: "Category", fraksiyon: "Faction", alay: "Regiment", silah: "Weapon", mermi: "Round", hedef: "Target", hazir: "Preset",
      silah_say: (n) => `${n} weapon${n === 1 ? "" : "s"}`, silah_yok: "No weapons match the selected filters.", silah_turu: "Weapon class", kapat: "Close",
      atis_hizi: "Fire rate", temel_hasar: "Base damage", gogus: "(thorax)", en_dusuk: "Min damage", kafa: "Headshot ×3.0",
      namlu_hizi: "Muzzle velocity", hasar_dusus: "Damage falloff", sarjor: "Magazine", doldurma: "Reload", bos: "empty",
      zirh_delme: "Armor penetration", dogrudan: "Direct damage", sicrama: "Splash damage", yaricap: "Blast radius", dusus: "Falloff",
      hiz: "Velocity", not_av: "Anti-tank and explosive weapons: try these numbers in the Calc tool.",
      not_yok: "This weapon has no detailed stats in the data yet.", kullanim: "Handling", nisan: "ADS time",
      dikey: "Vertical recoil", yatay: "Horizontal recoil", sn: "s", rpm: "RPM",
      not_kullanim: "Aim-down-sights time is in seconds; lower means faster. Recoil figures are relative; lower means less kick.",
      alay_yok: (f) => `No regiment data for ${f}.`, kolonlar: ["Transport & air", "Light & support", "IFV & armor"],
      gecikme: (d) => `+${d} delay`, ticket: (n) => `${n} ticket${Number(n) === 1 ? "" : "s"}`, komutan: "Commander abilities", komutan_bos: "Commander assets",
      perk: "Unit perks",
      balistik_giris: "Choose a weapon to see which cover it can shoot through. A round gets through when its penetration (mm) is at least the material's armor value; the \"absorbs\" figure is the damage lost on the way.",
      deler_bilgi: (w, mm) => `<b>${w}</b> penetrates up to <span class="ak-vurgu">${mm} mm</span>`,
      deler_mesafe: (d) => ` · stays lethal for ${d} after penetrating`, deler: "PENETRATES", durur: "BLOCKED",
      mat_bilgi: (mm, abs) => `${mm} mm armor · absorbs ${abs}`,
      vurus: "Hits table", zirh_detay: "Armor detail", isabet: "hits", isabet1: "hit", bagisik: "immune", bagisik_b: "IMMUNE", etkisiz: "no effect",
      isabet_hasar: (d) => `dmg/hit ${d}`,
      vurus_not: "Hits needed = vehicle health ÷ damage per direct hit at full-damage range. In a real fight the hit location, angle and armor change the result, and ammo-rack or component hits finish a vehicle sooner. Treat this as a starting point.",
      arac_sec: "Select vehicle", etkinlik: "Effectiveness by damage type (hull)", alt_bilesen: "Sub-component: ", bilesen_can: "Component HP",
      zirh_bolge: "Armor zones", bolge: "Zone", kalinlik: "Thickness", etkin: "Effective", hasar_not_baslik: "What do the damage types mean? (important)",
      bar: ["full damage", "medium", "low", "very resistant"],
      patlama: "Blast falloff", ap_delme: "AP penetration", c_temel: "Base damage", c_ic: "Inner radius", c_dis: "Outer radius", c_dusus: "Falloff",
      c_can: "Player health", mesafe: "Distance", mesafe_eksen: "DISTANCE (m)", delme_eksen: "PENETRATION (mm)", olum: "KILL",
      c_cikti: (d, x) => `<span>At <b class="ak-vurgu">${d} m</b> →</span> <b class="ak-buyuk">${x}</b><span>HP damage</span>`,
      c_karar: ["ONE-SHOT KILL", "WOUNDS", "SAFE"], c_isabet: (hp, n) => `hits to down (${hp} HP): <b>${n}</b>`,
      c_tam: "Full damage to", c_tek: "One-shot kill range", c_etkili: "Effective range (~1 HP)",
      ap_giris: "How many millimeters of armor AP rounds defeat at each distance. Pick the rounds you want to compare and the chart rescales to fit them.",
      ap_cikti: (d) => `<span>At <b class="ak-vurgu">${d} m</b>:</span>`, ap_sec: "select a round above",
    },
  };
  const yz = (dil) => Y[dil === "en" ? "en" : "tr"];

  /* Silah türü açıklamaları: rehberdeki İngilizce metnin kaynağı belli olmadığı için kendi cümlelerimizle (TR/EN). */
  const TUR_ACIKLAMA = {
    tr: {
      "Carbine": "Kısa namlulu tüfekler; öteki sınıfların karşılaştırıldığı temel çizgidir. Her mesafede iş görür ve kalçadan atışa uygundur; ama baskı etkisi en zayıf sınıftır ve şarjörü küçük olduğu için ikmale çabuk ihtiyaç duyar.",
      "Full-length Rifle": "Uzun namlu, uzak mesafede daha öldürücü atış demektir; çömelik ya da yüzüstü desteklendiğinde geri tepme ve sallanma azalır. Ağır döndüğü için yakın dövüşte yavaştır; bir açıyı tutup kısa ve ölçülü atışlarla çatışmaya uygundur.",
      "Assault Rifle": "Orta kalibreli; menzil, kontrol ve atış hızı arasında denge kuran tüfek. Yakından orta mesafeye kadar her işte kullanılır ve çoğu piyade kitinin temel silahıdır.",
      "Bullpup": "Kısa gövdesi sayesinde yakın dövüşte çeviktir, uzakta da yeterince öldürücüdür (uzun tüfeklerden biraz az). Ağırlığı dipçiğe doğru toplandığı için namlu atışta biraz daha fazla kalkar.",
      "Battle Rifle": "Daha güçlü mermi, daha sert geri tepme demektir. Güçlü baskı yapar ve kalın duvarları delebilir; şarjörü küçük olduğu için her mermiyi hesaplı kullan ve ateşten önce destekli bir pozisyon al.",
      "DMR": "Tam güçte fişek atan nişancı tüfeği: isabetli atış ve düşmanın atış noktalarını bastırmak için çok iyidir. Yakın mesafede zorlanır; uzakta yarı otomatik atış yeterlidir. Fırsat buldukça bipod kullan.",
      "Sniper": "Sürgülü tüfek; mermisi çok uzak mesafede bile öldürücülüğünü korur. Atış hızı düşük olduğu için yakın çatışmada savunmasızsın; isabetleri doğrulayan ve arkanı kollayan bir gözcüyle çalış.",
      "LMG": "Otomatik tüfekle orta makineli arasında bir sınıf: şeritle beslenir ve uzun seriyle geniş bir alanı bastırır. Orta makineliden daha çevik olsa da sallanma ve geri tepme yüksektir; fırsat buldukça bipod aç.",
      "MMG": "Orta makineli (GPMG): alan baskısında en güçlüsüdür ve kalın duvarları daha kolay deler. Uzakta hassas atış zordur, bipod ya da yüzüstü pozisyon şarttır. Gürültülü ve dikkat çekicidir, yeniden doldurması uzundur; yanında bir takım arkadaşı tut.",
      "Pistol": "Her şey bittiğinde yedeğin. Squad'daki ateşli silahların en az öldürücüsüdür ve uzakta işe yaramaz; ama çabuk çekilip sabitlendiği için yakın çatışmada hayat kurtarabilir.",
      "SMG": "Tabanca fişeği atan, küçük ve çok hızlı ateş eden silahlar. Yakında çok etkilidir; uzaklaştıkça geri tepme, sallanma, hasar düşüşü ve mermi düşüşü yüzünden hızla işe yaramaz hâle gelir.",
      "LAT": "Hafif tanksavar roketi: tek kullanımlık ve hafiftir; hafif araçlara ve piyade mevzilerine karşı etkilidir. Yeniden doldurulmaz: ateşlenir ve bırakılır.",
      "HAT": "Ağır tanksavar: yeniden doldurulabilir, HEAT ve tandem başlıklarla zırhlı araçları hedefler. Geri tepme alevi tehlikelidir; ateşlemeden önce arkandaki arkadaşlarını uyar.",
      "AT Rocket": "Geri tepmesiz ilkeyle çalışan, yeniden doldurulabilen roketatar. Parçacıklı mermiyle piyadeye, HEAT mermisiyle araçlara karşı kullanılır; arkadaki geri tepme alevi tehlikelidir, arkanı boş tut.",
      "ATGM": "Güdümlü tanksavar füzesi: araçları uzaktan güvenle vurmanı sağlar. İki türü vardır: tel ya da lazerle güdülen (nişangâhı izleyen) ve NLAW gibi önce kilitlenip sonra ateşlenen (ateşle-unut).",
      "GL": "Namlu altı bombaatar: siper, pencere ve tahkimat arkasındaki düşmanı yerinden çıkarır, bastırır ve çabucak etkisiz bırakır. Sis mermisiyle ilerlemeyi örter ya da hedef işaretler. Bomba dost düşman ayırmaz; arkadaşlarını gözet.",
      "AGL": "Otomatik bombaatar: şeritle beslenir, mevzi ya da araç silahı olarak kullanılır ve bir alanı sürekli yüksek patlayıcı ateş altında tutar.",
      "MGL": "Çok atımlı bombaatar: altı mermilik tambura sahip, tek başına kullanılan silah. Yeniden doldurmadan önce bombaları art arda atabilirsin.",
    },
    en: {
      "Carbine": "Short-barreled rifles and the reference point the other classes are measured against. Useful at every range and comfortable to hip-fire, but they suppress the least and run dry quickly, so plan your resupply.",
      "Full-length Rifle": "The long barrel hits harder at distance and steadies down when you crouch or go prone. It turns slowly, which hurts in close quarters, so it suits holding an angle and firing short, deliberate bursts.",
      "Assault Rifle": "Intermediate-caliber rifles that balance reach, control and rate of fire. Good from close to medium range and the standard weapon of most infantry kits.",
      "Bullpup": "The compact body makes it quick in close quarters while keeping decent punch at range, a little less than a full-length rifle. With the weight sitting toward the stock, the muzzle climbs a bit more when firing.",
      "Battle Rifle": "A heavier round brings a harder kick. It suppresses strongly and punches through thicker walls; magazines are small, so make every shot count and brace yourself before firing.",
      "DMR": "A marksman rifle firing full-power cartridges, ideal for precise shots and pinning down enemy firing positions. It struggles up close; at range, semi-automatic fire is plenty. Deploy the bipod when you can.",
      "Sniper": "Bolt-action rifles whose rounds stay lethal at extreme range. The slow rate of fire leaves you exposed up close, so work with a spotter who confirms hits and watches your back.",
      "LMG": "Sitting between automatic rifles and medium machine guns, these belt-fed weapons cover a wide area with long bursts. They handle better than an MMG up close, but sway and recoil are high, so deploy the bipod whenever possible.",
      "MMG": "General-purpose machine guns dominate area suppression and get through thick walls more easily. Precise long-range fire is hard, so lock in with a bipod or go prone; they are loud, easy to spot and slow to reload, so keep a teammate close.",
      "Pistol": "Your last resort. The weakest firearm class in Squad and no match at range, but it comes out and settles quickly, which can save you in a close fight.",
      "SMG": "Small, fast-firing weapons chambered for pistol rounds. Deadly up close, they lose their usefulness quickly at distance because of recoil, sway, damage falloff and bullet drop.",
      "LAT": "Light anti-tank rockets: single-shot and light, effective against light vehicles and infantry positions. There is no reload; fire it and drop it.",
      "HAT": "Heavy anti-tank launchers: reloadable and built to defeat armor with HEAT and tandem warheads. The backblast is dangerous, so warn the teammates behind you before firing.",
      "AT Rocket": "Reloadable recoilless launchers. Fragmentation rounds work against infantry and HEAT rounds against vehicles; keep the area behind you clear of the backblast.",
      "ATGM": "Guided anti-tank missiles let you hit vehicles safely from range. They come in two kinds: wire- or laser-guided ones that follow your sight, and fire-and-forget ones like the NLAW that lock on before launch.",
      "GL": "Underbarrel grenade launchers flush out, suppress and kill enemies behind cover, windows and fortifications. Smoke rounds screen an advance or mark a target. Grenades hurt friends too, so watch your teammates.",
      "AGL": "Automatic grenade launchers are belt-fed and mounted on emplacements or vehicles, keeping an area under continuous high-explosive fire.",
      "MGL": "Multiple grenade launchers are standalone, revolver-style weapons holding six rounds, so you can fire grenades back to back before reloading.",
    },
  };

  /* Balistikteki malzeme adları: genel isimler, Türkçe arayüzde Türkçe (değişiklik listesine yazıldı). */
  const MALZEME_TR = {
    "Brick": "Tuğla", "Carpet": "Halı", "Ceramic": "Seramik", "Concrete": "Beton", "Concrete Deployable": "Kurulabilir beton",
    "Cushion": "Minder", "Afghan Mud Wall": "Afgan kerpiç duvarı", "Cloth/Fabric": "Kumaş", "Flesh": "Vücut", "Glass": "Cam",
    "Hollow Metal": "İçi boş metal", "Metal Target": "Metal hedef", "Default Metal": "Standart metal", "Thin Metal": "İnce metal",
    "Plaster": "Sıva", "Plastic": "Plastik", "Rubber": "Kauçuk", "Rock/HescoWall": "Kaya / Hesco duvarı", "Sandbag": "Kum torbası",
    "Tile": "Fayans", "Rubber Tire": "Lastik", "Water Container": "Su bidonu", "Wood": "Ahşap", "Log": "Kütük",
  };
  /* Zırh detayındaki hasar tipi adları rehberde Türkçe; İngilizce arayüz için karşılıkları. */
  const HASAR_TIPI_EN = { KINETIC: "Kinetic (AP/sabot)", HEAT: "HEAT", HEAVY_AT: "Heavy anti-tank", FRAG: "Fragmentation", EXPLO: "Explosive",
    THERM: "Thermobaric", AMMOBOX: "Ammo box", SMALL: "Small arms" };

  /* Manga rehberinin etiketleri ve rozetleri (rehberde İngilizce; Türkçe arayüzde çevrilir). */
  const ALAN_TR = { "Primary": "Birincil", "Secondary": "İkincil", "Smoke": "Sis", "Medical": "Tıbbi", "Explosives": "Patlayıcı",
    "Equipment": "Ekipman", "Anti-Tank": "Tanksavar" };

  /* Verideki İngilizce açıklamalar Türkçe arayüzde Türkçe (Furkan, 2026-12-20: "çoğu yer İngilizce … hepsine bak, hata varsa
     düzelt"). Adlar (araç, silah, mühimmat, kit, yetenek adları) olduğu gibi kalır; yalnız açıklayıcı sözcükler çevrilir. */
  const TR_ETIKET = {
    // zırh, vuruş tablosu: hedefler ve mühimmat
    "Boat": "Bot", "Minsk Bike": "Minsk motosikleti", "Armor Techy": "Zırhlı Techy", "Utility Trucks": "Hizmet kamyonları",
    "A TANK": "TANK", "(AMMO RACK)": "(MÜHİMMAT RAFI)", "Transport Helo": "Nakliye helikopteri", "(Main Engine)": "(Ana motor)",
    "(Tail Rotor)": "(Kuyruk rotoru)", "5.56 Bullet": "5.56 mermi", "7.62 Bullet": "7.62 mermi", ".50 Calibre": ".50 kalibre",
    "Brit AP": "İngiliz AP", "Brit 40mm": "İngiliz 40mm", "S-5 Rocket": "S-5 roketi", "RKG-3 Grenade": "RKG-3 el bombası", "FRAG": "Şarapnel",
    // zırh detayı: araçlar
    "BOAT": "BOT", "MOTORBIKE": "MOTOSİKLET", "TECHNICAL BASIC": "TECHNICAL (TEMEL)", "TECHNICAL ARMOURED": "TECHNICAL (ZIRHLI)",
    "LARGE TRUCKS (UTIL)": "BÜYÜK KAMYONLAR (HİZMET)", "Armoured Urals": "Zırhlı Ural'lar", "SAFIR (MEA JEEP)": "SAFIR (MEA CİPİ)",
    "SPRUT TANK DESTROYER": "SPRUT TANK AVCISI", "Z-18 Helo": "Z-18 helikopteri",
    // zırh detayı: bileşen canları ve alt bileşenler
    "HEALTH": "CAN", "TURRET HEALTH": "TARET CANI", "ENGINE HEALTH": "MOTOR CANI", "TIRE HEALTH": "LASTİK CANI",
    "COM. SEAT HEALTH": "KOMUTAN KOLTUĞU CANI", "CO-PILOT SEAT HEALTH": "YARDIMCI PİLOT KOLTUĞU CANI", "RWS GUN HEALTH": "RWS SİLAHI CANI",
    "RWS SEAT HEALTH": "RWS KOLTUĞU CANI", "MEA RWS GUN. SEAT HEALTH": "MEA RWS NİŞANCI KOLTUĞU CANI", "14.5 TUR HEALTH": "14.5 TARET CANI",
    "30mm TUR HEALTH": "30mm TARET CANI", "(Ammo Rack)": "(Mühimmat rafı)", "(Ammo Rack CTAS)": "(Mühimmat rafı CTAS)",
    // balistik: silahlar
    "Pistol": "Tabanca", "5.56 Rifle": "5.56 tüfek", "7.62 Rifle": "7.62 tüfek", "7.62 Bolt Rifle": "7.62 sürgülü tüfek",
    "T62 AP Round": "T62 AP mermisi", "Other Tank AP": "Diğer tank AP", "TANDEM/ TOWS": "Tandem/ TOW'lar",
    // hesap: hazır ayarlar
    "Frag Grenade": "Parça tesirli el bombası", "RKG-3 AT Grenade": "RKG-3 tanksavar el bombası", "Mortar": "Havan",
    "Heavy Mortar": "Ağır havan", "155mm Artillery": "155mm topçu", "Grad-21 Rocket": "Grad-21 roketi",
    "C4 / Timed Expl.": "C4 / zamanlı patlayıcı", "Anti-Tank Mine": "Tanksavar mayını",
    // zırh detayı: açıklayıcı sözcük
    "China BMP-3": "Çin BMP-3",
  };
  // rehberin verisindeki araç adı yazım hataları iki dilde düzeltilir (M113A3, ASLAV alaylarda böyle yazılı)
  const ARAC_ADI = { "M11A3": "M113A3", "ASSLAV": "ASLAV" };
  const trEt = (dil, s) => { const a = ARAC_ADI[s] || s; return dil === "en" ? a : TR_ETIKET[a] || a; };
  // zırh bölgeleri ("HULL FRONT", "TURRET SIDE REAR" …) sözcük sözcük; adlar ve kısaltmalar (BMP-2, RWS, CAF) kalır
  const BOLGE_SOZ = { FRONT: "ÖN", FRONTAL: "ÖN", FR: "ÖN", REAR: "ARKA", RE: "ARKA", SIDE: "YAN", SIDES: "YANLAR", TOP: "ÜST",
    ROOF: "TAVAN", HULL: "GÖVDE", BODY: "GÖVDE", TURRET: "TARET", TURRT: "TARET", TURET: "TARET", TUR: "TARET", LOWER: "ALT",
    LOW: "ALT", UPPER: "ÜST", UP: "ÜST", UNDER: "ALT", UNDERSIDE: "ALT YÜZEY", BOTTOM: "TABAN", BELLY: "KARIN", GLASS: "CAM",
    ARMOURED: "ZIRHLI", ARMOR: "ZIRH", ARMOUR: "ZIRH", PLATE: "PLAKA", SECTIONS: "BÖLÜMLER", NOSE: "BURUN", ENGINE: "MOTOR",
    TAIL: "KUYRUK", COCKPIT: "KOKPİT", PASSENGER: "YOLCU", CAMERA: "KAMERA", CUPOLA: "KUBBE", SHIELD: "KALKAN", CAGE: "KAFES",
    ENTIRE: "TÜM", REGULAR: "NORMAL", FLAT: "DÜZ", SLOPED: "EĞİMLİ", THICK: "KALIN", SPACED: "ARALIKLI", SPECIAL: "ÖZEL",
    MOUNTS: "BAĞLANTILARI", BARREL: "NAMLU", BREACH: "KAMA", BREECH: "KAMA", MANTLET: "NAMLU KALKANI", CHEEK: "YANAK",
    CHEEKS: "YANAKLAR", RING: "HALKASI", HATCH: "KAPAK", HATCHES: "KAPAKLAR", "OPEN-TOP": "AÇIK TAVANLI", GUN: "SİLAH",
    GUNS: "SİLAHLAR", STRUCTURE: "YAPI", TIRE: "LASTİK", TIRES: "LASTİKLER", WHEELS: "TEKERLEKLER", TRACKS: "PALETLER",
    SKRRT: "ETEK", SIDESKIRT: "YAN ETEK", SIDESKIRTS: "YAN ETEKLER", LIP: "KENAR", EDGE: "KENAR", RUBBER: "KAUÇUK",
    WATERSHIELD: "SU KALKANI", MIDDLE: "ORTA", RIGHT: "SAĞ", AND: "VE", BIT: "PARÇA", SPARE: "YEDEK", FUEL: "YAKIT",
    LOGI: "LOJİSTİK", SUPPLY: "İKMAL", CRATES: "SANDIKLARI", VARIANT: "VARYANTI", EK: "EK" };
  const BOLGE_OZEL = { "REST OF THE BODY": "GÖVDENİN KALANI", "Rest of the Body": "Gövdenin kalanı", "THE REST": "KALAN",
    "THE BIKE": "MOTOSİKLET", "THE BOAT": "BOT", "BEHIND TRACKS": "PALETLERİN ARKASI", "REAR FUEL TANK**": "ARKA YAKIT TANKI**",
    "LICENSE PLATE": "PLAKALIK", "LICENSE P/ FRONT TUR": "PLAKALIK/ ÖN TARET", "300 / 200 IF CAF": "300 / 200 (CAF'ta)",
    "COM. OPTICS*": "KOMUTAN OPTİĞİ*", "Roof and Frontal Thick": "Tavan ve kalın ön", "Under Cockpit": "Kokpit altı",
    "Under Passenger": "Yolcu altı", "Helicopter Body": "Helikopter gövdesi" };
  const BOLGE_EN = { SKRRT: "SKIRT", TURRT: "TURRET", TURET: "TURRET", BREACH: "BREECH" };
  const bolgeEn = (s) => String(s).replace(/_/g, " ").replace(/[A-Za-z]+/g, (w) => {
    const c = BOLGE_EN[w.toUpperCase()];
    return !c ? w : w === w.toUpperCase() ? c : c.charAt(0) + c.slice(1).toLowerCase();
  });
  function bolgeTr(dil, s) {
    if (dil === "en") return bolgeEn(s);
    if (BOLGE_OZEL[s]) return BOLGE_OZEL[s];
    return s.replace(/_/g, " ").replace(/\bADD ON\b/gi, "EK").replace(/[A-Za-z]+(?:-[A-Za-z]+)*/g, (w) => {
      const c = BOLGE_SOZ[w.toUpperCase()];
      if (c == null) return w;
      if (w === w.toUpperCase()) return c;
      const k = c.toLocaleLowerCase("tr");
      return /^[A-Z]/.test(w) ? k.charAt(0).toLocaleUpperCase("tr") + k.slice(1) : k;
    });
  }
  /* Alaylar: avantajlar, komutan satırlarındaki açıklamalar ve süreler (yan başlıklar, akademi/ekler.js) */
  const AVANTAJ_TR = {
    "+1 extra ATGM Emplacement available per FOB": "FOB başına +1 ATGM mevzisi", "+1 extra HAB available per FOB": "FOB başına +1 HAB",
    "+1 extra Logistics Vehicle": "+1 lojistik aracı", "+2 extra HAT kit roles": "+2 HAT kiti", "2 Mortars available per FOB": "FOB başına 2 havan",
    "ATGM Emplacements available": "ATGM mevzisi kurulabilir", "Extra UB32 Technicals": "Ek UB32 Technical",
    "Faster Helicopter Respawn": "Helikopterler daha hızlı yeniden doğar", "GMG Emplacements available": "GMG mevzisi kurulabilir",
    "Intel on Enemy Vehicle Spawn Times": "Düşman araçlarının doğma zamanları bilinir", "No Mortar Emplacements available": "Havan mevzisi kurulamaz",
  };
  const KOMUTAN_TR = {
    "Commander can use vehicles to enable commander abilities": "Komutan, komutan yeteneklerini açmak için araç kullanabilir",
    "SL can place a rally point by right clicking another Rally Point on the map": "SL, haritada başka bir rally point'e sağ tıklayarak rally kurabilir",
  };
  // silah sınıfları: kısaltmalar (DMR, LMG, LAT, ATGM …) ve Bullpup kalır
  const KATEGORI_TR = { "Carbine": "Karabina", "Full-length Rifle": "Uzun tüfek", "Assault Rifle": "Piyade tüfeği",
    "Battle Rifle": "Muharebe tüfeği", "Sniper": "Keskin nişancı tüfeği", "Pistol": "Tabanca", "AT Rocket": "Tanksavar roketi" };
  // "10 min" → "10 dk"
  const sureTr = (dil, s) => (dil === "en" ? s : String(s).replace(/\bmin\b/g, "dk"));
  /* Sayı ve birim biçimi (Furkan, 2026-12-20: "hepsini, hata varsa düzelt"; taze denetçinin bulguları): Türkçede ondalık virgül,
     saniye "sn", atış hızı "atım/dk"; İngilizcede tekil/çoğul ve "m". Rehberin verisindeki bozuk değerler ("^" tekrar işareti,
     tabloda tarihe dönmüş isabet değerleri, "n/a") gerçek değeri bilinmediği için "—" gösterilir; veri dosyası olduğu gibi kalır. */
  const BILINMIYOR = "—";
  const ondalik = (dil, s) => (dil === "en" ? String(s) : String(s).replace(/(\d)\.(\d)/g, "$1,$2"));
  const bozuk = (v) => v == null || /^\s*(?:\^|n\/?a)\s*$/i.test(String(v)) || /^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2})?$/.test(String(v).trim());
  const deger = (dil, v) => (bozuk(v) ? BILINMIYOR : ondalik(dil, v));
  // "4.83s" → "4,83 sn"; birimi unutulmuş tek sayı (RPD "10.73") saniyedir
  const saniye = (dil, v) => {
    if (v == null || v === "") return "";
    if (bozuk(v)) return BILINMIYOR;
    let s = String(v).trim();
    if (/^\d+(?:\.\d+)?$/.test(s)) s += "s";
    return dil === "en" ? s : ondalik(dil, s).replace(/(\d)s\b/g, "$1 sn");
  };
  const doldurma = (dil, p, e, bosYazi) => {
    const a = saniye(dil, p), b = saniye(dil, e);
    if ((a === "" || a === BILINMIYOR) && (b === "" || b === BILINMIYOR)) return a || b ? BILINMIYOR : "";
    return a + (b ? ` / ${b} ${bosYazi}` : "");
  };
  // "345M---->500M" → "345 m → 500 m", "1.5m->7.5m" → "1.5 m → 7.5 m"
  const mesafeOk = (dil, s) => ondalik(dil, String(s).replace(/-+>?/g, " → ").replace(/(\d)\s*[mM]\b/g, "$1 m").replace(/\s+/g, " ").trim());
  const hizBirim = (dil, s) => ondalik(dil, String(s).replace(/(\d)\s*m\/s\b/g, "$1 m/s"));
  // balistik: "10 metre" → İngilizcede "10 m", Türkçede "1,5 metre"
  const metre = (dil, s) => (dil === "en" ? String(s).replace(/(\d)\s*metres?\b/gi, "$1 m") : ondalik(dil, s));
  const sarjor = (dil, v) => (dil === "en" ? String(v) : String(v).replace(/\bor\b/g, "veya"));
  const KALIBRE_TR = { "Multi-caliber": "Çoklu kalibre" };
  const kalibre = (dil, c) => (dil === "en" ? c : KALIBRE_TR[c] || c);
  // alay adları oyundaki gibi kalır; "(Team 2)" açıklamadır
  const alayAdi = (dil, s) => (dil === "en" ? s : String(s).replace(/\(Team (\d+)\)/g, "($1. takım)"));
  /* Kit değerleri: ekler.js'teki kitDeger ile aynı (manga rehberi ekler.js'te; bu kopya ekler.js yüklenemezse kullanılan eski
     görünüm için). İkisinin aynı sonucu verdiğini ek_denetle.py denetler. */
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
  const ROZET_ON_TR = { "FIXED": "Sabit", "PRIORITY": "Öncelikli", "OPTIONAL": "İsteğe bağlı", "FALLBACK": "Yedek", "OPTION": "Seçenek",
    "IF HAT": "HAT varsa", "IF NO HAT": "HAT yoksa", "IF NO HAT/SCOUT": "HAT/Scout yoksa" };
  const ROZET_TUR_TR = { "Squad Role": "Manga rolü", "Support": "Destek", "Fire Support": "Ateş desteği", "Command": "Komuta",
    "Specialist": "Uzman", "2nd LAT": "2. LAT", "Rifleman Menu": "Rifleman menüsü" };
  function rozetCevir(dil, r) {
    if (dil === "en") return r.replace(/^(\d+)\. (OPTION|PRIORITY)\b/, "$2 $1");
    const [on, tur] = r.split(" · ");
    const m = on.match(/^(\d+)\. (OPTION|PRIORITY)$/);
    const onTr = m ? `${m[1]}. ${m[2] === "OPTION" ? "seçenek" : "öncelik"}` : ROZET_ON_TR[on];
    if (!onTr || (tur && !ROZET_TUR_TR[tur])) return r; // bilinmeyen rozet olduğu gibi (denetimde yakalanır)
    return tur ? `${onTr} · ${ROZET_TUR_TR[tur]}` : onTr;
  }

  // rozetteki İngilizce kit adı (Rifleman) Türkçe sayfada büyük harfe "RİFLEMAN" diye çevrilmesin
  const rozetHtml = (dil, r) => {
    const h = kac(rozetCevir(dil, r));
    return dil === "en" ? h : h.replace(/\bRifleman\b/g, '<span lang="en">Rifleman</span>');
  };

  /* Bir silahın bütün değerleri [etiket, değer HTML'i] olarak; ekler.js (Cephanelik) ve buradaki yedek pencere ikisi de bunu
     kullanır. Hücre kuralı rehberdeki row(l, v) gibi: değer boş değilse (0 dahil) satır olur. */
  function silahSatirlari(dil, s, h) {
    const L = yz(dil), deg = [], kul = [];
    const ekle = (liste, l, v) => { if (v != null && v !== "") liste.push([l, v]); };
    const d = (v) => (v != null && v !== "" ? kac(deger(dil, v)) : null);
    if (s && s.k === "inf") {
      ekle(deg, L.atis_hizi, s.rpm ? (bozuk(s.rpm) ? BILINMIYOR : `${kac(ondalik(dil, s.rpm))} <small>${kac(L.rpm)}</small>`) : null);
      ekle(deg, L.temel_hasar, s.dmg ? `${kac(ondalik(dil, s.dmg))} <small>${kac(L.gogus)}</small>` : null);
      ekle(deg, L.en_dusuk, d(s.mindmg)); ekle(deg, L.kafa, d(s.head));
      ekle(deg, L.namlu_hizi, s.mv != null && s.mv !== "" ? kac(hizBirim(dil, s.mv)) : null); ekle(deg, "MOA", d(s.moa));
      ekle(deg, L.hasar_dusus, s.fall ? kac(mesafeOk(dil, s.fall)) : null);
      ekle(deg, L.sarjor, s.mag != null && s.mag !== "" ? kac(sarjor(dil, ondalik(dil, s.mag))) : null);
      ekle(deg, L.doldurma, kac(doldurma(dil, s.rl_p, s.rl_e, L.bos)));
    } else if (s && s.k === "av") {
      ekle(deg, L.zirh_delme, s.pen ? `${kac(ondalik(dil, s.pen))} <small>mm</small>` : null); ekle(deg, L.dogrudan, d(s.dmg));
      ekle(deg, L.sicrama, d(s.splash)); ekle(deg, L.yaricap, s.radius ? kac(mesafeOk(dil, s.radius)) : null);
      ekle(deg, L.dusus, d(s.fall)); ekle(deg, L.hiz, s.vel != null && s.vel !== "" ? kac(hizBirim(dil, s.vel)) : null);
    }
    if (h && (h.ads != null || h.rx != null)) {
      ekle(kul, L.nisan, h.ads != null ? `${kac(ondalik(dil, h.ads))} <small>${kac(L.sn)}</small>` : null);
      ekle(kul, L.dikey, h.ry != null ? kac(ondalik(dil, h.ry)) : null); ekle(kul, L.yatay, h.rx != null ? kac(ondalik(dil, h.rx)) : null);
    }
    return { deg, kul };
  }

  /* ---------- ortak parçalar ---------- */
  /* Seçici düğmeleri büyük harfle yazılır; Türkçe sayfada İngilizce adlar (alay, silah, araç adı) "İ" ile bozulmasın diye
     veri adları lang="en" taşır (veriEn). "Tümü" gibi arayüz sözcükleri (d === "all") sayfanın dilinde kalır. */
  function secici(etiket, secenekler, secili, ek = "", veriEn = false) {
    return `<div class="ak-secici${ek}" role="group" aria-label="${kac(etiket)}"><span class="ak-secici-etiket">${kac(etiket)}</span>${secenekler.map(([d, yazi, ic, en]) =>
      // dördüncü öğe (varsa) o düğmenin İngilizce olup olmadığını söyler: Türkçeye çevrilmiş etiket Türkçe büyük harf kuralıyla yazılır
      `<button type="button" data-d="${kac(d)}"${(en != null ? en : veriEn && d !== "all") ? ' lang="en"' : ""} aria-pressed="${d === secili}">${ic || ""}${kac(yazi)}</button>`).join("")}</div>`;
  }
  // Basılan seçici düğmesi hatırlanır: araç yeniden çizilince (ör. fraksiyon değişince) odak aynı düğmeye döner,
  // klavyeyle gezen kullanıcı yerini kaybetmez.
  let sonSecim = null;
  function seciciBagla(kok, sec, fn) {
    kok.querySelectorAll(`${sec} button[data-d]`).forEach((b) => b.addEventListener("click", () => {
      sonSecim = { sec, d: b.dataset.d, zaman: Date.now() };
      fn(b.dataset.d);
    }));
  }
  function odakGeri(kok) {
    const s = sonSecim;
    sonSecim = null;
    if (!s || Date.now() - s.zaman > 3000) return;
    const b = [...kok.querySelectorAll(`${s.sec} button[data-d]`)].find((x) => x.dataset.d === s.d);
    if (b && document.activeElement !== b) b.focus({ preventScroll: true });
  }
  function seciliYap(kok, sec, d) {
    kok.querySelectorAll(`${sec} button[data-d]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === d)));
  }
  function altSekme(adlar, secili) {
    return `<div class="ak-alt-sekme" role="tablist">${adlar.map(([d, yazi]) =>
      `<button type="button" role="tab" data-sekme="${d}" aria-selected="${d === secili}">${kac(yazi)}</button>`).join("")}</div>`;
  }

  /* ---------- manga rehberi ---------- */
  const manga = {
    ciz(kok, o) {
      const L = yz(o.dil);
      const F = (window.WW_AKADEMI && window.WW_AKADEMI.manga) || [];
      const f = F.find((x) => x.id === o.parca) || F[0];
      if (!f) return null;
      const etiket = f.etiket.replace(/(\d+) Players$/, o.dil === "en" ? "$1 players" : "$1 oyuncu");
      const yuva = (y) => `
        <div class="ak-yuva ak-yuva-${kac(y.sinif)}">
          <div class="ak-yuva-no">${kac(y.no)}</div>
          <div class="ak-yuva-kimlik"><div class="ak-yuva-rozet">${rozetHtml(o.dil, y.rozet)}</div><div class="ak-yuva-kit">${kac(y.kit)}</div></div>
          <dl class="ak-yuva-alanlar">${y.alanlar.map(([a, v]) =>
            `<dt>${kac(o.dil === "en" ? a : ALAN_TR[a] || a)}</dt><dd>${kitDeger(o.dil, v)}</dd>`).join("")}</dl>
        </div>`;
      // aynı yerin seçenekleri (rehberde .pb: 7A/7B gibi) bir arada, tek çerçevede
      const grup = (g) => {
        let html = "", i = 0;
        while (i < g.yuvalar.length) {
          const b = g.yuvalar[i].blok;
          if (b == null) { html += yuva(g.yuvalar[i]); i++; continue; }
          let j = i; while (j < g.yuvalar.length && g.yuvalar[j].blok === b) j++;
          html += `<div class="ak-yuva-blok">${g.yuvalar.slice(i, j).map(yuva).join("")}</div>`;
          i = j;
        }
        return `<div class="ak-yuvalar">${html}</div>`;
      };
      // etiket "USA · United States Army · 9 oyuncu": fraksiyon adı İngilizce (büyük harfte "İ" olmasın)
      const parcalar = etiket.split(" · ");
      const etiketHtml = o.dil === "en" || parcalar.length < 2 ? kac(etiket)
        : `<span lang="en">${kac(parcalar.slice(0, -1).join(" · "))}</span> · ${kac(parcalar[parcalar.length - 1])}`;
      kok.innerHTML = secici(L.fraksiyon, F.map((x) => [x.id, x.dugme, `<span class="ak-bayrak" aria-hidden="true">${x.bayrak}</span>`]), f.id, " ak-bayraklar", true)
        + `<div class="ak-fraksiyon-ust"><div class="ak-fraksiyon-etiket">${etiketHtml}</div><div class="ak-fraksiyon-ad">${kac(f.ad)}</div></div>`
        + f.gruplar.map(grup).join("");
      seciciBagla(kok, ".ak-bayraklar", (d) => o.git(d));
      odakGeri(kok);
      return f.id;
    },
  };

  /* ---------- alaylar ---------- */
  const alayDurum = { alay: {} };
  const alaylar = {
    ciz(kok, o) {
      const L = yz(o.dil);
      const R = V().REGS_DATA, X = V().REG_X, KOL = V().REG_COLS;
      const fids = Object.keys(R);
      const fid = fids.includes(o.parca) ? o.parca : fids[0];
      const d = R[fid];
      let ic = secici(L.fraksiyon, fids.map((x) => [x, x.toUpperCase()]), fid, " ak-alay-fraksiyon", true);
      ic += `<div class="ak-fraksiyon-ust"><div class="ak-fraksiyon-ad">${kac(d.name)}</div></div>`;
      if (!d.regs || !d.regs.length) {
        kok.innerHTML = ic + `<p class="ak-dipnot">${kac(L.alay_yok(fid.toUpperCase()))}</p>`;
        seciciBagla(kok, ".ak-alay-fraksiyon", (x) => o.git(x));
        odakGeri(kok);
        return fid;
      }
      const rid = d.regs.some((r) => r.id === alayDurum.alay[fid]) ? alayDurum.alay[fid] : d.regs[0].id;
      const r = d.regs.find((x) => x.id === rid);
      const satir = (v) => {
        const meta = [v.tk !== "" ? `<span class="ak-pul">${kac(L.ticket(v.tk))}</span>` : "", v.rs !== "" ? `<span class="ak-pul">${kac(sureTr(o.dil, v.rs))}</span>` : "",
          v.dl !== "" ? `<span class="ak-pul ak-pul-uyari">${kac(L.gecikme(sureTr(o.dil, v.dl)))}</span>` : ""].join("");
        return `<div class="ak-alay-satir"><div><span class="ak-alay-adet">${kac(v.c)}×</span>${kac(v.n)}</div><div class="ak-alay-meta">${meta}</div></div>`;
      };
      ic += secici(L.alay, d.regs.map((x) => [x.id, alayAdi(o.dil, x.name)]), rid, " ak-alay-sec", true);
      if (r.desc) ic += `<p class="ak-p">${kac(r.desc)}</p>`;
      ic += `<div class="ak-alay-kolonlar">${KOL.map((k, i) => {
        const vs = r.vehicles.filter((v) => k.cats.includes(v.cat));
        return `<div class="ak-alay-kolon"><div class="ak-alay-kolon-baslik">${kac(L.kolonlar[i] || k.t)}</div>${vs.length ? vs.map(satir).join("") : '<div class="ak-alay-bos">—</div>'}</div>`;
      }).join("")}</div>`;
      const x = X[fid];
      if (!x) ic += `<div class="ak-alay-komutan"><div class="ak-alay-kolon-baslik">${kac(L.komutan_bos)}</div><div class="ak-alay-bos">—</div></div>`;
      else {
        const pk = x.perks[r.id];
        ic += `<div class="ak-alay-komutan"><div class="ak-alay-kolon-baslik">${kac(L.komutan)}</div><div class="ak-alay-yetenekler">${x.cmd.map((a) =>
          `<div class="ak-alay-yetenek"><span>${kac(o.dil === "en" ? a[0] : KOMUTAN_TR[a[0]] || a[0])}</span>${a[1] ? `<span class="ak-pul">${kac(sureTr(o.dil, a[1]))}</span>` : ""}</div>`).join("")}</div>`
          + (pk && pk.length ? `<div class="ak-alay-kolon-baslik ak-ust-bosluk">${kac(L.perk)}</div><ul class="ak-liste">${pk.map((p) => `<li>${kac(o.dil === "en" ? p : AVANTAJ_TR[p] || p)}</li>`).join("")}</ul>` : "")
          + `</div>`;
      }
      kok.innerHTML = ic;
      seciciBagla(kok, ".ak-alay-fraksiyon", (y) => o.git(y));
      seciciBagla(kok, ".ak-alay-sec", (y) => { alayDurum.alay[fid] = y; alaylar.ciz(kok, o); });
      odakGeri(kok);
      return fid;
    },
  };

  /* ---------- silahlar ---------- */
  const silahDurum = { kat: "all", fak: "all" };
  let silahTus = null; // açık pencerenin klavye dinleyicisi (sayfa yeniden çizilirse kaldırılır)
  const silahlar = {
    ciz(kok, o) {
      const L = yz(o.dil), D = V();
      const katAd = (c) => (o.dil === "en" ? c : KATEGORI_TR[c] || c);
      const katlar = D.CATEGORIES.map((c) => [c, c === "all" ? L.tumu : katAd(c), "", c !== "all" && katAd(c) === c]);
      const faklar = D.FACTIONS.map((f) => [f, f === "all" ? L.tumu : f]);
      kok.innerHTML = secici(L.kategori, katlar, silahDurum.kat, " ak-silah-kat", true) + secici(L.fraksiyon, faklar, silahDurum.fak, " ak-silah-fak", true)
        + `<div class="ak-silah-tur" hidden></div><div class="ak-sayac"></div><div class="ak-silah-izgara"></div><div class="ak-pencere" hidden></div>`;
      const liste = () => {
        const tur = kok.querySelector(".ak-silah-tur");
        const acik = TUR_ACIKLAMA[o.dil === "en" ? "en" : "tr"][silahDurum.kat];
        tur.hidden = !(silahDurum.kat !== "all" && acik);
        tur.innerHTML = tur.hidden ? "" : `<div class="ak-not-etiket">${kac(L.silah_turu)}</div><div class="ak-silah-tur-ad">${kac(katAd(silahDurum.kat))}</div><p>${kac(acik)}</p>`;
        const S = D.WEAPONS.map((w, i) => ({ w, i })).filter(({ w }) => (silahDurum.kat === "all" || w.t === silahDurum.kat) && (silahDurum.fak === "all" || w.f.includes(silahDurum.fak)));
        kok.querySelector(".ak-sayac").textContent = L.silah_say(S.length);
        kok.querySelector(".ak-silah-izgara").innerHTML = S.length ? S.map(({ w, i }) =>
          `<button type="button" class="ak-silah" data-i="${i}"><span class="ak-silah-tur-et"${katAd(w.t) === w.t ? ' lang="en"' : ""}>${kac(katAd(w.t))}</span><span class="ak-silah-ad">${kac(w.n)}</span>`
          + `<span class="ak-silah-kalibre">${kac(kalibre(o.dil, w.c))}</span><span class="ak-silah-fak">${w.f.map((f) => `<span class="ak-pul">${kac(f)}</span>`).join("")}</span></button>`).join("")
          : `<p class="ak-dipnot">${kac(L.silah_yok)}</p>`;
        kok.querySelectorAll(".ak-silah").forEach((b) => b.addEventListener("click", () => ayrinti(+b.dataset.i, b)));
      };
      // ayrıntı penceresi: dinleyiciler bir kez bağlanır; kapanınca odak pencereyi açan karta döner
      const pencere = kok.querySelector(".ak-pencere");
      let acan = null;
      if (silahTus) { document.removeEventListener("keydown", silahTus); silahTus = null; }
      const tus = (e) => {
        if (!pencere.isConnected) { document.removeEventListener("keydown", tus); return; }
        if (e.key === "Escape") kapat();
        else if (e.key === "Tab" && !pencere.hidden) { e.preventDefault(); pencere.querySelector(".ak-pencere-kapat").focus(); }
      };
      const kapat = () => {
        document.removeEventListener("keydown", tus);
        if (silahTus === tus) silahTus = null;
        if (pencere.hidden) return;
        pencere.hidden = true; pencere.innerHTML = "";
        if (acan && acan.isConnected) acan.focus();
      };
      pencere.addEventListener("click", (e) => { if (e.target === pencere) kapat(); });
      const ayrinti = (i, dugme) => {
        const w = D.WEAPONS[i], s = D.WEAPON_STATS[w.n], h = D.HANDLING[w.n];
        const satir = ([l, v]) => `<div class="ak-deger"><span>${kac(l)}</span><b>${v}</b></div>`;
        const ss = silahSatirlari(o.dil, s, h);
        let govde = "";
        if (s && s.k === "inf") govde = ss.deg.map(satir).join("");
        else if (s && s.k === "av") govde = ss.deg.map(satir).join("") + `<p class="ak-dipnot">${kac(L.not_av)}</p>`;
        else govde = `<p class="ak-dipnot">${kac(L.not_yok)}</p>`;
        let kul = "";
        if (ss.kul.length) kul = `<div class="ak-not-etiket ak-ust-bosluk">${kac(L.kullanim)}</div>` + ss.kul.map(satir).join("") + `<p class="ak-dipnot">${kac(L.not_kullanim)}</p>`;
        const p = pencere;
        acan = dugme || null;
        p.innerHTML = `<div class="ak-pencere-ic panel" role="dialog" aria-modal="true" aria-label="${kac(w.n)}">
          <button type="button" class="ak-pencere-kapat" aria-label="${kac(L.kapat)}">×</button>
          <div class="ak-silah-tur-et"${katAd(w.t) === w.t ? ' lang="en"' : ""}>${kac(katAd(w.t))} · ${kac(kalibre(o.dil, w.c))}</div><div class="ak-pencere-ad">${kac(w.n)}</div>
          <div class="ak-silah-fak">${w.f.map((f) => `<span class="ak-pul">${kac(f)}</span>`).join("")}</div>
          <div class="ak-degerler">${govde}${kul}</div></div>`;
        p.hidden = false;
        p.querySelector(".ak-pencere-kapat").addEventListener("click", kapat);
        document.addEventListener("keydown", tus);
        silahTus = tus;
        p.querySelector(".ak-pencere-kapat").focus();
      };
      seciciBagla(kok, ".ak-silah-kat", (d) => { silahDurum.kat = d; seciliYap(kok, ".ak-silah-kat", d); liste(); });
      seciciBagla(kok, ".ak-silah-fak", (d) => { silahDurum.fak = d; seciliYap(kok, ".ak-silah-fak", d); liste(); });
      liste();
      return null;
    },
  };

  /* ---------- balistik (siper delme) ---------- */
  const balistikDurum = { w: 1 };
  const balistik = {
    ciz(kok, o) {
      const L = yz(o.dil), P = V().PEN_DATA;
      kok.innerHTML = `<p class="ak-p">${kac(L.balistik_giris)}</p>`
        + secici(L.silah, P.weapons.map((w, i) => [String(i), trEt(o.dil, w.n), "", trEt(o.dil, w.n) === w.n]), String(balistikDurum.w), " ak-balistik-sec", true)
        + `<p class="ak-bilgi"></p><div class="ak-malzemeler"></div>`;
      const yenile = () => {
        const w = P.weapons[balistikDurum.w];
        const mesafeVar = w.dist && !/^n\/?a$/i.test(String(w.dist).trim());
        kok.querySelector(".ak-bilgi").innerHTML = L.deler_bilgi(kac(trEt(o.dil, w.n)), kac(w.pen)) + (mesafeVar ? kac(L.deler_mesafe(metre(o.dil, w.dist))) : "");
        kok.querySelector(".ak-malzemeler").innerHTML = P.mats.map((m) => {
          const gecer = w.pen >= m.mm;
          return `<div class="ak-malzeme ${gecer ? "gecer" : "durur"}"><div class="ak-malzeme-ust"><span>${kac(o.dil === "en" ? m.n : MALZEME_TR[m.n] || m.n)}</span>`
            + `<span class="ak-pul">${gecer ? L.deler : L.durur}</span></div><div class="ak-malzeme-alt">${kac(L.mat_bilgi(m.mm, m.abs))}</div></div>`;
        }).join("");
      };
      seciciBagla(kok, ".ak-balistik-sec", (d) => { balistikDurum.w = +d; seciliYap(kok, ".ak-balistik-sec", d); yenile(); });
      yenile();
      return null;
    },
  };

  /* ---------- zırh ---------- */
  // rehberdeki işlevlerin aynısı
  function hitsFor(hp, raw) {
    if (raw == null || raw === "") return null;
    const s = String(raw).trim();
    if (/n\/?a/i.test(s)) return { imm: true };
    const nums = (s.match(/[\d.]+/g) || []).map(parseFloat).filter((x) => x > 0);
    if (!nums.length) return null;
    const dmax = Math.max(...nums), dmin = Math.min(...nums);
    return { hi: Math.ceil(hp / dmax), lo: Math.ceil(hp / dmin), dmg: s };
  }
  function hitClass(h) { if (!h || h.imm) return "imm"; const n = h.hi; if (n <= 2) return "h2"; if (n === 3) return "h3"; if (n === 4) return "h4"; if (n <= 10) return "h510"; return "h10"; }
  const wlab = (w) => V().WLABEL[w] || w.replace(/\s+/g, " ");
  const zirhDurum = { sekme: "vurus", arac: 11, detay: null };
  /* "Zırh detayı" notları rehberde yalnız Türkçe (Furkan'ın metni); iki dilde de Türkçe gösterilir. */
  const ZIRH_NOT_TR = `<p><b>Çarpan ne anlatır:</b> Bir hasar tipinin çarpanı, aracın o tipe ne kadar açık olduğunu gösterir. Yüksek çarpan = o tip azaltılmadan işler. Ama bu tek başına "öldürür" demek değildir; aracın canı (Bileşen canı) ve bölge zırhı (Etkin değer) de hesaba katılır.</p>
<ul>
<li><b>Kinetik:</b> tank delici mermisi (sabot/AP)</li>
<li><b>HEAT:</b> roket ve kümülatif başlıklar (RPG, LAW, AT4, SPG-9...)</li>
<li><b>Ağır Tanksavar:</b> ağır güdümlü tanksavarlar (TOW, Kornet vb.)</li>
<li><b>Şarapnel:</b> patlayıcıların parça/şarapnel etkisi (el bombası, HE parçaları)</li>
<li><b>Patlayıcı:</b> havan, C4, mayın, HE patlaması <i>(havan bu tiptedir, Şarapnel değil)</i></li>
<li><b>Termobarik:</b> özel ağır hasar tipi</li>
<li><b>Mühimmat:</b> mühimmat sandığı isabeti</li>
<li><b>Hafif silah:</b> piyade tüfeği ve makineli</li>
</ul>
<p><b>Örnek:</b> Bir tankta Patlayıcı x1,0 görünür; yani havan hasarı azaltılmaz. Yine de tankın yüksek canı ve kalın zırhı yüzünden havan bir tanksavar silahı değil, piyade ve alan baskısı silahıdır.</p>`;
  const ZIRH_NOT_EN = `<p><b>What a multiplier tells you:</b> A damage type's multiplier shows how exposed the vehicle is to that type. A high multiplier = that type is applied without reduction. That alone does not mean "it kills"; the vehicle's health (Component HP) and the zone's armor (Effective value) also count.</p>
<ul>
<li><b>Kinetic:</b> tank armor-piercing rounds (sabot/AP)</li>
<li><b>HEAT:</b> rockets and shaped-charge warheads (RPG, LAW, AT4, SPG-9...)</li>
<li><b>Heavy anti-tank:</b> heavy guided anti-tank missiles (TOW, Kornet etc.)</li>
<li><b>Fragmentation:</b> the fragment/shrapnel effect of explosives (grenades, HE fragments)</li>
<li><b>Explosive:</b> mortar, C4, mines, HE blast <i>(mortars are this type, not Fragmentation)</i></li>
<li><b>Thermobaric:</b> a special heavy damage type</li>
<li><b>Ammo box:</b> hits on an ammo crate</li>
<li><b>Small arms:</b> infantry rifles and machine guns</li>
</ul>
<p><b>Example:</b> A tank shows Explosive x1.0, so mortar damage is not reduced. Still, because of the tank's high health and thick armor, the mortar is an infantry and area-suppression weapon, not an anti-tank weapon.</p>`;
  const ZIRH_ALT_NOT_EN = "Effective value = the vehicle's armor strength in that zone. Damage effectiveness = the multiplier that damage type applies to the hull; a higher value means that ammunition is more effective. Component hits such as the ammo rack kill much faster. Values can change between game versions.";
  const ZIRH_ALT_NOT_TR = "Etkin değer = aracın o bölgedeki zırh dayanımı. Hasar etkinliği = o hasar tipinin gövdeye uyguladığı çarpandır; yüksek değer o mühimmatın daha etkili olduğunu gösterir. Mühimmat rafı gibi bileşen isabetleri çok daha hızlı öldürür. Değerler oyun sürümüne göre değişebilir.";
  function vdBar(L, m, dil) {
    if (m == null) return `<span class="ak-cubuk-yazi ak-soluk">${kac(L.etkisiz)}</span>`;
    const [sinif, yazi] = m >= 0.9 ? ["ak-cubuk-tam", L.bar[0]] : m >= 0.5 ? ["ak-cubuk-orta", L.bar[1]] : m >= 0.25 ? ["ak-cubuk-dusuk", L.bar[2]] : ["ak-cubuk-direncli", L.bar[3]];
    const pct = Math.round(Math.min(m, 1) * 100);
    return `<div class="ak-cubuk ${sinif}"><div class="ak-cubuk-yol"><div class="ak-cubuk-dolgu" style="width:${pct}%"></div></div><span class="ak-cubuk-yazi">x${kac(ondalik(dil, m))} · ${kac(yazi)}</span></div>`;
  }
  const zirh = {
    ciz(kok, o) {
      const L = yz(o.dil), D = V();
      kok.innerHTML = altSekme([["vurus", L.vurus], ["detay", L.zirh_detay]], zirhDurum.sekme) + `<div class="ak-zirh-govde"></div>`;
      const govde = kok.querySelector(".ak-zirh-govde");
      const vurus = () => {
        const v = D.VEHDMG.vehicles[zirhDurum.arac];
        const items = D.VEHDMG.weapons.map((w) => ({ w, h: hitsFor(v.hp, v.d[w]) })).filter((x) => x.h);
        items.sort((a, b) => (a.h.imm ? 9999 : a.h.hi) - (b.h.imm ? 9999 : b.h.hi));
        govde.innerHTML = `<div class="ak-lejant">${[["h2", "1-2"], ["h3", "3"], ["h4", "4"], ["h510", "5-10"], ["h10", "10+"], ["imm", L.bagisik]].map(([c, l]) =>
          `<span class="ak-lejant-${c}"><i></i>${kac(c === "imm" ? l : `${l} ${L.isabet}`)}</span>`).join("")}</div>`
          + secici(L.hedef, D.VEHDMG.vehicles.map((x, i) => [String(i), trEt(o.dil, x.n), "", trEt(o.dil, x.n) === x.n]), String(zirhDurum.arac), " ak-zirh-arac", true)
          + `<p class="ak-bilgi"><b>${kac(trEt(o.dil, v.n))}</b> · <span class="ak-vurgu">${kac(ondalik(o.dil, v.hp))} HP</span></p>`
          + `<div class="ak-vurus-izgara">${items.map(({ w, h }) => {
            const txt = h.imm ? L.bagisik_b : h.hi === h.lo ? String(h.hi) : `${h.hi}-${h.lo}`;
            return `<div class="ak-vurus ak-vurus-${hitClass(h)}"><div class="ak-vurus-silah">${kac(trEt(o.dil, wlab(w)))}</div>`
              + `<div class="ak-vurus-sayi">${kac(txt)}${h.imm ? "" : ` <small>${kac(h.hi === 1 && h.lo === 1 ? L.isabet1 : L.isabet)}</small>`}</div>`
              + `<div class="ak-vurus-alt">${kac(h.imm ? L.etkisiz : L.isabet_hasar(ondalik(o.dil, h.dmg)))}</div></div>`;
          }).join("")}</div><p class="ak-dipnot">${kac(L.vurus_not)}</p>`;
        seciciBagla(govde, ".ak-zirh-arac", (d) => { zirhDurum.arac = +d; vurus(); });
        odakGeri(govde);
      };
      const detay = () => {
        const A = D.VEHARMOR;
        if (zirhDurum.detay == null) { const k = A.findIndex((x) => x.n === "M1A2 TANK"); zirhDurum.detay = k < 0 ? 0 : k; }
        const tipAdi = (d) => (o.dil === "en" ? HASAR_TIPI_EN[d[0]] || d[1] : d[1]);
        // rehberdeki gibi yalnız çarpanı olan hasar tipleri satır olur; tablolar telefonda kendi içinde kayar
        const tablo = (carpan) => `<div class="ak-tablo-kap"><table class="ak-tablo ak-zirh-tablo">${D.VD_DMG.filter((d) => carpan[d[0]] != null)
          .map((d) => `<tr><td>${kac(tipAdi(d))}</td><td>${vdBar(L, carpan[d[0]], o.dil)}</td></tr>`).join("")}</table></div>`;
        const bos = (x) => (x == null || x === "" ? "—" : x);
        // açılır liste bir kez çizilir; araç değişince yalnız kart yenilenir (klavyede odak listede kalır)
        govde.innerHTML = `<label class="ak-secim"><span class="ak-secici-etiket">${kac(L.arac_sec)}</span><select class="ak-zirh-secim">${A.map((x, i) =>
          `<option value="${i}"${i === zirhDurum.detay ? " selected" : ""}>${kac(trEt(o.dil, x.n))}</option>`).join("")}</select></label><div class="ak-zirh-detay"></div>`
          + `<details class="ak-detay" lang="${o.dil === "en" ? "en" : "tr"}" open><summary>${kac(L.hasar_not_baslik)}</summary><div class="ak-detay-ic">${o.dil === "en" ? ZIRH_NOT_EN : ZIRH_NOT_TR}</div></details>`
          + `<p class="ak-dipnot" lang="${o.dil === "en" ? "en" : "tr"}">${kac(o.dil === "en" ? ZIRH_ALT_NOT_EN : ZIRH_ALT_NOT_TR)}</p>`;
        const kart = () => {
          const v = A[zirhDurum.detay];
          const h = v.hull || {};
          let ic = `<div class="ak-zirh-kart"><div class="ak-fraksiyon-ad">${kac(trEt(o.dil, v.n))}</div><div class="ak-not-etiket">${kac(L.etkinlik)}</div>${tablo(h)}`;
          (v.subs || []).forEach((s) => { ic += `<div class="ak-not-etiket ak-ust-bosluk">${kac(L.alt_bilesen + trEt(o.dil, s.name))}</div>${tablo(s.mult || {})}`; });
          ic += `<div class="ak-not-etiket ak-ust-bosluk">${kac(L.bilesen_can)}</div><div class="ak-pullar">${(v.comps || []).map((c) =>
            `<span class="ak-pul"><b>${kac(ondalik(o.dil, c.hp))}</b> ${kac(trEt(o.dil, c.lbl))}</span>`).join("")}</div>`;
          ic += `<div class="ak-not-etiket ak-ust-bosluk">${kac(L.zirh_bolge)}</div><div class="ak-tablo-kap"><table class="ak-tablo"><tr><th>${kac(L.bolge)}</th><th>${kac(L.kalinlik)}</th><th>${kac(L.etkin)}</th></tr>`
            + (v.armor || []).map((a) => `<tr><td>${kac(bolgeTr(o.dil, a.area))}</td><td>${kac(ondalik(o.dil, a.th || ""))}</td><td>${kac(ondalik(o.dil, bos(a.abs)))}</td></tr>`).join("") + `</table></div></div>`;
          govde.querySelector(".ak-zirh-detay").innerHTML = ic;
        };
        govde.querySelector(".ak-zirh-secim").addEventListener("change", (e) => { zirhDurum.detay = +e.target.value; kart(); });
        kart();
      };
      const sekme = () => { kok.querySelectorAll(".ak-alt-sekme button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.sekme === zirhDurum.sekme))); (zirhDurum.sekme === "detay" ? detay : vurus)(); };
      kok.querySelectorAll(".ak-alt-sekme button").forEach((b) => b.addEventListener("click", () => { zirhDurum.sekme = b.dataset.sekme; sekme(); }));
      sekme();
      return null;
    },
  };

  /* ---------- hesap (patlama düşüşü, AP delme) ---------- */
  const C = { base: 100, inner: 20, outer: 400, fall: 7, hp: 100, dist: 20, hazir: -1 }; // rehberdeki CALC başlangıç değerleri
  function cDmg(d) { if (d <= C.inner) return C.base; if (d >= C.outer) return 0; return C.base * Math.pow((C.outer - d) / (C.outer - C.inner), C.fall); }
  function cSolveDist(target) { if (target >= C.base) return C.inner; if (target <= 0) return C.outer; const ratio = Math.pow(target / C.base, 1 / C.fall); return C.outer - ratio * (C.outer - C.inner); }
  function penAt(name, dist) {
    const p = V().PENCHART[name]; if (!p) return null;
    for (let i = 0; i < p.length; i++) { if (p[i][0] >= dist) { if (i === 0) return p[0][1]; const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (dist - a[0]) / (b[0] - a[0]); } }
    return p[p.length - 1][1];
  }
  // mermi eğrilerinin renkleri (PEN_AMMO sırasıyla); CTAS 40 için --veri 50cal'in --altin'ine çok yakındı (ΔE 5,4),
  // yerine site renklerinden açık mavi karışım
  const MERMI_RENK = ["var(--altin)", "var(--altin-acik)", "var(--kirmizi)", "var(--yesil)", "var(--mavi)", "var(--krem)",
    "color-mix(in srgb, var(--mavi) 45%, var(--krem))", "var(--soluk)", "var(--altin-koyu)"];
  const hesapDurum = { sekme: "patlama", sec: null, mesafe: 500 };
  const metin = (x, y, s, ek = "") => `<text x="${x}" y="${y}" class="ak-grafik-yazi" ${ek}>${s}</text>`;
  // gösterilen değer Türkçede ondalık virgülle (0,5); kaydırıcının kendi değeri noktalı kalır
  function kaydirici(sinif, etiket, min, max, adim, deger, birim = "", dil = "en") {
    return `<label class="ak-kaydirici ${sinif}"><span class="ak-secici-etiket">${kac(etiket)} <b class="ak-kaydirici-deger">${kac(ondalik(dil, deger))}</b>${birim}</span>`
      + `<input type="range" min="${min}" max="${max}" step="${adim}" value="${deger}"></label>`;
  }
  const hesap = {
    ciz(kok, o) {
      const L = yz(o.dil), D = V();
      if (!hesapDurum.sec) hesapDurum.sec = new Set(["50cal", "14.5", "30mm AP", "30mm AP++"]);
      kok.innerHTML = altSekme([["patlama", L.patlama], ["ap", L.ap_delme]], hesapDurum.sekme) + `<div class="ak-hesap-govde"></div>`;
      const govde = kok.querySelector(".ak-hesap-govde");
      const patlama = () => {
        govde.innerHTML = secici(L.hazir, D.WPN_PRESETS.map((p, i) => [String(i), trEt(o.dil, p.n), "", trEt(o.dil, p.n) === p.n]), String(C.hazir), " ak-hazir", true)
          // rehberdeki aralıklar (dış yarıçap en az 20, adım 5; iç yarıçap adımı 1) hazır ayarların çoğunu gösteremiyordu
          // (ör. el bombası dış yarıçapı 16, RKG-3 iç yarıçapı 1,5): dış yarıçap 1'den, ikisi de 0,5 adımla
          + `<div class="ak-kaydiricilar">${kaydirici("k-base", L.c_temel, 10, 1500, 5, C.base, "", o.dil)}${kaydirici("k-inner", L.c_ic, 0, 60, 0.5, C.inner, " m", o.dil)}`
          + `${kaydirici("k-outer", L.c_dis, 1, 600, 0.5, C.outer, " m", o.dil)}${kaydirici("k-fall", L.c_dusus, 0.5, 12, 0.5, C.fall, "", o.dil)}${kaydirici("k-hp", L.c_can, 50, 250, 5, C.hp, "", o.dil)}</div>`
          + `<div class="ak-grafik"></div>${kaydirici("k-dist", L.mesafe, 0, 100, 1, C.dist, " m", o.dil)}<div class="ak-cikti"></div><div class="ak-kutular"></div>`;
        const ciz2 = () => {
          // can temel hasardan büyükse tek atışla öldürme yoktur (rehber bu durumda iç yarıçapı gösteriyordu)
          const tekAtis = C.base >= C.hp;
          const lethal = tekAtis ? Math.max(C.inner, Math.min(cSolveDist(C.hp), C.outer)) : null;
          const eff = Math.max(C.inner + 1, Math.min(cSolveDist(1), C.outer));
          const xMax = Math.ceil(Math.min(C.outer, Math.max(eff, C.inner * 2, 30)));
          const ds = govde.querySelector(".k-dist input");
          ds.max = Math.round(xMax);
          if (C.dist > xMax) C.dist = Math.round(xMax);
          ds.value = C.dist; // ilk çizimde kaydırıcı sınırı 100'dü; değer sınır değişince yeniden yazılır
          govde.querySelector(".k-dist .ak-kaydirici-deger").textContent = ondalik(o.dil, C.dist);
          const yMax = Math.max(C.base, C.hp);
          const W = 620, H = 300, pl = 44, pr = 58, pt = 16, pb = 34, pw = W - pl - pr, ph = H - pt - pb;
          const X = (d) => pl + (d / xMax) * pw, Yy = (v) => pt + (1 - v / yMax) * ph;
          const lethalX = tekAtis ? X(Math.min(lethal, xMax)) : pl;
          let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(L.patlama)}">`;
          if (tekAtis) svg += `<rect x="${pl}" y="${pt}" width="${lethalX - pl}" height="${ph}" class="ak-grafik-olum"/>`;
          svg += `<rect x="${lethalX}" y="${pt}" width="${pl + pw - lethalX}" height="${ph}" class="ak-grafik-yara"/>`;
          [0, C.hp, yMax].filter((v, i, a) => a.indexOf(v) === i).forEach((v) => {
            svg += `<line x1="${pl}" y1="${Yy(v)}" x2="${pl + pw}" y2="${Yy(v)}" class="ak-grafik-izgara"/>` + metin(pl - 7, Yy(v) + 3.5, Math.round(v), 'text-anchor="end"');
          });
          if (C.hp <= yMax) svg += `<line x1="${pl}" y1="${Yy(C.hp)}" x2="${pl + pw}" y2="${Yy(C.hp)}" class="ak-grafik-esik"/>` + metin(pl + pw + 5, Yy(C.hp) + 3.5, L.olum, 'class="ak-grafik-yazi ak-grafik-olum-yazi"');
          [...new Set([0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * xMax)))].forEach((d) => { svg += metin(X(d), pt + ph + 16, d, 'text-anchor="middle"'); });
          svg += metin(pl + pw / 2, H - 4, L.mesafe_eksen, 'text-anchor="middle"');
          svg += `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pt + ph}" class="ak-grafik-eksen"/><line x1="${pl}" y1="${pt + ph}" x2="${pl + pw}" y2="${pt + ph}" class="ak-grafik-eksen"/>`;
          const pts = []; for (let i = 0; i <= 140; i++) { const d = (i / 140) * xMax; pts.push(`${X(d).toFixed(1)},${Yy(cDmg(d)).toFixed(1)}`); }
          svg += `<polyline points="${pts.join(" ")}" class="ak-grafik-egri"/>`;
          const mx = X(C.dist), my = Yy(cDmg(C.dist));
          svg += `<line x1="${mx}" y1="${pt}" x2="${mx}" y2="${pt + ph}" class="ak-grafik-imlec"/><circle cx="${mx}" cy="${my}" r="4.5" class="ak-grafik-nokta"/></svg>`;
          govde.querySelector(".ak-grafik").innerHTML = svg;
          const dmg = cDmg(C.dist);
          const k = dmg >= C.hp ? 0 : dmg > 1 ? 1 : 2;
          const hits = dmg > 0 ? Math.ceil(C.hp / dmg) : "∞";
          govde.querySelector(".ak-cikti").innerHTML = L.c_cikti(C.dist, sayi(o.dil, dmg, 1)) + `<span class="ak-karar ak-karar-${k}">${L.c_karar[k]}</span><span>${L.c_isabet(C.hp, hits)}</span>`;
          govde.querySelector(".ak-kutular").innerHTML = [[L.c_tam, ondalik(o.dil, C.inner)], [L.c_tek, tekAtis ? sayi(o.dil, lethal, 1) : null], [L.c_etkili, sayi(o.dil, eff, 0)]].map(([e, v]) =>
            `<div class="kutu"><span class="etk">${kac(e)}</span><span class="deger">${v == null ? "—" : `${v} <small>m</small>`}</span></div>`).join("");
        };
        const bagla = (sinif, alan) => govde.querySelector(`.${sinif} input`).addEventListener("input", (e) => {
          C[alan] = parseFloat(e.target.value);
          if (alan !== "dist" && C.inner >= C.outer) { C.inner = C.outer - 1; govde.querySelector(".k-inner input").value = C.inner; govde.querySelector(".k-inner .ak-kaydirici-deger").textContent = ondalik(o.dil, C.inner); }
          govde.querySelector(`.${sinif} .ak-kaydirici-deger`).textContent = ondalik(o.dil, C[alan]);
          if (alan !== "dist") { C.hazir = -1; seciliYap(govde, ".ak-hazir", "-1"); }
          ciz2();
        });
        [["k-base", "base"], ["k-inner", "inner"], ["k-outer", "outer"], ["k-fall", "fall"], ["k-hp", "hp"], ["k-dist", "dist"]].forEach(([s, a]) => bagla(s, a));
        seciciBagla(govde, ".ak-hazir", (d) => {
          const p = D.WPN_PRESETS[+d];
          Object.assign(C, { base: p.base, inner: p.inner, outer: p.outer, fall: p.fall, hazir: +d });
          [["k-base", "base"], ["k-inner", "inner"], ["k-outer", "outer"], ["k-fall", "fall"]].forEach(([s, a]) => {
            govde.querySelector(`.${s} input`).value = C[a]; govde.querySelector(`.${s} .ak-kaydirici-deger`).textContent = ondalik(o.dil, C[a]);
          });
          seciliYap(govde, ".ak-hazir", d);
          ciz2();
        });
        ciz2();
        odakGeri(govde);
      };
      const ap = () => {
        const A = D.PEN_AMMO.map((a, i) => ({ n: a.n, renk: MERMI_RENK[i % MERMI_RENK.length] }));
        govde.innerHTML = `<p class="ak-p">${kac(L.ap_giris)}</p><div class="ak-secici ak-mermiler" role="group" aria-label="${kac(L.mermi)}"><span class="ak-secici-etiket">${kac(L.mermi)}</span>${A.map((a) =>
          `<button type="button" data-d="${kac(a.n)}" lang="en" aria-pressed="${hesapDurum.sec.has(a.n)}"><i class="ak-nokta" style="background:${a.renk}"></i>${kac(a.n)}</button>`).join("")}</div>`
          + `<div class="ak-grafik"></div>${kaydirici("k-pdist", L.mesafe, 0, 2000, 25, hesapDurum.mesafe, " m", o.dil)}<div class="ak-cikti"></div>`;
        const ciz2 = () => {
          const sel = A.filter((a) => hesapDurum.sec.has(a.n));
          const xMax = 2000;
          let yMax = 10; sel.forEach((a) => D.PENCHART[a.n].forEach(([d, p]) => { if (d <= xMax && p > yMax) yMax = p; }));
          yMax = Math.ceil(yMax / 10) * 10;
          const W = 620, H = 300, pl = 46, pr = 20, pt = 14, pb = 34, pw = W - pl - pr, ph = H - pt - pb;
          const X = (d) => pl + (d / xMax) * pw, Yy = (v) => pt + (1 - v / yMax) * ph;
          let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(L.ap_delme)}">`;
          for (let k = 0; k <= 4; k++) { const v = yMax * k / 4; svg += `<line x1="${pl}" y1="${Yy(v)}" x2="${pl + pw}" y2="${Yy(v)}" class="ak-grafik-izgara"/>` + metin(pl - 6, Yy(v) + 3.5, Math.round(v), 'text-anchor="end"'); }
          for (let k = 0; k <= 4; k++) { const d = xMax * k / 4; svg += metin(X(d), pt + ph + 16, ondalik(o.dil, Math.round(d * 10) / 10), 'text-anchor="middle"'); }
          svg += metin(pl + pw / 2, H - 3, L.mesafe_eksen, 'text-anchor="middle"') + metin(12, pt + ph / 2, L.delme_eksen, `text-anchor="middle" transform="rotate(-90 12 ${pt + ph / 2})"`);
          svg += `<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${pt + ph}" class="ak-grafik-eksen"/><line x1="${pl}" y1="${pt + ph}" x2="${pl + pw}" y2="${pt + ph}" class="ak-grafik-eksen"/>`;
          const mx = X(hesapDurum.mesafe);
          svg += `<line x1="${mx}" y1="${pt}" x2="${mx}" y2="${pt + ph}" class="ak-grafik-imlec"/>`;
          sel.forEach((a) => {
            const pts = D.PENCHART[a.n].filter(([d]) => d <= xMax).map(([d, p]) => `${X(d).toFixed(1)},${Yy(p).toFixed(1)}`).join(" ");
            svg += `<polyline points="${pts}" fill="none" style="stroke:${a.renk}" stroke-width="2.2"/>`;
            const pv = penAt(a.n, hesapDurum.mesafe); if (pv != null) svg += `<circle cx="${mx}" cy="${Yy(pv)}" r="3.4" style="fill:${a.renk}" class="ak-grafik-nokta-ince"/>`;
          });
          govde.querySelector(".ak-grafik").innerHTML = svg + "</svg>";
          govde.querySelector(".ak-cikti").innerHTML = L.ap_cikti(hesapDurum.mesafe) + (sel.length ? sel.map((a) => {
            const pv = penAt(a.n, hesapDurum.mesafe);
            return `<span class="ak-lejant-oge"><i class="ak-nokta" style="background:${a.renk}"></i>${kac(a.n)} <b>${pv != null ? sayi(o.dil, pv, 0) : "-"} mm</b></span>`;
          }).join("") : `<span class="ak-soluk">${kac(L.ap_sec)}</span>`);
        };
        govde.querySelectorAll(".ak-mermiler button").forEach((b) => b.addEventListener("click", () => {
          const n = b.dataset.d; if (hesapDurum.sec.has(n)) hesapDurum.sec.delete(n); else hesapDurum.sec.add(n);
          b.setAttribute("aria-pressed", String(hesapDurum.sec.has(n))); ciz2();
        }));
        govde.querySelector(".k-pdist input").addEventListener("input", (e) => { hesapDurum.mesafe = parseFloat(e.target.value); govde.querySelector(".k-pdist .ak-kaydirici-deger").textContent = ondalik(o.dil, hesapDurum.mesafe); ciz2(); });
        ciz2();
      };
      const sekme = () => { kok.querySelectorAll(".ak-alt-sekme button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.sekme === hesapDurum.sekme))); (hesapDurum.sekme === "ap" ? ap : patlama)(); };
      kok.querySelectorAll(".ak-alt-sekme button").forEach((b) => b.addEventListener("click", () => { hesapDurum.sekme = b.dataset.sekme; sekme(); }));
      sekme();
      return null;
    },
  };

  window.WW_AKADEMI_ARAC = { manga, alaylar, silahlar, balistik, zirh, hesap,
    // denetim için: rehberdeki hesap işlevlerinin karşılıkları (aynı sonucu vermeleri gerekir)
    _hesap: { cDmg, cSolveDist, penAt, hitsFor, C, rozetCevir, ALAN_TR },
    // Akademi'nin yan başlıkları (akademi/ekler.js) alayları ve silahları yazarken aynı yazıları kullanır
    _kitap: { yz, TUR_ACIKLAMA, ceviri: { AVANTAJ_TR, KOMUTAN_TR, KATEGORI_TR, sureTr, trEt, bolgeTr,
      BILINMIYOR, ondalik, bozuk, deger, saniye, doldurma, mesafeOk, hizBirim, metre, sarjor, kalibre, alayAdi, kitDeger, silahSatirlari } } };
})();
