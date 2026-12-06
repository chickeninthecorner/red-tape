import { ASSET_KEYS } from '../common/assets.js';


export class MiniRestartButton extends Phaser.GameObjects.Container {
	progress = 0.0;
	pressed = false;
	frozen = false;

	constructor(scene, x, y, fn) {
		super(scene, x, y);
		this.scene = scene;
		this.fn = fn

		this.backgroundSpriteObject = scene.add.image(0, 0, ASSET_KEYS.RESTART_MINI_BUTTON_BACKGROUND).setOrigin(0, 0).setInteractive();
		this.backgroundSpriteObject.on('pointerdown', () => this.pressed = true);
		this.backgroundSpriteObject.on('pointerup', () => this.pressed = false);

		this.fillSpriteObject = scene.add.image(0, 0, ASSET_KEYS.RESTART_MINI_BUTTON).setOrigin(0, 0);

		this.add([this.backgroundSpriteObject, this.fillSpriteObject]);
	}

	update() {
		if (this.pressed) {
			const increase = 0.15 / Math.pow(1 + this.progress, 4)
			this.progress = Math.min(this.progress + increase, 1.0);
			if (this.progress == 1.0) {
				this.frozen = true;
				this.pressed = false;
				this.disableInteractive();
				this.fn.call(this.scene);
			}
		}
		else if (!this.frozen) {
			this.progress = Math.max(0.0, this.progress - 0.01);
		}
		this.fillSpriteObject.setCrop(0, 0, 0.1 + 56 * this.progress * 0.85, 56);
	}
}