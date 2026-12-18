import { spawn } from 'child_process';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import os from 'os';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const TIMEOUT_MS = 3000; // 3 detik limit eksekusi

/**
 * Endpoint eksekusi kode terisolasi
 * POST /execute
 * Body: { code: string, testCases: Array<{ expected_output: string, input?: string }> }
 */
app.post('/execute', async (req, res) => {
  const { code, testCases = [], language = 'javascript' } = req.body;
  const lang = String(language || 'javascript').toLowerCase();

  if (typeof code !== 'string') {
    return res.status(400).json({ error: 'Kode harus berupa string.' });
  }

  // Filter token berbahaya / manipulasi sistem
  const forbiddenTokens =
    lang === 'python'
      ? ['import os', 'import sys', 'import subprocess', 'from os', 'from sys', 'from subprocess', '__import__', 'open(', 'eval(', 'exec(']
      : ['process.exit', 'child_process', 'require(', 'fs.', 'import(', 'eval(', 'Function('];
  for (const token of forbiddenTokens) {
    if (code.includes(token)) {
      return res.status(400).json({
        success: false,
        error: `Kode ditolak: mengandung instruksi dilarang '${token}'`,
      });
    }
  }

  const tmpDir = os.tmpdir();
  const scriptId = `cq_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const isPython = lang === 'python';
  const scriptPath = path.join(tmpDir, `${scriptId}.${isPython ? 'py' : 'js'}`);

  const wrappedCode = isPython
    ? code
    : `
'use strict';
const logs = [];
const originalLog = console.log;
console.log = function(...args) {
  logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
};

try {
  ${code}
} catch (err) {
  console.log('[RUNTIME_ERROR]', err.message);
}

process.stdout.write(logs.join('\\n'));
`;

  try {
    fs.writeFileSync(scriptPath, wrappedCode, 'utf8');

    const child = isPython
      ? spawn('python', ['-I', scriptPath], {
          timeout: TIMEOUT_MS,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        })
      : spawn(process.execPath, ['--max-old-space-size=64', scriptPath], {
          timeout: TIMEOUT_MS,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe'],
        });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    child.on('close', (exitCode) => {
      try { fs.unlinkSync(scriptPath); } catch {}

      const cleanOutput = (stdout || '').trim() || (stderr ? `[RUNTIME_ERROR] ${stderr.trim()}` : '');
      const hasRuntimeError = cleanOutput.includes('[RUNTIME_ERROR]') || (isPython && exitCode !== 0);

      let passedCount = 0;
      const testResults = testCases.map((tc, idx) => {
        const expected = String(tc.expected_output).trim();
        const passed = cleanOutput.includes(expected);
        if (passed) passedCount++;
        return {
          caseNumber: idx + 1,
          expected,
          actual: cleanOutput,
          passed
        };
      });

      const totalCases = testCases.length || 1;
      const score = Math.round((passedCount / totalCases) * 100);

      let mastery = 'needs_practice';
      if (score >= 90) mastery = 'mastered';
      else if (score >= 80) mastery = 'proficient';
      else if (score >= 65) mastery = 'developing';

      return res.json({
        success: !hasRuntimeError,
        exitCode,
        output: cleanOutput,
        stderr: stderr.trim(),
        score: testCases.length > 0 ? score : (hasRuntimeError ? 0 : 100),
        mastery,
        testResults
      });
    });

    child.on('error', (err) => {
      try { fs.unlinkSync(scriptPath); } catch {}
      return res.status(500).json({ success: false, error: err.message });
    });

  } catch (err) {
    try { fs.unlinkSync(scriptPath); } catch {}
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'CODEQUEST Isolated Docker Sandbox' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CODEQUEST Sandbox Runner running on port ${PORT}`);
});
