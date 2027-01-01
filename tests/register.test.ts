import { AggressionScale } from '@civ-clone/core-civilization/LeaderScale';
import { Game } from '@civ-clone/core-game';
import HomeGuard from '@civ-clone/base-leader-personality/Rules/Player/HomeGuard';
import Player from '@civ-clone/core-player/Player';
import { expect } from 'chai';
import { instance as leaderRegistryInstance } from '@civ-clone/core-civilization/LeaderRegistry';
import { personalities } from '@civ-clone/base-leader-personality/Personality';
import { product } from '@civ-clone/base-leader-personality/lib/combine';
import register from '../index';

// A game built with its own registries gets the civilizations, leaders, traits and city names in them
//  (civ-clone/web-renderer#370).
describe('register', (): void => {
  it("fills a game's own registries", (): void => {
    const game = new Game(),
      defaultLeaders = leaderRegistryInstance.length;

    register(game);

    expect(game.civilizations.entries()).to.not.be.empty;
    expect(game.leaders.entries()).to.have.length(game.civilizations.length);
    expect(game.traits.entries()).to.not.be.empty;
    expect(game.cityNames.entries()).to.not.be.empty;
    expect(game.attributes.entries()).to.not.be.empty;
    expect(leaderRegistryInstance.length).to.equal(defaultLeaders);
  });

  // A bold leader guards its first cities well, and the others lightly (civ-clone/web-renderer#2361).
  it("counts a player's cities in the game it is given", (): void => {
    const game = new Game(),
      player = new Player(game.rules),
      held: ReturnType<typeof game.cities.getByPlayer> = [];

    register(game);
    game
      .extension(personalities)
      .forPlayer(player)
      .setPlace(AggressionScale, 1);
    game.cities.getByPlayer = (owner: Player): typeof held =>
      owner === player ? held : [];

    held.length = 2;
    expect(product(game.rules, HomeGuard, player)).to.equal(2);

    held.length = 3;
    expect(product(game.rules, HomeGuard, player)).to.equal(0.5);
  });
});
