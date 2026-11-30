import {spawn, type ChildProcess} from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const PYTHON_PORT = Number(process.env.PYTHON_API_PORT || 8787);
const PYTHON_BASE_URL = `http://127.0.0.1:${PYTHON_PORT}`;

function startPythonBackend(): ChildProcess {
  const scriptPath = path.resolve(__dirname, 'api', 'local_server.py');
  const child = spawn('python3', [scriptPath], {
    cwd: __dirname,
    env: {
      ...process.env,
      PYTHON_API_PORT: String(PYTHON_PORT),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout?.on('data', (chunk) => {
    process.stdout.write(`[python] ${chunk}`);
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[python] ${chunk}`);
  });
  return child;
}

async function waitForPython(maxAttempts = 30): Promise<void> {
  for (let i = 0; i < maxAttempts; i += 1) {
    try {
      const res = await fetch(`${PYTHON_BASE_URL}/api/health`);
      if (res.ok) {
        return;
      }
    } catch {
      // Wait for Python process startup
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('No se pudo iniciar el servidor backend en Python');
}

async function startServer() {
  const pythonProcess = startPythonBackend();

  const cleanup = () => {
    if (!pythonProcess.killed) {
      pythonProcess.kill('SIGTERM');
    }
  };
  process.on('SIGINT', () => {
    cleanup();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(0);
  });
  process.on('exit', cleanup);

  await waitForPython();

  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.use('/api', async (req, res) => {
    try {
      const targetUrl = `${PYTHON_BASE_URL}/api${req.url}`;
      const headers: Record<string, string> = {};
      if (req.headers['content-type']) {
        headers['content-type'] = String(req.headers['content-type']);
      }

      const init: RequestInit = {
        method: req.method,
        headers,
      };
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        init.body = JSON.stringify(req.body ?? {});
      }

      const upstream = await fetch(targetUrl, init);
      const text = await upstream.text();
      res.status(upstream.status);
      const contentType = upstream.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }
      res.send(text);
    } catch (error) {
      res.status(502).json({
        detail:
          error instanceof Error
            ? `Error al conectar con el backend en Python: ${error.message}`
            : 'Error de conexion con Python',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ComandaFacil Web + Python Proxy running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
