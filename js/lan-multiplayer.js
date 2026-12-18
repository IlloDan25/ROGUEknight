const SESSION_KEY = 'rogueknight-lan-player';
const CHARACTER_NAMES = {
  solaris: 'Solaris',
  jeanne: 'Jeanne',
  vanitas: 'Vanitas',
  varek: 'Varek',
};
const POLL_INTERVAL_MS = 900;

export function createLanMultiplayer({ Game, onGameStart }) {
  const titleScreen = document.getElementById('title-screen');
  const welcomePanel = document.getElementById('welcome-panel');
  const difficultyPanel = document.getElementById('difficulty-panel');
  const lanPanel = document.getElementById('lan-panel');
  const gameRoot = document.getElementById('c');
  const nameInput = document.getElementById('lan-player-name');
  const characterSelect = document.getElementById('lan-player-character');
  const hostAddressInput = document.getElementById('lan-host-address');
  const hostPortInput = document.getElementById('lan-host-port');
  const statusOutput = document.getElementById('lan-status');
  const roomPanel = document.getElementById('lan-room');
  const roomCodeOutput = document.getElementById('lan-room-code');
  const roomAddressOutput = document.getElementById('lan-room-address');
  const playerList = document.getElementById('lan-player-list');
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

  let credentials = null;
  let room = null;
  let lastRevision = -1;
  let pollTimer = null;
  let polling = false;
  let started = false;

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
      throw new Error('No se pudo conectar con el anfitrión. Comprueba la IP, el puerto y la red Wi‑Fi.');
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `El anfitrión respondió con el código ${response.status}.`);
    return result;
  }

  function persistCredentials(value) {
    credentials = {
      code: value.room.code,
      playerId: value.playerId,
      token: value.token,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(credentials));
  }

  function clearCredentials() {
    credentials = null;
    room = null;
    lastRevision = -1;
    started = false;
    sessionStorage.removeItem(SESSION_KEY);
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = null;
    Game.setPartyStateListener(null);
    Game.setPartyInputEnabled(true);
    roomPanel.hidden = true;
    gameChat.hidden = true;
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
    onGameStart?.();
  }

  function renderRoom(nextRoom) {
    room = nextRoom;
    roomCodeOutput.textContent = room.code;
    roomAddressOutput.textContent = `Anfitrión: ${window.location.hostname} · Puerto ${window.location.port || '80'}`;
    playerList.replaceChildren(...room.players.map((player, index) => {
      const item = document.createElement('li');
      const character = CHARACTER_NAMES[player.character] || player.character;
      const hostLabel = player.id === room.hostId ? ' · anfitrión' : '';
      const offlineLabel = player.online === false ? ' · desconectado' : '';
      item.textContent = `${player.name} · ${character}${hostLabel}${offlineLabel}`;
      if (player.id === room.activePlayerId) item.textContent += ' · turno actual';
      item.value = index + 1;
      return item;
    }));

    const isHost = credentials?.playerId === room.hostId;
    startButton.hidden = !isHost || room.status !== 'lobby';
    startButton.disabled = room.players.length < 2;
    leaveButton.hidden = false;
    roomPanel.hidden = false;
    if (room.status === 'running') {
      const active = room.players.find(player => player.id === room.activePlayerId);
      turnStatus.textContent = active ? `Turno de ${active.name} (${CHARACTER_NAMES[active.character]}).` : 'Partida en curso.';
    } else {
      turnStatus.textContent = `Esperando jugadores · ${room.players.length}/4`;
    }
    renderChat(room.chat || []);

    for (const option of characterSelect.options) {
      const takenBy = room.status === 'lobby'
        ? room.players.find(player =>
          player.character === option.value && player.id !== credentials?.playerId)
        : null;
      option.disabled = Boolean(takenBy);
      option.textContent = takenBy
        ? `${CHARACTER_NAMES[option.value]} · elegido por ${takenBy.name}`
        : `${CHARACTER_NAMES[option.value]}${option.value === 'solaris' ? ' · Caballero'
          : option.value === 'jeanne' ? ' · Bruja'
            : option.value === 'vanitas' ? ' · Bardo'
              : ' · Gambler'}`;
    }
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

  function updateGameFromRoom(nextRoom) {
    if (nextRoom.status !== 'running' || !nextRoom.state) return;
    const changed = nextRoom.revision !== lastRevision;
    renderRoom(nextRoom);
    if (changed) {
      Game.loadPartySnapshot(nextRoom.state);
      lastRevision = nextRoom.revision;
    }
    Game.setPartyInputEnabled(nextRoom.activePlayerId === credentials.playerId);
    if (!started) showGame();
  }

  async function refreshRoom() {
    if (!credentials || polling) return;
    polling = true;
    try {
      const nextRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}`, {
        authenticated: true,
      });
      if (nextRoom.status === 'running') updateGameFromRoom(nextRoom);
      else renderRoom(nextRoom);
      if (!started) report('Conectado a la sala.');
    } catch (error) {
      report(error.message, true);
    } finally {
      polling = false;
    }
  }

  function startPolling() {
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = window.setInterval(refreshRoom, POLL_INTERVAL_MS);
    refreshRoom();
  }

  async function handlePartyTurn(snapshot, completedPlayerId) {
    if (!credentials || !room || room.activePlayerId !== completedPlayerId
      || credentials.playerId !== completedPlayerId) {
      return;
    }

    try {
      const nextRoom = await request(`/api/rooms/${encodeURIComponent(credentials.code)}/sync`, {
        method: 'POST',
        authenticated: true,
        body: { state: snapshot },
      });
      lastRevision = nextRoom.revision;
      renderRoom(nextRoom);
      Game.setPartyInputEnabled(nextRoom.activePlayerId === credentials.playerId);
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
        body: { name, character: characterSelect.value },
      });
      persistCredentials(result);
      renderRoom(result.room);
      report('Sala creada. Comparte la IP y el puerto de este equipo.');
      Game.setPartyStateListener(handlePartyTurn);
      startPolling();
    } catch (error) {
      report(`${error.message} Para alojar, ejecuta «python3 server.py» (Windows: «py server.py») y abre esta página desde ese equipo.`, true);
    } finally {
      hostButton.disabled = false;
    }
  }

  async function discoverRoom() {
    try {
      const availableRoom = await request('/api/room');
      roomCodeOutput.textContent = availableRoom.code;
      playerList.replaceChildren(...availableRoom.players.map(player => {
        const item = document.createElement('li');
        item.textContent = `${player.name} · ${CHARACTER_NAMES[player.character]}${player.online ? '' : ' · desconectado'}`;
        return item;
      }));
      roomPanel.hidden = false;
      startButton.hidden = true;
      leaveButton.hidden = true;
      report('Sala encontrada. Elige un nombre y un personaje y vuelve a pulsar «Conectar».');
      connectButton.textContent = 'Unirse a esta sala';
    } catch (error) {
      report(error.message, true);
      roomPanel.hidden = true;
      connectButton.textContent = 'Buscar sala en el anfitrión';
    }
  }

  async function joinCurrentRoom() {
    const name = nameInput.value.trim();
    if (!name) {
      report('Escribe tu nombre antes de unirte.', true);
      nameInput.focus();
      return;
    }
    connectButton.disabled = true;
    try {
      await request('/api/room');
      const result = await request('/api/rooms/current/join', {
        method: 'POST',
        body: { name, character: characterSelect.value },
      });
      persistCredentials(result);
      renderRoom(result.room);
      report('Te has unido a la sala.');
      Game.setPartyStateListener(handlePartyTurn);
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
      renderRoom(startedRoom);
      Game.setPartyStateListener(handlePartyTurn);
      Game.setPartyInputEnabled(startedRoom.activePlayerId === credentials.playerId);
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
      titleScreen.hidden = false;
      gameRoot.hidden = true;
      titleScreen.dataset.view = 'welcome';
      leaveButton.disabled = false;
    }
  }

  function connectToHost() {
    const host = hostAddressInput.value.trim();
    const port = Number(hostPortInput.value);
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535
      || /[/?#@]/.test(host)) {
      report('Introduce una IP válida y un puerto entre 1 y 65535.', true);
      return;
    }
    const formattedHost = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
    const target = new URL(`http://${formattedHost}:${port}/?join=1`);
    window.location.assign(target.href);
  }

  document.getElementById('lan-open-button').addEventListener('click', () => {
    report('');
    showPanel();
  });
  document.getElementById('lan-close-button').addEventListener('click', () => {
    lanPanel.hidden = true;
    welcomePanel.hidden = false;
    titleScreen.dataset.view = 'welcome';
    document.getElementById('lan-open-button').focus();
  });
  hostButton.addEventListener('click', createRoom);
  connectButton.addEventListener('click', async () => {
    if (connectButton.textContent.startsWith('Unirse')) await joinCurrentRoom();
    else if (hostAddressInput.value.trim()) connectToHost();
    else await discoverRoom();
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
  });
  Game.setPartyStateListener(handlePartyTurn);

  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved?.code && saved?.playerId && saved?.token) {
      credentials = saved;
      showPanel();
      report('Recuperando tu conexión…');
      startPolling();
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
  }

  if (new URLSearchParams(window.location.search).has('join')) {
    showPanel();
    discoverRoom();
  }

  return { showPanel };
}
