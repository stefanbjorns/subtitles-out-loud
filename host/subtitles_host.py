#!/usr/bin/python3
"""Helper for Subtitles Out Loud.

The browser sends text here (native messaging) and this program speaks it with
`say`, which has access to the Premium/Enhanced macOS voices.
"""
import json
import re
import struct
import subprocess
import sys
import threading

lock = threading.Lock()
current = None  # (id, Popen)


def send(msg):
    data = json.dumps(msg).encode('utf-8')
    with lock:
        sys.stdout.buffer.write(struct.pack('=I', len(data)))
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()


def read():
    raw = sys.stdin.buffer.read(4)
    if len(raw) < 4:
        return None
    length = struct.unpack('=I', raw)[0]
    return json.loads(sys.stdin.buffer.read(length).decode('utf-8'))


def voices():
    out = subprocess.run(['say', '-v', '?'], capture_output=True, text=True).stdout
    result = []
    for line in out.splitlines():
        m = re.match(r'^(.+?)\s+([a-z]{2}_[A-Z0-9]+)\s+#', line)
        if m and m.group(2).startswith('en_'):
            result.append({'name': m.group(1).strip(), 'lang': m.group(2)})
    return result


def stop():
    global current
    if current:
        current[1].terminate()
        current = None


def speak(msg):
    global current
    stop()
    cmd = ['say', '-r', str(int(180 * float(msg.get('rate', 1.0))))]
    if msg.get('voice'):
        cmd += ['-v', msg['voice']]
    cmd += ['--', msg.get('text', '')]
    proc = subprocess.Popen(cmd)
    current = (msg.get('id'), proc)

    def wait():
        proc.wait()
        send({'type': 'done', 'id': msg.get('id')})

    threading.Thread(target=wait, daemon=True).start()


def main():
    while True:
        msg = read()
        if msg is None:
            # The browser closed the connection: finish the current phrase.
            if current:
                current[1].wait()
            return
        kind = msg.get('type')
        if kind == 'speak':
            speak(msg)
        elif kind == 'stop':
            stop()
        elif kind == 'voices':
            send({'type': 'voices', 'voices': voices()})
        elif kind == 'ping':
            send({'type': 'pong'})


if __name__ == '__main__':
    main()
