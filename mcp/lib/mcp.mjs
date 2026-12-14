// A small MCP server over stdio: JSON-RPC 2.0, one message per line (the MCP "stdio" transport).
// No dependencies. It answers initialize, ping, tools/list, tools/call, resources/list, resources/read and
// resources/templates/list, takes notifications/cancelled, and sends notifications/progress when a call asks for it.
// Nothing but protocol messages goes to stdout; anything else goes to stderr.

export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']; // newest first

export class ToolError extends Error {} // a problem the caller can fix (a wrong path, no song yet): reported as the tool's result, not as a protocol error

export function createServer({ name, title, version, instructions, tools, resources = [], input = process.stdin, output = process.stdout, log = m => process.stderr.write(m + '\n') }) {
  const byName = new Map(tools.map(t => [t.name, t]));
  const running = new Map(); // request id -> AbortController (notifications/cancelled)
  let buffer = '', closed = false, initialized = false;
  const send = msg => { if (!closed) output.write(JSON.stringify(msg) + '\n'); };
  const reply = (id, result) => send({ jsonrpc: '2.0', id, result });
  const fail = (id, code, message, data) => send({ jsonrpc: '2.0', id, error: data === undefined ? { code, message } : { code, message, data } });

  async function call(msg) {
    const p = msg.params || {};
    switch (msg.method) {
      case 'initialize': {
        const asked = p.protocolVersion;
        initialized = true;
        return {
          protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
          capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
          serverInfo: { name, title, version },
          instructions,
        };
      }
      case 'ping': return {};
      case 'tools/list':
        return { tools: tools.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })) };
      case 'tools/call': {
        const tool = byName.get(p.name);
        if (!tool) throw Object.assign(new Error(`Unknown tool: ${p.name}`), { code: -32602 });
        const ac = new AbortController(); running.set(msg.id, ac);
        const token = p._meta && p._meta.progressToken;
        const progress = token === undefined ? () => {} : (done, total, message) =>
          send({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: token, progress: done, total, message } });
        try {
          const out = await tool.run(p.arguments || {}, { signal: ac.signal, progress });
          return toResult(out);
        } catch (e) {
          if (e instanceof ToolError || (e && e.name === 'AbortError')) return { content: [{ type: 'text', text: String(e.message || e) }], isError: true };
          log(`[lyra] ${p.name} failed: ${e && e.stack || e}`);
          return { content: [{ type: 'text', text: `Something went wrong in ${p.name}: ${e && e.message || e}` }], isError: true };
        } finally { running.delete(msg.id); }
      }
      case 'resources/list':
        return { resources: resources.map(({ uri, name, title, description, mimeType }) => ({ uri, name, title, description, mimeType })) };
      case 'resources/templates/list': return { resourceTemplates: [] };
      case 'resources/read': {
        const r = resources.find(x => x.uri === p.uri);
        if (!r) throw Object.assign(new Error(`Unknown resource: ${p.uri}`), { code: -32002 });
        return { contents: [{ uri: r.uri, mimeType: r.mimeType, text: await r.read() }] };
      }
      default:
        throw Object.assign(new Error(`Method not found: ${msg.method}`), { code: -32601 });
    }
  }

  function onMessage(msg) {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') return fail(null, -32600, 'Invalid request');
    if (msg.method === undefined) return; // a response to something we never send
    if (msg.id === undefined || msg.id === null) { // a notification
      if (msg.method === 'notifications/cancelled') { const ac = running.get(msg.params && msg.params.requestId); if (ac) ac.abort(); }
      return;
    }
    call(msg).then(r => reply(msg.id, r), e => fail(msg.id, typeof e.code === 'number' ? e.code : -32603, String(e && e.message || e)));
  }

  function onData(chunk) {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).replace(/\r$/, ''); buffer = buffer.slice(nl + 1);
      if (!line.trim()) continue;
      let msg; try { msg = JSON.parse(line); } catch (e) { fail(null, -32700, 'Parse error'); continue; }
      if (Array.isArray(msg)) msg.forEach(onMessage); else onMessage(msg);
    }
  }

  input.setEncoding('utf8');
  input.on('data', onData);
  return { close() { closed = true; input.off('data', onData); }, get initialized() { return initialized; }, onEnd: f => input.on('end', f) };
}

// a tool's return value -> an MCP result: a string is text; an object { text, images: [{ data, mimeType }] } adds pictures;
// anything else is shown as JSON
function toResult(out) {
  if (typeof out === 'string') return { content: [{ type: 'text', text: out }] };
  if (out && (out.text !== undefined || out.images)) {
    const content = [];
    if (out.text !== undefined) content.push({ type: 'text', text: typeof out.text === 'string' ? out.text : JSON.stringify(out.text, null, 1) });
    for (const im of out.images || []) content.push({ type: 'image', data: im.data, mimeType: im.mimeType });
    return { content };
  }
  return { content: [{ type: 'text', text: JSON.stringify(out, null, 1) }] };
}
