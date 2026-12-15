import {io, type Socket} from 'socket.io-client';

let socket: Socket | undefined;

export function connectRealtime(token: string) {
  if (socket?.connected) return socket;

  socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? window.location.origin, {
    auth: {token},
    transports: ['websocket'],
    autoConnect: true,
  });
  return socket;
}

export function getRealtimeSocket() {
  return socket;
}
