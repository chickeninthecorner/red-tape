import { ASSET_KEYS } from '../common/assets.js';


export class Flash extends Phaser.GameObjects.Container {
	DURATION = 1 * 1000;

	constructor(scene, x, y, type) {
		super(scene, x, y);
		this.scene = scene;

		let frame;
		let text;
		switch (type) {
			case "wrong":
				frame = "wrong";
				text = "INCORRECT";
				break;
			case "newRule":
				frame = "newRule";
				text = "NEW RULE";
				break;
			case "modifiedRules":
				frame = "newRule";
				text = "MODIFIED\nRULES";
				break;
			case "lose":
				frame = "wrong";
				text = "";
				break;
		}

		this.spriteObject = scene.add.image(0, 0, ASSET_KEYS.FLASHES, frame).setScale(2).setOrigin(0.75, 0.5).setInteractive(); // block accept/reject inputs

		this.textObject = scene.add.text(
			0,
			0,
			text,
			{
				fontFamily: "Tengoku",
				fontSize: 96,
				color: "#FFFFFF",
			}
		).setOrigin(0.5);

		this.add([this.spriteObject, this.textObject]);

		this.timer = this.scene.time.addEvent({
			delay: this.DURATION,
			callback: this.onTimerComplete,
			callbackScope: this
		});
	}

	update(time, delta) {
		this.alpha = this.timer.getRemaining() / this.DURATION;
	}

	onTimerComplete() {
		const index = this.scene.objects.indexOf(this);
		this.scene.objects.splice(index, 1);
		this.destroy();
	}
}