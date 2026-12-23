-- genelens.comparemates.lua: the letters of the two animals put beside the Compare Mates screen's data.
-- Run from the repo root with Lua 5.3:  lua tests/lua/test_comparemates.lua
local nChecks = 0
local function eq(a, b, s)
	nChecks = nChecks + 1
	if a ~= b then
		error(s .. ": got " .. tostring(a) .. ", expected " .. tostring(b), 2)
	end
end

-- the game: its data store, and the letters by id and kind
local tStore, tAsked = {}, {}
api = { ui2 = {
	GetDataStoreContext = function(...) return table.concat({ ... }, "/") end,
	SetDataStoreElement = function(context, sKey, v) tStore[context .. "/" .. sKey] = v end,
} }
local function gene(s)
	local t = {}
	for i = 1, #s do
		t[i] = s:sub(i, i)
	end
	return t
end
local tGenes = {
	["7/0"] = { tLongevity = gene("BCBBAABABDAB"), tSize = gene("BBABBBABBABB"), tFertility = gene("DAADBDBCBDAA"), tImmunity = gene("ADCACDDDABCC") },
	["guid-1/2"] = { tLongevity = gene("AAAAAABBBBBB"), tFertility = gene("CCCCCCDDDDDD") },    -- an exhibit animal's two
	["8/0"] = { tLongevity = gene("????????????"), tSize = gene("ABAB"), tFertility = "no", tImmunity = gene("ADCACDDDABCC") },
	["9/0"] = { tLongevity = gene("ABCDABCDABCE") },
}
package.preload["Helpers.CompareMatesUIUtils"] = function()
	return { GetGenes = function(nID, nIDType, animalsAPI, exhibitsAPI)
		tAsked[#tAsked + 1] = tostring(nID) .. "/" .. tostring(nIDType) .. "/" .. tostring(animalsAPI) .. "/" .. tostring(exhibitsAPI)
		if nID == "broken" then
			error("no such animal")
		end
		return tGenes[tostring(nID) .. "/" .. tostring(nIDType)]
	end }
end

-- the game's module(...): a table that is the module and its environment's name
function module(sName)
	local t = {}
	package.loaded[sName] = t
	return t
end
local M = assert(loadfile("pack/GeneLensMaster/Main/genelens.comparemates.lua"))("GeneLens.CompareMates") or package.loaded["GeneLens.CompareMates"]

local function send(tMother, tFather)
	tStore, tAsked = {}, {}
	M.Send({ tMother = tMother, tFather = tFather, animalsAPI = "animals", exhibitsAPI = "exhibits" })
end
local function at(s)
	return tStore["compareMates/genelens/" .. s]
end

send({ nID = 7, nIDType = 0 }, { nID = "guid-1", nIDType = 2 })
eq(at("mother_longevity"), "BCBBAABABDAB", "the first strand, then the second")
eq(at("mother_size"), "BBABBBABBABB", "size")
eq(at("mother_fertility"), "DAADBDBCBDAA", "fertility")
eq(at("mother_immunity"), "ADCACDDDABCC", "immunity")
eq(at("father_longevity"), "AAAAAABBBBBB", "the father's, by GUID")
eq(at("father_size"), "", "a gene the game doesn't give")
eq(at("father_immunity"), "", "another")
table.sort(tAsked)
eq(table.concat(tAsked, " "), "7/0/animals/exhibits guid-1/2/animals/exhibits", "asked with the popup's own APIs, once each")

send({ nID = 7, nIDType = 0 }, {})
eq(at("mother_size"), "BBABBBABBABB", "one parent chosen: its letters")
eq(at("father_longevity"), "", "the other's cleared")
eq(#tAsked, 1, "nothing asked for no animal")

send({ nID = 8, nIDType = 0 }, { nID = "broken", nIDType = 0 })
eq(at("mother_longevity"), "", "unknown genes")
eq(at("mother_size"), "", "too few letters")
eq(at("mother_fertility"), "", "not a list")
eq(at("mother_immunity"), "ADCACDDDABCC", "the rest stays")
eq(at("father_immunity"), "", "an error of the game's: no letters, no error")

send({ nID = 9, nIDType = 0 }, nil)
eq(at("mother_longevity"), "", "a letter past D")

send(nil, nil)
eq(at("mother_longevity"), "", "a popup without parents")

-- the registration: the hook on the game's popup, and the scripts on both pages
local tMod, tHook, fnEntry = nil, nil, nil
local Db = assert(loadfile("pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua"))("Database.GeneLensMasterLuaDatabase") or package.loaded["Database.GeneLensMasterLuaDatabase"]
local tCall = {}
Db.AddContentToCall(tCall)
tCall[1].AddBEASTMod(function(t) tMod = t end)
tCall[1].AddBEASTHooks(function(t) tHook = t end)
eq(table.concat(tMod.hub.scripts, " "), "js/mods/genelens/badges.js js/mods/genelens/popups.js", "the hub page's scripts")
eq(table.concat(tMod.park.scripts, " "), "js/mods/genelens/popups.js", "the zoo page's script")
eq(tHook.module .. "." .. tHook.func, "Editors.Animal.CompareMatesPopup._SetOffspringData", "the hook")
tStore = {}
tHook.after({ tMother = { nID = 7, nIDType = 0 }, tFather = {}, animalsAPI = "animals", exhibitsAPI = "exhibits" })
eq(at("mother_longevity"), "BCBBAABABDAB", "the hook sends")
print("test_comparemates: " .. nChecks .. " checks passed")
