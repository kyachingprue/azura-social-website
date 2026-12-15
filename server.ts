import {createServer} from 'node:http';
import {readFile, rm} from 'node:fs/promises';
import {parse} from 'node:url';
import {join} from 'node:path';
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
});

interface DevLock {
  pid?: number;
  port?: number;
  hostname?: string;
  appUrl?: string;
}

function isProcessRunning(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function isAzuraServerReady() {
  try {
    const response = await fetch(`http://localhost:${port}/login`, {
      signal: AbortSignal.timeout(1_500),
    });
    return response.ok && response.headers.get('x-powered-by') === 'Next.js';
  } catch {
    return false;
  }
}

async function prepareDevelopmentServer() {
  if (!dev) return;

  let lock: DevLock | undefined;
  try {
    lock = JSON.parse(await readFile(devLockPath, 'utf8')) as DevLock;
  } catch {
    lock = undefined;
  }

  if (lock?.pid && isProcessRunning(lock.pid)) {
    if (await isAzuraServerReady()) {
      console.log(`Azura Social is already running at ${appUrl}`);
      process.exit(0);
    }

    console.log(`Stopping stale Next.js process ${lock.pid}...`);
    process.kill(lock.pid, 'SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }

  await rm(devLockPath, {force: true});
}

async function main() {
  await prepareDevelopmentServer();
  await app.prepare();

  const server = createServer(async (request, response) => {
    try {
      const parsedUrl = parse(request.url ?? '/', true);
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

  io.on('connection', (socket) => {
    socket.on('conversation:join', async (conversationId: unknown) => {
      if (typeof conversationId !== 'string') return;
      const participant = await prisma.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId,
            userId: socket.data.userId,
          },
        },
        select: {conversationId: true},
      });
      if (participant) {
        await socket.join(conversationId);
      }
    });

    socket.on('message:create', async (payload: unknown) => {
      const result = messageSchema.safeParse(payload);
      if (!result.success) {
        socket.emit('message:error', {message: 'Invalid message.'});
        return;
      }

      const participant = await prisma.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId: result.data.conversationId,
            userId: socket.data.userId,
          },
        },
        select: {conversationId: true},
      });
      if (!participant) {
        socket.emit('message:error', {message: 'Conversation not found.'});
        return;
      }

      const message = await prisma.message.create({
        data: {
          conversationId: result.data.conversationId,
          senderId: socket.data.userId,
          body: result.data.body,
        },
        include: {
          sender: {
            select: {id: true, name: true, username: true, image: true},
          },
        },
      });
      io.to(result.data.conversationId).emit('message:new', message);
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
