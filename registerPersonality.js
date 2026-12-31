"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.personalityRules = exports.isMilitary = void 0;
// Civ1: what each leader's personality makes a computer player do (civ-clone/web-renderer#157), as the
//  `base-leader-personality` rules for the traits `registerTraits` gives the leaders.
//
// v474.05 keeps a leader's personality as three numbers, each −1, 0 or 1 (OpenCivOne `NationDefinition.cs`): Mood
//  (Friendly to Aggressive), Policy (Perfectionist to Expansionist) and Ideology (Militaristic to Civilized). Every
//  rule here comes from one place its AI reads them, or from a decision taken where it departs from them.
const Scales_1 = require("@civ-clone/base-leader-personality/Scales");
const playerPlace_1 = require("@civ-clone/base-leader-personality/lib/playerPlace");
const LeaderScale_1 = require("@civ-clone/core-civilization/LeaderScale");
const Traits_1 = require("./Traits");
const Advances_1 = require("@civ-clone/civ1-science/Advances");
const AdvanceGrade_1 = require("@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade");
const ArmySize_1 = require("@civ-clone/base-leader-personality/Rules/Player/ArmySize");
const OverseasReach_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasReach");
const OverseasRoom_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasRoom");
const OverseasSettlers_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers");
const SeaAmbition_1 = require("@civ-clone/base-leader-personality/Rules/Player/SeaAmbition");
const AttackConfidence_1 = require("@civ-clone/base-leader-personality/Rules/Player/AttackConfidence");
const BuildWeight_1 = require("@civ-clone/base-leader-personality/Rules/Player/BuildWeight");
const CityImprovement_1 = require("@civ-clone/core-city-improvement/CityImprovement");
const Diplomatic_1 = require("@civ-clone/base-unit-type-diplomatic/Diplomatic");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Expansion_1 = require("@civ-clone/base-leader-personality/Rules/Player/Expansion");
const HomeGuard_1 = require("@civ-clone/base-leader-personality/Rules/Player/HomeGuard");
const LandCare_1 = require("@civ-clone/base-leader-personality/Rules/Player/LandCare");
const Library_1 = require("@civ-clone/base-city-improvement-library/Library");
const MarchCaution_1 = require("@civ-clone/base-leader-personality/Rules/Player/MarchCaution");
const MilitaryUnhappinessTolerance_1 = require("@civ-clone/base-leader-personality/Rules/Player/MilitaryUnhappinessTolerance");
const NonCombatant_1 = require("@civ-clone/base-unit-trait-non-combatant/NonCombatant");
const PollutionConcern_1 = require("@civ-clone/base-leader-personality/Rules/Player/PollutionConcern");
const ScienceBias_1 = require("@civ-clone/base-leader-personality/Rules/Player/ScienceBias");
const Terraforms_1 = require("@civ-clone/base-unit-trait-terraforms/Terraforms");
const WantedAdvances_1 = require("@civ-clone/base-leader-personality/Rules/Player/WantedAdvances");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const University_1 = require("@civ-clone/base-city-improvement-university/University");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const Worker_1 = require("@civ-clone/base-unit-type-worker/Worker");
const AdvanceGrades_1 = require("./AdvanceGrades");
const traits_1 = require("@civ-clone/core-unit/traits");
const byPlace_1 = require("@civ-clone/base-leader-personality/lib/byPlace");
const Personality_1 = require("@civ-clone/base-leader-personality/Personality");
const registerPersonalities_1 = require("@civ-clone/base-leader-personality/registerPersonalities");
const standsWith_1 = require("@civ-clone/base-leader-personality/lib/standsWith");
// What a city builds for science.
const forScience = [Library_1.Library, University_1.University];
const isImprovement = (item) => Object.prototype.isPrototypeOf.call(CityImprovement_1.default, item) &&
    !Object.prototype.isPrototypeOf.call(Wonder_1.default, item);
