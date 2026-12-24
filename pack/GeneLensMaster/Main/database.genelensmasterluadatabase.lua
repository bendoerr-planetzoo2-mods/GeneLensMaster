-- Registers Gene Lens Master with BEAST.
--
-- The game runs this file without catching errors: take every global from _G before module(...),
-- and only build tables at the top level.

local global = _G
local pcall  = global.pcall
local table  = global.table

local Database = module(...)

local bSortFailed = false    -- logged once

-- Only BEAST's names: the game calls any of its own hooks it finds here
local BEASTEntry = {
	AddBEASTMod = function(fnAdd)
		fnAdd({
			name = "GeneLensMaster",
			version = "0.2.0",
			needsBEAST = "0.1",
			-- the dim level (wire.js)
			store = { budget = 100, version = 1 },
			overlay = "GeneLensMaster/UI/GeneLensMasterUI",
			hub = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/badges.js", "js/mods/genelens/popups.js" } },
			park = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/popups.js" } },
		})
	end,
	-- Compare Mates (genelens.comparemates.lua)
	AddBEASTHooks = function(fnAdd)
		fnAdd({ module = "Editors.Animal.CompareMatesPopup", func = "_SetOffspringData", after = function(popup)
			local CompareMates = global.require("GeneLens.CompareMates")
			CompareMates.Send(popup)
			CompareMates.Rank(popup)
		end })
		fnAdd({ module = "Editors.Animal.CompareMatesPopup", func = "_SortMates", around = function(callNext, popup, bFathers, sTab, bDescending)
			if global.tonumber(sTab) ~= 5 then    -- 5: the average's column (compare.js)
				return callNext(popup, bFathers, sTab, bDescending)
			end
			local bOk, e = pcall(global.require("GeneLens.CompareMates").Sort, popup, bFathers, bDescending)
			if not bOk then
				-- Sort by name: the game's sort can't order this column. Don't throw: BEAST would switch the hook off
				callNext(popup, bFathers, 0, bDescending)
				if not bSortFailed then
					bSortFailed = true
					pcall(function()
						global.require("BEAST.Log").Append("error", "GeneLensMaster", "Compare Mates sorts by name instead of average: " .. global.tostring(e))
					end)
				end
			end
		end })
	end,
}

Database.AddContentToCall = function(tContentToCall)
	pcall(table.insert, tContentToCall, BEASTEntry)
end
