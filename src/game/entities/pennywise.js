(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

function clampPennywiseToWorld(x, world) {
  const arena = world?.bossArena;
  if (arena?.id === 'balloon_forest') {
    return Math.max(arena.minX, Math.min(arena.maxX, x));
  }
  return Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, x));
}

K8.PennywiseBoss = function (x) {
  this.isPennywise = true;
  this.name = 'PENNYWISE';
  this.subtitle = 'A Coisa • Terror de Derry';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = -1;
  this.maxHp = 3500;
  this.hp = 3500;
  this.speed = 60;
  this.skillIdx = 0;
  this.enraged = false;
  this.comboSkill = null;
  this.comboRemaining = 0;
  this.actionCd = 1.2;
  this.action = null; // 'grab' | 'balloon' | 'deadlights' | 'dash' | 'bite'
  this.actionTimer = 0;
  this.grabState = 'none'; // 'none' | 'extend' | 'pulling'
  this.grabTimer = 0;
  this.armReach = 0;
  this.biteAnimTimer = 0;
  this.biteAnimDuration = 1.6;
  this.pendingBiteVoice = false;
  this.devourTimer = 0;
  this.giantTimer = 0;
  this.giantScale = 1;
  this.stepSoundCd = 0;
  this.leapTimer = 0;
  this.leapVy = 0;
  this.leapVx = 0;
  this.marioTriggered = false;
  this.companions = [];
  this.targetVictim = null;
  this.speechWait = false;
  this.speechTimeout = 0;
  this.pendingFirstChase = false;
  this.hitFlash = 0;
  this.hitCool = 0;
  this.frozenTimer = 0;
  this.walking = false;
};

K8.PennywiseBoss.prototype.speakAndWait = function (voiceName, fallbackSec) {
  this.speechWait = true;
  this.speechTimeout = fallbackSec || 5.0;
  if (K8.Dialogues && K8.Dialogues.playPennywiseVoice) {
    K8.Dialogues.playPennywiseVoice(voiceName, () => {
      this.speechWait = false;
      this.speechTimeout = 0;
    });
  } else {
    this.speechWait = false;
    this.speechTimeout = 0;
  }
};

K8.PennywiseBoss.prototype.startGiantChase = function (world, withVoice = true) {
  this.giantTimer = 3.8;
  this.giantScale = 1.65;
  this.stepSoundCd = 0;
  K8.Audio.play('pennywiseRoar');
  K8.Audio?.playPennywiseChase?.(
    () => {
      this.giantTimer = 0;
      this.giantScale = 1;
      this.actionCd = this.enraged ? 0.45 : 1.1;
    },
    (dur) => {
      if (this.giantTimer > 0) this.giantTimer = dur;
    }
  );
  world.shake = 0.45;
  if (withVoice) world.addText(this.x, this.y - 54, 'EU VOU TE COMER!', '#ef4444');
};

K8.PennywiseBoss.prototype.beginTankPhase = function () {};

K8.PennywiseBoss.prototype.takeDamage = function (amount, world) {
  if (this.hp <= 0 || this.devourTimer > 0) return false;
  this.hp -= amount;
  if (this.hp > 0 && this.hp <= this.maxHp * 0.5 && !this.marioTriggered) {
    this.marioTriggered = true;
    this.grabState = 'none';
    this.giantTimer = 0;
    this.giantScale = 1;
    K8.Audio?.stopPennywiseChase?.();
    K8.Audio.play('hammer');
    K8.Audio.play('pennywiseRoar');
    K8.Dialogues?.playPennywiseVoice?.('mario');
    if (world) {
      world.shake = 0.9;
      world.spawnParticles(this.x, this.y - 6, '#ef4444', 28, 130);
      world.addText(this.x, this.y - 48, 'HORA DO PESADELO!', '#ef4444');
    }
    K8.Game?.startPennywiseDream?.();
  }
  return true;
};

K8.PennywiseBoss.prototype.startDevour = function (player, world) {
  if (this.devourTimer > 0) return;
  this.devourTimer = 2.3;
  this.grabState = 'none';
  player.grabbedByBoss = false;
  player.eaten = true;
  this.x = player.x + (player.x >= this.x ? -18 : 18);
  this.dir = player.x >= this.x ? 1 : -1;
  K8.Audio.play('pennywiseScream');
  K8.Audio.play('pennywiseBite');
  K8.Audio.play('pennywiseLaugh');
  K8.Dialogues?.playPennywiseVoice?.('devour');
  world.shake = 0.8;
  world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
  world.addText(this.x, this.y - 46, 'VOCÊ VAI FLUTUAR!', '#ef4444');
};

