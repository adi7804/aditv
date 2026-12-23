/* Pośrednik Adi TV (Cloudflare Worker). Przekazuje tylko listy z serwera IPTV, obraz leci bez niego.
   Adres serwera wpisz w Cloudflare: Settings, Variables and Secrets, typ Secret, nazwa SERWER.
   Login i hasło przychodzą w treści zapytania, a nie w adresie, żeby nie trafiały do dziennika. */
const STRONA = 'https://adi7804.github.io';

export default {
  async fetch(q, env) {
    const wolno = q.headers.get('Origin') === STRONA;
    const h = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (wolno) h['Access-Control-Allow-Origin'] = STRONA;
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
        return powiedz('Pośrednik działa. Serwer IPTV odpowiedział kodem ' + r.status + '.');
      } catch (e) {
        return powiedz('Pośrednik działa, ale nie połączył się z serwerem IPTV.', 502);
      }
    }

    if (q.method !== 'POST' || !wolno) return powiedz('Niedozwolone', 403);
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
