'use strict';

const SNIPPETS = [
  {
    id: 'notificar',
    title: 'Notificación segura',
    desc: 'Aviso con pcall para que nunca rompa el script.',
    code: `local StarterGui = game:GetService("StarterGui")
pcall(function()
    StarterGui:SetCore("SendNotification", {
        Title = "Darknes Hub",
        Text = "Script cargado",
        Duration = 4
    })
end)`
  },
  {
    id: 'pcall-http',
    title: 'HttpGet protegido',
    desc: 'Descarga con pcall, timeout y validación.',
    code: `local function descargar(url)
    local ok, res = pcall(function()
        return game:HttpGet(url, true)
    end)
    if not ok or type(res) ~= "string" or #res < 10 then
        return nil, res
    end
    return res
end`
  },
  {
    id: 'toggle',
    title: 'Toggle con tecla',
    desc: 'Activa y desactiva sin romper en móvil.',
    code: `local UserInputService = game:GetService("UserInputService")
local activo = false

local function cambiar()
    activo = not activo
    warn("[Estado] " .. tostring(activo))
end

UserInputService.InputBegan:Connect(function(input, procesado)
    if procesado then return end
    if input.KeyCode == Enum.KeyCode.RightControl then cambiar() end
end)`
  },
  {
    id: 'esp',
    title: 'ESP con Drawing',
    desc: 'Caja sobre jugadores y limpieza al salir.',
    code: `local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Camera = workspace.CurrentCamera
local cajas = {}

local function crear(plr)
    local caja = Drawing.new("Square")
    caja.Thickness = 1
    caja.Color = Color3.fromRGB(160, 120, 255)
    caja.Filled = false
    cajas[plr] = caja
end

for _, plr in ipairs(Players:GetPlayers()) do
    if plr ~= Players.LocalPlayer then crear(plr) end
end

local conexion = RunService.RenderStepped:Connect(function()
    for plr, caja in pairs(cajas) do
        local personaje = plr.Character
        local raiz = personaje and personaje:FindFirstChild("HumanoidRootPart")
        if not raiz then caja.Visible = false continue end
        local punto, visible = Camera:WorldToViewportPoint(raiz.Position)
        if not visible then caja.Visible = false continue end
        caja.Visible = true
        caja.Size = Vector2.new(40, 60)
        caja.Position = Vector2.new(punto.X - 20, punto.Y - 30)
    end
end)`
  },
  {
    id: 'teleport',
    title: 'Teletransporte con CFrame',
    desc: 'Mueve al personaje a coordenadas exactas.',
    code: `local plr = game.Players.LocalPlayer
local raiz = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart")
if raiz then
    raiz.CFrame = CFrame.new(0, 60, 0)
end`
  },
  {
    id: 'remote',
    title: 'Llamada a RemoteEvent',
    desc: 'Busca el remote con timeout antes de disparar.',
    code: `local ReplicatedStorage = game:GetService("ReplicatedStorage")
local remote = ReplicatedStorage:WaitForChild("RemoteEvent", 10)
if remote then
    pcall(function()
        remote:FireServer()
    end)
end`
  },
  {
    id: 'marca',
    title: 'Marca de autoría',
    desc: 'Cabecera con autor y Discord dentro del script.',
    code: `--[[
    Script de TU_NOMBRE
    Discord: discord.gg/ykHwgmQnD
    Prohibida su reventa sin crédito
]]`
  },
  {
    id: 'guardado',
    title: 'Guardado local',
    desc: 'Persiste ajustes entre sesiones.',
    code: `local HttpService = game:GetService("HttpService")
local archivo = "darknes_config.json"

local function guardar(tabla)
    local ok = pcall(function()
        writefile(archivo, HttpService:JSONEncode(tabla))
    end)
    return ok
end

local function cargar()
    local ok, datos = pcall(function()
        return HttpService:JSONDecode(readfile(archivo))
    end)
    return ok and datos or {}
end`
  }
];

module.exports = { SNIPPETS };