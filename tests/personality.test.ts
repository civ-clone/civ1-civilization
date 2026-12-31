import LandCare from '@civ-clone/base-leader-personality/Rules/Player/LandCare';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { Library } from '@civ-clone/base-city-improvement-library/Library';
import {
  ArmyScale,
  BoldnessScale,
  BuildingScale,
  LearningScale,
  SeafaringScale,
  StewardshipScale,
  WarWearinessScale,
} from '@civ-clone/base-leader-personality/Scales';
import * as Advances from '@civ-clone/civ1-science/Advances';
import {
  AbrahamLincoln,
  AlexanderTheGreat,
  ElizabethI,
  FrederickTheGreat,
  GenghisKhan,
  Hammurabi,
  JosephStalin,
  JuliusCaesar,
  MahatmaGandhi,
  MaoZedong,
  MoctezumaII,
  NapoleonI,
  RamessesII,
  Shaka,
} from '../Leaders';
import {
  Gunpowder,
  NuclearPower,
  Recycling,
  Robotics,
} from '@civ-clone/civ1-science/Advances';
import {
  product,
  sum,
  union,
} from '@civ-clone/base-leader-personality/lib/combine';
import AdvanceGrade from '@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade';
import AttackConfidence from '@civ-clone/base-leader-personality/Rules/Player/AttackConfidence';
import BuildWeight from '@civ-clone/base-leader-personality/Rules/Player/BuildWeight';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Expansion from '@civ-clone/base-leader-personality/Rules/Player/Expansion';
import PollutionConcern from '@civ-clone/base-leader-personality/Rules/Player/PollutionConcern';
import Leader from '@civ-clone/core-civilization/Leader';
import MilitaryUnhappinessTolerance from '@civ-clone/base-leader-personality/Rules/Player/MilitaryUnhappinessTolerance';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import ScienceBias from '@civ-clone/base-leader-personality/Rules/Player/ScienceBias';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import WantedAdvances from '@civ-clone/base-leader-personality/Rules/Player/WantedAdvances';
import Wonder from '@civ-clone/core-wonder/Wonder';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Diplomatic from '@civ-clone/base-unit-type-diplomatic/Diplomatic';
import Unit from '@civ-clone/core-unit/Unit';
import Worker from '@civ-clone/base-unit-type-worker/Worker';
import advanceGrades from '../AdvanceGrades';
import { expect } from 'chai';
import { isMilitary, personalityRules } from '../registerPersonality';
import { personalityRules as personalityRulesByTrait } from './lib/personalityByTrait';
import ArmySize from '@civ-clone/base-leader-personality/Rules/Player/ArmySize';
import OverseasReach from '@civ-clone/base-leader-personality/Rules/Player/OverseasReach';
import OverseasRoom from '@civ-clone/base-leader-personality/Rules/Player/OverseasRoom';
import OverseasSettlers from '@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers';
import HomeGuard from '@civ-clone/base-leader-personality/Rules/Player/HomeGuard';
import MarchCaution from '@civ-clone/base-leader-personality/Rules/Player/MarchCaution';
import SeaAmbition from '@civ-clone/base-leader-personality/Rules/Player/SeaAmbition';
import {
  AggressionScale,
  DevelopmentScale,
  MilitarismScale,
} from '@civ-clone/core-civilization/LeaderScale';
import { PersonalityRegistry } from '@civ-clone/base-leader-personality/Personality';
import Trait from '@civ-clone/core-civilization/Trait';
import TraitPlace from '@civ-clone/core-civilization/TraitPlace';
import { instance as traitPlaceRegistryInstance } from '@civ-clone/core-civilization/TraitPlaceRegistry';
import registerTraits from '../registerTraits';
import NonCombatant from '@civ-clone/base-unit-trait-non-combatant/NonCombatant';
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import { unitTraits } from '@civ-clone/core-unit/Rules/UnitTraits';

class Temple extends CityImprovement {}
class Pyramids extends Wonder {}
class Militia extends Unit {}
class Settlers extends Worker {}
class Caravan extends Diplomatic {}

