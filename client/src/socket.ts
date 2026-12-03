import { io, Socket } from 'socket.io-client';
import { auth } from './firebase';

export const socket: Socket = io('/', {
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
