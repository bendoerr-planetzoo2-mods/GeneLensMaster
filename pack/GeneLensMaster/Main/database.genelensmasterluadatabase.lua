-----------------------------------------------------------------------
--  Database.GeneLensMasterLuaDatabase: Gene Lens Master 0.2.0.
--  Shows animal genetics where the game hides them: a score badge on
--  every Trading and Storage row, through BEAST's row helper; on Trading,
--  the list's best value starred and a dim below a chosen score (0.2);
--  in a zoo, the game's Genealogy screen with an Overall row, every
--  gene's letters and the bad ones marked, and in a zoo and on the hub
--  page its Compare Mates screen with both parents' strands and every
--  young they can have, through BEAST's component hook (BEAST#71).
--  Needs BEAST 0.1 with its data layer (BEAST#33) and store
--  (BEAST#24).
--
--  Its one stored setting, the dim ({ dimBelow }), is a slot in the
--  player profile through BEAST's store, written from the hub page.
--
--  The game runs this file without catching errors: every global is
--  a local taken before module(...), and the
--  top level only builds tables.
--  Writes nothing to saves. The slot is tData.BEAST.GeneLensMaster in
--  the profile.
--  Uninstall: delete Win64\ovldata\GeneLensMaster while the game is
--  closed; the slot stays in the profile, unread.
-----------------------------------------------------------------------
local global = _G
local pcall  = global.pcall
local table  = global.table

local Database = module(...)

-- only BEAST's names: the game calls every hook it finds here
local BEASTEntry = {
	AddBEASTMod = function(fnAdd)
		fnAdd({
			name = "GeneLensMaster",
			version = "0.2.0",
			needsBEAST = "0.1",
			-- the dim setting, from the hub page (start(mod) in badges.js)
			store = { budget = 100, version = 1 },
			overlay = "GeneLensMaster/UI/GeneLensMasterUI",
			hub = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/badges.js", "js/mods/genelens/popups.js" } },
			park = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/popups.js" } },
		})
	end,
	-- the letters of the two animals on Compare Mates (genelens.comparemates.lua)
	AddBEASTHooks = function(fnAdd)
		fnAdd({ module = "Editors.Animal.CompareMatesPopup", func = "_SetOffspringData", after = function(popup)
			global.require("GeneLens.CompareMates").Send(popup)
		end })
	end,
}

Database.AddContentToCall = function(tContentToCall)
	pcall(table.insert, tContentToCall, BEASTEntry)
end
