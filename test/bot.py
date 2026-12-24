"""Deneme arkadaşı: odaya katılır, söylenen noktada durur ya da yürür. Kullanım: bot.py ODA [ad] [x z] [saniye]"""
import asyncio, base64, json, math, os, struct, sys

async def main(oda, ad="Can", x=1.5, z=5.0, sn=600.0, port=3099):
    r, w = await asyncio.open_connection("127.0.0.1", port)
    w.write(f"GET /ws HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
    await r.readuntil(b"\r\n\r\n")
    def yolla(m):
        b, k = json.dumps(m).encode(), os.urandom(4)
        w.write((bytes([129, 128 | len(b)]) if len(b) < 126 else bytes([129, 254]) + struct.pack(">H", len(b))) + k + bytes(c ^ k[i % 4] for i, c in enumerate(b)))
    async def oku():
        while await r.read(65536):
            pass
    yolla({"t": "gir", "ad": ad, "oda": oda, "renk": 1})
    o = asyncio.create_task(oku())
    for i in range(int(sn * 12)):
        t = i / 12
        yolla({"t": "p", "x": x + math.sin(t * .5) * .8, "z": z, "y": math.sin(t * .3) * .6, "p": 0, "f": 4 | 8, "m": 0})
        if i % 60 == 30: yolla({"t": "v"})
        await asyncio.sleep(1 / 12)
        if o.done(): break

a = sys.argv[1:]
asyncio.run(main(a[0], *(a[1:2] or ["Can"]), *(map(float, a[2:5]))))