K8.PennywiseBoss.prototype.update = function (dt, world, player) {
  const mainPlayer = player;
  const livingTargets = [player, ...(this.companions || [])]
    .filter((member) => member && member.hp > 0 && !member.eaten);
  const lockedTarget = this.targetVictim && livingTargets.includes(this.targetVictim) &&
    (this.grabState !== 'none' || this.biteAnimTimer > 0 || this.giantTimer > 0 || this.leapTimer > 0 || this.actionTimer > 0);
  player = lockedTarget ? this.targetVictim :
    (livingTargets.sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0] || player);
  if (this.devourTimer > 0) {
    this.devourTimer = Math.max(0, this.devourTimer - dt);
    this.walking = false;
    this.vx = 0;
    return;
  }
  if (this.biteAnimTimer > 0) {
    this.biteAnimTimer = Math.max(0, this.biteAnimTimer - dt);
    this.walking = false;
    player.trappedInMouth = true;
    player.x = this.x + this.dir * 12;
    player.y = this.y - 6;
    if (this.biteAnimTimer === 0) {
      player.trappedInMouth = false;
      player.y = K8.CONFIG.GROUND_Y;
      if (this.pendingBiteVoice) {
        this.pendingBiteVoice = false;
        this.speakAndWait('bite', 4.8);
      }
      this.targetVictim = null;
    }
    return;
  }
  if (this.actionCd > 0) this.actionCd -= dt;
  if (this.hitFlash > 0) this.hitFlash -= dt;
  if (this.hitCool > 0) this.hitCool = Math.max(0, this.hitCool - dt);
  if (this.frozenTimer > 0) this.frozenTimer -= dt;

  this.x += this.vx * dt;
  this.vx *= Math.pow(0.06, dt);

  const dx = player.x - this.x;
  const dist = Math.abs(dx);
  const slow = this.frozenTimer > 0 ? 0.45 : 1;

  // Fica parado falando apenas quando esta em speechWait (spawn ou pos-mordida)
  if (this.speechWait) {
    this.walking = false;
    this.vx = 0;
    this.dir = dx >= 0 ? 1 : -1;
    this.speechTimeout -= dt;
    if (this.speechTimeout <= 0 || !K8.Dialogues?.isCommanderSpeaking?.()) {
      this.speechWait = false;
      this.speechTimeout = 0;
      if (this.pendingFirstChase) {
        this.pendingFirstChase = false;
        this.startGiantChase(world);
      }
    }
    return;
  }

  if (this.pendingFirstChase) {
    this.pendingFirstChase = false;
    this.startGiantChase(world);
    return;
  }

  // Poder: Pular na direcao da pessoa e segurar ao cair!
  if (this.leapTimer > 0) {
    this.walking = false;
    this.leapTimer = Math.max(0, this.leapTimer - dt);
    this.x += this.leapVx * dt;
    this.x = clampPennywiseToWorld(this.x, world);
    this.leapVy += 720 * dt;
    this.y = Math.min(K8.CONFIG.GROUND_Y, this.y + this.leapVy * dt);
    if (this.y >= K8.CONFIG.GROUND_Y || this.leapTimer === 0) {
      this.y = K8.CONFIG.GROUND_Y;
      this.leapTimer = 0;
      this.leapVy = 0;
      world.shake = 0.45;
      world.spawnParticles(this.x, this.y - 4, '#ef4444', 14, 90);
      if (Math.abs(player.x - this.x) < 46 && player.hp > 0 && !player.grabbedByBoss) {
        this.targetVictim = player;
        this.grabState = 'pulling';
        this.grabTimer = 3.2;
        this.armReach = Math.abs(player.x - this.x);
        player.grabbedByBoss = true;
        player.grabEscapeClicks = 0;
        player.grabEscapeNeeded = 8;
        K8.Audio.play('pennywiseScream');
        K8.Audio.play('pennywiseGrab');
        world.addText(player.x, player.y - 34, 'CLIQUE ESQUERDO PARA SOLTAR!', '#ef4444');
      } else {
        this.actionCd = 1.1;
      }
    }
    return;
  }
  this.y = K8.CONFIG.GROUND_Y;

  // Poder: Crescer gigante e correr muito rapido atras do jogador fazendo barulho!
  if (this.giantTimer > 0) {
    this.giantTimer = Math.max(0, this.giantTimer - dt);
    this.giantScale = 1.65;
    this.dir = dx >= 0 ? 1 : -1;
    this.walking = true;
    const chaseSpd = this.enraged ? 230 : 195;
    this.x += this.dir * chaseSpd * slow * dt;
    this.x = clampPennywiseToWorld(this.x, world);
    this.stepSoundCd -= dt;
    if (this.stepSoundCd <= 0) {
      this.stepSoundCd = 0.28;
      K8.Audio.play('pennywiseStep');
      world.shake = Math.max(world.shake || 0, 0.16);
      world.spawnParticles(this.x, this.y - 2, '#7f1d1d', 3, 45);
    }
    if (dist < 28 && player.hp > 0) {
      this.targetVictim = player;
      this.giantTimer = 0;
      this.giantScale = 1;
      K8.Audio?.stopPennywiseChase?.();
      this.biteAnimDuration = 1.6;
      this.biteAnimTimer = 1.6;
      this.pendingBiteVoice = true;
      this.actionCd = 1.8;
      const dmg = 30;
      player.biteCount = (player.biteCount || 0) + 1;
      player.hp = player.biteCount >= 2 ? 0 : Math.max(0, player.hp - dmg);
      if (player.hp <= 0 && player !== mainPlayer) player.defeatAt = 0;
      player.invuln = 1.0;
      player.mounted = false;
      player.halved = true;
      player.trappedInMouth = true;
      K8.Audio?.playPennywiseBite?.(
        (dur) => {
          this.biteAnimDuration = dur;
          if (this.biteAnimTimer > 0) this.biteAnimTimer = dur;
        },
        () => {
          this.biteAnimTimer = 0;
          player.trappedInMouth = false;
          player.y = K8.CONFIG.GROUND_Y;
          if (this.pendingBiteVoice) {
            this.pendingBiteVoice = false;
            this.speakAndWait('bite', 4.8);
          }
        }
      );
      world.shake = 0.75;
      world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
      world.addText(player.x, player.y - 34, '-' + dmg + ' METADE DEVORADA!', '#ef4444');
    } else if (this.giantTimer === 0) {
      this.giantScale = 1;
      this.actionCd = 1.4;
    }
    return;
  }
  this.giantScale = 1;

  // Mecanica de puxar com o braco enorme e arrastar o jogador
  if (this.grabState === 'extend') {
    this.walking = false;
    this.armReach += 420 * dt;
    if (this.armReach >= Math.min(230, dist + 10)) {
      if (dist <= 230 && player.hp > 0) {
        this.targetVictim = player;
        this.grabState = 'pulling';
        this.grabTimer = 3.4;
        player.grabbedByBoss = true;
        player.grabEscapeClicks = 0;
        player.grabEscapeNeeded = 8;
        K8.Audio.play('pennywiseGrab');
        world.addText(player.x, player.y - 34, 'CLIQUE ESQUERDO PARA SOLTAR!', '#ef4444');
      } else {
        this.grabState = 'none';
        this.armReach = 0;
        this.actionCd = 1.1;
      }
    }
    return;
  }

  if (this.grabState === 'pulling') {
    this.walking = false;
    this.dir = dx >= 0 ? 1 : -1;
    this.grabTimer -= dt;

    // Jogador conseguiu se soltar clicando com o botao esquerdo!
    if (player.grabEscapeClicks >= player.grabEscapeNeeded) {
      player.grabbedByBoss = false;
      this.grabState = 'none';
      this.armReach = 0;
      this.actionCd = 1.4;
      this.vx = -this.dir * 80;
      world.addText(player.x, player.y - 30, 'SOLTOU!', '#4ade80');
      K8.Audio.play('slash');
      return;
    }

    // Arrasta o jogador na direcao do Pennywise
    const pullDir = this.x >= player.x ? 1 : -1;
    player.x += pullDir * 72 * dt;
    this.armReach = Math.abs(player.x - this.x);
    if (Math.random() < dt * 10) {
      world.spawnParticles(player.x, player.y - 2, '#94a3b8', 1, 20);
    }

    // Se acabou o tempo ou chegou na boca do Pennywise -> MORDE E ARRANCA METADE DO CORPO, DEPOIS FALA!
    if (this.grabTimer <= 0 || Math.abs(player.x - this.x) < 26) {
      player.grabbedByBoss = false;
      this.grabState = 'none';
      this.armReach = 0;
      this.biteAnimDuration = 1.6;
      this.biteAnimTimer = 1.6;
      this.pendingBiteVoice = true;
      this.actionCd = 1.7;
      const biteDmg = 34;
      player.biteCount = (player.biteCount || 0) + 1;
      player.hp = player.biteCount >= 2 ? 0 : Math.max(0, player.hp - biteDmg);
      if (player.hp <= 0 && player !== mainPlayer) player.defeatAt = 0;
      player.invuln = 1.0;
      player.mounted = false;
      player.halved = true;
      player.trappedInMouth = true;
      K8.Audio?.playPennywiseBite?.(
        (dur) => {
          this.biteAnimDuration = dur;
          if (this.biteAnimTimer > 0) this.biteAnimTimer = dur;
        },
        () => {
          this.biteAnimTimer = 0;
          player.trappedInMouth = false;
          player.y = K8.CONFIG.GROUND_Y;
          if (this.pendingBiteVoice) {
            this.pendingBiteVoice = false;
            this.speakAndWait('bite', 4.8);
          }
        }
      );
      world.shake = 0.7;
      world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
      world.addText(player.x, player.y - 34, '-' + biteDmg + ' MORDIDA BRUTAL!', '#ef4444');
    }
    return;
  }

  this.dir = dx >= 0 ? 1 : -1;

  if (this.actionTimer > 0) {
    this.walking = false;
    this.actionTimer = Math.max(0, this.actionTimer - dt * slow);
    if (this.action === 'dash' && dist < 30 && player.invuln <= 0) {
      player.hp = Math.max(0, player.hp - 18);
      if (player.hp <= 0 && player !== mainPlayer) player.defeatAt = 0;
      player.invuln = 0.65;
      if (player !== mainPlayer) player.partyHitCooldown = 0.65;
      K8.Audio.play('pennywiseBite');
      world.spawnParticles(player.x, player.y - 12, '#ef4444', 12, 80);
      world.addText(player.x, player.y - 26, '-18', '#ef4444');
    } else if (this.action === 'deadlights' && dist < 105 && Math.random() < dt * 2.2 && player.invuln <= 0) {
      player.hp = Math.max(0, player.hp - 10);
      if (player.hp <= 0 && player !== mainPlayer) player.defeatAt = 0;
      player.invuln = 0.5;
      if (player !== mainPlayer) player.partyHitCooldown = 0.5;
      world.addText(player.x, player.y - 26, '-10 LUZES DA MORTE', '#f87171');
    }
    if (this.actionTimer === 0) this.action = null;
    return;
  }

  // Movimento perseguindo o jogador (muito mais rapido apos sair da ilusao)
  const prevX = this.x;
  const moveSpd = this.enraged ? 86 : this.speed;
  if (dist > 62) {
    this.x += this.dir * moveSpd * slow * dt;
  }
  this.x = clampPennywiseToWorld(this.x, world);
  this.walking = this.x !== prevX;

  // Faz o proximo golpe e fala ao mesmo tempo (apos a ilusao: combos duplos falando so uma vez!)
  const canRepeatCombo = this.comboRemaining > 0 && this.actionCd <= 0;
  if ((canRepeatCombo || (this.actionCd <= 0 && !K8.Dialogues?.isCommanderSpeaking?.())) && dist < 265) {
    let skill;
    let speakNow = true;
    if (canRepeatCombo) {
      skill = this.comboSkill;
      this.comboRemaining--;
      speakNow = false; // Na duplicidade fala apenas uma vez
    } else {
      const skills = ['leapGrab', 'grab', 'balloon', 'giantChase', 'dash', 'deadlights'];
      skill = skills[this.skillIdx % skills.length];
      this.skillIdx++;
      if (this.enraged && skill !== 'grab' && skill !== 'deadlights') {
        this.comboSkill = skill;
        this.comboRemaining = 1;
      } else {
        this.comboSkill = null;
        this.comboRemaining = 0;
      }
    }

    if (skill === 'leapGrab' && !player.grabbedByBoss) {
      this.targetVictim = player;
      this.dir = dx >= 0 ? 1 : -1;
      const flight = this.enraged ? 0.52 : 0.65;
      this.leapTimer = flight;
      this.leapVx = Math.max(-340, Math.min(340, dx / flight));
      this.leapVy = -0.5 * 720 * flight;
      this.actionCd = this.comboRemaining > 0 ? 0.28 : (this.enraged ? 0.85 : 1.2);
      K8.Audio.play('pennywiseLeap');
      K8.Audio.play('pennywiseScream');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('leap_grab');
        world.addText(this.x, this.y - 46, 'TE PEGUEI!', '#ef4444');
      }
    } else if (skill === 'giantChase' && !player.grabbedByBoss) {
      this.targetVictim = player;
      this.startGiantChase(world, speakNow);
    } else if (skill === 'grab' && !player.grabbedByBoss && dist > 35 && dist < 225) {
      this.targetVictim = player;
      this.grabState = 'extend';
      this.armReach = 12;
      this.action = 'grab';
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('grab');
        world.addText(this.x, this.y - 44, 'EU VOU TE PEGAR!', '#ef4444');
      }
    } else if (skill === 'balloon') {
      this.action = 'balloon';
      this.actionTimer = 0.5;
      this.actionCd = this.comboRemaining > 0 ? 0.35 : (this.enraged ? 0.95 : 1.6);
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('balloon');
        world.addText(this.x, this.y - 44, 'FLUTUE COM OS BALÕES!', '#ef4444');
      }
      for (let b = 0; b < 30; b++) {
        const bx = this.x + (Math.random() - 0.5) * 20;
        const by = this.y - 18 - (b % 4) * 5;
        let vx, vy;
        if (b < 14) {
          const tdx = player.x - bx;
          const tdy = (player.y - 12) - by;
          const len = Math.max(1, Math.hypot(tdx, tdy));
          const spd = 135 + Math.random() * 65;
          vx = (tdx / len) * spd + (Math.random() - 0.5) * 24;
          vy = (tdy / len) * spd + (Math.random() - 0.5) * 18;
        } else {
          const dirSign = b % 2 === 0 ? this.dir : -this.dir;
          vx = dirSign * (115 + Math.random() * 95);
          vy = 0;
        }
        world.projectiles.push({
          fromPlayer: false,
          kind: 'balloon',
          x: bx,
          y: by,
          vx,
          vy,
          gravity: 0,
          damage: 28,
          life: 4.5 + Math.random() * 0.7,
        });
      }
    } else if (skill === 'dash') {
      this.action = 'dash';
      this.actionTimer = 0.45;
      this.actionCd = this.comboRemaining > 0 ? 0.25 : (this.enraged ? 0.75 : 1.25);
      this.vx = this.dir * (this.enraged ? 380 : 330);
      K8.Audio.play('pennywiseGrab');
    } else {
      this.action = 'deadlights';
      this.actionTimer = 1.15;
      this.actionCd = this.enraged ? 0.95 : 1.5;
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('deadlights');
        world.addText(this.x, this.y - 46, 'LUZES DA MORTE!', '#f87171');
      }
      world.spawnParticles(this.x, this.y - 20, '#ef4444', 18, 95);
    }
  }
};

