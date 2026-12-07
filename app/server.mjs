import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createClient } from 'redis';

const redis = createClient({
  url: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
  disableOfflineQueue: true,
  socket: { connectTimeout: 3000 },
});
redis.on('error', (error) => console.error('Redis:', error.message));
redis.connect().catch((error) => console.error('Conexão Redis:', error.message));

const key = 'tarefas';
const publicFiles = new Map([
  ['/', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
]);

function json(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = '';
  let tooLarge = false;
  request.setEncoding('utf8');
  for await (const chunk of request) {
    if (tooLarge) continue;
    if (Buffer.byteLength(body) + Buffer.byteLength(chunk) > 4096) {
      tooLarge = true;
      continue;
    }
    body += chunk;
  }
  if (tooLarge) throw Object.assign(new Error('Corpo da requisição muito grande.'), { status: 413 });
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error('Envie um JSON válido.'), { status: 400 });
  }
}

const setDone = `
local value = redis.call('HGET', KEYS[1], ARGV[1])
if not value then return nil end
local task = cjson.decode(value)
task.concluida = ARGV[2] == 'true'
local updated = cjson.encode(task)
redis.call('HSET', KEYS[1], ARGV[1], updated)
return updated
`;

createServer(async (request, response) => {
  const { method } = request;
  const path = request.url.split('?')[0];
  try {
    if (method === 'GET' && publicFiles.has(path)) {
      const [file, type] = publicFiles.get(path);
      const content = await readFile(new URL(`./public/${file}`, import.meta.url));
      response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
      return response.end(content);
    }
    if (method === 'GET' && path === '/health') {
      await redis.ping();
      return json(response, 200, { status: 'ok', redis: 'ok' });
    }
    if (method === 'GET' && path === '/api/tarefas') {
      const tasks = (await redis.hVals(key)).map((value) => JSON.parse(value));
      tasks.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
      return json(response, 200, tasks);
    }
    if (method === 'POST' && path === '/api/tarefas') {
      const data = await readJson(request);
      const titulo = typeof data?.titulo === 'string' ? data.titulo.trim() : '';
      if (titulo.length < 1 || titulo.length > 100) {
        return json(response, 400, { erro: 'O título deve ter entre 1 e 100 caracteres.' });
      }
      const task = { id: randomUUID(), titulo, concluida: false, criadaEm: new Date().toISOString() };
      await redis.hSet(key, task.id, JSON.stringify(task));
      return json(response, 201, task);
    }
    const id = /^\/api\/tarefas\/([0-9a-f-]{36})$/.exec(path)?.[1];
    if (id && method === 'PATCH') {
      const data = await readJson(request);
      if (typeof data?.concluida !== 'boolean') {
        return json(response, 400, { erro: 'Informe se a tarefa está concluída.' });
      }
      const updated = await redis.eval(setDone, {
        keys: [key],
        arguments: [id, String(data.concluida)],
      });
      if (updated) return json(response, 200, JSON.parse(updated));
    }
    if (id && method === 'DELETE' && await redis.hDel(key, id)) {
      response.writeHead(204);
      return response.end();
    }
    return json(response, 404, { erro: 'Recurso não encontrado.' });
  } catch (error) {
    if (error.status) return json(response, error.status, { erro: error.message });
    console.error(error);
    if (!redis.isReady || path === '/health') {
      return json(response, 503, { erro: 'Banco de dados indisponível.' });
    }
    return json(response, 500, { erro: 'Erro ao atender à solicitação.' });
  }
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '0.0.0.0');
