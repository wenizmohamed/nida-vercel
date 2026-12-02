import { EventEmitter } from "events";
import type { Order } from "./types";

export interface RealtimeOrderEvent {
  type: "order.created" | "order.updated" | "order.ring" | "order.picked_up";
  tenantId: string;
  branchId: string;
  orderId: string;
  order: Order;
  timestamp: string;
}

const globalForRealtime = globalThis as unknown as { __baldourBus?: EventEmitter };

function getBus(): EventEmitter {
  if (!globalForRealtime.__baldourBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(500);
    globalForRealtime.__baldourBus = emitter;
  }
  return globalForRealtime.__baldourBus;
}

export function publishOrderEvent(event: RealtimeOrderEvent): void {
  const bus = getBus();
  bus.emit(`order:${event.orderId}`, event);
  bus.emit(`branch:${event.branchId}`, event);
  bus.emit(`tenant:${event.tenantId}`, event);
}

export function subscribeChannel(
  channel: string,
  handler: (event: RealtimeOrderEvent) => void
): () => void {
  const bus = getBus();
  bus.on(channel, handler);
  return () => {
    bus.off(channel, handler);
  };
}