const traitRegistry = new TraitRegistry(),
  ruleRegistry = new RuleRegistry();

registerTraits(traitRegistry);
ruleRegistry.register(
  ...personalityRules(traitRegistry, ruleRegistry),
  // What the game's unit package declares for these types, as civ1-unit does for its own (`Rules/Unit/traits`).
  ...unitTraits('civ1-civilization:test/unit/trait', Settlers, Terraforms),
  ...unitTraits('civ1-civilization:test/unit/trait', Caravan, NonCombatant)
);

const playerFor = (LeaderType: typeof Leader): Player => {
  const player = new Player(),
    civilization = new Civilization();

  player.setCivilization(civilization);
  civilization.setLeader(new LeaderType(traitRegistry));

  return player;
};

// Aggressive, Expansionist, Militaristic.
const genghisKhan = playerFor(GenghisKhan),
  // Friendly, Perfectionist, normal militarism.
  gandhi = playerFor(MahatmaGandhi),
  // Friendly, normal development, Civilized.
  lincoln = playerFor(AbrahamLincoln),
  // Normal aggression, Expansionist, normal militarism.
  elizabeth = playerFor(ElizabethI);

describe('Civ1 personalities', (): void => {
  it('leans science by Ideology', (): void => {
    expect(sum(ruleRegistry, ScienceBias, genghisKhan)).equal(-1);
    expect(sum(ruleRegistry, ScienceBias, gandhi)).equal(0);
    expect(sum(ruleRegistry, ScienceBias, lincoln)).equal(1);
    expect(sum(ruleRegistry, MilitaryUnhappinessTolerance, genghisKhan)).equal(
      -1
    );
    expect(sum(ruleRegistry, MilitaryUnhappinessTolerance, lincoln)).equal(1);
  });

  it('wants Robotics, and more by militarism and mood', (): void => {
    expect(union(ruleRegistry, WantedAdvances, genghisKhan)).members([
      Robotics,
    ]);
    expect(union(ruleRegistry, WantedAdvances, gandhi)).members([
      Robotics,
      Recycling,
      NuclearPower,
    ]);
    expect(union(ruleRegistry, WantedAdvances, lincoln)).length(9);
  });

  it('keeps Settlers by Policy and Ideology', (): void => {
    expect(product(ruleRegistry, Expansion, genghisKhan)).closeTo(
      (5 / 3) * (6 / 7),
      1e-9
    );
    expect(product(ruleRegistry, Expansion, gandhi)).closeTo(1 / 3, 1e-9);
    expect(product(ruleRegistry, Expansion, elizabeth)).closeTo(5 / 3, 1e-9);
    expect(product(ruleRegistry, Expansion, lincoln)).closeTo(6 / 5, 1e-9);
  });

  it('minds pollution by Ideology and Mood', (): void => {
    expect(product(ruleRegistry, PollutionConcern, genghisKhan)).closeTo(
      0.75 * 0.75,
      1e-9
    );
    expect(product(ruleRegistry, PollutionConcern, gandhi)).equal(1.25);
    expect(product(ruleRegistry, PollutionConcern, lincoln)).closeTo(
      1.5 * 1.25,
      1e-9
    );
    expect(product(ruleRegistry, PollutionConcern, elizabeth)).equal(1);
  });

  it('weighs improvements and military units, not Wonders, Settlers or Caravans, by Ideology', (): void => {
    expect(product(ruleRegistry, BuildWeight, lincoln, Temple)).closeTo(
      4 / 3,
      1e-9
    );
    expect(product(ruleRegistry, BuildWeight, genghisKhan, Temple)).closeTo(
      2 / 3,
      1e-9
    );
    expect(product(ruleRegistry, BuildWeight, gandhi, Temple)).equal(1);
    expect(product(ruleRegistry, BuildWeight, lincoln, Pyramids)).equal(1);
    expect(product(ruleRegistry, BuildWeight, lincoln, Militia)).closeTo(
      2 / 3,
      1e-9
    );
    expect(product(ruleRegistry, BuildWeight, genghisKhan, Militia)).closeTo(
      4 / 3,
      1e-9
    );
    expect(product(ruleRegistry, BuildWeight, gandhi, Militia)).equal(1);
    expect(product(ruleRegistry, BuildWeight, genghisKhan, Settlers)).equal(1);
    expect(product(ruleRegistry, BuildWeight, lincoln, Caravan)).equal(1);
  });

  // A military unit was one that isn't a `Worker` or `Diplomatic`, before it was one that doesn't `Terraforms` and isn't
  //  `NonCombatant` (civ1-unit's `tests/traitEquivalence`, "isMilitary", checks the two agree for all 28 Civ1 types).
  //  Without the game's rules it still asks the classes.
  it('tells military units by their traits in the game rules, and by their classes without them', (): void => {
    const classRules = new RuleRegistry();

    classRules.register(...personalityRules(traitRegistry));

    [ruleRegistry, undefined].forEach((rules): void => {
      expect(isMilitary(Militia, rules)).true;
      expect(isMilitary(Settlers, rules)).false;
      expect(isMilitary(Caravan, rules)).false;
      expect(isMilitary(Temple, rules)).false;
    });

    // Rules with no unit traits declared would count every unit as military: why there is no default registry.
    expect(isMilitary(Settlers, new RuleRegistry())).true;

    expect(product(classRules, BuildWeight, lincoln, Militia)).closeTo(
      2 / 3,
      1e-9
    );
    expect(product(classRules, BuildWeight, genghisKhan, Settlers)).equal(1);
    expect(product(classRules, BuildWeight, lincoln, Caravan)).equal(1);
  });

  it("grades advances by v474.05's table", (): void => {
    expect(sum(ruleRegistry, AdvanceGrade, genghisKhan, Gunpowder)).equal(10);
    expect(sum(ruleRegistry, AdvanceGrade, lincoln, Gunpowder)).equal(6);
    expect(sum(ruleRegistry, AdvanceGrade, elizabeth, Gunpowder)).equal(8);
  });

  it('grades every Civ1 advance, each once', (): void => {
    const graded = advanceGrades.map(([AdvanceType]) => AdvanceType);

    expect(graded).length(new Set(graded).size);
    expect(graded).members(Object.values(Advances));
  });

  it('attacks by Mood', (): void => {
    expect(product(ruleRegistry, AttackConfidence, genghisKhan, gandhi)).equal(
      1.25
    );
    expect(product(ruleRegistry, AttackConfidence, gandhi, genghisKhan)).equal(
      0.9
    );
    expect(
      product(ruleRegistry, AttackConfidence, elizabeth, genghisKhan)
    ).equal(1);
    expect(
      [genghisKhan, elizabeth, gandhi].map((player) => [
        product(ruleRegistry, HomeGuard, player),
        sum(ruleRegistry, MarchCaution, player, elizabeth),
      ])
    ).eql([
      [0.5, 0],
      [1, 0],
      [1.5, 1],
    ]);
  });

  it('guards its first cities well, for a bold leader with a place of its own', (): void => {
    const personalityRegistry = new PersonalityRegistry(),
      rules = new RuleRegistry();
    let cities = 1;

    rules.register(
      ...personalityRules(
        traitRegistry,
        undefined,
        personalityRegistry,
        () => cities
      )
    );

    const guardAt = (count: number, player: Player): number => {
      cities = count;

      return product(rules, HomeGuard, player);
    };

    [AggressionScale, BoldnessScale].forEach((ScaleType): void => {
      const player = playerFor(ElizabethI),
        personality = personalityRegistry.forPlayer(player);

      personality.setPlace(ScaleType, 1);
      expect([0, 1, 2, 3, 9].map((count) => guardAt(count, player))).eql([
        2, 2, 2, 0.5, 0.5,
      ]);

      personality.setPlace(ScaleType, 0.5);
      expect([2, 3].map((count) => guardAt(count, player))).eql([1.5, 0.75]);

      // A cautious one guards them as well however many it has.
      personality.setPlace(ScaleType, -1);
      expect([2, 3].map((count) => guardAt(count, player))).eql([1.5, 1.5]);
    });

    // Boldness of its own comes before aggression.
    const cautious = playerFor(ElizabethI);

    personalityRegistry.forPlayer(cautious).setPlace(AggressionScale, 1);
    personalityRegistry.forPlayer(cautious).setPlace(BoldnessScale, -1);
    expect(guardAt(1, cautious)).equal(1.5);

    // The original leaders are as they were.
    expect(guardAt(1, genghisKhan)).equal(0.5);
    expect(guardAt(1, gandhi)).equal(1.5);
  });

  // Every leader's Mood, Policy and Ideology (−1, 0 or 1), as book Table 7-1 (p249) and OpenCivOne's `nationTypes`
  //  give them, read back from the rules.
  (
    [
      [AbrahamLincoln, -1, 0, 1],
      [MoctezumaII, 0, -1, 1],
      [Hammurabi, -1, -1, 1],
      [MaoZedong, 0, 0, 1],
      [RamessesII, 0, 0, 1],
      [ElizabethI, 0, 1, 0],
      [NapoleonI, 1, 1, 1],
      [FrederickTheGreat, 1, -1, 1],
      [AlexanderTheGreat, 0, 1, -1],
      [MahatmaGandhi, -1, -1, 0],
      [GenghisKhan, 1, 1, -1],
      [JuliusCaesar, 0, 1, 1],
      [JosephStalin, 1, 0, -1],
      [Shaka, 1, 0, 0],
    ] as [typeof Leader, number, number, number][]
  ).forEach(([LeaderType, mood, policy, ideology]) =>
    it(`gives ${LeaderType.name} Mood ${mood}, Policy ${policy} and Ideology ${ideology}`, (): void => {
      const player = playerFor(LeaderType);

      expect(product(ruleRegistry, AttackConfidence, player, player)).equal(
        [0.9, 1, 1.25][mood + 1]
      );
      expect(product(ruleRegistry, Expansion, player)).closeTo(
        [1 / 3, 1, 5 / 3][policy + 1] * (6 / (6 - ideology)),
        1e-9
      );
      expect(sum(ruleRegistry, ScienceBias, player)).equal(ideology);
    })
  );
});

