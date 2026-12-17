import {createServer} from 'node:http';
import {readFile, rm} from 'node:fs/promises';
import {parse} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import jwt from 'jsonwebtoken';
import next from 'next';
import {Server} from 'socket.io';
import {z} from 'zod';
import {prisma} from '@/src/lib/prisma';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST ?? '0.0.0.0';
const port = Number(process.env.PORT ?? 3000);
const appUrl = process.env.APP_URL ?? `http://localhost:${port}`;
const app = next({dev, hostname, port});
const handle = app.getRequestHandler();
const devLockPath = join(process.cwd(), '.next', 'dev', 'lock');

const messageSchema = z.object({
  conversationId: z.string().cuid(),
  body: z.string().trim().min(1).max(4000),
  clientId: z.string().max(100).optional(),
});

async function isPortResponding() {
  try {
    await fetch(`http://localhost:${port}/login`, {
      signal: AbortSignal.timeout(1_500),
    });
    return true;
  } catch {
    return false;
  }
}

function getWindowsListeningPids() {
  if (process.platform !== 'win32') return [];
  try {
    const output = execFileSync('netstat.exe', ['-ano', '-p', 'tcp'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    const pids = new Set<number>();
    for (const line of output.split(/\r?\n/)) {
      const columns = line.trim().split(/\s+/);
      if (
        columns[0] === 'TCP' &&
        columns[3] === 'LISTENING' &&
        columns[1]?.endsWith(`:${port}`)
      ) {
        const pid = Number(columns[4]);
        if (Number.isInteger(pid) && pid > 0) pids.add(pid);
      }
    }
    return [...pids];
  } catch {
    return [];
  }
}

function stopWindowsServer(pids: number[]) {
  for (const pid of pids) {
    try {
      execFileSync('taskkill.exe', ['/PID', String(pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      });
    } catch {
      // The process may exit between netstat and taskkill.
    }
  }
}

async function waitUntilPortIsAvailable(timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!(await isPortResponding())) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function prepareDevelopmentServer() {
  if (!dev) return;
  let lockPid: number | undefined;
  try {
    const lock = JSON.parse(await readFile(devLockPath, 'utf8')) as {pid?: number};
    if (Number.isInteger(lock.pid) && (lock.pid ?? 0) > 0) lockPid = lock.pid;
  } catch {
    lockPid = undefined;
  }

  const listeningPids = getWindowsListeningPids();
  const pidsToStop = [...new Set([...(lockPid ? [lockPid] : []), ...listeningPids])];
  if (pidsToStop.length > 0) {
    console.log(`Restarting Azura Social at ${appUrl}...`);
    stopWindowsServer(pidsToStop);
    await waitUntilPortIsAvailable();
  }
  await rm(devLockPath, {force: true});
}

async function main() {
  await prepareDevelopmentServer();
  await app.prepare();

  const server = createServer(async (request, response) => {
    response.setHeader('x-azura-server', '1');
    try {
      const parsedUrl = parse(request.url ?? '/', true);
      if (parsedUrl.pathname === '/__internal/realtime' && request.method === 'POST') {
        const secret = process.env.INTERNAL_REALTIME_SECRET ?? process.env.SOCKET_TOKEN_SECRET;
        if (!secret || request.headers['x-realtime-secret'] !== secret) {
          response.statusCode = 401;
          response.end('Unauthorized');
          return;
        }
        let body = '';
        for await (const chunk of request) body += chunk;
        const payload = JSON.parse(body) as {userId?: string; event?: string; data?: unknown};
        if (!payload.userId || !payload.event) {
          response.statusCode = 400;
          response.end('Invalid payload');
          return;
        }
        io.to(`user:${payload.userId}`).emit(payload.event, payload.data);
        response.statusCode = 202;
        response.end('Accepted');
        return;
      }
      await handle(request, response, parsedUrl);
    } catch (error) {
      console.error('Next.js request failed.', error);
      response.statusCode = 500;
      response.end('Internal Server Error');
    }
  });

  const io = new Server(server, {
    cors: {
      origin: appUrl,
      credentials: true,
    },
  });

  io.use((socket, nextMiddleware) => {
    const token = socket.handshake.auth.token;
    const secret = process.env.SOCKET_TOKEN_SECRET;
    if (typeof token !== 'string' || !secret || secret.length < 32) {
      nextMiddleware(new Error('Unauthorized'));
      return;
    }

    try {
      const payload = jwt.verify(token, secret, {
        issuer: 'azura-social',
        audience: 'azura-realtime',
      });
      if (typeof payload.sub !== 'string') {
        nextMiddleware(new Error('Unauthorized'));
        return;
      }
      socket.data.userId = payload.sub;
      nextMiddleware();
    } catch {
      nextMiddleware(new Error('Unauthorized'));
    }
  });

  const onlineUsers = new Map<string, number>();

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    void socket.join(`user:${userId}`);
    onlineUsers.set(userId, (onlineUsers.get(userId) ?? 0) + 1);
    socket.emit('presence:state', [...onlineUsers.keys()]);
    socket.broadcast.emit('presence:online', {userId});
    socket.on('presence:request', () => {
      socket.emit('presence:state', [...onlineUsers.keys()]);
    });
    void prisma.conversationParticipant
      .findMany({
        where: {userId},
        select: {conversationId: true},
      })
      .then((participants) =>
        Promise.all(
          participants.map(({conversationId}) => socket.join(conversationId))
        )
      )
      .catch((error) => {
        console.error('Unable to subscribe to user conversations.', error);
      });

    socket.on('conversation:join', async (conversationId: unknown) => {
      if (typeof conversationId !== 'string') return;
      try {
        const participant = await prisma.conversationParticipant.findUnique({
          where: {
            conversationId_userId: {
              conversationId,
              userId,
            },
          },
          select: {conversationId: true},
        });
        if (participant) {
          await socket.join(conversationId);
        }
      } catch (error) {
        console.error('Unable to join realtime conversation.', error);
        socket.emit('message:error', {message: 'Unable to join this conversation.'});
      }
    });

    socket.on('message:create', async (payload: unknown) => {
      const result = messageSchema.safeParse(payload);
      if (!result.success) {
        socket.emit('message:error', {message: 'Invalid message.'});
        return;
      }

      try {
        const conversation = await prisma.conversation.findUnique({
          where: {id: result.data.conversationId},
          select: {
            participants: {
              select: {userId: true},
            },
          },
        });
        if (
          !conversation?.participants.some(
            (participant) => participant.userId === userId
          )
        ) {
          socket.emit('message:error', {message: 'Conversation not found.'});
          return;
        }

        const participantIds = conversation.participants
          .map((participant) => participant.userId)
          .filter((participantId) => participantId !== userId);
        const acceptedFollowers = await prisma.follow.findMany({
          where: {
            followingId: userId,
            followerId: {in: participantIds},
            status: 'ACCEPTED',
          },
          select: {followerId: true},
        });
        if (acceptedFollowers.length !== participantIds.length) {
          socket.emit('message:error', {
            message: 'You can only message users who follow you.',
            clientId: result.data.clientId,
          });
          return;
        }

        const [message] = await prisma.$transaction([
          prisma.message.create({
            data: {
              conversationId: result.data.conversationId,
              senderId: userId,
              body: result.data.body,
            },
            include: {
              sender: {
                select: {
                  id: true,
                  name: true,
                  username: true,
                  image: true,
                  isVerified: true,
                  role: true,
                },
              },
            },
          }),
          prisma.conversation.update({
            where: {id: result.data.conversationId},
            data: {updatedAt: new Date()},
          }),
        ]);
        const payload = {...message, clientId: result.data.clientId};
        io.to(result.data.conversationId).emit('message:new', payload);
        socket.emit('message:new', payload);
      } catch (error) {
        console.error('Unable to save realtime message.', error);
        socket.emit('message:error', {
          message: 'Unable to send this message.',
          clientId: result.data.clientId,
        });
      }
    });

    socket.on('disconnect', () => {
      const connections = onlineUsers.get(userId) ?? 0;
      if (connections <= 1) {
        onlineUsers.delete(userId);
        socket.broadcast.emit('presence:offline', {userId});
      } else {
        onlineUsers.set(userId, connections - 1);
      }
    });
  });

  server.listen(port, hostname, () => {
    console.log(`Azura Social ready at ${appUrl}`);
  });
}

void main().catch((error) => {
  console.error('Azura Social failed to start.', error);
  process.exitCode = 1;
});
