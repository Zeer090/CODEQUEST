// EventBridge.js - Decoupled Pub/Sub event bridge between Phaser and React
class EventBridge {
  constructor() {
    this.listeners = new Map();
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`Error in event handler for ${event}:`, err);
        }
      });
    }
    // Also dispatch to window for external integrations
    window.dispatchEvent(new CustomEvent(`codequest:${event}`, { detail: data }));
  }
}

export const eventBridge = new EventBridge();
export default eventBridge;
