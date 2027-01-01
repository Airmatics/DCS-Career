-- DCS-Logbuch: schreibt deine Fluege mit, damit das Logbuch sie automatisch eintragen kann.
--
-- Liegt in  Gespeicherte Spiele\DCS\Scripts\Hooks\  und wird von DCS beim Start geladen.
-- Das Skript liest nur mit und veraendert nichts am Spiel. Es schreibt ausschliesslich nach
-- Gespeicherte Spiele\DCS\Logbuch\ :
--   JJJJMMTT-HHMMSS.jsonl          eine Zeile je Ereignis, eine Datei je Mission
--   JJJJMMTT-HHMMSS.debrief.log    Ereignisliste aus der DCS-Auswertung dieser Mission
--   typen.json                     Anzeigename und Zielart aller Einheiten
-- Entfernen: im Logbuch unter "DCS-Uebernahme" oder einfach diese Datei loeschen.

local sim = Sim or DCS          -- neuere DCS-Versionen nennen die Tabelle "Sim"
local FOLDER = lfs.writedir() .. 'Logbuch'
local DIR = FOLDER .. '\\'
local DEBRIEF = lfs.writedir() .. 'Logs\\debrief.log'
local SAMPLE_SECONDS, TICK_SECONDS = 1, 60

local hook = {}
local file, seat
local lastSample, lastTick, clock = 0, 0, 0
local typesWritten = false
local failures = 0

-- ---------------------------------------------------------------- Hilfen

local function try(f, ...)
    if not f then return nil end
    local ok, a, b = pcall(f, ...)
    if ok then return a, b end
end

