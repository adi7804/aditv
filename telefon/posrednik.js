/* Pośrednik Adi TV (Cloudflare Worker). Przekazuje listy z serwera IPTV (obraz leci bez niego)
   i trzyma wspólne ulubione, obejrzane i miejsca zatrzymania.
   Magazyn: Bindings, KV namespace, nazwa DANE. Kluczem jest skrót loginu i hasła, samych danych logowania nie zapisuje.
   Adres serwera wpisz w Cloudflare: Settings, Variables and Secrets, typ Secret, nazwa SERWER.
   Login i hasło przychodzą w treści zapytania, a nie w adresie, żeby nie trafiały do dziennika. */
const STRONA = 'https://adi7804.github.io';

export default {
  async fetch(q, env) {
    // telewizor działa z pliku: Origin to 'null', 'file://' albo brak
    const o = q.headers.get('Origin');
    const wolno = !o || o === STRONA || o === 'null' || o === 'file://';
    const h = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (wolno && o) h['Access-Control-Allow-Origin'] = o;
    const powiedz = (t, s = 200) => new Response(t, { status: s, headers: h });

    let api;
    try {
      const s = String(env.SERWER || '').trim();
      api = new URL('/player_api.php', /^https?:\/\//i.test(s) ? s : 'https://' + s);
    } catch (e) {
      return powiedz('Brakuje adresu serwera. Dodaj w ustawieniach sekret o nazwie SERWER.', 500);
    }

    // otwarte w Safari: sama próba połączenia, bez logowania
    if (q.method === 'GET') {
      try {
        const r = await fetch(api, { signal: AbortSignal.timeout(15000) });
        await r.body?.cancel();
        return powiedz('Pośrednik działa. Serwer IPTV odpowiedział kodem ' + r.status + '. Synchronizacja: ' + (env.DANE ? 'gotowa.' : 'brak magazynu DANE.'));
      } catch (e) {
        return powiedz('Pośrednik działa, ale nie połączył się z serwerem IPTV.', 502);
      }
    }

    if (q.method !== 'POST' || !wolno) return powiedz('Niedozwolone', 403);
    if (new URL(q.url).pathname === '/syn') return syn(q, env, api, h, powiedz);
    const dane = await q.text();
    if (dane.length > 2000) return powiedz('Za długie zapytanie', 413);
    api.search = new URLSearchParams(dane).toString();
    try {
      const r = await fetch(api);
      h['Content-Type'] = 'application/json; charset=utf-8';
      return new Response(r.body, { status: r.status, headers: h });
    } catch (e) {
      return powiedz('Brak połączenia z serwerem IPTV', 502);
    }
  },
};

async function syn(q, env, api, h, powiedz) {
  if (!env.DANE) return powiedz('Brak magazynu DANE', 501);
  const t = await q.text();
  if (t.length > 4e6) return powiedz('Za dużo danych', 413);
  let b;
  try { b = JSON.parse(t); } catch (e) { return powiedz('Złe dane', 400); }
  if (!b || typeof b.u !== 'string' || typeof b.p !== 'string' || !b.u || !b.p || !b.d || typeof b.d !== 'object') return powiedz('Złe dane', 400);

  const skrot = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aditv|' + b.u + '|' + b.p));
  const klucz = [...new Uint8Array(skrot)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const stare = await env.DANE.get(klucz, 'json');
  // nowe konto: magazyn dostaje tylko ten, kogo wpuszcza serwer IPTV
  if (!stare) {
    api.search = new URLSearchParams({ username: b.u, password: b.p }).toString();
    let r = null;
    try { r = await (await fetch(api)).json(); } catch (e) { /* zły login albo brak serwera */ }
    if (!r || !r.user_info || Number(r.user_info.auth) !== 1) return powiedz('Zły login', 401);
  }

  // wygrywa nowsza zmiana, przy remisie ta sama reguła co w app.js
  const d = stare || {}, teraz = Date.now();
  let zmiana = false;
  for (const [k, v] of Object.entries(b.d)) {
    if (!/^[fsncp]\|.{1,80}$/.test(k) || !Array.isArray(v) || !(Number(v[0]) > 0)) continue;
    const n = [Math.min(Number(v[0]), teraz), v[1] === undefined ? null : v[1]], s = d[k];
    if (s && (s[0] > n[0] || (s[0] === n[0] && JSON.stringify(s[1]) >= JSON.stringify(n[1])))) continue;
    d[k] = n;
    zmiana = true;
  }
  for (const k of Object.keys(d)) if (d[k][1] === null && teraz - d[k][0] > 15552e6) { delete d[k]; zmiana = true; }
  if (zmiana) {
    try { await env.DANE.put(klucz, JSON.stringify(d)); } catch (e) { /* za częsty zapis: urządzenie wyśle całość następnym razem */ }
  }
  h['Content-Type'] = 'application/json; charset=utf-8';
  return new Response(JSON.stringify({ d }), { headers: h });
}