// A unit built to fight: not Settlers or another worker (`Terraforms`), and not a Diplomat or Caravan (`NonCombatant`),
//  as `ruleRegistry`, the game's rules, declare them. A build item is a class, which has no rules of its own to ask.
//  Without them, the `Worker` and `Diplomatic` classes, as before unit traits: never another registry, which would
//  silently find no traits and count Settlers as military.
const isMilitary = (item, ruleRegistry) => Object.prototype.isPrototypeOf.call(Unit_1.default, item) &&
    (ruleRegistry === undefined
        ? !Object.prototype.isPrototypeOf.call(Worker_1.default, item) &&
            !Object.prototype.isPrototypeOf.call(Diplomatic_1.default, item)
        : !(0, traits_1.hasTrait)(item, Terraforms_1.default, ruleRegistry) &&
            !(0, traits_1.hasTrait)(item, NonCombatant_1.default, ruleRegistry));
exports.isMilitary = isMilitary;
// Settlers, Civilization's only worker and its only founder of cities, told as `isMilitary` does.
const isWorker = (item, ruleRegistry) => Object.prototype.isPrototypeOf.call(Unit_1.default, item) &&
    (ruleRegistry === undefined
        ? Object.prototype.isPrototypeOf.call(Worker_1.default, item)
        : (0, traits_1.hasTrait)(item, Terraforms_1.default, ruleRegistry));
const gradesByAdvance = new Map(AdvanceGrades_1.default.map(([AdvanceType, base, ideology]) => [
    AdvanceType,
    [base, ideology],
]));
const productiveAndClean = [Advances_1.Recycling, Advances_1.NuclearPower];
// The cities a bold leader with a place of its own has before it leaves them lightly guarded.
const BOLD_CITIES = 3;
/**
 * The rules for the leaders' traits in `traitRegistry`. `ruleRegistry`, the game's rules, says which build items are
 *  military units, by their unit traits; without it, by their classes. `cityCount` says how many cities a player has;
 *  without it, every player counts as having plenty.
 */
