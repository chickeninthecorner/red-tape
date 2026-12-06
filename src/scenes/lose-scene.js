import * as GameObjects from '../game-objects/index.js';
import { SCENE_KEYS } from '../common/scene-keys.js';
import { ASSET_KEYS } from '../common/assets.js';

export class LoseScene extends Phaser.Scene {
	score;
	corrects;
	wrongs;
	objects;

	constructor() {
		super({
			key: SCENE_KEYS.LOSE_SCENE,
		});
	}

	init({ score = 0, corrects = 0, wrongs = 0 }) {
		this.score = score;
		this.corrects = corrects;
		this.wrongs = wrongs;

		this.objects = [];
	}

	/**
	 * @public
	 * Tied to the Phaser Scene lifecycle. Will run one time after the PRELOAD
	 * logic is finished. Runs each time the Phaser Scene restarts.
	 * @returns {void}
	 */
	create() {
		this.add.image(this.scale.width / 2, this.scale.height / 4, ASSET_KEYS.EMPTY_BACKGROUND).setScale(2);

		const line1TextObject = this.add.text(
			this.scale.width / 2,
			32,
			"--------------------",
			{
				fontFamily: "Tengoku",
				fontSize: 60, color: "#4F6D7A",
				align: "center",
			},
		).setOrigin(0.5, 0);

		const youLostTextObject = this.add.text(
			this.scale.width / 2,
			line1TextObject.y + line1TextObject.displayHeight + 8,
			"GAME OVER",
			{
				fontFamily: "Tengoku",
				fontSize: 120, color: "#17183B",
				align: "center",
			},
		).setOrigin(0.5, 0);

		const line2TextObject = this.add.text(
			this.scale.width / 2,
			youLostTextObject.y + youLostTextObject.displayHeight + 8,
			"--------------------",
			{
				fontFamily: "Tengoku",
				fontSize: 60, color: "#4F6D7A",
			},
		).setOrigin(0.5, 0);

		const statsTextObject = this.add.rexBBCodeText(
			this.scale.width / 2,
			line2TextObject.y + line2TextObject.displayHeight + 16,
			`Your score is [color=#c3b51d]${this.score} points[/color]`
			+ `\nYou correctly rejected/accepted [color=green]${this.corrects} times[/color]`
			+ `\nYou incorrectly rejected/accepted [color=red]${this.wrongs} times[/color]`,
			{
				fontFamily: "Tengoku",
				fontSize: 24, color: "#0E0F23",
			},
		).setOrigin(0.5, 0);

		const restartButton = new GameObjects.GenericButton(
			this,
			this.scale.width / 2,
			statsTextObject.y + statsTextObject.displayHeight + 64,
			"Restart",
			this.prepareRestart
		);
		restartButton.y += restartButton.spriteObject.displayHeight / 2; // container has not setOrigin method
		this.add.existing(restartButton);
		this.objects.push(restartButton);

		const flash = new GameObjects.Flash(this, this.scale.width, this.scale.height / 2, "lose").setDepth(3).setScale(2);
		this.add.existing(flash);
		this.objects.push(flash);

		this.cameras.main.shake(500, 0.01)
	}

	update() {
		this.objects.forEach(object => object.update());
	}

	async prepareRestart() {
		this.loadingFrameObject = new GameObjects.LoadingFrame(this, this.scale.width / 2, this.scale.height / 2, "in").setDepth(99);
		this.add.existing(this.loadingFrameObject);
		this.objects.push(this.loadingFrameObject);

		await this.loadingFrameObject.finished;
		this.scene.start(SCENE_KEYS.MAIN_SCENE);
	}
}
