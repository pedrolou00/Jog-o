(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

K8.Animal = function (kind, x) {
  this.kind = kind || 'rabbit';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.dir = Math.random() < 0.5 ? -1 : 1;
  this.vx = 0;
  this.hp = kind === 'deer' ? 24 : 8;
  this.moveTimer = 1 + Math.random() * 2;
};

K8.Animal.prototype.update = function (dt) {
  this.moveTimer -= dt;
  if (this.moveTimer <= 0) {
    this.moveTimer = 1.2 + Math.random() * 2.2;
    if (Math.random() < 0.45) {
      this.vx = 0;
    } else {
      this.dir = Math.random() < 0.5 ? -1 : 1;
      this.vx = this.dir * (this.kind === 'deer' ? 42 : 28);
    }
  }
  this.x += this.vx * dt;
  this.x = Math.max(320, Math.min(K8.CONFIG.WORLD_WIDTH - 320, this.x));
};

// ============================================================
// BOSS TESTE: COMANDANTE CARECA (3 FASES: COMBATE -> BONECAS -> TANQUE)
// ============================================================

})();
