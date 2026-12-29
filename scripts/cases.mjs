// Turns news headlines into cases. No dependencies, no network: see update.mjs for that.
import { PLACES, SHORT_NAMES, UNCLEAR } from "./places.mjs";

const lower = (s) => s.toLocaleLowerCase("tr").normalize("NFC").replace(/[’‘`´]/g, "'").replace(/[âîû]/g, (c) => ({ â: "a", î: "i", û: "u" })[c]);

const RESCUE = /kurtar|kurtul|hayata dön|hayata tutun|hayata bağla|ölümden dön|ölümün eşiğinden|yeniden nefes|hayatta tut|imdadına|yetişti|boğulmaktan|nefes aldır/;
// Headlines that describe the moment without saying "saved". Deaths are excluded below.
const CHOKING = /(nefes|soluk) borusu|boğazına|nefessiz|nefesi (tıkan|kesil)|boğul(uyordu|ma tehlikesi)|öldürüyordu|heimlich('| )?(yaptı|uyguladı|ile çıkardı)|heimlich müdahalesi/;
// Training, advice, awards and other stories about the manoeuvre instead of a rescue.
const NOT_A_RESCUE = /eğitim(i|ler|leri)? (ver|al|düzenle)|eğitimi$|semineri?|tatbikat|nasıl yapılır|nedir|nasıl uygulan|uzman(ı|lar|ından)|uyar(dı|ı)|öneri|farkındalık|kursu|haftası|ödül|plaket|teşekkür belge|tebrik|başarı belgesi|ziyaret|sertifika|kurtarılamadı|kurtaramadı|hayatını kaybetti|öldü\b|yaşamını yitirdi|can verdi|mucidi|masterchef|\bkedi|köpe[kğ]|dizi|yangın/;
const ABROAD = /\babd|amerika|almanya|ingiltere|fransa|italya|ispanya|(?<!\p{L})çin'|hindistan|rusya|brezilya|japonya|avustralya|kanada|hollanda|belçika|azerbaycan|bakü|kktc|kıbrıs(?!cık)|lefkoşa|girne|irak|(?<!\p{L})iran'|suriye(?!li)|yunanistan|bulgaristan|meksika|endonezya|malezya|pakistan|mısır'|arabistan|dubai|new york|florida|teksas|londra|berlin|paris/u;

const WHO = [
  ["kendisi", /kendi kendi|kendini (kurtar|ölüm)|kendisine heimlich/],
  ["öğretmen", /öğretmen|okul müdür|müdür yardımcı/],
  ["sağlıkçı", /hemşire|doktor|paramedik|sağlıkçı|sağlık (çalışan|görevli|personel|ekip)|\batt\b|ecza(cı|ne)|ambulans/],
  ["polis", /\bpolis|bekçi/],
  ["asker", /jandarma|asker|uzman çavuş/],
  ["itfaiyeci", /itfaiye/],
  ["zabıta", /zabıta/],
  ["müşteri", /müşteri(nin|si|sinin)? (kurtardı|müdahale|heimlich)/],
  ["kantinci", /kantin/],
  ["temizlik görevlisi", /temizlik (görevli|personel|işçi)/],
  ["garson", /garson|(restoran|kafe|lokanta)[a-zçğıöşü]* (personel|çalışan)/],
  ["esnaf", /esnaf|(lokanta|restoran|kafe|büfe|dükkan|iş yeri|işletme|market|manav)[a-zçğıöşü]* (sahib|işletme)|işletmeci|kebapçı|dönerci|tantunici|bakkal|aşçı|usta|berber|kuaför|kasap|fırıncı|şef(i|in)?\b/],
  ["iş arkadaşı", /iş arkadaş|mesai arkadaş/],
  ["annesi", /\banne(si|sinin)?\b/],
  ["babası", /\bbaba(sı|sının)?\b/],
  ["şoför", /şoför|sürücü/],
  ["güvenlik görevlisi", /güvenlik görevli/],
  ["arkadaşı", /arkadaş/],
];
const WHAT = "lavaş,simit,ekmek,tost,köfte,döner,kebap,lahmacun,pide,pizza,hamburger,tavuk,balık,et parçası,yumurta,peynir,zeytin,elma,portakal,mandalina,havuç,üzüm,erik,kiraz,karpuz,muz,kayısı,çilek,fıstık,fındık,ceviz,leblebi,çekirdek,patates,cips,şeker,çikolata,lokum,sakız,bisküvi,kraker,kek,poğaça,börek,gözleme,sucuk,sosis,mısır,misket,bilye,boncuk,oyuncak,madeni para,bozuk para,kapak,çay,su,yemek".split(",");
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const WHAT_RE = WHAT.map((w) => [w, new RegExp(`(^|[^\\p{L}])${escape(w)}(['’]?(yla|yle|la|le|sı|si|ı|i|ya|ye|nın|nin|lı|li|dan|den))?( parçası)? (kaç|takıl|tıka|yut|yerken|yiyen|yedi)`, "u")]);

// "Bursa'da", "Bursada", "Fatih'te", "Uşak'ın", or a headline that starts with the place: "Bursa: …", "Bursa Nilüfer'de".
const PLACE_RE = [...PLACES].map(([name, city]) => {
  const n = escape(lower(name));
  return [city, new RegExp(`(^|[^\\p{L}])${n}('?n?(da|de|ta|te|daki|deki|taki|teki)(?!\\p{L})|'(nın|nin|nun|nün|ın|in|un|ün|dan|den|tan|ten|lı|li|lu|lü)(?!\\p{L}))|^${n}(:| [\\p{L}]+'n?(da|de|ta|te))`, "u"), name];
});
// The province in any form, and the district with an apostrophe: "Rize Pazar'da", but not "Rize'de pazarda".
const UNCLEAR_RE = UNCLEAR.map(([name, city]) => {
  const names = [city, ...[...SHORT_NAMES].filter(([, c]) => c === city).map(([n]) => n)].map((n) => escape(lower(n))).join("|");
  return [city, new RegExp(`^(?=(.*[^\\p{L}])?(${names})(?!\\p{L})).*(?<!\\p{L})${escape(lower(name))}'n?(da|de|ta|te|daki|deki|taki|teki|ın|in|un|ün|dan|den|tan|ten)(?!\\p{L})`, "u"), name];
});

/** "peynir kaçan esnaf, müşterinin…": the word after the participle is the person choking, not the rescuer. */
const withoutVictim = (t) => t.replace(/(kaçan|takılan|tıkanan|kalan|kesilen|geçiren|yaşayan|boğulan) (bir )?\p{L}+/gu, "$1");

/** Reads one headline. Returns null when it is not about somebody in Türkiye being saved. */
export function read(title) {
  const t = lower(title);
  if (!/heimlich|hemlich|haimlich|heimlih/.test(t) || !(RESCUE.test(t) || CHOKING.test(t)) || NOT_A_RESCUE.test(t) || ABROAD.test(t)) return null;
  const hits = [...PLACE_RE, ...UNCLEAR_RE].filter(([, re]) => re.test(t));
  const city = (hits.find(([c, , name]) => name === c) ?? hits[0])?.[0] ?? null;
  const district = hits.find(([c, , name]) => c === city && name !== c && !SHORT_NAMES.has(name))?.[2] ?? null;
  return { city, district, who: WHO.find(([, re]) => re.test(withoutVictim(t)))?.[0] ?? null, what: WHAT_RE.find(([, re]) => re.test(t))?.[0] ?? null };
}

const DAY = 86400000;
const days = (a, b) => (Date.parse(b) - Date.parse(a)) / DAY;
/** Papers keep writing about one rescue for days: the same city this soon after the last report is the same case. */
const SAME_CASE_DAYS = 4;
const LONGEST_STORY_DAYS = 10;
const SOCIAL = /instagram|facebook|youtube|tiktok|twitter|^x$/i;
const VAGUE = new Set(["yemek", "su", "çay", "arkadaşı"]);

/**
 * Adds headlines to the known cases. A case needs a place, because many papers write about the same one.
 * Two different districts of one city are two cases. A headline without a district joins the case that is already there.
 */
export function merge(known, items) {
  const cases = known.map((c) => ({ ...c }));
  const votes = new Map();
  const found = items.map((i) => ({ ...i, r: read(i.title) })).filter((i) => i.r?.city);
  // On the same day, headlines that name the district go first, so the vague ones have a case to join.
  for (const { r, date, url, source } of found.sort((a, b) => a.date.localeCompare(b.date) || !a.r.district - !b.r.district)) {
    const near = cases.filter((c) => c.city === r.city && days(date, c.date) <= SAME_CASE_DAYS && days(c.last, date) <= SAME_CASE_DAYS && days(c.date, date) <= LONGEST_STORY_DAYS);
    // Could be any of them: nothing to learn from it.
    if (!r.district && near.length > 1) continue;
    let c = r.district ? (near.find((c) => c.district === r.district) ?? near.find((c) => !c.district)) : near[0];
    if (!c) {
      c = { date, last: date, city: r.city, who: null, what: null, source, url };
      cases.push(c);
    }
    if (r.district) c.district = r.district;
    if (date > c.last) c.last = date;
    if (SOCIAL.test(c.source) && !SOCIAL.test(source)) Object.assign(c, { source, url });
    const v = votes.get(c) ?? votes.set(c, { who: {}, what: {} }).get(c);
    for (const k of ["who", "what"]) if (r[k]) v[k][r[k]] = (v[k][r[k]] ?? 0) + 1;
  }
  for (const [c, v] of votes)
    for (const k of ["who", "what"]) {
      const best = Object.entries(v[k]).sort((a, b) => VAGUE.has(a[0]) - VAGUE.has(b[0]) || b[1] - a[1])[0]?.[0];
      if (best && (!c[k] || (VAGUE.has(c[k]) && !VAGUE.has(best)))) c[k] = best;
    }
  return cases.sort((a, b) => a.date.localeCompare(b.date) || a.city.localeCompare(b.city, "tr"));
}
