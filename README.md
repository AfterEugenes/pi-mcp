# pi-minimal-mcp

Zero-dependency minimal stdio MCP server for [Pi](https://github.com/earendil-works/pi).

Exposes:
- `get_time`: Current UTC and local timestamp
- `scratchpad_get`: Read key(s) from `~/.pi/agent/mcp-scratchpad.json`
- `scratchpad_set`: Write a key/value pair to `~/.pi/agent/mcp-scratchpad.json`

## Configure in `~/.pi/agent/mcp.json`

```json
{
  "mcpServers": {
    "minimal": {
      "command": "node",
      "args": ["~/.pi/agent/extensions/pi-minimal-mcp/server.mjs"],
      "description": "Minimal local time and scratchpad MCP server"
    }
  }
}
```
# pi-mcp
