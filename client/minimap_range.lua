-- Muquifo: blips de local fixo so aparecem no MINIMAPA perto do jogador.
-- No mapa grande (pause) eles continuam todos visiveis.
-- Entra na regra o blip de coordenada, de curto alcance (SetBlipAsShortRange
-- true), sem rota de GPS e sem piscar. Chamados, missoes, alertas e blips
-- presos a veiculo/ped seguem globais.
-- Longe: display 3 (so mapa grande). Perto: volta o display original do script.
local cfg = Config.MinimapRange or {}
if cfg.enabled == false then return end

local range = tonumber(cfg.distance) or 500.0
local rangeSq = range * range
local FAR_DISPLAY = 3
local tracked = {} -- [blip] = { original = display, sprite = sprite, hidden = bool }
local candidates = {}

-- So mexe em quem aparece nos dois mapas (2 e 4). 3 = ja so no mapa grande,
-- 5 = so no minimapa (trocar por 3 o faria surgir no mapa grande).
local MANAGED_DISPLAY = { [2] = true, [4] = true }

local function eligible(blip, display)
    if not MANAGED_DISPLAY[display] then return false end
    if GetBlipInfoIdType(blip) ~= 4 then return false end -- 4 = blip de coordenada
    if not IsBlipShortRange(blip) then return false end
    if DoesBlipHaveGpsRoute(blip) or IsBlipFlashing(blip) then return false end
    return true
end

local function release(blip, info)
    if info.hidden and DoesBlipExist(blip) and GetBlipInfoIdDisplay(blip) == FAR_DISPLAY then
        SetBlipDisplay(blip, info.original)
    end
    tracked[blip] = nil
end

-- Varredura completa a cada 5 s: acha blips novos e solta os que mudaram.
local function scan()
    local found = {}
    for sprite = 0, 965 do
        local blip = GetFirstBlipInfoId(sprite)
        local guard = 0
        while DoesBlipExist(blip) and guard < 300 do
            local display = GetBlipInfoIdDisplay(blip)
            local info = tracked[blip]
            if info and info.sprite ~= sprite then release(blip, info) info = nil end
            if info and info.hidden and display == FAR_DISPLAY and eligible(blip, info.original) then
                found[#found + 1] = blip -- escondido por nos: continua na lista
            elseif eligible(blip, display) then
                if not info then
                    tracked[blip] = { original = display, sprite = sprite, hidden = false }
                end
                found[#found + 1] = blip
            elseif info then
                release(blip, info)
            end
            guard = guard + 1
            blip = GetNextBlipInfoId(sprite)
        end
    end
    for blip, info in pairs(tracked) do
        if not DoesBlipExist(blip) then tracked[blip] = nil end
    end
    candidates = found
end

local function apply()
    local p = GetEntityCoords(PlayerPedId())
    for i = 1, #candidates do
        local blip = candidates[i]
        local info = tracked[blip]
        if info and DoesBlipExist(blip) then
            local current = GetBlipInfoIdDisplay(blip)
            -- O dono mudou o display por conta propria (ex.: escondeu): respeita.
            if current ~= (info.hidden and FAR_DISPLAY or info.original) then
                if not MANAGED_DISPLAY[current] then tracked[blip] = nil goto continue end
                info.original, info.hidden = current, false
            end
            local c = GetBlipInfoIdCoord(blip)
            local dx, dy = c.x - p.x, c.y - p.y
            local far = dx * dx + dy * dy > rangeSq
            if far and not info.hidden then
                SetBlipDisplay(blip, FAR_DISPLAY)
                info.hidden = true
            elseif not far and info.hidden then
                SetBlipDisplay(blip, info.original)
                info.hidden = false
            end
        end
        ::continue::
    end
end

CreateThread(function()
    local nextScan = 0
    while true do
        if GetGameTimer() >= nextScan then
            scan()
            nextScan = GetGameTimer() + 5000
        end
        apply()
        Wait(1000)
    end
end)

AddEventHandler('onResourceStop', function(resource)
    if resource ~= GetCurrentResourceName() then return end
    for blip, info in pairs(tracked) do release(blip, info) end
end)
