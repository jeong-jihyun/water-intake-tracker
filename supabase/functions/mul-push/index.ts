// 물한잔 알림 함수. 알림 주소와 보낼 시각만 받고, 마신 기록은 받지 않는다.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const secrets = Deno.env.get('SUPABASE_SECRET_KEYS');
const key = (secrets && JSON.parse(secrets)['default']) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false } });
const SITE = 'https://mul-hanjan.vercel.app';
const DAY = 86400_000;
const MAX_ROWS = 5000;
// 브라우저 회사의 알림 서버로만 보낸다
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
function goodEndpoint(v: unknown): v is string {
  if (!text(v, 1000)) return false;
  try { const u = new URL(v); return u.protocol === 'https:' && !u.port && !u.username && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; }
}
type Keys = { publicKey: string; privateKey: string };
async function config() {
  const read = async () => {
    const { data, error } = await db.from('mul_config').select('cron_secret, vapid').single();
    if (error) throw error;
    return data as { cron_secret: string; vapid: Keys | null };
  };
  let c = await read();
  if (!c.vapid) {
    await db.from('mul_config').update({ vapid: webpush.generateVAPIDKeys() }).is('vapid', null);
    c = await read();
  }
  return c as { cron_secret: string; vapid: Keys };
}

async function send(vapid: Keys) {
  const { data, error } = await db.rpc('mul_claim');
  if (error) throw error;
  const rows = (data ?? []) as { endpoint: string; p256dh: string; auth: string }[];
  const gone: string[] = [];
  const codes = await Promise.all(rows.map(async (r) => {
    try {
      const q = webpush.generateRequestDetails({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, '{"type":"drink"}', {
        vapidDetails: { subject: SITE, ...vapid }, TTL: 1800, urgency: 'high', topic: 'drink',
      });
      const res = await fetch(q.endpoint, { method: 'POST', headers: q.headers as Record<string, string>, body: q.body, redirect: 'manual', signal: AbortSignal.timeout(10_000) });
      await res.body?.cancel();
      if (res.status === 404 || res.status === 410) gone.push(r.endpoint);
      return res.status;
    } catch (e) {
      // 열쇠 모양이 잘못된 주소는 다시 보내도 안 되므로 지운다
      if (!(e instanceof DOMException) && !(e instanceof TypeError)) gone.push(r.endpoint);
      return 0;
    }
  }));
  if (gone.length) await db.from('mul_push').delete().in('endpoint', gone);
  console.log('보냄', codes.join(',') || '없음');
  return codes;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return json({ error: 'POST만 받습니다' }, 405);
    const raw = await req.text();
    if (raw.length > 20_000) return json({ error: '너무 큽니다' }, 413);
    let b: Record<string, unknown>;
    try { b = JSON.parse(raw); } catch { return json({ error: '형식이 다릅니다' }, 400); }
    if (b.op === 'key') return json({ key: (await config()).vapid.publicKey });
    if (b.op === 'send') {
      const c = await config();
      if (req.headers.get('x-cron-secret') !== c.cron_secret) return json({ error: '권한이 없습니다' }, 403);
      return json({ codes: await send(c.vapid) });
    }
    if (!goodEndpoint(b.endpoint)) return json({ error: '알림 주소가 다릅니다' }, 400);
    if (b.op === 'off') {
      const { error } = await db.from('mul_push').delete().eq('endpoint', b.endpoint);
      if (error) throw error;
      return json({ ok: true });
    }
    if (b.op === 'set') {
      const now = Date.now();
      if (!text(b.p256dh, 199) || !text(b.auth, 99) || !Array.isArray(b.times) || b.times.length > 200) return json({ error: '형식이 다릅니다' }, 400);
      const times = [...new Set(b.times.map((t) => (typeof t === 'string' ? Date.parse(t) : NaN)))].sort((x, y) => x - y);
      if (times.some((t) => !(t > now - 60_000 && t < now + 9 * DAY))) return json({ error: '시각이 다릅니다' }, 400);
      const { count, error: e1 } = await db.from('mul_push').select('endpoint', { count: 'exact', head: true }).neq('endpoint', b.endpoint);
      if (e1) throw e1;
      if ((count ?? 0) >= MAX_ROWS) return json({ error: '지금은 알림을 더 받을 수 없습니다' }, 503);
      const iso = times.map((t) => new Date(t).toISOString());
      const { error } = await db.from('mul_push').upsert({ endpoint: b.endpoint, p256dh: b.p256dh, auth: b.auth, times: iso, next_at: iso[0] ?? null, updated_at: new Date().toISOString() });
      if (error) throw error;
      return json({ ok: true, next: iso[0] ?? null });
    }
    return json({ error: '모르는 요청입니다' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: '서버 오류' }, 500);
  }
});
