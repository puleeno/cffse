import type { PagesContext } from '../../_types';
import { getSessionUser } from './_shared';

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  const configured = Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD);
  const user = await getSessionUser(request, env);
  return Response.json({
    authenticated: Boolean(user),
    user,
    needsSetup: !configured,
    authScheme: 'paseto-v4-local',
  });
}
