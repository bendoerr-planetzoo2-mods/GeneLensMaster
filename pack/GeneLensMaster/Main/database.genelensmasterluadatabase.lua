-----------------------------------------------------------------------
--  Database.GeneLensMasterLuaDatabase: Gene Lens Master 0.2.1 (was Gene
--  Lens, registered as GeneLens, until BEAST phase 4 step A1).
--  Shows animal genetics where the game hides them: a score badge on
--  every Trading and Storage row, through BEAST's row helper; on Trading,
--  the list's best value starred and a dim below a chosen score (0.2).
--  Needs BEAST 0.1 with phase 2's data layer and store, and the store's
--  renamedFrom (BEAST spec 4.1, 4.9, 4.12, 4.17).
--
--  Its one stored setting, the dim ({ dimBelow }), is a slot in the
--  player profile through BEAST's store, written from the hub page. On
--  its first start BEAST copies the old GeneLens slot into it once
--  (renamedFrom) and leaves the old slot alone.
--
--  The game runs this file without catching errors (BEAST spec 2.55):
--  every global is a local taken before module(...) (2.56), and the
--  top level only builds tables.
--  Writes nothing to saves but that slot (tData.BEAST.GeneLensMaster).
--  Uninstall: delete Win64\ovldata\GeneLensMaster while the game is
--  closed; the slot stays in the profile, unread (BEAST spec 4.12j).
--  Never install it beside the old Win64\ovldata\GeneLens: remove that
--  folder first.
-----------------------------------------------------------------------
local global = _G
local pcall  = global.pcall
local table  = global.table

local Database = module(...)

-- only BEAST's names (BEAST spec 4.1): the game calls every hook it finds here
local BEASTEntry = {
	AddBEASTMod = function(fnAdd)
		fnAdd({
			name = "GeneLensMaster",
			version = "0.2.1",
			needsBEAST = "0.1",
			-- the dim setting, from the hub page (start(mod) in badges.js); the old
			-- GeneLens slot is copied in once on the first start (BEAST spec 4.12f)
			store = { budget = 100, version = 1, renamedFrom = "GeneLens" },
			overlay = "GeneLensMaster/UI/GeneLensMasterUI",
			hub = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/badges.js" } },
		})
	end,
}

Database.AddContentToCall = function(tContentToCall)
	pcall(table.insert, tContentToCall, BEASTEntry)
end
