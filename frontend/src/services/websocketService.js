import SockJS from 'sockjs-client/dist/sockjs';
import { Client } from '@stomp/stompjs';

class WebSocketService {
  constructor() {
    this.client = null;
    this.subscriptions = {};
    this.onConnectCallbacks = [];
    this.isConnecting = false;
  }

  connect(onConnectCallback) {
    if (this.client && this.client.connected) {
      if (onConnectCallback) onConnectCallback();
      return;
    }

    if (onConnectCallback) {
      this.onConnectCallbacks.push(onConnectCallback);
    }

    if (this.isConnecting) {
      return;
    }

    this.isConnecting = true;

    this.client = new Client({
      webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log('WebSocket connected!');
        this.isConnecting = false;
        this.onConnectCallbacks.forEach(cb => cb());
        this.onConnectCallbacks = []; // clear callbacks after executing
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame.headers['message']);
        this.isConnecting = false;
      },
      onDisconnect: () => {
        console.log('WebSocket disconnected');
        this.isConnecting = false;
      },
    });

    this.client.activate();
  }

  subscribe(topic, callback) {
    if (!this.client || !this.client.connected) {
      console.warn('WebSocket not connected, cannot subscribe to:', topic);
      return null;
    }

    // Unsubscribe existing subscription for same topic
    if (this.subscriptions[topic]) {
      this.subscriptions[topic].unsubscribe();
    }

    const subscription = this.client.subscribe(topic, (message) => {
      try {
        const data = JSON.parse(message.body);
        callback(data);
      } catch {
        callback(message.body);
      }
    });

    this.subscriptions[topic] = subscription;
    return subscription;
  }

  unsubscribe(topic) {
    if (this.subscriptions[topic]) {
      this.subscriptions[topic].unsubscribe();
      delete this.subscriptions[topic];
    }
  }

  disconnect() {
    if (this.client) {
      Object.keys(this.subscriptions).forEach((topic) => {
        this.subscriptions[topic].unsubscribe();
      });
      this.subscriptions = {};
      this.client.deactivate();
      this.client = null;
    }
  }
}

// Singleton
const wsService = new WebSocketService();
export default wsService;
