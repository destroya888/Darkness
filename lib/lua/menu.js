'use strict';

function luaString(text) {
  return '"' + String(text || 'Darknes Hub').replace(/\\/g, '\\\\').replace(/"/g, '\\"').slice(0, 48) + '"';
}

function menu(title) {
  const name = luaString(title);
  return `local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local plr = Players.LocalPlayer
local pg = plr:WaitForChild("PlayerGui", 15)
if not pg then return warn("[Menu] PlayerGui no disponible") end

local viejo = pg:FindFirstChild("DarknesMenu")
if viejo then viejo:Destroy() end

local gui = Instance.new("ScreenGui")
gui.Name = "DarknesMenu"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.DisplayOrder = 999
gui.Parent = pg

local marco = Instance.new("Frame")
marco.Name = "Marco"
marco.AnchorPoint = Vector2.new(0.5, 0.5)
marco.Position = UDim2.fromScale(0.5, 0.5)
marco.Size = UDim2.fromScale(0.86, 0.62)
marco.BackgroundColor3 = Color3.fromRGB(11, 13, 18)
marco.BackgroundTransparency = 0.06
marco.BorderSizePixel = 0
marco.Visible = false
marco.Parent = gui

local esquina = Instance.new("UICorner")
esquina.CornerRadius = UDim.new(0, 14)
esquina.Parent = marco

local borde = Instance.new("UIStroke")
borde.Color = Color3.fromRGB(120, 80, 220)
borde.Thickness = 1
borde.Transparency = 0.35
borde.Parent = marco

local barra = Instance.new("Frame")
barra.Size = UDim2.new(1, 0, 0, 42)
barra.BackgroundColor3 = Color3.fromRGB(17, 19, 26)
barra.BorderSizePixel = 0
barra.Parent = marco

local barraEsquina = Instance.new("UICorner")
barraEsquina.CornerRadius = UDim.new(0, 14)
barraEsquina.Parent = barra

local titulo = Instance.new("TextLabel")
titulo.BackgroundTransparency = 1
titulo.Position = UDim2.fromOffset(14, 0)
titulo.Size = UDim2.new(1, -70, 1, 0)
titulo.Font = Enum.Font.GothamBold
titulo.TextSize = 15
titulo.TextXAlignment = Enum.TextXAlignment.Left
titulo.TextColor3 = Color3.fromRGB(236, 232, 255)
titulo.Text = ${name}
titulo.Parent = barra

local cerrar = Instance.new("TextButton")
cerrar.AnchorPoint = Vector2.new(1, 0.5)
cerrar.Position = UDim2.fromScale(1, 0.5)
cerrar.Size = UDim2.fromOffset(30, 30)
cerrar.BackgroundColor3 = Color3.fromRGB(220, 60, 90)
cerrar.Text = "X"
cerrar.TextColor3 = Color3.new(1, 1, 1)
cerrar.Font = Enum.Font.GothamBold
cerrar.TextSize = 13
cerrar.BorderSizePixel = 0
cerrar.Parent = barra

local cerrarEsquina = Instance.new("UICorner")
cerrarEsquina.CornerRadius = UDim.new(0, 8)
cerrarEsquina.Parent = cerrar

local lista = Instance.new("ScrollingFrame")
lista.Position = UDim2.fromOffset(10, 50)
lista.Size = UDim2.new(1, -20, 1, -60)
lista.BackgroundTransparency = 1
lista.BorderSizePixel = 0
lista.ScrollBarThickness = 3
lista.CanvasSize = UDim2.new(0, 0, 0, 0)
lista.AutomaticCanvasSize = Enum.AutomaticSize.Y
lista.Parent = marco

local orden = Instance.new("UIListLayout")
orden.Padding = UDim.new(0, 8)
orden.SortOrder = Enum.SortOrder.LayoutOrder
orden.Parent = lista

local abierto = false
local conexiones = {}

local function alternar(estado)
    abierto = estado == nil and not abierto or estado
    if abierto then
        marco.Visible = true
        marco.Size = UDim2.fromScale(0.8, 0.55)
        TweenService:Create(marco, TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
            Size = UDim2.fromScale(0.86, 0.62)
        }):Play()
    else
        marco.Visible = false
    end
end

cerrar.MouseButton1Click:Connect(function()
    alternar(false)
end)

local arrastrando = false
local inicio
local base

barra.InputBegan:Connect(function(input)
    if input.UserInputType ~= Enum.UserInputType.MouseButton1 and input.UserInputType ~= Enum.UserInputType.Touch then return end
    arrastrando = true
    inicio = input.Position
    base = marco.Position
end)

UserInputService.InputChanged:Connect(function(input)
    if not arrastrando then return end
    if input.UserInputType ~= Enum.UserInputType.MouseMovement and input.UserInputType ~= Enum.UserInputType.Touch then return end
    local delta = input.Position - inicio
    marco.Position = UDim2.new(base.X.Scale, base.X.Offset + delta.X, base.Y.Scale, base.Y.Offset + delta.Y)
end)

UserInputService.InputEnded:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        arrastrando = false
    end
end)

local tecla = UserInputService.InputBegan:Connect(function(input, procesado)
    if procesado then return end
    if input.KeyCode == Enum.KeyCode.RightShift then alternar() end
end)

local function boton(texto, alPulsar)
    local b = Instance.new("TextButton")
    b.Size = UDim2.new(1, 0, 0, 40)
    b.BackgroundColor3 = Color3.fromRGB(22, 24, 33)
    b.Text = texto
    b.TextColor3 = Color3.fromRGB(224, 220, 240)
    b.Font = Enum.Font.Gotham
    b.TextSize = 13
    b.BorderSizePixel = 0
    b.AutoButtonColor = true
    b.Parent = lista
    local e = Instance.new("UICorner")
    e.CornerRadius = UDim.new(0, 8)
    e.Parent = b
    b.MouseButton1Click:Connect(alPulsar)
    return b
end

boton("Ejemplo", function()
    warn("[Menu] pulsado")
end)

local function cerrarTodo()
    tecla:Disconnect()
    for _, c in ipairs(conexiones) do pcall(function() c:Disconnect() end) end
    gui:Destroy()
end

gui.AncestryChanged:Connect(function(_, padre)
    if not padre then cerrarTodo() end
end)

alternar(true)
return { alternar = alternar, cerrar = cerrarTodo }`;
}

module.exports = { menu };