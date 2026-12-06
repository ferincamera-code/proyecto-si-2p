// Connection state (HU-11): NetInfo tells when the phone has no network.
import NetInfo from '@react-native-community/netinfo';

let online = true;
const listeners = new Set();

NetInfo.addEventListener((state) => {
  const next = state.isConnected !== false;
  if (next !== online) {
    online = next;
    listeners.forEach((fn) => fn(online));
  }
});

export const network = {
  isOnline: () => online,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
