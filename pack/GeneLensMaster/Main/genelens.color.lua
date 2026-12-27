-- The color morph gene, for compare.js and genealogy.js:
-- <screen>/genelens/color, or mother_color and father_color on Compare Mates
--     12 letters, the first strand then the second. "" if unknown: the animal isn't in the zoo, or the DLL doesn't
--     load or doesn't know this version of the game
-- <screen>/genelens/morph0 to morph5
--     the game's text for the species' morph at each of a strand's 6 places, "" for none

local global     = _G
local api        = global.api
local pcall      = global.pcall
local type       = global.type
local tostring   = global.tostring
local ipairs     = global.ipairs
local string     = global.string
local require    = global.require

local Color = module(...)

local PLACES = 6

local tMorphs = nil     -- species -> { [place] = true }, places from 0

local function morphsOf(sSpecies)
	if tMorphs == nil then
		tMorphs = {}
		local bOk, e = pcall(function()
			local db = api.database
			local cInstance = db.GetPreparedStatementInstance("Animals", "GetColourMorphData")
			db.BindComplete(cInstance)
			db.Step(cInstance)
			for _, tRow in ipairs(db.GetAllResults(cInstance, false)) do
				tMorphs[tRow[1]] = tMorphs[tRow[1]] or {}
				tMorphs[tRow[1]][tRow[2]] = true
			end
		end)
		if not bOk then
			pcall(function()
				global.require("BEAST.Log").Append("error", "GeneLensMaster", "no colormorphs, their table can't be read: " .. tostring(e))
			end)
		end
	end
	return tMorphs[sSpecies]
end

-- only from hooks on the game's own screens, with the animals that the screen reads at that moment
function Color.Letters(nEntity, animalsAPI)
	return type(nEntity) == "number" and require("GeneLens.ColorGene").Read(nEntity, animalsAPI) or ""
end

function Color.SendNames(context, sSpecies, nGender, animalsAPI)
	local tPlaces = morphsOf(sSpecies)
	for i = 0, PLACES - 1 do
		local sName = tPlaces and tPlaces[i] and animalsAPI:GetAnimalColourVariationName(sSpecies, i, nGender, 0)
		api.ui2.SetDataStoreElement(context, "morph" .. i, sName or "")
	end
end

-- how many percent of a pair's young show a morph: each strand of the mother meets each of the father's
function Color.Odds(sSpecies, sMother, sFather)
	local tPlaces, nShown = morphsOf(sSpecies), 0
	if not tPlaces or sMother == "" or sFather == "" then
		return 0
	end
	for nM = 1, 7, 6 do
		for nF = 1, 7, 6 do
			for i = 0, PLACES - 1 do
				if tPlaces[i] and string.sub(sMother, nM + i, nM + i) == "A" and string.sub(sFather, nF + i, nF + i) == "A" then
					nShown = nShown + 1
					break
				end
			end
		end
	end
	return nShown * 25
end

function Color.SendAnimal(popup)
	local context = api.ui2.GetDataStoreContext("genealogy", "genelens")
	local animalsAPI, nEntity = popup.tWorldAPIs.animals, popup.selectedAnimalID
	local sLetters = Color.Letters(nEntity, animalsAPI)
	api.ui2.SetDataStoreElement(context, "color", sLetters)
	Color.SendNames(context, sLetters ~= "" and popup.sSpecies or nil, sLetters ~= "" and animalsAPI:GetGender(nEntity) or nil, animalsAPI)
end
