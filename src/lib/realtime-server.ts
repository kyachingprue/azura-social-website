export async function emitToUser(userId: string, event: string, data?: unknown) {
  const secret = process.env.INTERNAL_REALTIME_SECRET ?? process.env.SOCKET_TOKEN_SECRET;
  if (!secret) return;
  await fetch(`${process.env.APP_URL ?? 'http://localhost:3000'}/__internal/realtime`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-realtime-secret': secret,
    },
    body: JSON.stringify({userId, event, data}),
  }).catch(() => undefined);
}
