import { io } from 'socket.io-client';
import { getAuthToken } from './api';

const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

let socketInstance = null;

export function getSocket() {
  if (!API_URL) return null;
  const token = getAuthToken();
  if (!token) return null;

  if (!socketInstance) {
    socketInstance = io(API_URL, {
      auth: { token },
      autoConnect: true,
    });
  } else {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