K8.PennywiseBoss.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);
  if (sx < -80 || sx > K8.CONFIG.WIDTH + 80) return;

  // Braco enorme estendido puxando o jogador!
  if (this.grabState === 'extend' || this.grabState === 'pulling') {
    const handX = sx + this.dir * Math.round(this.armReach);
    const armY = sy - 16;
    const minX = Math.min(sx, handX);
    const len = Math.abs(handX - sx);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(minX, armY - 4, len, 8);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(minX, armY - 2, len, 4);
    ctx.fillStyle = '#dc2626';
    for (let rx = minX + 6; rx < minX + len - 6; rx += 12) {
      ctx.fillRect(rx, armY - 1, 4, 2);
    }
    // Garra gigante segurando o jogador
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(handX - 5, armY - 6, 10, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(handX + this.dir * 4, armY - 5, 3, 3);
    ctx.fillRect(handX + this.dir * 4, armY + 2, 3, 3);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(sx - 13, sy - 1, 26, 3);

  let frame = this.walking ? 'stalk' : 'idle';
  if (this.devourTimer > 0) {
    frame = this.devourTimer > 1.5 ? 'bite_wide' : (this.devourTimer > 0.7 ? 'bite_chomp' : 'bite_grin');
  } else if (this.speechWait) {
    frame = 'idle';
  } else if (this.biteAnimTimer > 0) {
    const dur = this.biteAnimDuration || 1.6;
    frame = this.biteAnimTimer > dur * 0.28 ? 'bite_wide' : 'bite_chomp';
  } else if (this.leapTimer > 0) {
    frame = 'bite_lunge';
  } else if (this.giantTimer > 0) {
    frame = Math.floor(tick * 8) % 2 === 0 ? 'bite_lunge' : 'bite_open';
  } else if (this.grabState !== 'none') {
    frame = 'cast';
  } else if (this.action === 'dash') {
    frame = 'dash';
  } else if (this.action === 'deadlights') {
    frame = 'deadlights';
  } else if (this.action === 'balloon') {
    frame = 'laugh';
  }

  ctx.save();
  if (this.hitFlash > 0) ctx.globalAlpha = 0.65;
  K8.Sprites.draw(ctx, 'pennywise_' + frame, sx, sy, this.dir, this.giantScale || 1, 0);
  ctx.restore();
};

})();
