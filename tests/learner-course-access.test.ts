import {NextRequest} from 'next/server';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {GET, POST} from '@/app/api/learning/lesson/route';
import {hasLearningAccess} from '@/lib/learning/server';
import {requireAuthenticatedUser} from '@/lib/server-auth';
import {getSupabaseAdmin} from '@/lib/supabase-admin';

vi.mock('@/lib/server-auth', () => ({requireAuthenticatedUser: vi.fn()}));
vi.mock('@/lib/learning/server', () => ({hasLearningAccess: vi.fn()}));
vi.mock('@/lib/supabase-admin', () => ({getSupabaseAdmin: vi.fn()}));

describe('Opening a suggested course directly', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('does not write lesson progress from a preview', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const response = await POST(new NextRequest('http://localhost/api/learning/lesson', {method:'POST'}));
    expect(response.status).toBe(403);
    expect(getSupabaseAdmin).not.toHaveBeenCalled();
  });

  it.each([['GET', GET], ['POST', POST]] as const)(
    'denies lesson %s before any content or progress query when the learner lacks access',
    async (method, handler) => {
      vi.stubEnv('VERCEL_ENV', 'production');
      const from = vi.fn();
      vi.mocked(getSupabaseAdmin).mockReturnValue({from} as unknown as ReturnType<typeof getSupabaseAdmin>);
      const learnerId = 'synthetic-learner';
      vi.mocked(requireAuthenticatedUser).mockResolvedValue({
        id: learnerId,
        aud: 'authenticated',
        app_metadata: {},
        user_metadata: {
          tcf_course_interests: {
            version: 1,
            answers: {strength: 'details', interest: 'data', setting: 'office', practice: 'check', goal: 'tech'},
          },
        },
        created_at: '2026-01-01T00:00:00.000Z',
      });
      vi.mocked(hasLearningAccess).mockResolvedValue(false);

      const response = await handler(new NextRequest(
        'http://localhost/api/learning/lesson?course=data-spreadsheets&number=1',
        {method, headers: {Authorization: 'Bearer synthetic-token'}},
      ));

      expect(hasLearningAccess).toHaveBeenCalledWith(learnerId, 'data-spreadsheets');
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({error: 'Active course access is required.'});
      expect(from).not.toHaveBeenCalled();
    },
  );
});
