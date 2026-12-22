import { describe, longestGap, today, top } from "./stats.js";

const $ = (id) => document.getElementById(id);
const make = (tag, text, className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
const date = (d, options) => new Intl.DateTimeFormat("tr", { timeZone: "UTC", ...options }).format(new Date(d));

function link(c, text) {
  const a = make("a", text);
  if (c.url.startsWith("https://news.google.com/")) a.href = c.url;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

function show({ since, cases }) {
  const now = today();
  const last = cases.at(-1);
  const days = Math.max(0, Math.round((Date.parse(now) - Date.parse(last.date)) / 86400000));

  $("days").textContent = days;
  $("days").style.setProperty("--digits", String(days).length);
  $("last").replaceChildren(`${days === 0 ? "Bugün" : date(last.date, { day: "numeric", month: "long" })}, `, link(last, `${describe(last)}.`));

  const month = cases.filter((c) => c.date.slice(0, 7) === now.slice(0, 7)).length;
  $("facts").replaceChildren(
    "En uzun süre ", make("b", `${longestGap(cases, since, now)} gün`), ". Bu ay kurtarılan ", make("b", `${month} kişi`), ". En çok kaçan ", make("b", top(cases, "what")), ".",
  );

  $("cases").replaceChildren(
    ...cases.slice(-6, -1).reverse().map((c) => {
      const li = document.createElement("li");
      const day = make("time", "");
      day.dateTime = c.date;
      day.append(make("b", Number(c.date.slice(8))), make("span", date(c.date, { month: "short" })));
      li.append(day, link(c, describe(c)));
      return li;
    }),
  );

  $("share").onclick = async () => {
    const text = days === 0 ? "Türkiye'de bugün yine birine Heimlich yapıldı." : `Türkiye'de ${days} gündür kimseye Heimlich yapılmadı.`;
    const url = "https://coskntkk.github.io/heimlich-sayaci/";
    if (navigator.share) return navigator.share({ text, url }).catch(() => {}); // closing the menu is not an error
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      $("share").textContent = "Kopyalandı";
    } catch {
      prompt("Kopyala:", `${text} ${url}`);
    }
    setTimeout(() => ($("share").textContent = "Paylaş"), 2000);
  };
}

try {
  const res = await fetch("data/cases.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(res.status);
  show(await res.json());
} catch {
  $("last").textContent = "Takvim yüklenemedi. Sayfayı yenile.";
}
