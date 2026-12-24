const SESSION_KEY = 'rogueknight-lan-player';
const CHARACTER_NAMES = {
  solaris: 'Solaris',
  jeanne: 'Jeanne',
  vanitas: 'Vanitas',
  varek: 'Varek',
  shooter: 'Durzum',
};
const CHARACTERS = [
  { id: 'solaris', name: 'Solaris', role: 'Caballero', image: './sprites/knight.png', sprite: './sprites/knight.png' },
  { id: 'jeanne', name: 'Jeanne', role: 'Bruja', image: './sprites/witch.png', sprite: './sprites/witch.png' },
  { id: 'vanitas', name: 'Vanitas', role: 'Bardo', image: './sprites/bard.png', sprite: './sprites/bard.png' },
  { id: 'varek', name: 'Varek', role: 'Gambler', image: './sprites/gambler.png', sprite: './sprites/gambler.png' },
  { id: 'shooter', name: 'Durzum', role: 'Tirador', image: './sprites/shooterfront.png', sprite: './sprites/shooterback.png' },
];
const LOBBY_POLL_INTERVAL_MS = 500;
const LIVE_STATE_DEBOUNCE_MS = 60;

export function shouldUpdatePartyInput(canAct, turnChanged) {
  return turnChanged || !canAct;
}

export function shouldOfferPartyProgression(canAct, turnChanged) {
  return canAct && turnChanged;
}

