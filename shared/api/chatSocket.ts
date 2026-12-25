import { isRecord, type RecordValue } from "./types.ts";

// Each app supplies its own installed STOMP Client (Metro and Vite have separate node_modules).
type ClientOptions = {
    brokerURL: string;
    connectHeaders: { Authorization: string };
    reconnectDelay: number;
    connectionTimeout: number;
    heartbeatIncoming: number;
    heartbeatOutgoing: number;
    onConnect: () => void;
    onWebSocketClose: () => void;
};
interface Transport {
    activate(): void;
    deactivate(): Promise<void>;
    subscribe(destination: string, receive: (frame: { body: string }) => void): unknown;
    publish(frame: { destination: string; body: string; headers: Record<string, string> }): void;
}
type Listener = (type: string, data: RecordValue) => void;
type Reply = (data: RecordValue | null, error?: string) => void;
export type PeerState = { online?: boolean; typing?: boolean };

export class ChatSocket {
    private client?: Transport;
    private listeners = new Set<Listener>();
    private pending = new Map<string, Reply>();
    private sequence = 0;
    private lastTyping = 0;
    private stopTyping?: ReturnType<typeof setTimeout>;
    connected = false;

    listen(listener: Listener) {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    }

    private emit(type: string, data: RecordValue = {}) {
        for (const listener of this.listeners) listener(type, data);
    }

    connect(base: string, token: string, create: (options: ClientOptions) => Transport) {
        if (this.client || !token || !base) return;
        const client = create({
            brokerURL: base.replace(/^http/, "ws").replace(/\/$/, "") + "/ws",
            connectHeaders: { Authorization: "Bearer " + token },
            reconnectDelay: 5000, connectionTimeout: 10000,
            heartbeatIncoming: 15000, heartbeatOutgoing: 15000,
            onConnect: () => {
                if (client !== this.client) return;
                client.subscribe("/user/queue/chat", frame => {
                    if (client !== this.client) return;
                    let event: unknown;
                    try { event = JSON.parse(frame.body); } catch { return; }
                    if (!isRecord(event) || typeof event.type !== "string") return;
                    if (event.type === "error" || event.type === "ack") {
                        const reply = this.pending.get(String(event.requestId));
                        if (event.type === "error") reply?.(null, String(event.error));
                        else if (isRecord(event.data)) reply?.(event.data);
                    } else if (isRecord(event.data)) this.emit(event.type, event.data);
                });
                this.connected = true;
                this.emit("connected");
            },
            onWebSocketClose: () => {
                if (client === this.client) this.disconnected();
            },
        });
        this.client = client;
        client.activate();
    }

    private disconnected(error?: string) {
        this.connected = false;
        this.lastTyping = 0;
        clearTimeout(this.stopTyping);
        for (const reply of this.pending.values()) reply(null, error);
        this.emit("disconnected");
    }

    close(endSession = false) {
        const client = this.client;
        this.client = undefined;
        this.disconnected(endSession ? "Phiên chat đã kết thúc." : undefined);
        void client?.deactivate();
    }

    private publish(data: RecordValue) {
        if (!this.connected || !this.client) return false;
        try {
            this.client.publish({ destination: "/app/chat", headers: { "content-type": "application/json" },
                body: JSON.stringify(data) });
            return true;
        } catch { return false; }
    }

    // Null indicates a transport failure. Only this case permits a REST retry with the same key.
    request(action: "send" | "read", conversationId: string, body: RecordValue) {
        return new Promise<RecordValue | null>((resolve, reject) => {
            const requestId = String(++this.sequence);
            const finish: Reply = (data, error) => {
                clearTimeout(timeout);
                this.pending.delete(requestId);
                if (error) reject(new Error(error));
                else resolve(data);
            };
            const timeout = setTimeout(() => finish(null), 5000);
            this.pending.set(requestId, finish);
            if (!this.publish({ ...body, action, conversationId, requestId })) finish(null);
        });
    }

    typing(conversationId: string, active: boolean) {
        if (!this.connected) return;
        clearTimeout(this.stopTyping);
        if (active) {
            this.stopTyping = setTimeout(() => this.typing(conversationId, false), 2000);
            if (Date.now() - this.lastTyping < 1200) return;
        } else if (!this.lastTyping) return;
        this.lastTyping = active ? Date.now() : 0;
        this.publish({ action: "typing", conversationId, typing: active });
    }

    watch(conversationId: string, peerId: string, update: (state: PeerState) => void) {
        let state: PeerState = {};
        let expire: ReturnType<typeof setTimeout>;
        const subscribe = () => this.publish({ action: "watch", conversationId });
        update(state);
        subscribe();
        const off = this.listen((type, data) => {
            if (type === "connected") subscribe();
            if (type === "disconnected") update(state = {});
            if (data.userId !== peerId) return;
            if (type === "presence") {
                const online = Boolean(data.online);
                update(state = { online, typing: online && state.typing });
            }
            if (type === "typing") {
                clearTimeout(expire);
                update(state = { ...state, typing: Boolean(data.typing) });
                expire = setTimeout(() => update(state = { ...state, typing: false }), 4000);
            }
        });
        return () => {
            clearTimeout(expire);
            off();
            this.typing(conversationId, false);
            this.publish({ action: "unwatch" });
        };
    }
}
