// Object factory for Durable Objects
// - Hanldes discovery of durable object classes on this machine
// - Facilitates communication from bootstrapper to durable objects

import { argv } from 'process';
import { readFileSync } from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import {WebSocket, WebSocketServer} from 'ws';
import {fork} from 'child_process';

let manifest_path;
let port;

if (argv.indexOf('--manifest') > -1) {
    manifest_path = argv[argv.indexOf('--manifest') + 1];
}
if (argv.indexOf('--port') > -1) {
    port = argv[argv.indexOf('--port') + 1];
}

manifest_path = path.resolve(manifest_path);

const manifest = JSON.parse(readFileSync(manifest_path).toString());

// Registry
const registry = {};

function spawnDurableObject(class_name, object_name) {
    // Find path to the entrypoint
    const entrypoint_path = path.join(path.dirname(manifest_path), manifest.classes.find(c => c.name === class_name).entrypoint);

    const random_port = 5002;//Math.floor(Math.random() * (65535 - 1024) + 1024);

    // Spawn the entrypoint
    const child = fork(entrypoint_path, 
        ['--manifest', manifest_path, '--class', class_name, '--name', object_name, '--port', random_port]);
    child.port = random_port;

    if (!registry[class_name]) {
        registry[class_name] = {};
    }

    registry[class_name][object_name] = child;
}

async function command(class_name, object_name, command, data) {
    if (!registry[class_name] || !registry[class_name][object_name]) {
        spawnDurableObject(class_name, object_name);
    }

    setTimeout(() => {
        const child = registry[class_name][object_name];
        const ws = new WebSocket(`ws://127.0.0.1:${child.port}`);

        ws.on('error', function error(err) {
            console.log(err);
        });

        ws.on('open', function open() {
            ws.on('message', function incoming(message) {
                const data = JSON.parse(message);
                console.log(data);

                ws.terminate();
            });

            ws.send(JSON.stringify({
                class: class_name,
                object: object_name,
                command: command,
                data: data
            }));
        });
    }, 1000);
}

command('TestDurableObject', 'test', 'increment');