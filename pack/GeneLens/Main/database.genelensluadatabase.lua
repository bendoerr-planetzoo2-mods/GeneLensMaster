-----------------------------------------------------------------------
--  Database.GeneLensLuaDatabase: Gene Lens 0.1.0.
--  Shows animal genetics where the game hides them. Step 1: a score
--  badge on every Trading and Storage row, through BEAST's row helper.
--  Needs BEAST 0.1 or a newer 0.x (BEAST spec 4.1, 4.9).
--
--  The game runs this file without catching errors (BEAST spec 2.55):
--  every global is a local taken before module(...) (2.56), and the
--  top level only builds tables.
--  Writes nothing to saves. Uninstall: delete Win64\ovldata\GeneLens
--  while the game is closed.
-----------------------------------------------------------------------
local global = _G
local pcall  = global.pcall
local table  = global.table

local Database = module(...)

-- only BEAST's names (BEAST spec 4.1): the game calls every hook it finds here
local BEASTEntry = {
	AddBEASTMod = function(fnAdd)
		fnAdd({
			name = "GeneLens",
			version = "0.1.0",
			needsBEAST = "0.1",
			overlay = "GeneLens/UI/GeneLensUI",
			hub = { css = { "css/mods/genelens.css" }, scripts = { "js/mods/genelens/badges.js" } },
		})
	end,
}

Database.AddContentToCall = function(tContentToCall)
	pcall(table.insert, tContentToCall, BEASTEntry)
end