const personalityRules = (traitRegistry, ruleRegistry, personalityRegistry, cityCount = () => Infinity) => {
    const has = (TraitType) => (0, standsWith_1.default)(traitRegistry, TraitType, undefined, personalityRegistry), place = (0, byPlace_1.placeReader)(traitRegistry, undefined, personalityRegistry), 
    // Each of v474.05's three numbers, from where the leader stands on its scale: −1, 0 or 1 for the original's
    //  leaders, and anywhere between for a leader who stands between two of them (civ-clone/web-renderer#2361).
    //  Ideology is the militarism scale turned round, 1 for a Civilized leader; `0 -` so that the middle is 0, not −0.
    ideology = (player) => 0 - place(player, LeaderScale_1.MilitarismScale), mood = (player) => place(player, LeaderScale_1.AggressionScale), 
    // Each behaviour goes by a scale of its own, which follows one of those three until a player is given a place on
    //  it (base-leader-personality's `Scales`): the original's leaders, and a player moved only on the three, get
    //  the same numbers as before, to the last bit.
    learning = (player) => place(player, Scales_1.LearningScale), 
    // How much improvements weigh in what its cities build. Units go by the army's scale instead, so that the two can be
    //  set apart (civ-clone/web-renderer#2361): both follow militarism until they are. A place of its own leans further,
    //  as nothing else then does for it.
    improving = (player) => {
        const own = (0, playerPlace_1.ownPlace)(player, Scales_1.BuildingScale, personalityRegistry);
        return own === null
            ? (place(player, Scales_1.BuildingScale) + 3) / 3
            : (0, byPlace_1.default)(own, 0.5, 1, 2);
    }, 
    // Settlers count for as much more or less as improvements do, for a leader with a place of its own: otherwise a
    //  builder's come after its improvements, and it ends with fewer cities to build them in (civ-clone/web-renderer#2361).
    founding = (player) => (0, playerPlace_1.ownPlace)(player, Scales_1.BuildingScale, personalityRegistry) === null
        ? 1
        : improving(player), 
    // War weariness runs the other way from what its rule asks, how much a leader tolerates; `0 -` as below.
    tolerance = (player) => 0 - place(player, Scales_1.WarWearinessScale), settling = (player) => place(player, Scales_1.SettlingScale), seafaring = (player) => place(player, Scales_1.SeafaringScale), boldness = (player) => place(player, Scales_1.BoldnessScale), 
    // Whether `player` is bold by a place of its own, on boldness or on the aggression it follows, with too few cities
    //  to risk one.
    boldTooSoon = (player) => {
        var _a, _b;
        return ((_b = (_a = (0, playerPlace_1.ownPlace)(player, Scales_1.BoldnessScale, personalityRegistry)) !== null && _a !== void 0 ? _a : (0, playerPlace_1.ownPlace)(player, LeaderScale_1.AggressionScale, personalityRegistry)) !== null && _b !== void 0 ? _b : 0) > 0 && cityCount(player) < BOLD_CITIES;
    }, 
    // The army's scale runs the other way from Ideology; `0 -` so that the middle is 0, not −0.
    peaceable = (player) => 0 - place(player, Scales_1.ArmyScale), 
    // How much units that fight weigh in what its cities build: as far again, too, for a place of its own.
    fighting = (player) => {
        const own = (0, playerPlace_1.ownPlace)(player, Scales_1.ArmyScale, personalityRegistry);
        return own === null
            ? (3 - peaceable(player)) / 3
            : (0, byPlace_1.default)(own, 0.5, 1, 2);
    }, 
    // Pollution goes by two scales at once, which one place can't stand for exactly: a player's own, or `null`.
    stewardship = (player) => (0, playerPlace_1.ownPlace)(player, Scales_1.StewardshipScale, personalityRegistry);
    return [
        // Rates: science is Ideology + (10 − luxuries) / 2, and starts at Ideology + 3 (`Segment_1ade.cs` `F0_1ade_0006`,
        //  `StartGameMenu.cs` ~L555).
        //  A place of its own on learning leans twice as far, as in Civ2: a tenth of its trade either way hardly showed over
        //  a whole game (civ-clone/web-renderer#2361).
        new ScienceBias_1.default(new Effect_1.default((player) => {
            const own = (0, playerPlace_1.ownPlace)(player, Scales_1.LearningScale, personalityRegistry);
            return own === null ? learning(player) : own * 2;
        })),
        // The Republic: each attacking unit away from its city counts 7 − Ideology against it, 5 − Ideology with a
        //  Marketplace (`CityWorker.cs` ~L1978).
        new MilitaryUnhappinessTolerance_1.default(new Effect_1.default((player) => tolerance(player))),
        // When science stops. v474.05 stops every AI's science at Robotics. Here Robotics is only where the shortest list
        //  ends (civ-clone/web-renderer#155):
        //  - Militaristic leaders want nothing beyond it. Genghis Khan stops at Robotics, as in Civ1;
        //  - normal militarism adds Recycling and Nuclear Power, which keep cities productive and clean. Gandhi carries on
        //    until he has both;
        //  - Civilized leaders add the advances behind the late Wonders and the spaceship;
        //  - a Friendly mood adds Recycling and Nuclear Power, even to a Militaristic leader;
        //  - an Aggressive mood, and a leader's policy, add nothing.
        // Future Technology (civ-clone/web-renderer#128) is never wanted.
        // Two lists can't be blended as two numbers can, so these go by the trait a player stands with: their leader's, or
        //  for a player with a place of their own, the one nearest it (`standsWith`). They stay on militarism and
        //  aggression, the scales those traits have places on, and don't follow `LearningScale`.
        new WantedAdvances_1.default(new Effect_1.default(() => [Advances_1.Robotics])),
        new WantedAdvances_1.default(has(Traits_1.NormalMilitarism), new Effect_1.default(() => productiveAndClean)),
        new WantedAdvances_1.default(has(Traits_1.Civilized), new Effect_1.default(() => [
            Advances_1.Computers,
            Advances_1.GeneticEngineering,
            Advances_1.SpaceFlight,
            Advances_1.Plastics,
            Advances_1.Superconductor,
            Advances_1.FusionPower,
        ])),
        new WantedAdvances_1.default(has(Traits_1.Friendly), new Effect_1.default(() => productiveAndClean)),
        // Expansion. v474.05 keeps a settler looking for a city site while (Policy + 1) × the sites on its continent >
        //  the player's cities there × 16 (`AIEngine.cs` ~L1336), which a Perfectionist never passes. Continents aren't
        //  known here (civ-clone/web-renderer#35), so Policy scales how many Settlers a player keeps instead: a third as
        //  many for a Perfectionist, five thirds for an Expansionist, which puts the fewest kept at 1, 3 or 5.
        //  Ideology scales them as v474.05's production menu does, where Settlers score 6 − Ideology against 16 for
        //  other units and the lowest score is built (`Segment_1ade.cs` `F0_1ade_0421`): 6/5 for a Civilized leader,
        //  6/7 for a Militaristic one.
        new Expansion_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(settling(player), 1 / 3, 1, 5 / 3))),
        new Expansion_1.default(new Effect_1.default((player) => 6 / (6 - ideology(player)))),
        // Improvements. v474.05's production menu multiplies an improvement's score by 3 / (Ideology + 3), and builds
        //  the lowest, so a Civilized leader favours them by 4/3 and a Militaristic one by 2/3. Wonders aren't scaled.
        //  Military units are weighed the other way, (3 − Ideology) / 3, which v474.05 doesn't do: its scores sit close
        //  together, but here a unit a computer player needs outscores any improvement it doesn't by far more than 4/3,
        //  so the lean only showed once units leant too (civ-clone/web-renderer#378). Diplomats and Caravans
        //  aren't scaled, nor are Settlers (`Expansion`), except for a leader with a place of its own on building or
        //  learning. See `improving`, `founding` and `fighting` for such places on building and the army.
        new BuildWeight_1.default(new Effect_1.default((player, item) => isImprovement(item)
            ? improving(player)
            : (0, exports.isMilitary)(item, ruleRegistry)
                ? fighting(player)
                : isWorker(item, ruleRegistry)
                    ? founding(player)
                    : 1)),
        // Research: v474.05 grades each advance `base` + Ideology × `ideology` (`AdvanceGrades`).
        new AdvanceGrade_1.default(new Effect_1.default((player, AdvanceType) => { var _a, _b; return (_b = (_a = gradesByAdvance.get(AdvanceType)) === null || _a === void 0 ? void 0 : _a[0]) !== null && _b !== void 0 ? _b : 0; })),
        new AdvanceGrade_1.default(new Effect_1.default((player, AdvanceType) => { var _a, _b; return learning(player) * ((_b = (_a = gradesByAdvance.get(AdvanceType)) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : 0); })),
        // Attacking. v474.05 reads Mood where it weighs up war and peace in a parley (`MeetWithKing.cs` ~L567,
        //  `Segment_2517.cs` ~L1197), where an Aggressive leader feels the stronger and a Friendly one the weaker. Here
        //  the same comparison of strength decides both attacks and parleys (`shouldAttack`), so Mood scales a leader's
        //  view of its own: by 1.25 if Aggressive, 0.9 if Friendly.
        new AttackConfidence_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 0.9, 1, 1.25))),
        // Settling overseas: an Expansionist leader sends half its city founders overseas once its landmass is filling up
        //  (civ-clone/web-renderer#374, Dom); the others, like everyone else's, go once it's full.
        //  A leader part of the way to Expansionist sends that part of the half.
        new OverseasSettlers_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0, 0, 0.5))),
        // One given a place of its own on Seafaring sends them while there's still room at home, as Civ1's continents seldom
        //  fill up in a whole game (civ-clone/web-renderer#2361). The original leaders wait, as before.
        new OverseasRoom_1.default(new Effect_1.default((player) => {
            var _a;
            return (0, byPlace_1.default)((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.SeafaringScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0, 0, 0, 100);
        })),
        // Learning also shows in what cities build first: what makes science counts for twice as much to a scholarly leader,
        //  and half as much to one who cares little for it (civ-clone/web-renderer#2361).
        new BuildWeight_1.default(new Effect_1.default((player, item) => forScience.includes(item) ? (0, byPlace_1.default)(learning(player), 0.5, 1, 2) : 1)),
        // But not at the cost of its cities: with a place of its own, a scholar's Settlers count for as much more, so that a
        //  Library doesn't come before the next city (civ-clone/web-renderer#2361).
        new BuildWeight_1.default(new Effect_1.default((player, item) => {
            var _a;
            return isWorker(item, ruleRegistry)
                ? (0, byPlace_1.default)((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.LearningScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0, 1, 1, 2)
                : 1;
        })),
        // War weariness (civ-clone/web-renderer#2361): a leader placed above the middle of its scale has fewer attackers out
        //  at once, at its end one for each eight cities. Only one given a place of its own: the original's weary leaders
        //  are its Militaristic ones, who mind no more than which government suits them.
        new WarStrain_1.default(new Effect_1.default((player) => {
            var _a;
            return (0, byPlace_1.default)((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.WarWearinessScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0, 0, 0, 8);
        })),
        // The land (civ-clone/web-renderer#2361): a leader who looks after it keeps twice the workers improving it, and a
        //  careless one half as many.
        new LandCare_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(place(player, Scales_1.StewardshipScale), 0.5, 1, 2))),
        // Marching (civ-clone/web-renderer#2361): a cautious leader marches only on the cities of a player it's a match for.
        //  The rest, like every leader before, march on whoever is nearest.
        new MarchCaution_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 1, 0, 0))),
        // The home guard: a cautious leader keeps half as many defenders again in its cities, and a bold one half as many,
        //  with the rest free to fight (civ-clone/web-renderer#2361). A bold one with a place of its own keeps up to twice as
        //  many until it has three cities: with one Warrior in its only city and the rest out fighting, it was often wiped
        //  out before turn 120.
        new HomeGuard_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 1.5, 1, boldTooSoon(player) ? 2 : 0.5))),
        // And once home is full, a leader who stays ashore settles overseas from only a quarter of its cities
        //  (civ-clone/web-renderer#2361); everyone else's go from them all.
        new OverseasReach_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0.25, 1, 1))),
        // The sea: how long a leader spends on a ship to explore with, how many warships it keeps for its ports, and whether
        //  it heads for a transport while its land, once explored, still has room all go by this
        //  (civ-clone/web-renderer#2361, Dom: read in more places, for more to customise). Half for a Perfectionist, half
        //  as much again for an Expansionist. v474.05 has nothing like it.
        new SeaAmbition_1.default(new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0.5, 1, 1.5))),
        // The army. v474.05 builds units by its continent's strategy, and personality only touches Settlers and
        //  improvements. Here Ideology also sizes the army by the situation (civ-clone/web-renderer#424): a Militaristic
        //  leader keeps twice the attackers while it has a weaker rival in reach, and a Civilized leader half as many while
        //  it has none. A leader with a place of its own keeps the army that says, half to twice as many, rival or none.
        new ArmySize_1.default(new Effect_1.default((player, rival) => {
            const own = (0, playerPlace_1.ownPlace)(player, Scales_1.ArmyScale, personalityRegistry);
            if (own !== null) {
                return (0, byPlace_1.default)(own, 0.5, 1, 2);
            }
            return rival === null
                ? (0, byPlace_1.default)(peaceable(player), 1, 1, 0.5)
                : (0, byPlace_1.default)(peaceable(player), 2, 1, 1);
        })),
        // Pollution. v474.05's AI cleans up pollution it finds under a worker (`AIEngine.cs` ~L1330), whatever the leader.
        //  Here the leader decides how keen it is (civ-clone/web-renderer#366): Civilized leaders by 1.5 and Friendly ones
        //  by 1.25, Militaristic and Aggressive ones by 0.75.
        //  A player with a place of their own on `StewardshipScale` goes by that alone, between the two together at
        //  their least (0.75 × 0.75) and their most (1.5 × 1.25).
        new PollutionConcern_1.default(new Effect_1.default((player) => {
            const own = stewardship(player);
            return own === null
                ? (0, byPlace_1.default)(ideology(player), 0.75, 1, 1.5)
                : (0, byPlace_1.default)(own, 0.5625, 1, 1.875);
        })),
        new PollutionConcern_1.default(new Effect_1.default((player) => stewardship(player) === null ? (0, byPlace_1.default)(mood(player), 1.25, 1, 0.75) : 1)),
    ];
};
exports.personalityRules = personalityRules;
const register = (game) => {
    (0, registerPersonalities_1.default)(game);
    game.rules.register(...(0, exports.personalityRules)(game.traits, game.rules, game.extension(Personality_1.personalities), (player) => game.cities.getByPlayer(player).length));
};
exports.register = register;
exports.default = exports.register;
//# sourceMappingURL=registerPersonality.js.map