// The rules read where a leader stands on each scale (civ-clone/web-renderer#2361). Every one of the original's
//  leaders stands on whole steps, and must get the very number the rules written for each trait gave: `===`, not close.
describe('Civ1 personalities, by place against by trait', (): void => {
  const byTrait = new RuleRegistry();

  byTrait.register(
    ...personalityRulesByTrait(traitRegistry, byTrait),
    ...unitTraits('civ1-civilization:test/unit/trait', Settlers, Terraforms),
    ...unitTraits('civ1-civilization:test/unit/trait', Caravan, NonCombatant)
  );

  const leaderless = new Player();

  leaderless.setCivilization(new Civilization());

  const players: [string, Player][] = [
      ...[
        AbrahamLincoln,
        AlexanderTheGreat,
        ElizabethI,
        FrederickTheGreat,
        GenghisKhan,
        Hammurabi,
        JosephStalin,
        JuliusCaesar,
        MahatmaGandhi,
        MaoZedong,
        MoctezumaII,
        NapoleonI,
        RamessesII,
        Shaka,
      ].map((LeaderType): [string, Player] => [
        LeaderType.name,
        playerFor(LeaderType),
      ]),
      ['a player with no civilization', new Player()],
      ['a player with no leader', leaderless],
    ],
    items = [Temple, Pyramids, Militia, Settlers, Caravan],
    readings = (rules: RuleRegistry, player: Player): unknown[] => [
      sum(rules, ScienceBias, player),
      sum(rules, MilitaryUnhappinessTolerance, player),
      product(rules, Expansion, player),
      sum(rules, OverseasSettlers, player),
      sum(rules, OverseasRoom, player),
      product(rules, AttackConfidence, player, genghisKhan),
      product(rules, ArmySize, player, null),
      product(rules, ArmySize, player, gandhi),
      product(rules, PollutionConcern, player),
      ...items.map((item) => product(rules, BuildWeight, player, item)),
      ...Object.values(Advances).map((AdvanceType) =>
        sum(rules, AdvanceGrade, player, AdvanceType)
      ),
      union(rules, WantedAdvances, player),
    ];

  players.forEach(([name, player]) =>
    it(`plays ${name} exactly as the rules for each trait did`, (): void => {
      const now = readings(ruleRegistry, player),
        before = readings(byTrait, player);

      expect(now.length).equal(before.length);
      now.forEach((value, index) =>
        Array.isArray(value)
          ? expect(value).eql(before[index])
          : expect(Object.is(value, before[index]) || value === before[index])
              .true
      );
      // No −0 either, which `===` lets through.
      now.forEach((value) => expect(Object.is(value, -0)).false);
    })
  );

  it('plays a leader who stands between two traits between them', (): void => {
    class Leaning extends Trait {
      constructor(LeaderType: typeof Leader) {
        super(LeaderType, 0);
      }
    }
    class LeaningLeader extends Leader {}

    traitRegistry.register(new Leaning(LeaningLeader));
    traitPlaceRegistryInstance.register(
      new TraitPlace(Leaning, DevelopmentScale, 0.4)
    );

    const leaning = playerFor(LeaningLeader);

    // Two fifths of the way from no preference (1) to an Expansionist's five thirds, and of its half overseas.
    expect(product(ruleRegistry, Expansion, leaning)).closeTo(
      1 + 0.4 * (2 / 3),
      1e-9
    );
    expect(sum(ruleRegistry, OverseasSettlers, leaning)).closeTo(0.2, 1e-9);
    // And of the half as much again an Expansionist makes of the sea.
    expect(product(ruleRegistry, SeaAmbition, leaning)).closeTo(1.2, 1e-9);
    expect(product(ruleRegistry, OverseasReach, leaning)).equal(1);
    // The rules written for each trait knew nothing of it.
    expect(product(byTrait, Expansion, leaning)).equal(1);
    // Nothing else moves.
    expect(product(ruleRegistry, AttackConfidence, leaning, leaning)).equal(1);
    expect(sum(ruleRegistry, ScienceBias, leaning)).equal(0);

    traitPlaceRegistryInstance.unregister(
      ...traitPlaceRegistryInstance.filter(
        (place: TraitPlace): boolean => place.traitType() === Leaning
      )
    );
    traitRegistry.unregister(
      ...traitRegistry.filter(
        (trait: Trait): boolean => trait instanceof Leaning
      )
    );
  });
});

