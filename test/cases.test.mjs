import assert from "node:assert/strict";
import { test } from "node:test";
import { merge, read } from "../scripts/cases.mjs";
import { headlines } from "../scripts/news.mjs";
import { describe, longestGap, top } from "../stats.js";

test("a rescue is read from the headline", () => {
  assert.deepEqual(read("Bursa'da boğazına simit kaçan çocuğu öğretmeni Heimlich manevrasıyla kurtardı"), { city: "Bursa", district: null, who: "öğretmen", what: "simit" });
  assert.deepEqual(read("Tarsus’ta nefes borusuna peynir kaçan esnaf, müşterinin Heimlich manevrasıyla hayata tutundu"), { city: "Mersin", district: "Tarsus", who: "müşteri", what: "peynir" });
  assert.equal(read("Adana'da manav sahibi müşterisini Heimlich manevrasıyla kurtardı").who, "esnaf");
  assert.equal(read("Adana Çukurova'da manavda boğazına havuç kaçan kişi Heimlich manevrasıyla kurtuldu").what, "havuç");
  assert.deepEqual(read("Yayladağı'nda temizlik görevlisi öğrenciyi Heimlich ile kurtardı"), { city: "Hatay", district: "Yayladağı", who: "temizlik görevlisi", what: null });
  assert.equal(read("Reyhanlı'da Suriyeli esnaf çocuğu Heimlich'le kurtardı").who, "esnaf");
  // Two provinces have a Gölbaşı, and "pazar" is also a market
  assert.equal(read("Adıyaman Gölbaşı'nda okul müdürü Heimlich ile kurtardı").district, "Gölbaşı");
  assert.equal(read("Gölbaşı'nda okul müdürü Heimlich ile kurtardı").city, null);
  assert.equal(read("Rize Pazar'da garson Heimlich ile kurtardı").district, "Pazar");
  assert.equal(read("Rize'de pazarda garson Heimlich ile kurtardı").district, null);
  assert.equal(read("Laçin'de garson Heimlich ile kurtardı Çorum").city, "Çorum");
  assert.equal(read("SİVAS'TA HEİMLİCH MANEVRASI HAYAT KURTARDI")?.city, "Sivas");
  assert.equal(read("Adıyaman Gölbaşı'nda okul müdürü Heimlich ile kurtardı").city, "Adıyaman");
  assert.equal(read("Ordu'da garson Heimlich ile müşterisini kurtardı").city, "Ordu");
});
test("a refused request is tried again", async (t) => {
  const answers = (...statuses) => {
    const f = t.mock.method(globalThis, "fetch", async () => new Response("<rss></rss>", { status: statuses.shift() }));
    return f.mock;
  };
  let calls = answers(429, 503, 200);
  assert.deepEqual(await headlines("when:7d", [1, 1]), []);
  assert.equal(calls.callCount(), 3);
  calls = answers(429, 429, 429);
  await assert.rejects(headlines("when:7d", [1, 1]), /429/);
  assert.equal(calls.callCount(), 3);
  calls = answers(404);
  await assert.rejects(headlines("when:7d", [1, 1]), /404/);
  assert.equal(calls.callCount(), 1);
});
test("other stories are not rescues", () => {
  for (const t of [
    "Konya'da öğretmenlere Heimlich manevrası eğitimi verildi",
    "Ankara'da Heimlich manevrasıyla çocuğu kurtaran polise ödül",
    "İzmir'de boğazına et kaçan adam Heimlich manevrasına rağmen hayatını kaybetti",
    "ABD'de garson müşteriyi Heimlich manevrasıyla kurtardı",
    "Suriye'de bir çocuğu Heimlich manevrasıyla kurtardı",
    "Çin'de garson müşteriyi Heimlich manevrasıyla kurtardı",
    "MasterChef'te yarışmacıyı Heimlich manevrasıyla kurtardı",
    "Van'da polis kediyi kurtardı",
  ]) assert.equal(read(t), null, t);
  assert.equal(read("Askerler Heimlich ile kurtardı, ordu takdir etti").city, null);
});
const news = (date, title, source = "Gazete") => ({ date, title, source, url: `https://news.google.com/${date}${title}` });
test("many reports of one rescue are one case, also across runs", () => {
  const a = news("2026-12-01", "Rize'de garson boğazına lokma kaçan müşteriyi Heimlich ile kurtardı", "Instagram");
  const b = news("2026-12-02", "Rize'de boğazına simit kaçan müşteriyi garson Heimlich ile kurtardı");
  const c = news("2026-12-02", "Uşak'ta öğretmen öğrencisini Heimlich ile kurtardı");
  const once = merge([], [a, b, c]);
  assert.deepEqual(once.map((x) => [x.date, x.city, x.who, x.what, x.source]), [["2026-12-01", "Rize", "garson", "simit", "Gazete"], ["2026-12-02", "Uşak", "öğretmen", null, "Gazete"]]);
  assert.deepEqual(merge(once, [a, b, c]), once);
  assert.equal(merge(once, [news("2026-12-15", "Rize'de polis bir çocuğu Heimlich ile kurtardı")]).length, 3);
});
test("two districts of one city are two cases", () => {
  const a = news("2026-12-23", "Gaziosmanpaşa'da kantinci öğrenciyi Heimlich ile kurtardı");
  const b = news("2026-12-23", "Pendik'te restoran sahibi müşteriyi Heimlich ile kurtardı");
  const vague = news("2026-12-23", "İstanbul'da polis bir çocuğu Heimlich ile kurtardı");
  const cases = merge([], [vague, a, b]);
  assert.deepEqual(cases.map((x) => [x.city, x.district, x.who]), [["İstanbul", "Gaziosmanpaşa", "kantinci"], ["İstanbul", "Pendik", "esnaf"]]);
  assert.deepEqual(merge(cases, [b, vague, a]), cases);
  assert.equal(merge([], [vague, news("2026-12-24", "Pendik'te polis bir çocuğu Heimlich ile kurtardı")]).length, 1);
  assert.equal(read("Urfa'da polis bir çocuğu Heimlich ile kurtardı").district, null);
});
test("numbers on the sign", () => {
  const cases = [{ date: "2026-11-03", who: "polis" }, { date: "2026-11-09", who: "öğretmen" }, { date: "2026-11-10", who: "öğretmen", what: "yemek" }];
  assert.equal(longestGap(cases, "2026-11-01", "2026-11-12"), 6);
  assert.equal(longestGap(cases, "2026-11-01", "2026-11-30"), 20);
  assert.equal(top(cases, "who"), "öğretmen");
  assert.equal(top(cases, "what"), "?");
  assert.equal(describe({ city: "Bursa", who: null, what: null }), "Bursa: biri boğulmak üzereydi, çevredekiler kurtardı");
  assert.equal(describe({ city: "Osmaniye", who: "kendisi", what: "yemek" }), "Osmaniye: boğazına yemek kaçtı, kendi kendini kurtardı");
});
