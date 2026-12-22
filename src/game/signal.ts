type Kind = "offer" | "answer" | "ice";

type Sig = { id: number; from: string; to: string; kind: Kind; payload: unknown; at: number };

type Room = {
  peers: Map<string, { id: string; name: string; seen: number }>;
  sigs: Sig[];
  next: number;
  hostId: string | null;
};

const rooms = new Map<string, Room>();
const PEER_TTL = 25_000;
const SIG_TTL = 60_000;

function roomOf(id: string) {
  const key = id.slice(0, 40);
  let room = rooms.get(key);
  if (!room) {
    room = { peers: new Map(), sigs: [], next: 1, hostId: null };
    rooms.set(key, room);
  }
  return room;
}

function sweep(now: number) {
  for (const [id, room] of rooms) {
    for (const [pid, peer] of room.peers) {
      if (now - peer.seen > PEER_TTL) room.peers.delete(pid);
    }
    room.sigs = room.sigs.filter((s) => now - s.at < SIG_TTL);
    if (room.peers.size === 0 && room.sigs.length === 0) rooms.delete(id);
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** Room relay for browser-to-browser play. Both players must hit this same server. */
export async function handleRtc(req: Request): Promise<Response> {
  const now = Date.now();
  sweep(now);
  const url = new URL(req.url);
  if (req.method === "GET") {
    const roomId = url.searchParams.get("room") ?? "";
    const peer = url.searchParams.get("peer") ?? "";
    const name = url.searchParams.get("name") ?? "";
    const since = Number(url.searchParams.get("since") ?? "0");
    if (!roomId || !peer) return json({ peers: [], signals: [] });
    const room = roomOf(roomId);
    room.peers.set(peer, { id: peer, name: name.slice(0, 24), seen: now });
    if (!room.hostId || !room.peers.has(room.hostId)) room.hostId = peer;
    const signals = room.sigs.filter((s) => s.to === peer && s.id > since);
    return json({
      host: room.hostId,
      peers: [...room.peers.values()].map((p) => ({ id: p.id, name: p.name })),
      signals: signals.map((s) => ({ id: s.id, from: s.from, kind: s.kind, payload: s.payload })),
    });
  }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: {
    op?: string;
    room?: string;
    peer?: string;
    from?: string;
    to?: string;
    kind?: Kind;
    payload?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return json({ error: "json" }, 400);
  }
  const roomId = body.room ?? "";
  if (!roomId) return json({ ok: false }, 400);
  const room = roomOf(roomId);
  if (body.op === "leave") {
    if (body.peer) room.peers.delete(body.peer);
    return json({ ok: true });
  }
  if (body.op === "signal" && body.from && body.to && body.kind) {
    const sig: Sig = {
      id: room.next++,
      from: body.from,
      to: body.to,
      kind: body.kind,
      payload: body.payload,
      at: now,
    };
    room.sigs.push(sig);
    if (room.sigs.length > 240) room.sigs.splice(0, room.sigs.length - 240);
    return json({ ok: true, id: sig.id });
  }
  return json({ ok: false }, 400);
}
