-- GeneLens.CompareMates: data for compare.js on the game's Compare Mates screen, and the sort by
-- average. The game sends the screen grades, not letters. Only reads the game.
--
-- compareMates/genelens/<mother|father>_<gene>
--     12 letters, the first strand then the second, or "" if unknown
-- compareMates/<mothers|fathers>/<animal>/genelensRank
--     1 for the best mates of the parent chosen on the other side, 2 for the second best, else 0;
--     ties share it
--
-- The game deletes both when the screen closes.

local global  = _G
local api     = global.api
local pcall   = global.pcall
local type    = global.type
local ipairs  = global.ipairs
local pairs   = global.pairs
local require = global.require
local table   = global.table
local string  = global.string
local math    = global.math

local CompareMates = module(...)

local GENES = { "Longevity", "Size", "Fertility", "Immunity" }
local EXHIBIT_GENES = { "Longevity", "Fertility" }
local PAIRED = { Fertility = true, Immunity = true }    -- they count the places whose two letters differ, the others A and B
local LETTERS = 12
local PARENTS = { mother = "tMother", father = "tFather" }
local PERFECT = 1000    -- more than the genes of any pair's young add up to (4 genes, 4 young, 12 letters)

-- a gene's letters in a row, or "" when they aren't 12 letters
local function lettersOf(tGene)
	if type(tGene) ~= "table" then
		return ""
	end
	local tOut = {}
	for i = 1, LETTERS do
		if type(tGene[i]) ~= "string" or not string.find(tGene[i], "^[A-D]$") then
			return ""
		end
		tOut[i] = tGene[i]
	end
	return table.concat(tOut)
end

-- what one of the game's helpers says about an animal ({ nID, nIDType }), or nil
local function ask(popup, sHelper, tAnimal)
	if type(tAnimal) ~= "table" or tAnimal.nID == nil then
		return nil
	end
	local fn = require("Helpers.CompareMatesUIUtils")[sHelper]
	local bOk, t = pcall(fn, tAnimal.nID, tAnimal.nIDType, popup.animalsAPI, popup.exhibitsAPI)
	return bOk and type(t) == "table" and t or nil
end

-- an animal's letters by gene, "" for what isn't known
local function genesOf(popup, tAnimal)
	local tGenes, tOut = ask(popup, "GetGenes", tAnimal), {}
	for _, sGene in ipairs(GENES) do
		tOut[sGene] = lettersOf(tGenes and tGenes["t" .. sGene])
	end
	return tOut
end

-- after _SetOffspringData(popup)
function CompareMates.Send(popup)
	local context = api.ui2.GetDataStoreContext("compareMates", "genelens")
	for sWho, sParent in pairs(PARENTS) do
		local tLetters = genesOf(popup, popup[sParent])
		for _, sGene in ipairs(GENES) do
			api.ui2.SetDataStoreElement(context, sWho .. "_" .. string.lower(sGene), tLetters[sGene])
		end
	end
end

local function genesFor(popup)
	return popup.bHabitatSpecies and GENES or EXHIBIT_GENES
end

-- How good a pair's young are: higher is better, nil if a gene is unknown. A gene has four equally likely young, one strand
-- from each parent. If any young can have 100% in every gene: PERFECT plus that chance in 256ths (exhibit animals: 16ths).
-- Otherwise: the genes of all young added up, in 12ths. Whole numbers keep ties exact
function CompareMates.Judge(tMother, tFather, tGenes)
	local nPerfect, nSum = 1, 0
	for _, sGene in ipairs(tGenes) do
		local sMother, sFather, nFull = tMother[sGene], tFather[sGene], 0
		if sMother == "" or sFather == "" then
			return nil
		end
		for nM = 0, 6, 6 do
			for nF = 0, 6, 6 do
				local nGood = 0
				for i = 1, 6 do
					local m, f = string.sub(sMother, nM + i, nM + i), string.sub(sFather, nF + i, nF + i)
					if PAIRED[sGene] then
						nGood = nGood + (m ~= f and 2 or 0)
					else
						nGood = nGood + ((m == "A" or m == "B") and 1 or 0) + ((f == "A" or f == "B") and 1 or 0)
					end
				end
				nSum = nSum + nGood
				nFull = nFull + (nGood == LETTERS and 1 or 0)
			end
		end
		nPerfect = nPerfect * nFull
	end
	return nPerfect > 0 and PERFECT + nPerfect or nSum
end

-- an animal that can have young: not one the game calls infertile (its highest chance to conceive is 0%, whatever changes)
local function isFertile(popup, tAnimal)
	local tWarnings = ask(popup, "GetMatingWarnings", tAnimal)
	return tWarnings ~= nil and not tWarnings.bInfertile
end

-- after _SetOffspringData(popup): the best mates in both lists, each for the parent chosen on the other side
function CompareMates.Rank(popup)
	for _, sParent in pairs(PARENTS) do
		local tOther = popup[sParent == "tMother" and "tFather" or "tMother"]
		local tOthers = isFertile(popup, tOther) and genesOf(popup, tOther) or nil
		local tMates, tScores, nFirst, nSecond = popup.tAdults[sParent], {}, 0, 0
		for i, tMate in ipairs(tMates) do
			local nScore = tOthers and isFertile(popup, tMate) and CompareMates.Judge(tOthers, genesOf(popup, tMate), genesFor(popup)) or 0
			tScores[i] = nScore
			if nScore > nFirst then
				nFirst, nSecond = nScore, nFirst
			elseif nScore < nFirst and nScore > nSecond then
				nSecond = nScore
			end
		end
		for i, tMate in ipairs(tMates) do
			local context = popup:_GetAnimalDataStoreContext(tMate.nID, tMate.nIDType, sParent == "tFather")
			local nScore = tScores[i]
			api.ui2.SetDataStoreElement(context, "genelensRank", nScore == 0 and 0 or nScore == nFirst and 1 or nScore == nSecond and 2 or 0)
		end
	end
end

-- _SortMates(popup, bFathers, sTab, bDescending) for the average's column: the game's own knows only its five
function CompareMates.Sort(popup, bFathers, bDescending)
	local tList = {}
	for i, tMate in ipairs(popup.tAdults[bFathers and "tFather" or "tMother"]) do
		local tData, nSum = popup:_GetParentData(tMate.nID, tMate.nIDType), 0
		for _, sGene in ipairs(genesFor(popup)) do
			nSum = nSum + tData.tGenes["n" .. sGene]
		end
		-- a gene is a number of 12ths: whole numbers, so that the same average is a tie, and the name decides
		tList[i] = { tMate = tMate, nSum = math.floor(nSum * 12 + 0.5), sName = string.upper(tData.sName) }
	end
	table.sort(tList, function(tLeft, tRight)
		if tLeft.nSum ~= tRight.nSum then
			if bDescending then
				return tLeft.nSum > tRight.nSum
			end
			return tLeft.nSum < tRight.nSum
		end
		return tLeft.sName < tRight.sName
	end)
	for i, t in ipairs(tList) do
		api.ui2.SetDataStoreElement(popup:_GetAnimalDataStoreContext(t.tMate.nID, t.tMate.nIDType, bFathers), "sortField", i)
	end
end
