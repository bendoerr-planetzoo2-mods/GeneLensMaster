-----------------------------------------------------------------------
--  GeneLens.CompareMates: the letters of the two animals on the game's
--  Compare Mates screen, for compare.js.
--
--  The game sends that screen each parent's grades and the young's lowest
--  and highest, not the letters. Its popup (Editors.Animal.CompareMatesPopup,
--  the same in a zoo and in Trading & Storage) works the young out in
--  _SetOffspringData, on opening and on every choice of a parent. BEAST runs
--  Send after it: the letters are read with the game's own GetGenes, for
--  animals in the zoo, in storage and on the market, and put beside the
--  popup's other data, as compareMates/genelens/<mother|father>_<gene>, the
--  12 letters in a row (the first strand, then the second), or "" without
--  them. The popup's Shutdown deletes compareMates, and this with it.
--  Only reads the game.
-----------------------------------------------------------------------
local global  = _G
local api     = global.api
local pcall   = global.pcall
local type    = global.type
local ipairs  = global.ipairs
local pairs   = global.pairs
local require = global.require
local table   = global.table
local string  = global.string

local CompareMates = module(...)

local GENES = { "Longevity", "Size", "Fertility", "Immunity" }
local LETTERS = 12
local PARENTS = { mother = "tMother", father = "tFather" }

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

-- after _SetOffspringData(popup)
function CompareMates.Send(popup)
	local Utils = require("Helpers.CompareMatesUIUtils")
	local context = api.ui2.GetDataStoreContext("compareMates", "genelens")
	for sWho, sParent in pairs(PARENTS) do
		local tAnimal, tGenes = popup[sParent], nil
		if type(tAnimal) == "table" and tAnimal.nID ~= nil then
			local bOk, t = pcall(Utils.GetGenes, tAnimal.nID, tAnimal.nIDType, popup.animalsAPI, popup.exhibitsAPI)
			tGenes = bOk and type(t) == "table" and t or nil
		end
		for _, sGene in ipairs(GENES) do
			api.ui2.SetDataStoreElement(context, sWho .. "_" .. string.lower(sGene), lettersOf(tGenes and tGenes["t" .. sGene]))
		end
	end
end
