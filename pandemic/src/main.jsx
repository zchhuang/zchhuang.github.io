import React from 'react';
import { render, unmountComponentAtNode } from 'react-dom';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { Meteor, onChange } from 'meteor/meteor';
import { Games } from 'game/api/games';
import { Players } from 'game/api/players';
import reducers from 'game/ui/redux/reducers';
import { setGameObject, setPlayers, setPlayerObject } from 'game/ui/redux/actions';
import GameplayPage from 'game/ui/GameplayPage/GameplayPage';
import { getHandSize, MAX_HAND_SIZE } from 'game/constants/cards';
import { WON, LOST } from 'game/constants/stage';

// The history panel scrolls itself into view, which would also drag the whole board sideways on a phone.
Element.prototype.scrollIntoView = function () {
  let box = this.parentElement;
  while (box && box.id !== 'game' && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (box && box.id !== 'game') box.scrollTop = box.scrollHeight;
};

const root = document.getElementById('game'), end = document.getElementById('end'), who = document.getElementById('who');
let store, gameId, queued = false;
// One person plays every seat, so the screen always belongs to whoever has to act next.
const show = () => {
  queued = false;
  const game = Games.findOne(gameId); if (!game || !game.playerOrder.length || !store) return;
  const players = Players.find({ gameId }).fetch();
  if (players.some(p => !p.role)) return;
  const turn = game.playerOrder[game.numTurns % game.playerOrder.length];
  const seat = (players.find(p => getHandSize(p) > MAX_HAND_SIZE) || players.find(p => p._id === turn))._id;
  store.dispatch(setGameObject(game)); store.dispatch(setPlayers(players)); store.dispatch(setPlayerObject(seat));
  const me = players.find(p => p._id === seat);
  who.textContent = `${me.username}, the ${me.role}`;
  if (!root.dataset.on) { root.dataset.on = 1; render(<Provider store={store}><GameplayPage /></Provider>, root); }
  if (game.stage === WON || game.stage === LOST) {
    end.hidden = false;
    end.querySelector('p').textContent = game.stage === WON ? 'You found every cure and saved the world.' : 'The diseases won this time.';
  }
};
onChange(() => { if (!queued) { queued = true; setTimeout(show, 0); } });
const start = async () => {
  unmountComponentAtNode(root); delete root.dataset.on; end.hidden = true;
  store = createStore(reducers);
  gameId = Meteor.call('games.create');
  const ids = ['Player 1', 'Player 2'].map(name => Meteor.call('players.create', name, gameId));
  await Meteor.call('games.initialize', gameId, ids);
  show();
};
document.querySelectorAll('[data-again]').forEach(b => b.addEventListener('click', start));
start();
window.pandemic = { Meteor, Games, Players }; // handy in the console