export function createLanMultiplayer({ Game, onGameStart }) {
  const titleScreen = document.getElementById('title-screen');
  const welcomePanel = document.getElementById('welcome-panel');
  const difficultyPanel = document.getElementById('difficulty-panel');
  const lanPanel = document.getElementById('lan-panel');
  const gameRoot = document.getElementById('c');
  const nameInput = document.getElementById('lan-player-name');
  const joinPanel = document.querySelector('.lan-card[aria-labelledby="lan-join-title"]');
  const roomCodeInput = document.getElementById('lan-room-code-input');
  const statusOutput = document.getElementById('lan-status');
  const roomPanel = document.getElementById('lan-room');
  const roomCodeOutput = document.getElementById('lan-room-code');
  const roomAddressOutput = document.getElementById('lan-room-address');
  const playerList = document.getElementById('lan-player-list');
  const characterPicker = document.getElementById('lan-player-character');
  const turnStatus = document.getElementById('lan-turn-status');
  const hostButton = document.getElementById('lan-host-button');
  const connectButton = document.getElementById('lan-connect-button');
  const startButton = document.getElementById('lan-start-button');
  const leaveButton = document.getElementById('lan-leave-button');
  const lobbyChatLog = document.getElementById('lan-chat-log');
  const lobbyChatInput = document.getElementById('lan-chat-input');
  const lobbyChatSend = document.getElementById('lan-chat-send');
  const gameChat = document.getElementById('lan-game-chat');
  const gameChatToggle = document.getElementById('lan-game-chat-toggle');
  const gameChatBody = document.getElementById('lan-game-chat-body');
  const gameChatLog = document.getElementById('lan-game-chat-log');
  const gameChatInput = document.getElementById('lan-game-chat-input');
  const gameChatSend = document.getElementById('lan-game-chat-send');
  const partyActionToast = document.getElementById('party-action-toast');
  const partyActionImage = document.getElementById('party-action-image');
  const partyActionPlayer = document.getElementById('party-action-player');
  const partyActionName = document.getElementById('party-action-name');

  let credentials = null;
  let room = null;
  let lastRevision = -1;
  let lastActivePlayerId = null;
  let pollTimer = null;
  let polling = false;
  let started = false;
  let selectedCharacterId = 'solaris';
  let profileUpdating = false;
  let profileUpdateQueued = false;
  let pendingProfile = null;
  let profileChangeTimer = null;
  let actionToastTimer = null;
  let lastActionRevision = null;
  let partyActionRequest = Promise.resolve();
  let liveStateTimer = null;
  let pendingLiveState = null;
  let liveStateRequest = null;
  let pickerSignature = '';
  let availablePlayers = [];

  const report = (message, isError = false) => {
    statusOutput.textContent = message;
    statusOutput.classList.toggle('is-error', isError);
  };

  async function request(path, { method = 'GET', body, authenticated = false } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (authenticated && credentials) {
      headers['X-Player-Id'] = credentials.playerId;
      headers['X-Player-Token'] = credentials.token;
    }

    let response;
    try {
      response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch (error) {
      throw new Error('No se pudo contactar con el servidor de partidas. Comprueba tu conexión y que el servicio online esté activo.');
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || `El anfitrión respondió con el código ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    return result;
  }

  function renderCharacterPicker(players = room?.players || availablePlayers) {
    const ownPlayerId = credentials?.playerId;
    const isOtherPlayer = player => !ownPlayerId || player.id !== ownPlayerId;
    const takenCharacter = players.find(player =>
      isOtherPlayer(player) && player.character === selectedCharacterId);
    if (takenCharacter && !credentials) {
      const available = CHARACTERS.find(character =>
        !players.some(player => player.character === character.id && isOtherPlayer(player)));
      if (available) selectedCharacterId = available.id;
    }

    const signature = JSON.stringify({
      selected: selectedCharacterId,
      locked: started || Boolean(room && room.status !== 'lobby'),
      players: players.map(player => [player.id, player.name, player.character, player.online]),
    });
    if (signature === pickerSignature) return;
    const restoreFocus = characterPicker.contains(document.activeElement);
    pickerSignature = signature;
    characterPicker.replaceChildren(...CHARACTERS.map(character => {
      const takenBy = players.find(player =>
        isOtherPlayer(player) && player.character === character.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lan-character-option';
      button.dataset.character = character.id;
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(selectedCharacterId === character.id));
      button.disabled = Boolean(takenBy) || started || Boolean(room && room.status !== 'lobby');
      button.classList.toggle('is-selected', selectedCharacterId === character.id);
      button.setAttribute('aria-label', takenBy
        ? `${character.name}, elegido por ${takenBy.name}`
        : `${character.name}, ${character.role}`);
      const image = document.createElement('img');
      image.src = character.image;
      image.alt = '';
      const name = document.createElement('span');
      name.textContent = character.name;
      const role = document.createElement('small');
      role.textContent = takenBy ? `Con ${takenBy.name}` : character.role;
      button.append(image, name, role);
      button.addEventListener('click', () => {
        selectedCharacterId = character.id;
        if (profileChangeTimer) window.clearTimeout(profileChangeTimer);
        profileChangeTimer = null;
        renderCharacterPicker(room?.players || availablePlayers);
        if (credentials && room?.status === 'lobby') updateProfile();
      });
      return button;
    }));
    if (restoreFocus) {
      characterPicker.querySelector(`[data-character="${selectedCharacterId}"]`)?.focus();
    }
  }

  function scheduleProfileUpdate() {
    if (!credentials || room?.status !== 'lobby') return;
    if (profileChangeTimer) window.clearTimeout(profileChangeTimer);
    profileChangeTimer = window.setTimeout(updateProfile, 250);
  }

  async function updateProfile() {
    if (!credentials || room?.status !== 'lobby') return;
    profileChangeTimer = null;
    const profile = {
      name: nameInput.value.trim(),
      character: selectedCharacterId,
    };
    if (profileUpdating) {
      pendingProfile = profile;
      profileUpdateQueued = true;
      return;
    }
    if (!profile.name) {
      report('Escribe un nombre antes de guardar tu perfil.', true);
      return;
    }

    profileUpdating = true;
    pendingProfile = profile;
    try {
      const updatedRoom = await request(
        `/api/rooms/${encodeURIComponent(credentials.code)}/profile`,
        { method: 'POST', authenticated: true, body: profile },
      );
      if (!profileUpdateQueued) pendingProfile = null;
      renderRoom(updatedRoom);
      if (!profileUpdateQueued) report('Perfil actualizado para todos los jugadores.');
    } catch (error) {
      const queuedProfile = profileUpdateQueued ? pendingProfile : null;
      pendingProfile = queuedProfile;
      report(error.message, true);
      try {
        const currentRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}`, {
          authenticated: true,
        });
        if (queuedProfile) {
          selectedCharacterId = queuedProfile.character;
          if (document.activeElement !== nameInput) nameInput.value = queuedProfile.name;
        }
        renderRoom(currentRoom);
      } catch (refreshError) {
        report(refreshError.message, true);
      }
    } finally {
      profileUpdating = false;
      if (profileUpdateQueued) {
        profileUpdateQueued = false;
        updateProfile();
      }
    }
  }

  function persistCredentials(value) {
    credentials = {
      code: value.room.code,
      playerId: value.playerId,
      token: value.token,
    };
    lastActivePlayerId = null;
    lastActionRevision = value.room.actionRevision ?? 0;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(credentials));
  }

  function clearCredentials() {
    credentials = null;
    room = null;
    lastRevision = -1;
    lastActivePlayerId = null;
    lastActionRevision = null;
    partyActionRequest = Promise.resolve();
    pendingLiveState = null;
    liveStateRequest = null;
    started = false;
    profileUpdating = false;
    profileUpdateQueued = false;
    pendingProfile = null;
    pickerSignature = '';
    availablePlayers = [];
    sessionStorage.removeItem(SESSION_KEY);
    if (pollTimer) window.clearTimeout(pollTimer);
    if (liveStateTimer) window.clearTimeout(liveStateTimer);
    if (profileChangeTimer) window.clearTimeout(profileChangeTimer);
    if (actionToastTimer) window.clearTimeout(actionToastTimer);
    pollTimer = null;
    liveStateTimer = null;
    profileChangeTimer = null;
    actionToastTimer = null;
    partyActionToast.hidden = true;
    partyActionToast.classList.remove('is-visible');
    Game.setPartyStateListener(null);
    Game.setPartyLiveStateListener(null);
    Game.setPartyActionListener(null);
    Game.setPartyInputEnabled(true);
    roomPanel.hidden = true;
    gameChat.hidden = true;
    document.getElementById('lan-close-button').textContent = 'Volver';
    hostButton.hidden = false;
    connectButton.hidden = false;
    joinPanel.hidden = false;
    renderCharacterPicker();
  }

  function returnToWelcome(message) {
    Game.setPartyInputEnabled(false);
    clearCredentials();
    Game.setPartyInputEnabled(false);
    welcomePanel.hidden = false;
    difficultyPanel.hidden = true;
    lanPanel.hidden = true;
    gameRoot.hidden = true;
    titleScreen.hidden = false;
    titleScreen.dataset.view = 'welcome';
    gameChat.hidden = true;
    report(message, true);
  }

  function showEndedRoom(nextRoom) {
    started = true;
    Game.setPartyInputEnabled(false);
    gameRoot.hidden = true;
    titleScreen.hidden = false;
    titleScreen.dataset.view = 'lan';
    welcomePanel.hidden = true;
    difficultyPanel.hidden = true;
    lanPanel.hidden = false;
    gameChat.hidden = true;
    report(nextRoom.endedReason || 'La partida cooperativa ha terminado.', true);
  }

  function showPanel() {
    titleScreen.dataset.view = 'lan';
    welcomePanel.hidden = true;
    difficultyPanel.hidden = true;
    lanPanel.hidden = false;
    document.getElementById('lan-close-button').focus();
  }

  function showGame() {
    started = true;
    titleScreen.hidden = true;
    gameRoot.hidden = false;
    gameChat.hidden = !credentials;
    gameChatBody.hidden = true;
    gameChatToggle.setAttribute('aria-expanded', 'false');
    gameChatToggle.setAttribute('aria-label', 'Abrir chat del equipo');
    onGameStart?.();
  }

  function renderRoom(nextRoom) {
    room = nextRoom;
    document.getElementById('lan-close-button').textContent = 'Salir de la sala';
    availablePlayers = room.players;
    roomCodeOutput.textContent = room.code;
    roomAddressOutput.textContent = 'Comparte el código de sala con tus amigos.';
    playerList.replaceChildren(...room.players.map((player, index) => {
      const item = document.createElement('li');
      const character = CHARACTER_NAMES[player.character] || player.character;
      const hostLabel = player.id === room.hostId ? ' · anfitrión' : '';
      const offlineLabel = player.online === false ? ' · desconectado' : '';
      item.textContent = `${player.name} · ${character}${hostLabel}${offlineLabel}`;
      if (!room.state?.finished && player.id === room.activePlayerId) item.textContent += ' · turno actual';
      item.value = index + 1;
      return item;
    }));

    const isHost = credentials?.playerId === room.hostId;
    startButton.hidden = !isHost || room.status !== 'lobby';
    startButton.disabled = room.players.length < 2;
    leaveButton.hidden = false;
    roomPanel.hidden = false;
    if (room.status === 'ended') {
      turnStatus.textContent = room.endedReason || 'Partida finalizada.';
    } else if (room.status === 'running') {
      const active = room.players.find(player => player.id === room.activePlayerId);
      turnStatus.textContent = room.state?.finished
        ? 'Partida completada.'
        : active ? `Turno de ${active.name} (${CHARACTER_NAMES[active.character]}).` : 'Partida en curso.';
    } else {
      turnStatus.textContent = `Esperando jugadores · ${room.players.length}/4`;
    }
    renderChat(room.chat || []);

    const self = room.players.find(player => player.id === credentials?.playerId);
    if (self) {
      if (document.activeElement !== nameInput && !pendingProfile) nameInput.value = self.name;
      if (!pendingProfile) selectedCharacterId = self.character;
    }
    nameInput.disabled = room.status !== 'lobby';
    hostButton.hidden = true;
    connectButton.hidden = true;
    joinPanel.hidden = true;
    renderCharacterPicker(room.players);
  }

  function renderChat(messages) {
    const renderLog = log => {
      const previousScroll = log.scrollTop;
      log.replaceChildren(...messages.map(message => {
        const item = document.createElement('div');
        item.className = 'lan-chat-message';
        const sender = document.createElement('strong');
        sender.textContent = `${message.name}: `;
        item.append(sender, document.createTextNode(message.text));
        return item;
      }));
      log.scrollTop = log.scrollHeight;
      if (!messages.length) log.scrollTop = previousScroll;
    };
    renderLog(lobbyChatLog);
    renderLog(gameChatLog);
  }

  function showPartyAction(action) {
    if (!action) return;
    const isLocalAction = action.playerId === credentials?.playerId;
    const isBossAction = action.kind === 'boss';
    const character = CHARACTERS.find(item => item.id === action.character);
    if (!isLocalAction) Game.playPartyAction(action);
    partyActionImage.src = isBossAction
      ? document.getElementById('eimg').currentSrc || document.getElementById('eimg').src
      : character?.sprite || '';
    partyActionImage.hidden = !isBossAction && !character;
    partyActionPlayer.textContent = isBossAction
      ? room?.state?.world?.enemy?.n || 'Jefe'
      : `${action.playerName || 'Jugador'} · ${CHARACTER_NAMES[action.character] || action.character}`;
    partyActionName.textContent = `${isBossAction ? 'Ataca' : 'Usa'}: ${action.name}`;
    partyActionToast.hidden = false;
    partyActionToast.classList.remove('is-visible');
    void partyActionToast.offsetWidth;
    partyActionToast.classList.add('is-visible');
    if (actionToastTimer) window.clearTimeout(actionToastTimer);
    actionToastTimer = window.setTimeout(() => {
      partyActionToast.classList.remove('is-visible');
      partyActionToast.hidden = true;
      actionToastTimer = null;
    }, 1800);
  }

  function observePartyAction(nextRoom) {
    const revision = nextRoom.actionRevision ?? 0;
    if (lastActionRevision === null) {
      lastActionRevision = revision;
      return;
    }
    if (revision <= lastActionRevision) return;
    lastActionRevision = revision;
    showPartyAction(nextRoom.action);
  }

  function schedulePartyLiveState(snapshot, activePlayerId) {
    if (!credentials || room?.status !== 'running'
      || credentials.playerId !== activePlayerId
      || room.activePlayerId !== activePlayerId
      || room.state?.activeIndex !== snapshot.activeIndex
      || snapshot.finished) return;

    const defeatedEnemy = snapshot.world.enemy?.hp <= 0
      || snapshot.world.additionalEnemy?.hp <= 0;
    if (defeatedEnemy && !snapshot.rewardQueue && !snapshot.finished) return;

    pendingLiveState = snapshot;
    if (liveStateTimer) window.clearTimeout(liveStateTimer);
    liveStateTimer = window.setTimeout(() => {
      liveStateTimer = null;
      void publishPendingPartyState();
    }, LIVE_STATE_DEBOUNCE_MS);
  }

  async function publishPendingPartyState() {
    if (liveStateRequest) {
      await liveStateRequest;
      return;
    }

    const snapshot = pendingLiveState;
    pendingLiveState = null;
    if (!snapshot || !credentials || !room || room.status !== 'running') return;
    const { code, playerId } = credentials;
    const requestPromise = (async () => {
      try {
        const nextRoom = await request(`/api/rooms/${encodeURIComponent(code)}/state`, {
          method: 'POST',
          authenticated: true,
          body: { state: snapshot },
        });
        if (credentials?.code !== code || credentials.playerId !== playerId) return;
        lastRevision = Math.max(lastRevision, nextRoom.revision);
        const roomIsNewer = !room || nextRoom.revision > room.revision
          || (nextRoom.revision === room.revision
            && nextRoom.actionRevision >= room.actionRevision);
        if (roomIsNewer) {
          room = nextRoom;
          renderRoom(nextRoom);
        }
      } catch (error) {
        if (error.status === 409 && credentials?.code === code
          && credentials.playerId === playerId) {
          try {
            const latestRoom = await request(`/api/rooms/${encodeURIComponent(code)}`, {
              authenticated: true,
            });
            if (credentials?.code !== code || credentials.playerId !== playerId) return;
            if (latestRoom.status === 'running') {
              if (latestRoom.activePlayerId !== playerId || latestRoom.state?.finished) {
                updateGameFromRoom(latestRoom);
                return;
              }
            } else {
              renderRoom(latestRoom);
              if (latestRoom.status === 'ended') showEndedRoom(latestRoom);
              return;
            }
          } catch (refreshError) {
            report(refreshError.message, true);
            return;
          }
        }
        report(`No se pudo sincronizar el combate en directo: ${error.message}`, true);
      }
    })();
    liveStateRequest = requestPromise;
    try {
      await requestPromise;
    } finally {
      if (liveStateRequest === requestPromise) liveStateRequest = null;
      if (pendingLiveState && credentials?.code === code
        && credentials.playerId === playerId && !liveStateTimer) {
        liveStateTimer = window.setTimeout(() => {
          liveStateTimer = null;
          void publishPendingPartyState();
        }, LIVE_STATE_DEBOUNCE_MS);
      }
    }
  }

  function updateGameFromRoom(nextRoom) {
    if (nextRoom.status !== 'running' || !nextRoom.state) return;
    if (room && nextRoom.revision < room.revision) return;
    const changed = nextRoom.revision > lastRevision;
    const activePlayerChanged = lastActivePlayerId !== nextRoom.activePlayerId;
    renderRoom(nextRoom);
    if (changed) {
      if (nextRoom.stateUpdatedBy !== credentials.playerId) {
        Game.loadPartySnapshot(nextRoom.state);
      }
      lastRevision = Math.max(lastRevision, nextRoom.revision);
    }
    const canAct = nextRoom.activePlayerId === credentials.playerId;
    if (shouldUpdatePartyInput(canAct, activePlayerChanged)) {
      const activePlayer = nextRoom.players.find(player => player.id === nextRoom.activePlayerId);
      Game.setPartyInputEnabled(canAct, canAct ? null : `Turno de ${activePlayer?.name || 'otro jugador'}...`);
    }
    lastActivePlayerId = nextRoom.activePlayerId;
    if (canAct) {
      Game.handlePartyRewardTurn().catch(error => report(error.message, true));
    }
    if (shouldOfferPartyProgression(canAct, activePlayerChanged)) {
      Game.offerPartyProgression().catch(error => report(error.message, true));
    }
    if (!started) showGame();
  }

  async function refreshRoom() {
    if (!credentials || polling) return;
    polling = true;
    let nextPollDelay = room?.status === 'running' ? 0 : LOBBY_POLL_INTERVAL_MS;
    try {
      const roomPath = `/api/rooms/${encodeURIComponent(credentials.code)}`;
      const path = room?.status === 'running'
        ? `${roomPath}/events?revision=${lastRevision}&actionRevision=${lastActionRevision ?? 0}`
        : roomPath;
      const nextRoom = await request(path, {
        authenticated: true,
      });
      if (nextRoom.status === 'running') updateGameFromRoom(nextRoom);
      else {
        renderRoom(nextRoom);
        if (nextRoom.status === 'ended') showEndedRoom(nextRoom);
      }
      observePartyAction(nextRoom);
      if (!started) report('Conectado a la sala.');
    } catch (error) {
      nextPollDelay = 1000;
      if (error.status === 403 || error.status === 404) {
        returnToWelcome('La sala ya no está disponible. Puedes crear o unirte a otra partida.');
      } else {
        report(error.message, true);
      }
    } finally {
      polling = false;
      if (credentials) {
        if (pollTimer) window.clearTimeout(pollTimer);
        pollTimer = window.setTimeout(refreshRoom, nextPollDelay);
      }
    }
  }

  function startPolling() {
    if (pollTimer) window.clearTimeout(pollTimer);
    pollTimer = null;
    refreshRoom();
  }

  function handlePartyAction(action) {
    if (!credentials || !room) return;
    const { code, playerId } = credentials;
    const currentPlayer = room.players.find(player => player.id === playerId);
    showPartyAction({
      ...action,
      playerId,
      playerName: currentPlayer?.name,
      character: currentPlayer?.character,
    });
    partyActionRequest = partyActionRequest.then(async () => {
      if (credentials?.code !== code || credentials.playerId !== playerId) return;
      try {
        const nextRoom = await request(`/api/rooms/${encodeURIComponent(code)}/action`, {
          method: 'POST',
          authenticated: true,
          body: action,
        });
        if (credentials?.code === code && credentials.playerId === playerId) {
          lastActionRevision = Math.max(lastActionRevision ?? 0, nextRoom.actionRevision);
        }
      } catch (error) {
        if (credentials?.code === code && credentials.playerId === playerId) {
          report(`No se pudo enviar la acción al resto del equipo: ${error.message}`, true);
        }
      }
    });
  }

  async function handlePartyTurn(snapshot, completedPlayerId) {
    if (!credentials || !room || room.activePlayerId !== completedPlayerId
      || credentials.playerId !== completedPlayerId) {
      return;
    }
    if (liveStateTimer) window.clearTimeout(liveStateTimer);
    liveStateTimer = null;
    pendingLiveState = null;

    try {
      await partyActionRequest;
      if (liveStateRequest) await liveStateRequest;
      if (!credentials || !room || room.activePlayerId !== completedPlayerId
        || credentials.playerId !== completedPlayerId) return;
      const nextRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}/sync`, {
        method: 'POST',
        authenticated: true,
        body: { state: snapshot },
      });
      lastRevision = nextRoom.revision;
      lastActivePlayerId = nextRoom.activePlayerId;
      renderRoom(nextRoom);
      const canAct = nextRoom.activePlayerId === credentials.playerId;
      const activePlayer = nextRoom.players.find(player => player.id === nextRoom.activePlayerId);
      Game.setPartyInputEnabled(canAct, canAct ? null : `Turno de ${activePlayer?.name || 'otro jugador'}...`);
      if (nextRoom.activePlayerId === credentials.playerId) {
        Game.handlePartyRewardTurn().catch(error => report(error.message, true));
      }
    } catch (error) {
      report(error.message, true);
      refreshRoom();
    }
  }

  async function sendChat(input) {
    const message = input.value.trim();
    if (!message) {
      input.focus();
      return;
    }
    if (!credentials) return;
    input.disabled = true;
    try {
      const nextRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}/chat`, {
        method: 'POST',
        authenticated: true,
        body: { message },
      });
      renderRoom(nextRoom);
      input.value = '';
      input.focus();
    } catch (error) {
      report(error.message, true);
    } finally {
      input.disabled = false;
    }
  }

  async function createRoom() {
    const name = nameInput.value.trim();
    if (!name) {
      report('Escribe tu nombre antes de crear la sala.', true);
      nameInput.focus();
      return;
    }
    hostButton.disabled = true;
    try {
      const result = await request('/api/rooms', {
        method: 'POST',
        body: { name, character: selectedCharacterId },
      });
      persistCredentials(result);
      renderRoom(result.room);
      report('Sala creada. Comparte el código de sala con tus amigos.');
      Game.setPartyStateListener(handlePartyTurn);
      Game.setPartyLiveStateListener(schedulePartyLiveState);
      Game.setPartyActionListener(handlePartyAction);
      renderCharacterPicker();
      startPolling();
    } catch (error) {
      report(`${error.message} Para jugar online, usa el despliegue público del juego; para probar localmente, inicia «python3 server.py».`, true);
    } finally {
      hostButton.disabled = false;
    }
  }

  async function joinRoomByCode() {
    const name = nameInput.value.trim();
    if (!name) {
      report('Escribe tu nombre antes de unirte.', true);
      nameInput.focus();
      return;
    }
    connectButton.disabled = true;
    try {
      const code = roomCodeInput.value.trim().toUpperCase().replace(/[\s-]/g, '');
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
        report('Introduce un código de sala válido de 6 caracteres.', true);
        roomCodeInput.focus();
        return;
      }
      const result = await request(`/api/rooms/${encodeURIComponent(code)}/join`, {
        method: 'POST',
        body: { name, character: selectedCharacterId },
      });
      persistCredentials(result);
      renderRoom(result.room);
      report('Te has unido a la sala.');
      Game.setPartyStateListener(handlePartyTurn);
      Game.setPartyLiveStateListener(schedulePartyLiveState);
      Game.setPartyActionListener(handlePartyAction);
      startPolling();
    } catch (error) {
      report(error.message, true);
    } finally {
      connectButton.disabled = false;
    }
  }

  async function startGame() {
    if (!room || credentials?.playerId !== room.hostId) return;
    startButton.disabled = true;
    try {
      const snapshot = await Game.startParty(room.players);
      const startedRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}/start`, {
        method: 'POST',
        authenticated: true,
        body: { state: snapshot },
      });
      lastRevision = startedRoom.revision;
      lastActivePlayerId = startedRoom.activePlayerId;
      renderRoom(startedRoom);
      Game.setPartyStateListener(handlePartyTurn);
      Game.setPartyLiveStateListener(schedulePartyLiveState);
      Game.setPartyActionListener(handlePartyAction);
      const canAct = startedRoom.activePlayerId === credentials.playerId;
      Game.setPartyInputEnabled(canAct, canAct ? null : `Turno de ${startedRoom.players.find(player => player.id === startedRoom.activePlayerId)?.name || 'otro jugador'}...`);
      showGame();
      report('Partida iniciada.');
    } catch (error) {
      report(error.message, true);
      Game.setPartyInputEnabled(false);
    } finally {
      startButton.disabled = false;
    }
  }

  async function leaveRoom() {
    if (!credentials) return;
    leaveButton.disabled = true;
    try {
      await request(`/api/rooms/${encodeURIComponent(credentials.code)}/leave`, {
        method: 'POST',
        authenticated: true,
        body: {},
      });
    } catch (error) {
      report(error.message, true);
    } finally {
      clearCredentials();
      welcomePanel.hidden = false;
      lanPanel.hidden = true;
      titleScreen.hidden = false;
      gameRoot.hidden = true;
      titleScreen.dataset.view = 'welcome';
      leaveButton.disabled = false;
    }
  }

  document.getElementById('lan-open-button').addEventListener('click', () => {
    report('');
    showPanel();
  });
  document.getElementById('lan-close-button').addEventListener('click', () => {
    if (credentials) {
      leaveRoom();
      return;
    }
    lanPanel.hidden = true;
    welcomePanel.hidden = false;
    titleScreen.dataset.view = 'welcome';
    document.getElementById('lan-open-button').focus();
  });
  hostButton.addEventListener('click', createRoom);
  nameInput.addEventListener('input', scheduleProfileUpdate);
  characterPicker.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const options = [...characterPicker.querySelectorAll('button:not(:disabled)')];
    if (!options.length) return;
    const currentIndex = options.indexOf(document.activeElement);
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    options[(currentIndex + direction + options.length) % options.length].click();
  });
  connectButton.addEventListener('click', joinRoomByCode);
  roomCodeInput.addEventListener('input', () => {
    roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  });
  startButton.addEventListener('click', startGame);
  leaveButton.addEventListener('click', leaveRoom);
  lobbyChatSend.addEventListener('click', () => sendChat(lobbyChatInput));
  lobbyChatInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') sendChat(lobbyChatInput);
  });
  gameChatSend.addEventListener('click', () => sendChat(gameChatInput));
  gameChatInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') sendChat(gameChatInput);
  });
  gameChatToggle.addEventListener('click', () => {
    const shouldOpen = gameChatBody.hidden;
    gameChatBody.hidden = !shouldOpen;
    gameChatToggle.setAttribute('aria-expanded', String(shouldOpen));
    gameChatToggle.setAttribute('aria-label', shouldOpen ? 'Cerrar chat del equipo' : 'Abrir chat del equipo');
  });
  Game.setPartyStateListener(handlePartyTurn);
  Game.setPartyLiveStateListener(schedulePartyLiveState);
  renderCharacterPicker();

  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved?.code && saved?.playerId && saved?.token) {
      credentials = saved;
      showPanel();
      Game.setPartyStateListener(handlePartyTurn);
      Game.setPartyLiveStateListener(schedulePartyLiveState);
      Game.setPartyActionListener(handlePartyAction);
      report('Recuperando tu conexión…');
      startPolling();
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
  }

  return { showPanel };
}
