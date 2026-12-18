// Entrypoint for the Durable Object
// - Always gets called with path to manifest.json, class and name
// - Spawns named durable object
// - Facilitates command execution on the named durable objects

import { argv } from 'process';
import { readFileSync } from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import {WebSocketServer} from 'ws';

let manifest_path;
let class_name;
let object_name;
let port;

if (argv.indexOf('--manifest') > -1) {
    manifest_path = argv[argv.indexOf('--manifest') + 1];
}
if (argv.indexOf('--class') > -1) {
    class_name = argv[argv.indexOf('--class') + 1];
}
if (argv.indexOf('--name') > -1) {
    object_name = argv[argv.indexOf('--name') + 1];
}
if (argv.indexOf('--port') > -1) {
    port = argv[argv.indexOf('--port') + 1];
}
port = 5002;
manifest_path = path.resolve(manifest_path);

const manifest = JSON.parse(readFileSync(manifest_path).toString());

// Find path to the class
const class_path = path.join(path.dirname(manifest_path), manifest.classes.find(c => c.name === class_name).path);

// Spawn the class
const module = await import(pathToFileURL(class_path).href);
const TestDurableObject = module.default;

const object = new TestDurableObject();

// Spawn websocket server
const wss = new WebSocketServer({ port, host: '127.0.0.1' });
wss.on('connection', function connection(ws) {
    ws.on('message', function incoming(message) {
        const data = JSON.parse(message);
        
        ws.send(JSON.stringify({received: data}));
    });
});
