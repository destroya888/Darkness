'use strict';
const { lex } = require('./lexer');
const { RULES } = require('./rules');

const MAX_KB = 200;

function checkBalance(tokens) {
  const stack = [];
  const out = [];
  let awaitDo = false;
  for (const tk of tokens) {
    if (tk.t !== 'kw' && tk.t !== 'op') continue;
    const v = tk.v;
    if (v === 'function' || v === 'if') { stack.push({ k: v, line: tk.line }); awaitDo = false; continue; }
    if (v === 'for' || v === 'while') { stack.push({ k: v, line: tk.line }); awaitDo = true; continue; }
    if (v === 'do') { if (awaitDo) { awaitDo = false; continue; } stack.push({ k: 'do', line: tk.line }); continue; }
    if (v === 'repeat') { stack.push({ k: 'repeat', line: tk.line }); awaitDo = false; continue; }
    if (v === 'then') { awaitDo = false; continue; }
    if (v === 'end') {
      if (!stack.pop()) out.push({ rule: 'end-sin-abrir', code: 'DH-001', severity: 'error', line: tk.line, message: '`end` sin bloque abierto.', fix: 'Elimina este `end` o abre antes un `function`, `if` o `do`.' });
      continue;
    }
    if (v === 'until') {
      const top = stack.pop();
      if (!top || top.k !== 'repeat') out.push({ rule: 'until-sin-repeat', code: 'DH-002', severity: 'error', line: tk.line, message: '`until` sin `repeat` correspondiente.', fix: 'repeat ... until condicion' });
    }
  }
  for (const open of stack) out.push({ rule: 'bloque-sin-cerrar', code: 'DH-003', severity: 'error', line: open.line, message: 'Bloque `' + open.k + '` abierto y sin cerrar.', fix: 'Agrega `end` para cerrar el bloque de la línea ' + open.line + '.' });
  return out;
}

function missingThen(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.t !== 'kw' || (tk.v !== 'if' && tk.v !== 'elseif')) continue;
    let found = false;
    for (let j = i + 1; j < Math.min(tokens.length, i + 300); j++) {
      const v = tokens[j].v;
      if (v === 'then') { found = true; break; }
      if (v === 'end' || v === 'do' || v === 'function') break;
    }
    if (!found) out.push({ rule: 'falta-then', code: 'DH-004', severity: 'error', line: tk.line, message: '`if`/`elseif` sin `then`.', fix: 'if condicion then' });
  }
  return out;
}

const PURPOSE = [
  { label: 'Menú / interfaz', words: [['ScreenGui', 6], ['TextButton', 4], ['Rayfield', 8], ['Fluent', 8], ['Orion', 8], ['Kavo', 8], ['WindUI', 8]] },
  { label: 'Aimbot / cámara', words: [['WorldToScreenPoint', 6], ['Camera', 3], ['Mouse', 3], ['LockOn', 5]] },
  { label: 'ESP / visuales', words: [['Drawing.new', 7], ['BoxHandleAdornment', 6], ['Highlight', 5], ['BillboardGui', 5]] },
  { label: 'Auto-farm', words: [['FireServer', 5], ['ClickDetector', 5], ['ProximityPrompt', 5]] },
  { label: 'Teletransporte', words: [['CFrame.new', 3], ['Teleport', 5]] },
  { label: 'Hooks / admin', words: [['hookfunction', 6], ['getrawmetatable', 5], ['setreadonly', 4]] },
  { label: 'Cargador remoto', words: [['HttpGet', 6], ['loadstring', 5]] }
];

function detectPurpose(low) {
  let best = { label: 'Utilidad general', score: 0 };
  for (const p of PURPOSE) {
    let score = 0;
    for (const [w, weight] of p.words) score += Math.min(low.split(w.toLowerCase()).length - 1, 6) * weight;
    if (score > best.score) best = { label: p.label, score };
  }
  if (best.score < 6) return { label: 'Utilidad general', confidence: 0 };
  return { label: best.label, confidence: Math.min(99, Math.round(best.score / 1.4)) };
}

function group(findings) {
  const map = new Map();
  for (const f of findings) {
    const g = map.get(f.rule);
    if (g) {
      g.count++;
      if (g.lines.length < 12) g.lines.push(f.line);
      continue;
    }
    map.set(f.rule, {
      rule: f.rule,
      code: f.code || 'DH-000',
      severity: f.severity,
      message: f.message,
      fix: f.fix,
      lines: [f.line],
      count: 1
    });
  }
  const rank = { error: 0, warn: 1, info: 2 };
  return [...map.values()].sort((a, b) => rank[a.severity] - rank[b.severity] || b.count - a.count);
}

function analyze(code) {
  const clean = code.replace(/\r\n?/g, '\n');
  if (!clean.trim()) return { ok: false, error: 'Pega o sube un script primero.' };
  const bytes = Buffer.byteLength(clean);
  if (bytes > MAX_KB * 1024) return { ok: false, error: 'El tope es ' + MAX_KB + ' KB (recibidos: ' + Math.round(bytes / 1024) + ' KB).' };

  const lines = clean.split('\n');
  const tokens = lex(clean);
  const findings = [...checkBalance(tokens), ...missingThen(tokens)];
  const has = re => re.test(clean);
  const ctx = { lines, i: 0, has };

  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    ctx.i = i;
    for (const rule of RULES) {
      if (findings.length > 400) break;
      if (rule.test(lines[i], ctx)) {
        findings.push({ rule: rule.id, code: rule.code, severity: rule.severity, line: i + 1, message: rule.message, fix: rule.fix });
      }
    }
  }

  const good = [];
  if (has(/pcall/)) good.push('Usa `pcall`: los fallos no matan el script.');
  if (has(/task\.wait/)) good.push('Usa `task.wait`: los bucles respiran.');
  if (has(/GetService/)) good.push('Resuelve servicios con `GetService`.');
  if (has(/WaitForChild/)) good.push('Espera instancias con `WaitForChild`.');
  if (has(/Disconnect|:Destroy\(\)/)) good.push('Limpia conexiones e interfaz.');

  const errors = findings.filter(f => f.severity === 'error').length;
  const warns = findings.filter(f => f.severity === 'warn').length;
  const infos = findings.filter(f => f.severity === 'info').length;
  let score = 100 - errors * 11 - warns * 3.2 - infos * 0.7;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    ok: true,
    score,
    verdict: score >= 90 ? 'Listo para publicar' : score >= 72 ? 'Publicable con detalles' : score >= 50 ? 'Necesita correcciones' : 'Revísalo antes de publicar',
    purpose: detectPurpose(clean.toLowerCase()),
    stats: {
      lines: lines.length,
      kb: Math.max(1, Math.round(bytes / 1024)),
      functions: tokens.filter(t => t.t === 'kw' && t.v === 'function').length,
      connections: (clean.match(/:Connect\(/g) || []).length
    },
    groups: group(findings),
    good,
    broken: findings.some(f => /bloque-sin-cerrar|end-sin-abrir|falta-then|until-sin-repeat/.test(f.rule))
  };
}

module.exports = { analyze, MAX_KB };