import { ASSET_KEYS } from '../common/assets.js';



function easeInCubic(x) {
	return x * x * x;
}


export class LoadingFrame extends Phaser.GameObjects.Sprite {
	DURATION = 0.25 * 1000;
	MAX_DISPLACEMENT = 720;

	constructor(scene, x, y, loadType, nextScene) {
		super(scene, x, y, ASSET_KEYS.LOADING_FRAME);
		this.scene = scene
		this.initialY = y;
		this.loadType = loadType;
		this.nextScene = nextScene;

		this.setInteractive(); // block accept/reject inputs

		this.timer = this.scene.time.addEvent({
			delay: this.DURATION,
			callback: this.onTimerComplete,
			callbackScope: this
		});

		this.update();
	}

	update() {
		const progress = 1 - this.timer.getRemaining() / this.DURATION
		if (this.loadType == "in") {
			this.y = this.initialY - this.MAX_DISPLACEMENT * easeInCubic(1 - progress);
		}
		else if (this.loadType == "out") {
			this.y = this.initialY - this.MAX_DISPLACEMENT * easeInCubic(progress);
		}
	}

	onTimerComplete() {
		const index = this.scene.objects.indexOf(this);
		this.scene.objects.splice(index, 1);

		if (this.loadType == "in") {
			this.scene.scene.start(this.nextScene);
		}
		else {
			this.destroy();
		}
	}
}