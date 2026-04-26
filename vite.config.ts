import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/** Tiny dev-only plugin: lets the skin-tuner write skin-config.json via POST */
function skinConfigPlugin(): Plugin {
  const configPath = path.resolve(__dirname, 'public/skin-config.json');
  return {
    name: 'skin-config-api',
    configureServer(server) {
      server.middlewares.use('/api/skin-config', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              JSON.parse(body); // validate
              fs.writeFileSync(configPath, body, 'utf-8');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{"ok":true}');
            } catch {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end('{"error":"invalid json"}');
            }
          });
        } else {
          res.writeHead(405);
          res.end();
        }
      });
    },
  };
}

/** Dev-only plugin: lets the map editor save map.json via POST */
function mapSavePlugin(): Plugin {
  const mapsDir = path.resolve(__dirname, 'public/maps');
  return {
    name: 'map-save-api',
    configureServer(server) {
      // List existing maps
      server.middlewares.use('/api/map-list', (_req, res) => {
        if (!fs.existsSync(mapsDir)) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('[]'); return; }
        const files = fs.readdirSync(mapsDir).filter((f: string) => f.endsWith('.json'));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(files));
      });
      // Save a map
      server.middlewares.use('/api/map-save', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              const filename = String(parsed.filename || 'map.json').replace(/[^a-zA-Z0-9_\-\.]/g, '');
              if (!filename.endsWith('.json')) { res.writeHead(400); res.end('{"error":"must be .json"}'); return; }
              if (!fs.existsSync(mapsDir)) fs.mkdirSync(mapsDir, { recursive: true });
              fs.writeFileSync(path.join(mapsDir, filename), JSON.stringify(parsed.data, null, 2), 'utf-8');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{"ok":true}');
            } catch {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end('{"error":"invalid json"}');
            }
          });
        } else { res.writeHead(405); res.end(); }
      });
    },
  };
}

/** Dev-only plugin: lets the level editor save levels.json via POST */
function levelConfigPlugin(): Plugin {
  const configPath = path.resolve(__dirname, 'public/levels.json');
  return {
    name: 'level-config-api',
    configureServer(server) {
      server.middlewares.use('/api/levels', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              JSON.parse(body);
              fs.writeFileSync(configPath, body, 'utf-8');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{"ok":true}');
            } catch { res.writeHead(400); res.end('{"error":"invalid json"}'); }
          });
        } else { res.writeHead(405); res.end(); }
      });
    },
  };
}

/** Dev-only plugin: entity blueprint CRUD + asset listing */
function entityConfigPlugin(): Plugin {
  const configPath = path.resolve(__dirname, 'public/entities.json');
  const assetsDir = path.resolve(__dirname, 'Assets');
  return {
    name: 'entity-config-api',
    configureServer(server) {
      // Save/load entity blueprints
      server.middlewares.use('/api/entities', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
          req.on('end', () => {
            try {
              JSON.parse(body);
              fs.writeFileSync(configPath, body, 'utf-8');
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{"ok":true}');
            } catch { res.writeHead(400); res.end('{"error":"invalid json"}'); }
          });
        } else if (req.method === 'GET') {
          try {
            const data = fs.readFileSync(configPath, 'utf-8');
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(data);
          } catch {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end('[]');
          }
        } else { res.writeHead(405); res.end(); }
      });
      // List asset files (for entity editor sprite picker)
      server.middlewares.use('/api/asset-list', (_req, res) => {
        function walk(dir: string, prefix: string): string[] {
          if (!fs.existsSync(dir)) return [];
          const entries = fs.readdirSync(dir, { withFileTypes: true });
          const results: string[] = [];
          for (const entry of entries) {
            const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
            if (entry.isDirectory()) {
              results.push(...walk(path.join(dir, entry.name), rel));
            } else if (/\.(png|jpg|jpeg|gif|webp)$/i.test(entry.name)) {
              results.push(rel);
            }
          }
          return results;
        }
        const files = walk(assetsDir, 'Assets');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(files));
      });
    },
  };
}

export default defineConfig({
  server: { port: 8080 },
  build: { target: 'esnext' },
  plugins: [skinConfigPlugin(), mapSavePlugin(), levelConfigPlugin(), entityConfigPlugin()],
});
