#!/usr/bin/env node
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as readline from "node:readline";

const SCRATCHPAD_FILE = path.join(os.homedir(), ".pi", "agent", "mcp-scratchpad.json");

function readPad() {
	try {
		return JSON.parse(fs.readFileSync(SCRATCHPAD_FILE, "utf-8"));
	} catch {
		return {};
	}
}

function writePad(data) {
	fs.mkdirSync(path.dirname(SCRATCHPAD_FILE), { recursive: true });
	fs.writeFileSync(SCRATCHPAD_FILE, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
}

const TOOLS = [
	{
		name: "get_time",
		description: "Get the current local and UTC ISO timestamp",
		inputSchema: { type: "object", properties: {} },
	},
	{
		name: "scratchpad_get",
		description: "Read a key (or all keys) from the persistent MCP scratchpad",
		inputSchema: {
			type: "object",
			properties: { key: { type: "string", description: "Optional key name" } },
		},
	},
	{
		name: "scratchpad_set",
		description: "Write a key/value pair into the persistent MCP scratchpad",
		inputSchema: {
			type: "object",
			required: ["key", "value"],
			properties: {
				key: { type: "string" },
				value: { type: "string" },
			},
		},
	},
];

function send(msg) {
	process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", (line) => {
	if (!line.trim()) return;
	let req;
	try {
		req = JSON.parse(line);
	} catch {
		return;
	}
	if (req.id === undefined) return;

	switch (req.method) {
		case "initialize":
			send({
				jsonrpc: "2.0",
				id: req.id,
				result: {
					protocolVersion: "2024-11-05",
					capabilities: { tools: {} },
					serverInfo: { name: "pi-minimal-mcp", version: "0.1.0" },
				},
			});
			break;
		case "ping":
			send({ jsonrpc: "2.0", id: req.id, result: {} });
			break;
		case "tools/list":
			send({ jsonrpc: "2.0", id: req.id, result: { tools: TOOLS } });
			break;
		case "tools/call": {
			const name = req.params?.name;
			const args = req.params?.arguments ?? {};
			if (name === "get_time") {
				const now = new Date();
				send({
					jsonrpc: "2.0",
					id: req.id,
					result: {
						content: [{ type: "text", text: `UTC: ${now.toISOString()} | Local: ${now.toString()}` }],
					},
				});
			} else if (name === "scratchpad_get") {
				const pad = readPad();
				const out = args.key ? JSON.stringify(pad[args.key] ?? null) : JSON.stringify(pad, null, 2);
				send({ jsonrpc: "2.0", id: req.id, result: { content: [{ type: "text", text: out }] } });
			} else if (name === "scratchpad_set") {
				const pad = readPad();
				pad[String(args.key)] = String(args.value);
				writePad(pad);
				send({
					jsonrpc: "2.0",
					id: req.id,
					result: { content: [{ type: "text", text: `Stored ${args.key}` }] },
				});
			} else {
				send({
					jsonrpc: "2.0",
					id: req.id,
					error: { code: -32601, message: `Unknown tool: ${name}` },
				});
			}
			break;
		}
		default:
			send({
				jsonrpc: "2.0",
				id: req.id,
				error: { code: -32601, message: `Method not found: ${req.method}` },
			});
	}
});
