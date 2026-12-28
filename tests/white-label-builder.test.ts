import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { superAdmin, published } = vi.hoisted(() => ({
  superAdmin:vi.fn(),
  published:vi.fn(),
}));
vi.mock('../lib/server-super-admin', () => ({requireSuperAdmin:superAdmin}));
vi.mock('../lib/supabase-admin', () => ({
  getSupabaseAdmin:() => ({
    from:() => ({select:() => ({eq:published})}),
  }),
}));
import { GET, POST } from '../app/api/super-admin/white-label/route';

const url = 'https://example.vercel.app/api/super-admin/white-label';
const headers = {Authorization:'Bearer test-session'};
const owner = {id:'owner',email:'theconvictionfictionpodcast@gmail.com',email_confirmed_at:'2026-01-01'};

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('Private White-Label Builder', () => {
  it('keeps the endpoint off production and denies signed-out and non-owner accounts before reading courses', async () => {
    vi.stubEnv('VERCEL_ENV','production');
    expect((await GET(new NextRequest(url,{headers}))).status).toBe(404);
    vi.stubEnv('VERCEL_ENV','preview');
    expect((await GET(new NextRequest(url))).status).toBe(401);
    superAdmin.mockResolvedValueOnce({...owner,id:'different',email:'another@example.com'});
    expect((await GET(new NextRequest(url,{headers}))).status).toBe(403);
    superAdmin.mockResolvedValueOnce({...owner,email_confirmed_at:undefined});
    expect((await GET(new NextRequest(url,{headers}))).status).toBe(403);
    expect(published).not.toHaveBeenCalled();
  });

  it('builds an owner-only preview with selected published courses and omits quiz answer keys', async () => {
    vi.stubEnv('VERCEL_ENV','preview');
    superAdmin.mockResolvedValue(owner);
    published.mockResolvedValue({data:[{slug:'turning-forward'},{slug:'hvac-foundations'}],error:null});
    const catalog = await GET(new NextRequest(url,{headers}));
    expect((await catalog.json()).courses).toHaveLength(2);
    const body = new FormData();
    body.set('name','Sample Organization');
    body.set('primary','#123456');
    body.set('accent','#aabbcc');
    body.append('course','turning-forward');
    const response = await POST(new NextRequest(url,{method:'POST',headers,body}));
    const {preview} = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(preview).toMatchObject({name:'Sample Organization',primary:'#123456',slug:'sample-organization'});
    expect(preview.courses.map((course:{slug:string}) => course.slug)).toEqual(['turning-forward']);
    expect(preview.courses[0].sample.question).not.toHaveProperty('correctIndex');
    body.append('course','employment-readiness');
    expect((await POST(new NextRequest(url,{method:'POST',headers,body}))).status).toBe(400);
  });
});
