'use strict';

const RULES = [
  {
    id: 'loop-sin-yield',
    code: 'DH-101',
    severity: 'error',
    test(l, c) {
      if (!/while\s+true\s+do/.test(l)) return false;
      const win = c.lines.slice(c.i, c.i + 14).join('\n');
      return !/task\.wait|:Wait\(|wait\(/.test(win);
    },
    message: 'Bucle `while true do` sin `task.wait()`: congela el cliente y el menú deja de responder.',
    fix: 'while task.wait(0.1) do\n    actualizar()\nend'
  },
  {
    id: 'wait-obsoleto',
    code: 'DH-102',
    severity: 'warn',
    test(l) { return /(^|[^.\w])wait\s*\(/.test(l) && !/task\.wait/.test(l); },
    message: '`wait()` está obsoleto y su delta es impredecible.',
    fix: 'task.wait(0.1)'
  },
  {
    id: 'spawn-obsoleto',
    code: 'DH-103',
    severity: 'warn',
    test(l) { return /(^|[^.\w])spawn\s*\(/.test(l); },
    message: '`spawn()` no espera al hilo y desordena la ejecución.',
    fix: 'task.spawn(function()\n    trabajo()\nend)'
  },
  {
    id: 'delay-obsoleto',
    code: 'DH-104',
    severity: 'warn',
    test(l) { return /(^|[^.\w])delay\s*\(/.test(l); },
    message: '`delay()` está obsoleto.',
    fix: 'task.delay(1, function()\n    accion()\nend)'
  },
  {
    id: 'while-wait',
    code: 'DH-105',
    severity: 'warn',
    test(l) { return /while\s+wait\s*\(/.test(l); },
    message: '`while wait() do` pierde precisión.',
    fix: 'while task.wait(0.1) do'
  },
  {
    id: 'gui-sin-parent',
    code: 'DH-201',
    severity: 'error',
    test(l, c) {
      if (!/Instance\.new\(\s*["']ScreenGui["']\s*\)/.test(l)) return false;
      return !/\.Parent\s*=/.test(c.lines.slice(c.i, c.i + 8).join('\n'));
    },
    message: 'ScreenGui sin `.Parent`: la interfaz nunca aparece.',
    fix: 'local gui = Instance.new("ScreenGui")\ngui.Parent = game.Players.LocalPlayer:WaitForChild("PlayerGui")'
  },
  {
    id: 'reset-on-spawn',
    code: 'DH-202',
    severity: 'warn',
    test(l, c) {
      if (!/ScreenGui/.test(l)) return false;
      return !c.has(/ResetOnSpawn/);
    },
    message: 'Sin `ResetOnSpawn = false` el menú desaparece al morir.',
    fix: 'gui.ResetOnSpawn = false'
  },
  {
    id: 'ignore-inset',
    code: 'DH-203',
    severity: 'info',
    test(l, c) {
      if (!/ScreenGui/.test(l)) return false;
      return !c.has(/IgnoreGuiInset/);
    },
    message: 'Falta `IgnoreGuiInset = true`; la barra superior tapa el menú en móvil.',
    fix: 'gui.IgnoreGuiInset = true'
  },
  {
    id: 'posicion-absoluta',
    code: 'DH-204',
    severity: 'warn',
    test(l) { return /UDim2\.new\(\s*0\s*,/.test(l) && /\.(Position|Size)\s*=/.test(l); },
    message: 'Tamaño o posición en píxeles fijos: se descuadra en otras pantallas.',
    fix: 'frame.Size = UDim2.fromScale(0.6, 0.5)\nframe.Position = UDim2.fromScale(0.2, 0.25)'
  },
  {
    id: 'sin-anchor',
    code: 'DH-205',
    severity: 'info',
    test(l, c) {
      if (!/UDim2\.fromScale|UDim2\.new/.test(l)) return false;
      return !c.has(/AnchorPoint/);
    },
    message: 'Sin `AnchorPoint` el elemento crece hacia abajo y a la derecha.',
    fix: 'frame.AnchorPoint = Vector2.new(0.5, 0.5)'
  },
  {
    id: 'click-sin-connect',
    code: 'DH-206',
    severity: 'error',
    test(l) { return /MouseButton1Click/.test(l) && !/:Connect/.test(l); },
    message: '`MouseButton1Click` sin `:Connect(...)`: el botón no responde.',
    fix: 'boton.MouseButton1Click:Connect(function()\n    toggle()\nend)'
  },
  {
    id: 'waitforchild-sin-timeout',
    code: 'DH-207',
    severity: 'info',
    test(l) { return /:WaitForChild\(\s*["'][^"']+["']\s*\)/.test(l); },
    message: '`WaitForChild` sin timeout puede colgarse para siempre.',
    fix: 'local pg = plr:WaitForChild("PlayerGui", 10)'
  },
  {
    id: 'localplayer-temprano',
    code: 'DH-208',
    severity: 'warn',
    test(l, c) { return /game\.Players\.LocalPlayer/.test(l) && c.i < 6; },
    message: '`LocalPlayer` puede ser nil en las primeras líneas.',
    fix: 'local plr = game.Players.LocalPlayer or game.Players.PlayerAdded:Wait()'
  }
RULES.push(
  {
    id: 'sin-getservice',
    code: 'DH-301',
    severity: 'info',
    test(l) { return /game\.(Players|Workspace|ReplicatedStorage|TweenService|UserInputService|RunService)\b/.test(l); },
    message: 'Indexar el servicio directo falla en algunos juegos.',
    fix: 'local Players = game:GetService("Players")'
  },
  {
    id: 'httpget-sin-pcall',
    code: 'DH-302',
    severity: 'warn',
    test(l, c) { return /HttpGet/.test(l) && !c.has(/pcall/); },
    message: '`HttpGet` sin `pcall`: si el host cae, el script muere sin aviso.',
    fix: 'local ok, res = pcall(game.HttpGet, game, url)\nif not ok then return warn(res) end'
  },
  {
    id: 'loadstring-sin-pcall',
    code: 'DH-303',
    severity: 'warn',
    test(l, c) { return /loadstring/.test(l) && !c.has(/pcall/); },
    message: '`loadstring` sin `pcall` propaga el error al usuario.',
    fix: 'assert(pcall(loadstring(codigo)))'
  },
  {
    id: 'http-inseguro',
    code: 'DH-304',
    severity: 'warn',
    test(l) { return /["']http:\/\//.test(l); },
    message: 'Enlace `http://`: usa `https://`.',
    fix: 'https://tu-dominio/s/abc'
  },
  {
    id: 'require-sin-pcall',
    code: 'DH-305',
    severity: 'warn',
    test(l, c) { return /\brequire\s*\(/.test(l) && !c.has(/pcall/); },
    message: '`require` sin `pcall` rompe el script si el módulo no carga.',
    fix: 'local ok, mod = pcall(require, id)'
  },
  {
    id: 'sin-limpieza',
    code: 'DH-306',
    severity: 'info',
    test(l, c) {
      if (!/:Connect\(/.test(l)) return false;
      return !c.has(/Disconnect|:Destroy\(\)/);
    },
    message: 'Conexiones sin `Disconnect` ni `Destroy`: fuga de memoria al recargar.',
    fix: 'conexion:Disconnect()\ngui:Destroy()'
  },
  {
    id: 'instance-en-bucle',
    code: 'DH-307',
    severity: 'warn',
    test(l, c) {
      if (!/Instance\.new/.test(l)) return false;
      return /(for|while)\b[^\n]*\bdo\b/.test(c.lines.slice(Math.max(0, c.i - 10), c.i).join('\n'));
    },
    message: '`Instance.new` dentro de un bucle: rendimiento bajo.',
    fix: 'local plantilla = Instance.new("Frame")\nfor i = 1, 10 do plantilla:Clone().Parent = contenedor end'
  },
  {
    id: 'drawing-sin-remove',
    code: 'DH-308',
    severity: 'warn',
    test(l, c) { return /Drawing\.new/.test(l) && !c.has(/\.Remove\(/); },
    message: 'Objetos `Drawing` sin `.Remove()` quedan dibujados para siempre.',
    fix: 'caja.Visible = false\ncaja:Remove()'
  },
  {
    id: 'global-filtrada',
    code: 'DH-401',
    severity: 'warn',
    test(l) { return /^[A-Za-z_]\w*\s*=\s*[^=]/.test(l) && !/^(local|if|elseif|return|function)\b/.test(l); },
    message: 'Variable global sin `local`: contamina `_G` y choca con otros scripts.',
    fix: 'local estado = {}'
  },
  {
    id: 'setcore-sin-pcall',
    code: 'DH-402',
    severity: 'warn',
    test(l) { return /SetCore\s*\(/.test(l) && !/pcall/.test(l); },
    message: '`SetCore` falla si CoreGui aún no cargó.',
    fix: 'pcall(function()\n    StarterGui:SetCore("SendNotification", datos)\nend)'
  },
  {
    id: 'rawmetatable-sin-pcall',
    code: 'DH-403',
    severity: 'warn',
    test(l, c) { return /getrawmetatable/.test(l) && !c.has(/pcall/); },
    message: '`getrawmetatable` puede devolver nil en algunos ejecutores.',
    fix: 'local ok, mt = pcall(getrawmetatable, obj)\nif not ok or not mt then return end'
  },
  {
    id: 'igualdad-en-if',
    code: 'DH-404',
    severity: 'error',
    test(l) { return /^\s*(else)?if\b/.test(l) && /[^=<>~!]=[^=]/.test(l) && !/\bthen\b/.test(l); },
    message: 'Comparación con `=` dentro de un `if`: Lua exige `==`.',
    fix: 'if valor == 1 then'
  },
  {
    id: 'concat-numero',
    code: 'DH-405',
    severity: 'info',
    test(l, c) { return /\.\.\s*[0-9]/.test(l) && !c.has(/tostring/); },
    message: 'Concatenar números sin `tostring` falla si el valor es nil.',
    fix: '"Valor: " .. tostring(n)'
  },
  {
    id: 'pcall-vacio',
    code: 'DH-406',
    severity: 'info',
    test(l) { return /pcall\s*\(\s*function\s*\(\s*\)\s*end\s*\)/.test(l); },
    message: '`pcall` con función vacía no protege nada.',
    fix: 'pcall(function()\n    accion()\nend)'
  },
  {
    id: 'input-sin-servicio',
    code: 'DH-407',
    severity: 'info',
    test(l, c) { return /Enum\.KeyCode/.test(l) && !c.has(/UserInputService/); },
    message: 'Teclas sin `UserInputService`: no detecta input en móvil.',
    fix: 'local uis = game:GetService("UserInputService")\nuis.InputBegan:Connect(function(i) if i.KeyCode == Enum.KeyCode.K then toggle() end end)'
  },
  {
    id: 'tween-sin-estilo',
    code: 'DH-408',
    severity: 'info',
    test(l, c) { return /TweenInfo\.new/.test(l) && !c.has(/EasingStyle/); },
    message: 'Tween sin `EasingStyle` se siente tosco.',
    fix: 'TweenInfo.new(0.25, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)'
  },
  {
    id: 'print-depuracion',
    code: 'DH-409',
    severity: 'info',
    test(l) { return /^\s*print\s*\(/.test(l); },
    message: '`print` suelto en producción: usa `warn` con prefijo.',
    fix: 'warn("[Darknes] listo")'
  }
);
];

module.exports = { RULES };
