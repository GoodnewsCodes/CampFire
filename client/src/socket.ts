import { io, Socket } from 'socket.io-client';
import { auth } from './firebase';

const SOCKET_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '') || '/';

export const socket: Socket = io(SOCKET_URL, {
  autoConnect: false,
});

export async function connectAuthenticatedSocket(): Promise<void> {
  const user = auth?.currentUser;
  if (!user) return;
  const token = await user.getIdToken();
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectSocket(): void {
  if (socket.connected) {
    socket.disconnect();
  }
}
