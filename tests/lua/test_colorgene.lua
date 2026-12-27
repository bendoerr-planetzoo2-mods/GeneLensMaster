-- genelens.colorgene.lua against a stand-in for the DLL
local nPassed, nFailed = 0, 0
local function check(bOk, sWhat)
	if bOk then
		nPassed = nPassed + 1
	else
		nFailed = nFailed + 1
		print("FAIL: " .. sWhat)
	end
end

local COLOR = "ADBCABACABAB"
local GENES = ""                    -- the DLL's other 60 letters, resilience at 25 to 36 included; no two genes alike
for i = 0, 59 do
	local n = (i * 7 + i // 5) % 4
	GENES = GENES .. ("ABCD"):sub(n + 1, n + 1)
end

local function pack(s)
	local n = 0
	for i = #s, 1, -1 do
		n = n << 2 | (s:byte(i) - 65)
	end
	return n
end

local FIRST = { tSize = 1, tLongevity = 13, tFertility = 37, tImmunity = 49 }
local function letters(sGene)
	local t = {}
	for i = 1, 12 do
		t[i] = GENES:sub(FIRST[sGene] + i - 1, FIRST[sGene] + i - 1)
	end
	return t
end

local tGame, tAnimals, nLoads, nMorph, sLog
local function newAnimals(fnGetGenes)
	return { GetGenes = fnGetGenes, GetColourMorphInt = function() return nMorph end }
end
local function load(sPath, sName)
	nLoads = nLoads + 1
	check(sPath == ".\\Win64\\ovldata\\GeneLensMaster\\native\\genelensmaster.dll" and sName == "ReadGenes", "its own DLL: " .. tostring(sPath))
	return function(fn, nEntity)
		assert(fn == tAnimals.GetGenes, "the DLL needs the GetGenes of the zoo's animals")
		if nEntity == 7 then
			return pack(COLOR), pack(GENES:sub(1, 30)), pack(GENES:sub(31))
		end
	end
end
package.preload["BEAST.Log"] = function()
	return { Append = function(sLevel, sMod, sText) sLog = sLog .. sLevel .. " " .. sMod .. " " .. sText end }
end

local tModule
function module()
	tModule = {}
	return tModule
end
local function start(fnLoad)
	tGame, nLoads, nMorph, sLog = {}, 0, 99, ""
	for sGene in pairs(FIRST) do
		tGame[sGene] = letters(sGene)
	end
	tAnimals = newAnimals(function() return tGame end)
	package.loadlib = fnLoad
	assert(loadfile("pack/GeneLensMaster/Main/genelens.colorgene.lua"))("GeneLens.ColorGene")
	return tModule
end

local M = start(load)
check(nLoads == 0, "the DLL isn't loaded before the first question")
check(M.Read(7, tAnimals) == COLOR and M.Read(7, tAnimals) == COLOR and nLoads == 1, "the 12 letters, in order, and the DLL is loaded once")
local s, sWhy = M.Read(8, tAnimals)
check(s == nil and sWhy == "no genes for this animal" and M.Read(7, tAnimals) == COLOR, "an animal the DLL doesn't know: " .. tostring(sWhy))
check(M.Read(7, nil) == nil and M.Read(7, {}) == nil and M.Read(7, 5) == nil, "anything else for animals: no answer and no error")

for sWhat, fnOther in pairs({ ["GetGenes gives nothing"] = function() end, ["GetGenes throws"] = function() error("not a habitat animal") end }) do
	local tGood = tAnimals
	tAnimals = newAnimals(fnOther)
	s, sWhy = M.Read(7, tAnimals)
	check(s == nil and sWhy == "the game gives no genes to check this animal against", sWhat .. ": " .. tostring(sWhy))
	tAnimals = tGood
	check(M.Read(7, tAnimals) == COLOR and sLog == "", "and it stays on")
end

nMorph = 0
check(M.Read(7, tAnimals) == COLOR, "the game shows the morph that the letters give")
nMorph = 1
s, sWhy = M.Read(7, tAnimals)
check(s == nil and sWhy:find("don't match the morph", 1, true) ~= nil and sLog:find("don't match the morph", 1, true) ~= nil, "the game shows another morph: no answer, and the log says so")
nMorph = 99
check(M.Read(7, tAnimals) == nil, "and it stays off")

for sGene in pairs(FIRST) do
	M = start(load)
	tGame[sGene][12] = tGame[sGene][12] == "A" and "B" or "A"
	s, sWhy = M.Read(7, tAnimals)
	check(s == nil and sWhy:find("don't match the game's", 1, true) ~= nil, "one letter of " .. sGene .. " differs: no answer")
	tGame[sGene] = letters(sGene)
	check(M.Read(7, tAnimals) == nil, "and it stays off")
end

M = start(function() return nil, "blocked", "open" end)
s, sWhy = M.Read(7, tAnimals)
check(s == nil and sWhy == "the DLL didn't load: blocked" and sLog:find("blocked", 1, true) ~= nil, "a blocked DLL: " .. tostring(sWhy))
M = start(nil)
check(M.Read(7, tAnimals) == nil, "a game without loadlib: no answer and no error")

print(string.format("test_colorgene: %d passed, %d failed", nPassed, nFailed))
os.exit(nFailed == 0 and 0 or 1)
