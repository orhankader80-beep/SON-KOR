// Kapı: oyun dosyalarını Cloudflare kendisi verir, buraya yalnız /ws gelir ve oyuncu odasına gönderilir
const HARFLER = 'ABCDEFGHJKLMNPRSTUVYZ';
const rastgele = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => HARFLER[n % HARFLER.length]).join('');

export default {
  async fetch(istek, env) {
    const adres = new URL(istek.url);
    if (adres.pathname !== '/ws') return new Response('Bulunamadı', { status: 404 });
    if (istek.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket bekleniyor', { status: 426 });
    const git = (kod, yeni) => env.ODA.get(env.ODA.idFromName(kod)).fetch(new Request(`https://oda/?kod=${kod}${yeni ? '&yeni=1' : ''}`, istek));
    const kod = (adres.searchParams.get('oda') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (kod.length === 4) return git(kod, false);
    for (let i = 0; i < 5; i++) { const y = await git(rastgele(), true); if (y.status !== 409) return y; }
    return new Response('Boş oda bulunamadı', { status: 503 });
  },
};
