// Gene Lens Master on two of the game's screens (loaded by BEAST's beast.js in a zoo and in Trading & Storage): Genealogy
// (genealogy.js) and Compare Mates (compare.js), with the game's own parts.
import * as DataStoreComponent from '/js/common/components/DataStoreComponent.js';
import { translate } from '/js/common/core/Localisation.js';
import * as preact from '/js/common/lib/preact.js';
import { bindDSPropsToState } from '/js/common/util/DataStoreUtil.js';
import { percentage_prop_floor, stringLiteral } from '/js/common/util/LocalisationUtil.js';
import { GenderIndicator } from '/js/project/components/AnimalStatusIcons.js';
import { IconBadge } from '/js/project/components/IconBadge.js';
import { InnerPanel } from '/js/project/components/InnerPanel.js';
import { StatItem } from '/js/project/components/StatItem.js';
import { TooltipContainer, TooltipPosition } from '/js/project/components/Tooltip.js';
import { ColourModifier, EAnimalGender, getRewardColourMod } from '/js/project/data/GameTypes.js';
import { ListItem, NeedsBarListItem } from '/js/project/modules/ListItems/ListItem.js';
import { NeedsBarListItemDS } from '/js/project/modules/ListItems/ListItemDS.js';
import { report } from '/js/beast/beast.js';
import { addComponentHook } from '/js/beast/hooks.js';
import { LIST_ROOT, PARENT_ROOT, YOUNG_ROOT, createCompare, createCompareParts } from './compare.js';
import { POPUP_ROOT, createGenealogy, createRows } from './genealogy.js';

const MOD = 'GeneLensMaster';
const h = preact.h;
const say = (status, text) => report(MOD, status, text);

const rows = createRows({ preact, DataStoreComponent, bindDSPropsToState, InnerPanel, ListItem, NeedsBarListItem, NeedsBarListItemDS, StatItem, getRewardColourMod, stringLiteral });
addComponentHook({ mod: MOD, id: 'genealogy', root: POPUP_ROOT, after: createGenealogy({ h, rows, report: say }).after });

const parts = createCompareParts({ preact, DataStoreComponent, bindDSPropsToState, ColourModifier, EAnimalGender, GenderIndicator, IconBadge, ListItem, NeedsBarListItem, StatItem, TooltipContainer, TooltipPosition,
    percentage_prop_floor, stringLiteral, translate });
const compare = createCompare({ h, parts, report: say });
addComponentHook({ mod: MOD, id: 'compareList', root: LIST_ROOT, after: compare.list });
addComponentHook({ mod: MOD, id: 'compareParent', root: PARENT_ROOT, after: compare.parent });
addComponentHook({ mod: MOD, id: 'compareYoung', root: YOUNG_ROOT, after: compare.young });
