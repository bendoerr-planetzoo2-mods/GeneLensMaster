-- The color morph gene, which the game hides from Lua. A DLL reads it from the game's memory.
--
--   local letters, why = require("GeneLens.ColorGene").Read(id, animals, idType)
--
-- animals   the animals API of the zoo to read, as the calling game function has it, such as Compare Mates'
--           self.animalsAPI: behind Trading & Storage the zoo isn't the active world. Call this only while the game
--           reads that zoo itself. The main menu keeps a zoo loaded, and a call into it there can crash the game
-- idType    the game's kind of id, from Helpers.CompareMatesUIUtils: nEntityID, an animal in the zoo, if nil; nGUID, in
--           storage; nMarketsGUID, on Franchise's Market. The others aren't read: nListingID is a listing outside Franchise
-- letters   12 letters from A to D: the mother's strand of 6, then the father's. A morph shows if both
--           strands have an A at the same place and the species has a morph there. With one A the
--           animal carries it. Checked in saves: the strands on 4,940 animals with both parents known,
--           the morphs on 189 with the game's name for their color
-- why       the reason, if letters is nil: habitat animals only
--
-- On every read the DLL's letters for the four known genes are checked against the game's own, and the color
-- letters against the morph the game shows, if any. If they ever differ, this stays off for that kind of id until the
-- game restarts.

local global   = _G
local pcall    = global.pcall
local type     = global.type
local tostring = global.tostring
local package  = global.package
local table    = global.table
local ipairs   = global.ipairs
local string   = global.string
local tonumber = global.tonumber
local require  = global.require
local api      = global.api

local ColorGene = module(...)

-- The game runs in its install folder
local DLL    = ".\\Win64\\ovldata\\GeneLensMaster\\native\\genelensmaster.dll"
local LETTER = { [0] = "A", "B", "C", "D" }
local MORPHS = { [0] = true, true, true, true, true, true }     -- the game's index of a morph is its place; 99 is none
local KNOWN  = {    -- a gene of GetGenes, and where its 12 letters start among the DLL's 60
	{ "tSize", 0 }, { "tLongevity", 12 }, { "tFertility", 36 }, { "tImmunity", 48 },
}

local fnRead  = nil
local tOff    = {}    -- kind of id -> why it is off
local tStored = {}    -- id of an animal in storage or on the Market -> its letters, which never change

local function off(nIDType, sWhy)
	tOff[nIDType] = sWhy
	pcall(function() global.require("BEAST.Log").Append("error", "GeneLensMaster", "no colormorph gene: " .. sWhy) end)
	return nil, sWhy
end

local function letter(nPacked, nPlace)
	return LETTER[(nPacked >> (2 * nPlace)) & 3]
end

local function sameAsGame(tGenes, nLow, nHigh)
	for _, tGene in ipairs(KNOWN) do
		for i = 1, 12 do
			local nPlace = tGene[2] + i - 1
			local sOurs = nPlace < 30 and letter(nLow, nPlace) or letter(nHigh, nPlace - 30)
			if tGenes[tGene[1]][i] ~= sOurs then
				return false
			end
		end
	end
	return true
end

-- the game's function that the DLL goes by, and the morph that the game shows: its place, or nil
local function sourceOf(nIDType, tIDs, oAnimals)
	if nIDType == tIDs.nEntityID then
		return oAnimals.GetGenes, function(nEntity) return oAnimals:GetColourMorphInt(nEntity) end
	end
	local function placeOf(tData)
		return tonumber(string.match(string.lower(tData.sVariationString), "_colourmorph(%d)"))
	end
	if nIDType == tIDs.nGUID then
		return oAnimals.GetMarketAnimalGenes, function(sID) return placeOf(oAnimals:GetMarketAnimalCompareMatesData(sID, nIDType)) end
	elseif nIDType == tIDs.nMarketsGUID then
		return api.planetHub.GetMarketListingAnimalGenes, function(sID) return placeOf(api.planetHub.GetMarketListingCompareMatesData(sID)) end
	end
end

ColorGene.Read = function(xID, oAnimals, nIDType)
	local tIDs = require("Helpers.CompareMatesUIUtils")
	nIDType = nIDType or tIDs.nEntityID
	if tOff[nIDType] ~= nil then
		return nil, tOff[nIDType]
	end
	if tStored[xID] ~= nil then
		return tStored[xID]
	end
	local bKnown, fnGame, fnMorph = pcall(sourceOf, nIDType, tIDs, oAnimals)
	if not bKnown or fnGame == nil then
		return nil, "no genes for this animal"
	end
	if fnRead == nil then
		local bOk, fn, sWhy = pcall(function() return package.loadlib(DLL, "ReadGenes") end)
		if not bOk or type(fn) ~= "function" then
			return off(nIDType, "the DLL didn't load: " .. tostring(bOk and sWhy or fn))
		end
		fnRead = fn
	end

	local bRead, nColor, nLow, nHigh = pcall(function() return fnRead(fnGame, xID) end)
	if not bRead or nColor == nil then
		return nil, "no genes for this animal"
	end
	local bGame, tGenes = pcall(tIDs.GetGenes, xID, nIDType, oAnimals)
	if not bGame or type(tGenes) ~= "table" then
		return nil, "the game gives no genes to check this animal against"
	end
	local bCheck, bSame = pcall(sameAsGame, tGenes, nLow, nHigh)
	if not bCheck or not bSame then
		return off(nIDType, "the genes read don't match the game's: this version of the game isn't supported")
	end

	local tLetters = {}
	for i = 1, 12 do
		tLetters[i] = letter(nColor, i - 1)
	end
	local bMorph, nMorph = pcall(fnMorph, xID)
	if bMorph and MORPHS[nMorph] and (tLetters[nMorph + 1] ~= "A" or tLetters[nMorph + 7] ~= "A") then
		return off(nIDType, "the color letters don't match the morph shown: this version of the game isn't supported")
	end
	local sLetters = table.concat(tLetters)
	if nIDType ~= tIDs.nEntityID then
		tStored[xID] = sLetters
	end
	return sLetters
end