local function json(v)
    local t = type(v)
    if t == 'number' then
        if v ~= v or v == math.huge or v == -math.huge then return 'null' end
        if v == math.floor(v) and math.abs(v) < 1e15 then return string.format('%.0f', v) end
        return (string.format('%.3f', v):gsub(',', '.'))
    elseif t == 'boolean' then return tostring(v)
    elseif t == 'string' then
        return '"' .. v:gsub('[%c"\\]', function(c) return string.format('\\u%04x', c:byte()) end) .. '"'
    elseif t == 'table' then
        local out = {}
        if v[1] ~= nil or next(v) == nil then
            for i = 1, #v do out[i] = json(v[i]) end
            return '[' .. table.concat(out, ',') .. ']'
        end
        for k, x in pairs(v) do out[#out + 1] = json(tostring(k)) .. ':' .. json(x) end
        return '{' .. table.concat(out, ',') .. '}'
    end
    return 'null'
end

local function put(e, row)
    if not file then return end
    row.e, row.t, row.w = e, row.t or clock, os.time()
    file:write(json(row), '\n')
    file:flush()                -- auch nach einem Absturz von DCS ist alles bis hierhin da
end

local function myId() return try(net.get_my_player_id) end
-- "1000250" oder bei Mehrsitzern "1000250_2" -> "1000250"
local function unitOf(slot)
    slot = slot and tostring(slot) or ''
    return slot:match('^(%d+)_%d+$') or slot:match('^%d+$')
end
local function slotOf(id)
    if not id then return nil end
    local side, slot = try(net.get_slot, id)
    return slot and tostring(slot) or nil, side
end

-- ---------------------------------------------------------------- Stammdaten

local function has(list, names, depth)
    if type(list) ~= 'table' or depth > 3 then return false end
    for _, v in pairs(list) do
        if type(v) == 'string' and names[v] then return true end
        if type(v) == 'table' and has(v, names, depth + 1) then return true end
    end
    return false
end
local INFANTRY = { Infantry = true, ['New infantry'] = true, ['Old infantry'] = true }
local AIRDEF = { ['Air Defence'] = true, ['Air Defence vehicles'] = true, ['Armed Air Defence'] = true, AAA = true, SAM = true,
    ['SAM related'] = true, ['SAM elements'] = true, ['SAM SR'] = true, ['SAM TR'] = true, ['SAM LL'] = true, ['SAM CC'] = true, ['SAM AUX'] = true }
local TANK = { Tanks = true, ['Modern Tanks'] = true, ['Old Tanks'] = true }
local CARRIER = { ['Aircraft Carriers'] = true, AircraftCarrier = true, HelicopterCarrier = true }

local function carKind(u)
    local id = tostring(u.type):lower()
    if u.category == 'Infantry' or has(u.attribute, INFANTRY, 0) or id:find('soldier') or id:find('infantry') then return 'infantry' end
    if u.category == 'Air Defence' or has(u.attribute, AIRDEF, 0) then return 'airdef' end
    if has(u.attribute, TANK, 0) then return 'tank' end
    if u.category == 'Fortification' then return 'building' end
    return 'vehicle'
end

local function database()
    local db = try(require, 'me_db_api')
    return type(db) == 'table' and type(db.unit_by_type) == 'table' and db or nil
end

local function writeTypes(db)
    if typesWritten or not db then return end
    typesWritten = true
    local planes, helis, ships, cars = db.plane_by_type or {}, db.helicopter_by_type or {}, db.ship_by_type or {}, {}
    for _, u in pairs(db.car_by_name or {}) do if u.type then cars[u.type] = true end end
    local out = {}
    for id, u in pairs(db.unit_by_type) do
        local k = planes[id] and 'plane' or helis[id] and 'heli' or ships[id] and 'ship' or cars[id] and carKind(u) or 'building'
        out[#out + 1] = json(tostring(id)) .. ':' .. json({ k, tostring(u.DisplayName or id) })
    end
    local f = io.open(DIR .. 'typen.json.tmp', 'wb')
    if not f then return end
    f:write('{', table.concat(out, ',\n'), '}')
    f:close()
    os.remove(DIR .. 'typen.json')
    os.rename(DIR .. 'typen.json.tmp', DIR .. 'typen.json')
end

-- Einheiten der Mission: { Kennung, Typ, Seite, Name, statisches Objekt }. Dazu die Namen aller Traeger.
local function missionUnits(mission, db)
    local units, carriers = {}, {}
    local SIDES = { red = 1, blue = 2, neutrals = 0 }
    for side, coalition in pairs(mission.coalition or {}) do
        for _, country in pairs(coalition.country or {}) do
            for _, category in pairs({ 'plane', 'helicopter', 'vehicle', 'ship', 'static' }) do
                for _, group in pairs(country[category] and country[category].group or {}) do
                    for _, u in pairs(group.units or {}) do
                        units[#units + 1] = { u.unitId or 0, tostring(u.type), SIDES[side] or 0, tostring(u.name or ''), category == 'static' and 1 or 0 }
                        local def = category == 'ship' and db and db.unit_by_type[u.type]
                        if def and (has(def.attribute, CARRIER, 0) or has(def.Categories, CARRIER, 0)) then
                            carriers[#carriers + 1] = tostring(u.name or '')
                            carriers[#carriers + 1] = tostring(u.type)
                            carriers[#carriers + 1] = tostring(def.DisplayName or '')
                        end
                    end
                end
            end
        end
    end
    return units, carriers
end

-- ---------------------------------------------------------------- DCS-Auswertung sichern

-- DCS schreibt debrief.log erst kurz nach dem Missionsende und ueberschreibt sie bei der naechsten
-- Mission. Laeuft das Logbuch nicht, wird sie deshalb hier vor der naechsten Mission gesichert.
local function rescueDebrief()
    local made = lfs.attributes(DEBRIEF, 'modification')
    if not made or not lfs.attributes(FOLDER, 'mode') then return end
    for name in lfs.dir(FOLDER) do
        local id = name:match('^(%d+%-%d+)%.jsonl$')
        if id and not lfs.attributes(DIR .. id .. '.debrief.log', 'mode') then
            local ended = lfs.attributes(DIR .. name, 'modification')
            if ended and made >= ended - 5 and made <= ended + 180 then
                local f = io.open(DEBRIEF, 'rb')
                local text = f and f:read('*a') or ''
                if f then f:close() end
                local from = text:find('\nevents%s*=')
                local out = from and io.open(DIR .. id .. '.debrief.tmp', 'wb')
                if out then
                    out:write(text:sub(from + 1))
                    out:close()
                    os.rename(DIR .. id .. '.debrief.tmp', DIR .. id .. '.debrief.log')
                end
            end
        end
    end
end

-- ---------------------------------------------------------------- Aufzeichnung

local function openFile()
    lfs.mkdir(FOLDER)
    local db = database()
    try(writeTypes, db)
    local id = os.date('%Y%m%d-%H%M%S')
    file = io.open(DIR .. id .. '.jsonl', 'wb')
    if not file then return end
    local current = try(sim.getCurrentMission)
    local mission = current and (current.mission or current) or {}
    local units, carriers = try(missionUnits, mission, db)
    local me = myId()
    put('start', {
        v = 1, mission = try(sim.getMissionName) or '', theatre = mission.theatre or '', clock = mission.start_time or 0,
        mp = try(sim.isMultiplayer) == true, server = try(sim.isServer) == true,
        me = me and try(net.get_name, me) or nil, units = units or {}, carriers = carriers or {},
    })
end

local function speedAndHeight()
    local v = try(Export.LoGetVectorVelocity)
    local speed = type(v) == 'table' and math.sqrt((v.x or 0) ^ 2 + (v.y or 0) ^ 2 + (v.z or 0) ^ 2) or try(Export.LoGetTrueAirSpeed)
    return speed, try(Export.LoGetAltitudeAboveGroundLevel)
end

local function leave(why)
    if seat then put('leave', { why = why, air = seat.air }) end
    seat = nil
end

local function enter(object, slot, side, data)
    if not file then openFile() end
    local unit = unitOf(slot)
    local kind = data and data.Name or unit and try(sim.getUnitType, unit)
    if not kind then return end
    local speed, height = speedAndHeight()
    local category = unit and try(sim.getUnitProperty, unit, sim.UNIT_CATEGORY) or ''
    local db = database()
    local heli = db and db.helicopter_by_type and db.helicopter_by_type[kind] ~= nil or tostring(category):lower():find('heli') ~= nil
    seat = { object = object, slot = slot, unit = unit, heli = heli, base = 0, count = 0 }
    seat.air = (speed and height and (heli and speed > 10 and height > 10 or not heli and speed > 45)) and true or false
    if height and not seat.air then seat.base = height end
    put('enter', {
        obj = object, unit = unit, slot = slot, side = side, type = tostring(kind), heli = heli, air = seat.air,
        name = try(sim.getUnitTypeAttribute, kind, 'DisplayName'), unitName = data and data.UnitName,
        task = unit and try(sim.getUnitProperty, unit, sim.UNIT_TASK),
    })
end

-- Reserve, falls ein Server keine Start- und Landemeldungen schickt: Flugzustand aus Tempo und Hoehe.
local function watchFlight()
    local speed, height = speedAndHeight()
    if not speed or not height then return end
    local air = seat.air
    if seat.heli then
        if height > seat.base + 3 then air = true elseif speed < 18 and height < seat.base + 1.5 then air = false end
    else
        if speed < 25 then air = false; if not seat.air then seat.base = height end
        elseif speed > 45 and height > seat.base + 3 then air = true end
    end
    if air == seat.air then seat.count = 0; return end
    seat.count = seat.count + 1
    if seat.count >= 3 then
        seat.air, seat.count = air, 0
        put(air and 'air' or 'ground', { t = clock - 2 })
    end
end

local function sample()
    if try(sim.isTrackPlaying) then return end
    clock = try(sim.getModelTime) or clock
    local slot, side = slotOf(myId())
    local object = try(Export.LoGetPlayerPlaneId)
    if object == 0 then object = nil end
    local data = object and try(Export.LoGetSelfData) or nil
    if type(data) ~= 'table' then data = nil end

    if seat then
        if slot ~= seat.slot then leave('slot')
        elseif object ~= seat.object and (object or seat.object) then leave('gone') end
    end
    -- Ohne Freigabe der eigenen Flugdaten (Servereinstellung) zaehlt allein der belegte Platz.
    if not seat then
        if object and data then enter(object, slot, side, data)
        elseif not object and unitOf(slot) and try(Export.LoIsOwnshipExportAllowed) == false then enter(nil, slot, side, nil) end
    end
    if seat then
        watchFlight()
        if os.time() - lastTick >= TICK_SECONDS then lastTick = os.time(); put('tick', { air = seat.air }) end
    end
end

-- Ereignisse der eigenen Maschine, auch wenn ein Besatzungsmitglied sie ausloest
local function mine(player, unit)
    if not player and not unit then return false end
    if player and player == myId() then return true end
    local own = seat and seat.unit
    if not own then return false end
    return unitOf(unit) == own or (player and player ~= 0 and unitOf(slotOf(player)) == own) or false
end

local function gameEvent(name, a, b, c, d, e, f, g)
    if not file then return end
    clock = try(sim.getModelTime) or clock
    if name == 'kill' then
        if mine(a) then put('kill', { side = c, victim = tostring(e or ''), vside = f, player = d and d ~= -1 and d ~= 0 and try(net.get_name, d) or nil, weapon = tostring(g or '') })
        elseif mine(d) then put('hit', { by = tostring(b or ''), weapon = tostring(g or '') }) end
    elseif name == 'takeoff' or name == 'landing' then
        if mine(a, b) then put(name, { place = tostring(c or '') }) end
    elseif name == 'crash' or name == 'eject' or name == 'pilot_death' then
        if mine(a, b) then put(name, {}) end
    end
end

-- ---------------------------------------------------------------- Rueckrufe

-- Ein Fehler hier darf DCS nie stoeren: melden, und nach mehreren Fehlern still abschalten.
local function guard(f)
    return function(...)
        if failures >= 10 then return end
        local ok, err = pcall(f, ...)
        if not ok then
            failures = failures + 1
            log.write('DCS-LOGBUCH', log.ERROR, tostring(err))
        end
    end
end

local function stop()
    if file then
        leave('stop')
        put('stop', {})
        file:close()
    end
    file, seat = nil, nil
end

hook.onMissionLoadBegin = guard(function() stop(); rescueDebrief() end)
hook.onSimulationStart = guard(function() stop(); rescueDebrief(); clock = 0 end)
hook.onSimulationStop = guard(stop)
hook.onGameEvent = guard(gameEvent)
hook.onSimulationFrame = guard(function()
    local now = try(sim.getRealTime) or os.time()
    if now - lastSample < SAMPLE_SECONDS and now >= lastSample then return end
    lastSample = now
    sample()
end)

pcall(rescueDebrief)
sim.setUserCallbacks(hook)
log.write('DCS-LOGBUCH', log.INFO, 'Aufzeichnung bereit: ' .. DIR)
