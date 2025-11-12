type EventCallback<T = any> = (data: T) => void;

export default class EventEmitter {
  private static _instance: EventEmitter | null = null;
  private events = new Map<string, Set<EventCallback>>();

  static getInstance(): EventEmitter {
    if (!EventEmitter._instance) EventEmitter._instance = new EventEmitter();
    return EventEmitter._instance;
  }

  on(event: string, cb: EventCallback) {
    if (!this.events.has(event)) this.events.set(event, new Set());
    this.events.get(event)!.add(cb);
  }

  off(event: string, cb: EventCallback) {
    this.events.get(event)?.delete(cb);
    if (this.events.get(event)?.size === 0) this.events.delete(event);
  }

  emit(event: string, data?: any) {
    const set = this.events.get(event);
    if (!set) return;
    for (const cb of Array.from(set)) {
      try { cb(data); } catch (e) { console.error('Event handler error', e); }
    }
  }

  once(event: string, cb: EventCallback) {
    const wrapper = (data: any) => { cb(data); this.off(event, wrapper); };
    this.on(event, wrapper);
  }

  clear(event?: string) {
    if (event) this.events.delete(event);
    else this.events.clear();
  }

  listenerCount(event: string) { return this.events.get(event)?.size || 0; }
}
