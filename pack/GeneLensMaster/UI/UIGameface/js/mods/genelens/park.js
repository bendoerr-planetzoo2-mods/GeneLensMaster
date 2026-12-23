// Gene Lens Master on the zoo page (loaded by BEAST's beast.js): the game's Genealogy screen (genealogy.js), with the
// game's own parts.
import * as DataStoreComponent from '/js/common/components/DataStoreComponent.js';
import * as preact from '/js/common/lib/preact.js';
import { bindDSPropsToState } from '/js/common/util/DataStoreUtil.js';
import { stringLiteral } from '/js/common/util/LocalisationUtil.js';
import { InnerPanel } from '/js/project/components/InnerPanel.js';
import { StatItem } from '/js/project/components/StatItem.js';
import { getRewardColourMod } from '/js/project/data/GameTypes.js';
import { ListItem, NeedsBarListItem } from '/js/project/modules/ListItems/ListItem.js';
import { NeedsBarListItemDS } from '/js/project/modules/ListItems/ListItemDS.js';
import { report } from '/js/beast/beast.js';
import { addComponentHook } from '/js/beast/hooks.js';
import { POPUP_ROOT, createGenealogy, createRows } from './genealogy.js';

const MOD = 'GeneLensMaster';
const rows = createRows({ preact, DataStoreComponent, bindDSPropsToState, InnerPanel, ListItem, NeedsBarListItem, NeedsBarListItemDS, StatItem, getRewardColourMod, stringLiteral });
const genealogy = createGenealogy({ h: preact.h, rows, report: (status, text) => report(MOD, status, text) });
addComponentHook({ mod: MOD, id: 'genealogy', root: POPUP_ROOT, after: genealogy.after });