describe('Civ1 personalities, for a player with places of their own', (): void => {
  const personalityRegistry = new PersonalityRegistry(),
    own = new RuleRegistry();

  own.register(
    ...personalityRules(traitRegistry, own, personalityRegistry),
    ...unitTraits('civ1-civilization:test/unit/trait', Settlers, Terraforms),
    ...unitTraits('civ1-civilization:test/unit/trait', Caravan, NonCombatant)
  );

  it('plays them by their places, whoever leads them', (): void => {
    // Genghis Khan's civilization, played as Gandhi would: Friendly, Perfectionist, normal militarism.
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player);

    personality.setPlace(AggressionScale, -1);
    personality.setPlace(DevelopmentScale, -1);
    personality.setPlace(MilitarismScale, 0);

    (
      [
        [ScienceBias, sum, []],
        [MilitaryUnhappinessTolerance, sum, []],
        [Expansion, product, []],
        [OverseasSettlers, sum, []],
        [PollutionConcern, product, []],
        [BuildWeight, product, [Temple]],
        [BuildWeight, product, [Militia]],
        [AdvanceGrade, sum, [Gunpowder]],
      ] as [any, typeof sum, any[]][]
    ).forEach(([RuleType, combine, args]) =>
      expect(combine(own, RuleType, player, ...args), RuleType.name).equal(
        combine(own, RuleType, gandhi, ...args)
      )
    );
    expect(product(own, AttackConfidence, player, gandhi)).equal(
      product(own, AttackConfidence, gandhi, player)
    );
    expect(union(own, WantedAdvances, player)).to.have.members(
      union(own, WantedAdvances, gandhi)!
    );
    // The rules given no personalities know nothing of it.
    expect(product(ruleRegistry, Expansion, player)).equal(
      product(ruleRegistry, Expansion, genghisKhan)
    );

    personalityRegistry.unregister(personality);

    expect(product(own, Expansion, player)).equal(
      product(own, Expansion, genghisKhan)
    );
  });

  it('wants the advances of the trait nearest their place', (): void => {
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player);

    // Militaristic, as their leader: Robotics alone.
    personality.setPlace(AggressionScale, 1);
    expect(union(own, WantedAdvances, player)).to.have.members([Robotics]);

    // Nearer normal militarism than either end.
    personality.setPlace(MilitarismScale, 0.4);
    expect(union(own, WantedAdvances, player)).to.have.members([
      Robotics,
      Recycling,
      NuclearPower,
    ]);

    // Nearer Civilized: the late Wonders' and the spaceship's advances, and not the middle's list.
    personality.setPlace(MilitarismScale, -0.5);
    expect(union(own, WantedAdvances, player)).to.include(Advances.SpaceFlight);
    expect(union(own, WantedAdvances, player)).to.not.include(Recycling);

    // Nearer Friendly adds the clean advances back.
    personality.setPlace(AggressionScale, -0.6);
    expect(union(own, WantedAdvances, player)).to.include(Recycling);

    personalityRegistry.unregister(personality);
  });

  it('plays a place between two traits between them', (): void => {
    const player = playerFor(MahatmaGandhi),
      personality = personalityRegistry.forPlayer(player);

    personality.setPlace(DevelopmentScale, 0.4);

    expect(product(own, Expansion, player)).closeTo(1 + 0.4 * (2 / 3), 1e-9);
    expect(sum(own, OverseasSettlers, player)).closeTo(0.2, 1e-9);

    personalityRegistry.unregister(personality);
  });
  it('sends founders overseas with room left at home only for a place of its own on seafaring', (): void => {
    // Expansionist, so it follows Development until it's set apart.
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player),
      room = (): number => sum(own, OverseasRoom, player);

    personality.setPlace(DevelopmentScale, 1);
    expect(room()).equal(0);

    personality.setPlace(SeafaringScale, 0.4);
    expect(room()).closeTo(40, 1e-9);

    personality.setPlace(SeafaringScale, -1);
    expect(room()).equal(0);

    personalityRegistry.unregister(personality);
  });

  it('weighs improvements and Settlers by the building scale, and units by the army one', (): void => {
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player),
      weights = (): number[] =>
        [Temple, Militia, Settlers, Caravan].map((item) =>
          product(own, BuildWeight, player, item)
        );

    // Militaristic, so each follows that until it's set apart.
    expect(weights()).eql([2 / 3, 4 / 3, 1, 1]);

    personality.setPlace(BuildingScale, 1);
    expect(weights()).eql([2, 4 / 3, 2, 1]);

    personality.setPlace(BuildingScale, -1);
    expect(weights()).eql([0.5, 4 / 3, 0.5, 1]);

    personality.setPlace(ArmyScale, -1);
    expect(weights()).eql([0.5, 0.5, 0.5, 1]);

    personality.setPlace(ArmyScale, 1);
    expect(weights()).eql([0.5, 2, 0.5, 1]);

    // Between the steps, too.
    personality.setPlace(BuildingScale, 0.5);
    personality.setPlace(ArmyScale, -0.5);
    expect(weights()).eql([1.5, 0.75, 1.5, 1]);

    personality.setPlace(BuildingScale, 0);
    personality.setPlace(ArmyScale, 0);
    expect(weights()).eql([1, 1, 1, 1]);

    personalityRegistry.unregister(personality);
  });

  it('multiplies what learning and building add to its Settlers, as to its Libraries', (): void => {
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player);

    personality.setPlace(LearningScale, 1);
    personality.setPlace(BuildingScale, 1);

    expect(
      [Library, Settlers, Temple].map((item): number =>
        product(own, BuildWeight, player, item)
      )
    ).eql([4, 4, 2]);

    personalityRegistry.unregister(personality);
  });

  it('moves one behaviour alone by a place on its own scale', (): void => {
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player);

    // Scholarly, and Militaristic in everything else.
    personality.setPlace(LearningScale, 1);

    // Twice as far as the original's scholars lean, and its Settlers wanted for as much more as its Libraries.
    expect(sum(own, ScienceBias, player)).equal(2);
    expect(product(own, BuildWeight, player, Settlers)).equal(
      2 * product(own, BuildWeight, genghisKhan, Settlers)
    );
    personality.setPlace(LearningScale, -1);
    expect(sum(own, ScienceBias, player)).equal(-2);
    expect(product(own, BuildWeight, player, Settlers)).equal(
      product(own, BuildWeight, genghisKhan, Settlers)
    );

    // Between the steps, too.
    personality.setPlace(LearningScale, 0.5);
    expect(sum(own, ScienceBias, player)).equal(1);
    expect(product(own, BuildWeight, player, Settlers)).equal(
      1.5 * product(own, BuildWeight, genghisKhan, Settlers)
    );

    personality.setPlace(LearningScale, 1);
    expect(sum(own, AdvanceGrade, player, Gunpowder)).not.equal(
      sum(own, AdvanceGrade, genghisKhan, Gunpowder)
    );
    expect(sum(own, MilitaryUnhappinessTolerance, player)).equal(
      sum(own, MilitaryUnhappinessTolerance, genghisKhan)
    );
    expect(product(own, BuildWeight, player, Temple)).equal(
      product(own, BuildWeight, genghisKhan, Temple)
    );
    expect(product(own, ArmySize, player, gandhi)).equal(2);

    [
      [-0.5, 0.75],
      [0, 1],
      [0.5, 1.5],
    ].forEach(([place, size]) => {
      personality.setPlace(ArmyScale, place);
      expect(product(own, ArmySize, player, null)).equal(size);
      expect(product(own, ArmySize, player, gandhi)).equal(size);
    });

    personality.setPlace(ArmyScale, 1);

    // A small army and little faith in it, whatever its leader's.
    personality.setPlace(ArmyScale, -1);
    personality.setPlace(BoldnessScale, -1);

    expect(product(own, ArmySize, player, null)).equal(0.5);
    expect(product(own, ArmySize, player, gandhi)).equal(0.5);
    expect(product(own, AttackConfidence, player, gandhi)).equal(0.9);

    personality.setPlace(ArmyScale, 1);

    expect(product(own, ArmySize, player, null)).equal(2);
    expect(product(own, ArmySize, player, gandhi)).equal(2);

    personalityRegistry.unregister(personality);
  });

  it('goes by a place on the stewardship scale alone, once a player has one', (): void => {
    const player = playerFor(GenghisKhan),
      personality = personalityRegistry.forPlayer(player);

    // Militaristic and Aggressive: 0.75 × 0.75.
    expect(product(own, PollutionConcern, player)).equal(0.5625);

    (
      [
        [-1, 0.5625],
        [0, 1],
        [1, 1.875],
      ] as [number, number][]
    ).forEach(([place, concern]) => {
      personality.setPlace(StewardshipScale, place);

      expect(product(own, PollutionConcern, player)).equal(concern);
    });

    // The land, attackers in the field and what's built for science (civ-clone/web-renderer#2361), at each end.
    expect(sum(own, WarStrain, player)).equal(0);

    (
      [
        [-1, 0.5, 0, 0.5],
        [0, 1, 0, 1],
        [1, 2, 8, 2],
      ] as [number, number, number, number][]
    ).forEach(([place, care, strain, science]) => {
      [
        StewardshipScale,
        WarWearinessScale,
        LearningScale,
        BuildingScale,
      ].forEach((ScaleType) =>
        personality.setPlace(ScaleType, ScaleType === BuildingScale ? 0 : place)
      );

      expect(product(own, LandCare, player)).equal(care);
      expect(sum(own, WarStrain, player)).equal(strain);
      expect(product(own, BuildWeight, player, Library)).equal(science);
    });

    personalityRegistry.unregister(personality);
  });
});
