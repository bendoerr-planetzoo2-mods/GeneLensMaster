local nChecks = 0
local function eq(a, b, s)
	nChecks = nChecks + 1
	if a ~= b then
		error(s .. ": got " .. tostring(a) .. ", expected " .. tostring(b), 2)
	end
end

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
	["guid-1/2"] = { tLongevity = gene("AAAAAABBBBBB"), tFertility = gene("CCCCCCDDDDDD") },
	["8/0"] = { tLongevity = gene("????????????"), tSize = gene("ABAB"), tFertility = "no", tImmunity = gene("ADCACDDDABCC") },
	["9/0"] = { tLongevity = gene("ABCDABCDABCE") },
}
package.preload["Helpers.CompareMatesUIUtils"] = function()
	return { nEntityID = 0, GetGenes = function(nID, nIDType, animalsAPI, exhibitsAPI)
		tAsked[#tAsked + 1] = tostring(nID) .. "/" .. tostring(nIDType) .. "/" .. tostring(animalsAPI) .. "/" .. tostring(exhibitsAPI)
		if nID == "broken" then
			error("no such animal")
		end
		return tGenes[tostring(nID) .. "/" .. tostring(nIDType)]
	end, GetMatingWarnings = function(nID)
		return { tWarningsArray = {}, bMatingBlocked = nID == "pregnant", bInfertile = nID == "old" }
	end }
end

-- The DLL's reader: letters by entity. A species' morphs by place, as the game's table gives them
local tColors, nTableReads = {}, 0
local animals
local tKinds = {}
local tReader = { Read = function(nEntity, animalsAPI, nIDType)
	tKinds[nEntity] = nIDType
	assert(animalsAPI == animals, "behind Trading & Storage only the screen's own animals are the zoo's")
	if tColors[nEntity] == nil then
		return nil, "no genes for this animal"
	end
	return tColors[nEntity]
end }
package.preload["GeneLens.ColorGene"] = function() return tReader end
api.database = {
	GetPreparedStatementInstance = function(sDatabase, sStatement) return sDatabase .. "/" .. sStatement end,
	BindComplete = function() end,
	Step = function() end,
	GetAllResults = function(cInstance)
		assert(cInstance == "Animals/GetColourMorphData", cInstance)
		nTableReads = nTableReads + 1
		return { { "Gemsbok", 0, 0.025 }, { "Gemsbok", 1, 0.0256 }, { "Buffalo", 0, 0.025 } }
	end,
}
animals = setmetatable({
	GetAnimalColourVariationName = function(_, sSpecies, i, nGender, nShade) return "[" .. table.concat({ sSpecies, i, nGender, nShade }, "_") .. "]" end,
	GetGender = function(_, nEntity) return nEntity % 2 end,
}, { __tostring = function() return "animals" end })
local helpers = { Gender_Female = 1 }

function module(sName)
	local t = {}
	package.loaded[sName] = t
	return t
end
local Color = assert(loadfile("pack/GeneLensMaster/Main/genelens.color.lua"))("GeneLens.Color") or package.loaded["GeneLens.Color"]
local M = assert(loadfile("pack/GeneLensMaster/Main/genelens.comparemates.lua"))("GeneLens.CompareMates") or package.loaded["GeneLens.CompareMates"]

local function send(tMother, tFather)
	tStore, tAsked = {}, {}
	M.Send({ tMother = tMother, tFather = tFather, animalsAPI = animals, exhibitsAPI = "exhibits", animalsDataHelpersAPI = helpers, sSpecies = "Gemsbok", bHabitatSpecies = true })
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

tColors = { [7] = "ADCCCBBADBCD", ["guid-1"] = "AAAAAAAAAAAA" }
send({ nID = 7, nIDType = 0 }, { nID = "guid-1", nIDType = 2 })
eq(at("mother_color"), "ADCCCBBADBCD", "the color gene")
eq(at("father_color"), "AAAAAAAAAAAA", "in storage or on the Market too")
eq(tKinds[7] .. "/" .. tKinds["guid-1"], "0/2", "with the game's kind of id")
eq(at("morph0") .. at("morph1") .. at("morph2") .. at("morph5"), "[Gemsbok_0_1_0][Gemsbok_1_1_0]", "the species' morphs by the game's own names, nothing for the other places")
tColors = {}

send({ nID = 7, nIDType = 0 }, {})
eq(at("mother_color"), "", "an animal the DLL doesn't know")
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

-- how good a pair's young are. All A for the mother; FULL with it: 100% in every gene of every young
local GENES, EXHIBIT = { "Longevity", "Size", "Fertility", "Immunity" }, { "Longevity", "Fertility" }
local function letters(sLongevity, sSize, sFertility, sImmunity)
	return { Longevity = sLongevity, Size = sSize, Fertility = sFertility, Immunity = sImmunity }
end
local A, B, D = "AAAAAA", "BBBBBB", "DDDDDD"
local tAllA, tFull = letters(A .. A, A .. A, A .. A, A .. A), letters(A .. A, A .. A, B .. B, B .. B)
eq(M.Judge(tAllA, tFull, GENES), 1256, "always 100%: 256 of 256")
eq(M.Judge(tFull, tAllA, GENES), 1256, "whichever is the mother")
eq(M.Judge(tAllA, letters(A .. A, A .. A, A .. B, A .. B), GENES), 1064, "1 in 4")
eq(M.Judge(letters(A .. A, A .. A, A .. B, A .. B), letters(A .. A, A .. A, B .. B, B .. B), GENES), 1064, "1 in 4, from the other side")
eq(M.Judge(letters(A .. D, A .. A, A .. A, A .. A), letters(A .. D, A .. A, A .. B, A .. B), GENES), 1016, "1 in 16")
eq(M.Judge(letters(A .. D, A .. D, A .. B, A .. B), letters(A .. D, A .. D, B .. "CABAAB", B .. "CABAAB"), GENES), 1001, "1 in 256: only one young has it")
eq(M.Judge(tAllA, letters(A .. A, A .. A, B .. B, A .. A), GENES), 144, "never: 3 genes of 4 young of 12")
eq(M.Judge(tAllA, letters(D .. D, A .. A, B .. B, B .. B), GENES), 168, "never, but half of Longevity: better")
eq(M.Judge(letters("BCBBAABABDAB", "BBABBBABBABB", "DAADBDBCBDAA", "ADCACDDDABCC"), letters("BBBADBCBAAAB", "BBBAABABBABA", "BDDABBDBCABD", "CDCADBAACDCD"), GENES), 40 + 48 + 38 + 30, "a mixed pair: 83% four times, 100% four times, 50 83 83 100, 33 50 83 83")
eq(M.Judge(tAllA, letters(A .. A, "", B .. B, ""), EXHIBIT), 1016, "an exhibit animal's two genes: 16 of 16")
eq(M.Judge(tAllA, letters(A .. A, "", B .. B, B .. B), GENES), nil, "a gene isn't known")

local function popupOf(tMothers, tFathers, bExhibit)
	local popup = { tAdults = { tMother = {}, tFather = {} }, tMother = {}, tFather = {}, animalsAPI = animals, animalsDataHelpersAPI = helpers, exhibitsAPI = "exhibits", sSpecies = "Gemsbok", bHabitatSpecies = not bExhibit, tData = {} }
	for sList, tAnimals in pairs({ tMother = tMothers, tFather = tFathers }) do
		for i, t in ipairs(tAnimals) do
			popup.tAdults[sList][i] = { nID = t[1], nIDType = 0 }
			tGenes[t[1] .. "/0"] = { tLongevity = gene(t[2]), tSize = gene(t[3]), tFertility = gene(t[4]), tImmunity = gene(t[5]) }
		end
	end
	function popup:_GetAnimalDataStoreContext(nID, nIDType, bIsMale)
		return "compareMates/" .. (bIsMale and "fathers" or "mothers") .. "/animal_" .. nID .. "_" .. nIDType
	end
	function popup:_GetParentData(nID)
		return self.tData[nID]
	end
	return popup
end
local function ranks(popup, sList)
	local t = {}
	for i, tMate in ipairs(popup.tAdults[sList == "mothers" and "tMother" or "tFather"]) do
		t[i] = tMate.nID .. "=" .. tostring(tStore["compareMates/" .. sList .. "/animal_" .. tMate.nID .. "_0/genelensRank"])
	end
	return table.concat(t, " ")
end
local AA, AB, BB, DD = A .. A, A .. B, B .. B, D .. D

local tMothers = { { "allA", AA, AA, AA, AA }, { "other", AA, AA, AA, AA } }
local popup = popupOf(tMothers, { { "quarter", AA, AA, AB, AB }, { "half", AA, AA, BB, AB }, { "average", AA, AA, BB, AA }, { "half2", AA, AA, AB, BB }, { "old", AA, AA, BB, BB }, { "quarter2", AA, AA, AB, AB }, { "unknown", "?", AA, BB, BB } })
popup.tMother = popup.tAdults.tMother[1]
tStore = {}
M.Rank(popup)
eq(ranks(popup, "fathers"), "quarter=2 half=1 average=0 half2=1 old=0 quarter2=2 unknown=0", "by the chance of 100% young, ties share it; not the infertile, not the unknown")
eq(ranks(popup, "mothers"), "allA=0 other=0", "no father chosen: no best mother")
popup.tFather = popup.tAdults.tFather[2]
M.Rank(popup)
eq(ranks(popup, "mothers"), "allA=1 other=1", "both chosen: the mothers for that father too")
popup.tMother = { nID = "old", nIDType = 0 }
M.Rank(popup)
eq(ranks(popup, "fathers"), "quarter=0 half=0 average=0 half2=0 old=0 quarter2=0 unknown=0", "a chosen parent that can't have young has no best mate, and the old ranks go")

popup = popupOf(tMothers, { { "pregnant", AA, AA, BB, AA }, { "low", DD, DD, AA, AA }, { "next", DD, AA, BB, AA }, { "next2", AA, DD, AA, BB } })
popup.tMother = popup.tAdults.tMother[1]
M.Rank(popup)
eq(ranks(popup, "fathers"), "pregnant=1 low=0 next=2 next2=2", "no 100% young: by their average; what blocks a mating for now doesn't count")
popup = popupOf(tMothers, { { "one", AA, AA, BB, BB }, { "rest", AA, AA, BB, AA }, { "rest2", DD, AA, BB, AA } })
popup.tMother = popup.tAdults.tMother[1]
M.Rank(popup)
eq(ranks(popup, "fathers"), "one=1 rest=2 rest2=0", "one with 100% young: the second is the best average of the others")
popup = popupOf(tMothers, { { "rest2", DD, AA, BB, AA }, { "rest", AA, AA, BB, AA }, { "one", AA, AA, BB, BB } })
popup.tMother = popup.tAdults.tMother[1]
M.Rank(popup)
eq(ranks(popup, "fathers"), "rest2=0 rest=2 one=1", "the same with the best last in the list")
popup = popupOf(tMothers, { { "b1", AA, "", BB, "" }, { "b2", AA, "", AB, "" }, { "b3", AA, "", AA, "" } }, true)
popup.tMother = popup.tAdults.tMother[1]
M.Rank(popup)
eq(ranks(popup, "fathers"), "b1=1 b2=2 b3=0", "exhibit animals: by their two genes")

-- the odds of a morph: a gemsbok's are at the first two places
eq(Color.Odds("Gemsbok", "ADCCCBBADBCD", "BBBCDBBACBDC"), 25, "one young of four has an A at the same place of both strands")
eq(Color.Odds("Gemsbok", "BBBCDBBACBDC", "ADCCCBBADBCD"), 25, "whichever is the mother")
eq(Color.Odds("Gemsbok", "ABBBBBCBBBBB", "BABBBBCBBBBB"), 0, "carriers of different morphs")
eq(Color.Odds("Gemsbok", "ABBBBBABBBBB", "ABBBBBCBBBBB"), 50, "a morph and a carrier")
eq(Color.Odds("Gemsbok", "AABBBBAABBBB", "AABBBBAABBBB"), 100, "two morphs in one young count once")
eq(Color.Odds("Gemsbok", "BBABBBBBABBB", "BBABBBBBABBB"), 0, "an A where the species has no morph")
eq(Color.Odds("Rhinoceros", "AAAAAAAAAAAA", "AAAAAAAAAAAA"), 0, "a species without morphs")
eq(Color.Odds("Gemsbok", "", "AAAAAAAAAAAA"), 0, "unknown letters")
local function morphs(p, sList)
	local t = {}
	for i, tMate in ipairs(p.tAdults[sList == "mothers" and "tMother" or "tFather"]) do
		t[i] = tMate.nID .. "=" .. tostring(tStore["compareMates/" .. sList .. "/animal_" .. tMate.nID .. "_0/genelensMorph"])
	end
	return table.concat(t, " ")
end
local tMales = { { "carrier", AA, AA, BB, AA }, { "none", AA, AA, BB, AA }, { "shows", AA, AA, BB, AA }, { "old", AA, AA, BB, AA } }
herd = popupOf(tMothers, tMales)
herd.tMother = herd.tAdults.tMother[1]
tColors = { allA = "ABBBBBCBBBBB", carrier = "CBBBBBABBBBB", none = "CBBBBBCBBBBB", shows = "ABBBBBABBBBB", old = "ABBBBBABBBBB" }
M.Rank(herd)
eq(morphs(herd, "fathers"), "carrier=25 none=0 shows=50 old=0", "each mate's odds with the chosen mother; none for the infertile")
eq(morphs(herd, "mothers"), "allA=0 other=0", "no father chosen: no odds")
herd.bHabitatSpecies = false
M.Rank(herd)
eq(morphs(herd, "fathers"), "carrier=0 none=0 shows=0 old=0", "not for exhibit animals")

tStore, tColors = {}, { [7] = "ADCCCBBADBCD" }
local genealogy = { tWorldAPIs = { animals = animals }, selectedAnimalID = 7, sSpecies = "Gemsbok" }
local function onGenealogy(s)
	return tStore["genealogy/genelens/" .. s]
end
Color.SendAnimal(genealogy)
eq(onGenealogy("color") .. onGenealogy("morph0") .. onGenealogy("morph2"), "ADCCCBBADBCD[Gemsbok_0_1_0]", "Genealogy: the animal's letters and its species' morphs")
genealogy.selectedAnimalID = nil
Color.SendAnimal(genealogy)
eq(onGenealogy("color") .. onGenealogy("morph0"), "", "an animal that isn't in the zoo: the last one's go")
eq(nTableReads, 1, "the game's table is read once")

local function fresh()
	return assert(loadfile("pack/GeneLensMaster/Main/genelens.color.lua"))("GeneLens.Color") or package.loaded["GeneLens.Color"]
end
local sLogged, fnResults = "", api.database.GetAllResults
package.preload["BEAST.Log"] = function() return { Append = function(_, _, s) sLogged = sLogged .. s end } end
api.database.GetAllResults = function() error("gone") end
eq(fresh().Odds("Gemsbok", "AAAAAAAAAAAA", "AAAAAAAAAAAA"), 0, "without the game's table: no odds")
eq(sLogged:find("no colormorphs", 1, true) ~= nil, true, "and a line in the log")
api.database.GetAllResults = fnResults
package.loaded["GeneLens.Color"], package.loaded["BEAST.Log"], package.preload["BEAST.Log"] = Color, nil, nil

local function order(p, sList)
	local t = {}
	for _, tMate in ipairs(p.tAdults[sList == "mothers" and "tMother" or "tFather"]) do
		t[tStore["compareMates/" .. sList .. "/animal_" .. tMate.nID .. "_0/sortField"]] = tMate.nID
	end
	return table.concat(t, " ")
end
local function grades(sName, nLongevity, nSize, nFertility, nImmunity)
	return { sName = sName, tGenes = { nLongevity = nLongevity, nSize = nSize, nFertility = nFertility, nImmunity = nImmunity } }
end
popup.bHabitatSpecies = true
popup.tData = { b1 = grades("Zoe", 1 / 12, 1 / 12, 4 / 12, 10 / 12), b2 = grades("abe", 1 / 12, 1 / 12, 10 / 12, 4 / 12), b3 = grades("Kim", 1 / 12, 0, 1, 0) }
M.Sort(popup, true, false)
eq(order(popup, "fathers"), "b3 b2 b1", "the lowest first; the same average by name, whatever its case")
M.Sort(popup, true, true)
eq(order(popup, "fathers"), "b2 b1 b3", "the highest first; still by name")
popup.bHabitatSpecies = false
popup.tData = { b1 = grades("a", 1, nil, 0, nil), b2 = grades("b", 1, nil, 1, nil), b3 = grades("c", 1, nil, 0.5, nil) }
M.Sort(popup, true, true)
eq(order(popup, "fathers"), "b2 b3 b1", "exhibit animals: their two genes")

local tMod, tHook, tSort, tGenealogyHook = nil, nil, nil, nil
local Db = assert(loadfile("pack/GeneLensMaster/Main/database.genelensmasterluadatabase.lua"))("Database.GeneLensMasterLuaDatabase") or package.loaded["Database.GeneLensMasterLuaDatabase"]
local tCall = {}
Db.AddContentToCall(tCall)
tCall[1].AddBEASTMod(function(t) tMod = t end)
tCall[1].AddBEASTHooks(function(t)
	if t.func == "_SortMates" then
		tSort = t
	elseif t.module == "Editors.Animal.GenealogyPopup" then
		tGenealogyHook = t
	else
		tHook = t
	end
end)
eq(tMod.needsBEAST, "1.1", "the first BEAST with addComponentHook's change")
eq(table.concat(tMod.hub.scripts, " "), "js/mods/genelens/badges.js js/mods/genelens/popups.js", "the hub page's scripts")
eq(table.concat(tMod.park.scripts, " "), "js/mods/genelens/popups.js", "the zoo page's script")
eq(tHook.module .. "." .. tHook.func, "Editors.Animal.CompareMatesPopup._SetOffspringData", "the hook")
tStore = {}
popup.tMother = { nID = 7, nIDType = 0 }
tHook.after(popup)
eq(at("mother_longevity"), "BCBBAABABDAB", "the hook sends")
eq(ranks(popup, "fathers"), "b1=1 b2=2 b3=0", "and ranks")

eq(tGenealogyHook.func, "_SetAnimalData", "Genealogy's hook")
tStore, genealogy.selectedAnimalID = {}, 7
tGenealogyHook.after(genealogy)
eq(onGenealogy("color"), "ADCCCBBADBCD", "it sends")

eq(tSort.module, "Editors.Animal.CompareMatesPopup", "the sort's hook")
local tNext = {}
local function callNext(p, bFathers, sTab, bDescending)
	tNext[#tNext + 1] = tostring(p == popup) .. "/" .. tostring(bFathers) .. "/" .. tostring(sTab) .. "/" .. tostring(bDescending)
	return "game"
end
eq(tSort.around(callNext, popup, true, "4", true), "game", "a column of the game's: its own sort")
tStore = {}
tSort.around(callNext, popup, true, "5", true)
eq(order(popup, "fathers"), "b2 b3 b1", "the average's: this mod's")
eq(table.concat(tNext, " "), "true/true/4/true", "and not the game's")
local tLog = {}
package.preload["BEAST.Log"] = function()
	return { Append = function(sLevel, sSource, sText)
		tLog[#tLog + 1] = sLevel .. "/" .. sSource .. "/" .. sText
	end }
end
popup.tData = {}
for i = 1, 4 do
	eq(pcall(tSort.around, callNext, popup, true, "5", false), true, "an error isn't thrown, or BEAST would switch the hook off")
	eq(tNext[i + 1], "true/true/0/false", "the list is sorted by name instead, every time")
end
eq(#tLog, 1, "BEAST's log says so once")
eq(tLog[1]:find("^error/GeneLensMaster/Compare Mates sorts by name instead of average: .+") ~= nil, true, "with the reason: " .. tLog[1])
print("test_comparemates: " .. nChecks .. " checks passed")
