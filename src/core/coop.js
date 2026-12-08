window.K8 = window.K8 || {};

K8.Coop = (function () {
  let room = null;
  let guestHero = null;
  let guestInput = {};
  let guestConnected = false;
  let playing = false;
  let lastFrame = 0;
  let framePending = false;
  let inputPending = false;
  let inputAgain = false;
  let ultimatePressed = false;
  let interactPressed = false;
  let escapeClicks = 0;
  let frameReady = false;
  let displayFrame = null;
  let frameVersion = 0;
  let lastInputAt = 0;
  const buttons = new Set();
  const controls = new Set(['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
    'Space', 'KeyJ', 'KeyQ', 'KeyR', 'KeyE', 'KeyS', 'ArrowDown']);
  const size = { width: 640, height: 360 };
  let broadcast;

  async function request(action, data, connection = room) {
    const query = connection ? '?code=' + encodeURIComponent(connection.code) : '';
    const response = await fetch('/coop/' + action + query, {
      method: 'POST', headers: { 'X-Room-Token': connection?.token || '' },
      body: data instanceof Blob ? data : JSON.stringify(data ?? {}),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'A sala não respondeu.');
    return result;
  }

  function drawStatus(text) {
    document.getElementById('coopStatus').textContent = text;
    document.getElementById('coopMessage').textContent = text;
  }

  function leave(message = 'Você saiu da sala.') {
    room?.source.close();
    room = null;
    guestHero = null;
    guestConnected = false;
    guestInput = {};
    playing = frameReady = false;
    frameVersion++;
    displayFrame = null;
    buttons.clear();
    ultimatePressed = false;
    interactPressed = false;
    escapeClicks = 0;
    document.getElementById('coopLeave').hidden = true;
    document.getElementById('coopInvite').hidden = true;
    drawStatus(message);
  }

  function connect(data, role) {
    const source = new EventTarget();
    const controller = new AbortController();
    source.close = () => controller.abort();
    room = { ...data, role, source };
    document.getElementById('coopLeave').hidden = false;
    if (role === 'host') {
      const invite = new URL('/', data.inviteOrigin || location.origin);
      invite.searchParams.set('sala', data.code);
      document.getElementById('coopInviteLink').value = invite.href;
      document.getElementById('coopInvite').hidden = false;
    }
    drawStatus('Sala ' + data.code + ' · ' + (role === 'host' ? 'aguardando convidado' : 'aguardando o anfitrião iniciar a partida'));
    source.addEventListener('guest', (event) => {
      const player = JSON.parse(event.data);
      guestConnected = Boolean(player);
      if (player) guestHero = player.hero;
      guestInput = {};
      drawStatus('Sala ' + data.code + ' · ' + (player ? 'dupla conectada' : 'aguardando convidado'));
    });
    source.addEventListener('input', (event) => {
      const latest = JSON.parse(event.data);
      guestInput = {
        ...latest,
        ultimatePressed: guestInput.ultimatePressed || latest.ultimatePressed,
        interactPressed: guestInput.interactPressed || latest.interactPressed,
        escapeClicks: Math.min(12, (guestInput.escapeClicks || 0) + latest.escapeClicks),
      };
      lastInputAt = performance.now();
    });
    source.addEventListener('stage', (event) => {
      playing = JSON.parse(event.data);
      if (!playing) frameReady = false;
      drawStatus(playing ? 'Sala ' + data.code + ' · partida em andamento' : 'Aguardando a próxima partida.');
    });
    source.addEventListener('frame', (event) => {
      const version = ++frameVersion;
      const frame = new Image();
      frame.onload = () => {
        if (version !== frameVersion) return;
        displayFrame = frame;
        frameReady = true;
      };
      frame.src = 'data:image/jpeg;base64,' + JSON.parse(event.data);
    });
    source.addEventListener('waiting', (event) => {
      playing = frameReady = false;
      drawStatus(JSON.parse(event.data));
    });
    source.addEventListener('closed', (event) => leave(JSON.parse(event.data)));
    async function receive() {
      while (!controller.signal.aborted) {
        try {
          const response = await fetch('/coop/events?code=' + data.code, {
            headers: { 'X-Room-Token': data.token },
            signal: controller.signal,
          });
          if (response.status === 403 || response.status === 404) {
            leave('A sala foi encerrada.');
            return;
          }
          if (!response.ok) throw new Error('Conexão interrompida.');
          for (const { event, payload } of await response.json()) {
            source.dispatchEvent(new MessageEvent(event, { data: JSON.stringify(payload) }));
            if (controller.signal.aborted) return;
          }
        } catch {
          if (!controller.signal.aborted) await new Promise(resolve => setTimeout(resolve, 850));
        }
      }
    }
    receive();
  }

  function has(...keys) {
    return keys.some((key) => buttons.has(key));
  }

  async function sendInput() {
    if (room?.role !== 'guest' || !playing) return;
    if (inputPending) {
      inputAgain = true;
      return;
    }
    inputPending = true;
    const ultimate = ultimatePressed;
    const interact = interactPressed;
    const clicks = escapeClicks;
    ultimatePressed = false;
    interactPressed = false;
    escapeClicks = 0;
    try {
      await request('input', {
        left: has('KeyA', 'ArrowLeft'), right: has('KeyD', 'ArrowRight'),
        sprint: has('ShiftLeft', 'ShiftRight'), attack: has('Space', 'KeyJ', 'mouse0'),
        special: has('KeyQ', 'mouse2'), ultimatePressed: ultimate, interactPressed: interact, escapeClicks: clicks,
      });
    } catch { /* Uma nova tentativa envia o estado atual. */ }
    finally {
      inputPending = false;
      if (inputAgain) {
        inputAgain = false;
        sendInput();
      }
    }
  }

  function init() {
    const dialog = document.getElementById('coopDialog');
    const form = document.getElementById('coopJoin');
    const create = document.getElementById('coopCreate');
    document.getElementById('coopMessage').textContent = 'Jogue a campanha ou enfrente um chefe em dupla.';
    const select = document.getElementById('coopHero');
    const codeInput = document.getElementById('coopCode');
    for (const cls of K8.CharacterRegistry.getAllClasses()) {
      const hero = cls.characters[0];
      select.add(new Option(hero.name + ' · ' + cls.name, hero.id));
    }
    document.getElementById('btnCoop').onclick = () => {
      dialog.showModal();
      if (location.protocol === 'file:') drawStatus('Abra o Jogão pelo servidor cooperativo para criar ou entrar em uma sala.');
    };
    document.getElementById('coopClose').onclick = () => dialog.close();
    document.getElementById('coopCopyInvite').onclick = async () => {
      const link = document.getElementById('coopInviteLink');
      try {
        if (!navigator.clipboard?.writeText) throw Error();
        await navigator.clipboard.writeText(link.value);
        document.getElementById('coopMessage').textContent = 'Convite copiado.';
      } catch {
        link.focus();
        link.select();
        const copied = document.execCommand('copy');
        document.getElementById('coopMessage').textContent = copied ? 'Convite copiado.' : 'Copie o link selecionado com Ctrl+C.';
      }
    };
    document.getElementById('coopLeave').onclick = () => {
      request('leave').catch(() => {});
      leave();
      dialog.close();
    };
    create.onclick = async () => {
      if (room || location.protocol === 'file:') return;
      create.disabled = true;
      try { connect(await request('create'), 'host'); }
      catch (error) { drawStatus(error.message); }
      finally { create.disabled = false; }
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (room || location.protocol === 'file:') return;
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const code = codeInput.value.trim().toUpperCase();
        connect(await request('join', { hero: select.value }, { code }), 'guest');
        dialog.close();
      } catch (error) { drawStatus(error.message); }
      finally { button.disabled = false; }
    };
    window.addEventListener('keydown', (event) => {
      if (room?.role !== 'guest' || dialog.open || !controls.has(event.code)) return;
      event.preventDefault();
      buttons.add(event.code);
      if (playing && !event.repeat) {
        if (event.code === 'KeyR') ultimatePressed = true;
        if (['KeyE', 'KeyS', 'ArrowDown'].includes(event.code)) interactPressed = true;
      }
      if (!event.repeat) sendInput();
    });
    window.addEventListener('keyup', (event) => {
      if (buttons.delete(event.code)) sendInput();
    });
    document.getElementById('gameCanvas').addEventListener('mousedown', (event) => {
      if (room?.role === 'guest') {
        buttons.add('mouse' + event.button);
        if (event.button === 0) escapeClicks = Math.min(12, escapeClicks + 1);
        sendInput();
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (buttons.delete('mouse' + event.button)) sendInput();
    });
    window.addEventListener('blur', () => { buttons.clear(); ultimatePressed = false; interactPressed = false; escapeClicks = 0; sendInput(); });
    setInterval(sendInput, 100);
    const inviteCode = new URLSearchParams(location.search).get('sala');
    if (inviteCode && /^[a-f0-9]{6}$/i.test(inviteCode)) {
      codeInput.value = inviteCode.toUpperCase();
      dialog.showModal();
    }
  }

  function publish(game, ui, now) {
    if (room?.role !== 'host' || !guestConnected || !playing || framePending || now - lastFrame < 66) return;
    lastFrame = now;
    framePending = true;
    const connection = room;
    if (!broadcast) {
      broadcast = document.createElement('canvas');
      Object.assign(broadcast, size);
    }
    const ctx = broadcast.getContext('2d');
    ctx.drawImage(game, 0, 0, size.width, size.height);
    ctx.drawImage(ui, 0, 0, size.width, size.height);
    broadcast.toBlob(async (image) => {
      try { if (image && room === connection) await request('frame', image, connection); }
      catch { /* O próximo quadro substitui este. */ }
      finally { framePending = false; }
    }, 'image/jpeg', 0.63);
  }

  return {
    init, publish,
    isGuest: () => room?.role === 'guest',
    isHost: () => room?.role === 'host',
    getGuestHero: () => guestConnected ? guestHero : null,
    showStatus: drawStatus,
    readInput() {
      if (!guestConnected || performance.now() - lastInputAt > 450) guestInput = {};
      const input = { ...guestInput };
      guestInput.ultimatePressed = false;
      guestInput.interactPressed = false;
      guestInput.escapeClicks = 0;
      return input;
    },
    stage(active) {
      if (room?.role !== 'host' || playing === active) return;
      playing = active;
      guestInput = {};
      request('stage', { active }).catch(() => {});
    },
    renderGuest(ctx, ui) {
      ui.clearRect(0, 0, ui.canvas.width, ui.canvas.height);
      ctx.fillStyle = '#171c24';
      ctx.fillRect(0, 0, size.width, size.height);
      if (frameReady && displayFrame) ctx.drawImage(displayFrame, 0, 0, size.width, size.height);
      else K8.UI.Theme.text(ui, 'Aguardando o anfitrião iniciar a partida…', ui.canvas.width / 2,
        ui.canvas.height / 2, 22, '#f4e3bf', 'center', '800');
    },
  };
})();
