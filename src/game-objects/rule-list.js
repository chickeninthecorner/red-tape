import { ASSET_KEYS } from '../common/assets.js';


function weightedRandom(items, weightsInput) {
	var i;
	let weights = [...weightsInput];

	for (i = 1; i < weights.length; i++)
		weights[i] += weights[i - 1];

	var random = Math.random() * weights[weights.length - 1];

	for (i = 0; i < weights.length; i++)
		if (weights[i] > random)
			break;

	return items[i];
}


import { Default, Is, IsAndIs, IsAndNot, IsNorIs, IsXorIs, AtLeastTwo, Consecutive, NoConsecutive, ExclusivePair, ContiguousBlocks } from '../classes/rule.js';


export class RuleList extends Phaser.GameObjects.Container {
	RULE_TYPES = [Is, IsAndIs, IsAndNot, IsNorIs, IsXorIs, AtLeastTwo, Consecutive, NoConsecutive, ExclusivePair, ContiguousBlocks];
	RULE_TYPES_DIFFICULTY_RANGES = [1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 100] // difficulty < 1 means lowest scaling
	RULE_TYPES_WEIGHTS = [
		[1],
		[1, 1],
		[1, 1, 2],
		[1, 3, 3, 2],
		[1, 2, 3, 3, 2],
		[1, 1, 3, 3, 3, 2],
		[1, 1, 3, 3, 3, 3, 2],
		[1, 1, 2, 2, 4, 4, 3, 2],
		[1, 1, 2, 2, 4, 4, 3, 3, 2],
		[1, 1, 2, 2, 4, 4, 3, 3, 3, 2],
		[1, 1, 2, 2, 4, 4, 4, 4, 4, 4],
	]
	RULE_TYPES_DIFFICULTY_RANGES_TUTORIAL = [1, 2, 3, 5]
	RULE_TYPES_WEIGHTS_TUTORIAL = [
		[1],
		[0, 1],
		[0, 0, 1],
		[0, 0, 0, 1],
	]
	PROPERTIES_BATCH_SIZE = 5;
	MAX_REGENERATE_ATTEMPTS = 10;
	TARGET_ACCEPT_COUNT = 2;
	TARGET_REJECT_COUNT = 2;
	LERP = 0.4;
	WORD_WRAP_WIDTH = 544;
	MAX_TEXT_HEIGHT_BEFORE_SCROLLABLE = 656;
	MAX_SCROLL_BAR_LENGTH = 656;
	rules = [];
	ruleNums = [];
	propertiesList = [];
	ruleCount = 0;
	ruleIndex = 0;
	held = false;
	holdOriginY = 0;

	constructor(scene, x, y, isTutorialMode = false) {
		super(scene, x, y);
		this.scene = scene;
		this.isTutorialMode = isTutorialMode

		this.textObject = this.scene.add.rexBBCodeText(
			0,
			0,
			"",
			{
				fontFamily: "Tengoku",
				fontSize: 24, color: "#0E0F23",
				wordWrap: {
					width: this.WORD_WRAP_WIDTH,
				},
			},
		);
		this.initialY = this.textObject.y;
		this.targetPosY = this.textObject.y;

		this.ruleCount += 1;
		this.ruleIndex += 1;
		this.rules.push(new Default());
		this.ruleNums.push(this.ruleIndex);

		this.updateText();

		const scrollBarX = this.WORD_WRAP_WIDTH + 16;
		this.scrollBarBackgroundSpriteObject = this.scene.add.image(scrollBarX, 0, ASSET_KEYS.SCROLL_BAR_BACKGROUND).setScale(0.5, 1).setOrigin(0);
		this.scrollBarSpriteObject = this.scene.add.image(scrollBarX, 0, ASSET_KEYS.SCROLL_BAR).setScale(0.5, 1).setOrigin(0).setAlpha(0);

		this.add([this.textObject, this.scrollBarBackgroundSpriteObject, this.scrollBarSpriteObject]);

		this.textObject.setInteractive({ draggable: true })
		this.textObject.on("wheel", (pointer, dx, dy) => {
			this.targetPosY += Math.round(-dy * 0.5);
			this.revealScrollBar();
		});

		this.textObject.on("dragstart", (pointer, dragX, dragY) => {
			this.holdOriginY = 0;
		})
		this.textObject.on("drag", (pointer, dragX, dragY) => {
			this.targetPosY += dragY - this.holdOriginY;
			this.holdOriginY = dragY;
			this.revealScrollBar();
		})
	}

	update() {
		if (this.targetPosY < this.textMinY) {
			this.targetPosY = (this.textMinY - this.targetPosY) * this.LERP + this.targetPosY;
		}

		if (this.targetPosY > this.textMaxY) {
			this.targetPosY = (this.textMaxY - this.targetPosY) * this.LERP + this.targetPosY;
		}

		this.textObject.y = (this.targetPosY - this.textObject.y) * this.LERP + this.textObject.y;

		const visibleRatio = this.visibleHeight / this.textObject.displayHeight
		this.scrollBarSpriteObject.displayHeight = this.MAX_SCROLL_BAR_LENGTH * visibleRatio;
		const progressRatio = Math.min(Math.max((this.textObject.y - this.textMaxY) / (this.textMinY - this.textMaxY), 0), 1);
		this.scrollBarSpriteObject.y = progressRatio * (this.MAX_TEXT_HEIGHT_BEFORE_SCROLLABLE - this.scrollBarSpriteObject.displayHeight);

		this.scrollBarBackgroundSpriteObject.alpha -= 0.005;
		this.scrollBarSpriteObject.alpha -= 0.005;
	}

	revealScrollBar() {
		this.scrollBarBackgroundSpriteObject.alpha = 1;
		this.scrollBarSpriteObject.alpha = 1;
	}

	get visibleHeight() {
		return Math.min(this.MAX_TEXT_HEIGHT_BEFORE_SCROLLABLE, this.textObject.displayHeight);
	}

	get textMinY() {
		return this.initialY + this.visibleHeight - this.textObject.displayHeight;
	}

	get textMaxY() {
		return this.initialY;
	}

	getRule(difficulty = 0) {
		let weightsIndex = 0;
		const effectiveRuleTypes = [...this.RULE_TYPES];
		let effectiveWeights;
		if (!this.isTutorialMode) {
			while (difficulty >= this.RULE_TYPES_DIFFICULTY_RANGES[weightsIndex]) {
				weightsIndex += 1;
			}
			effectiveWeights = [...this.RULE_TYPES_WEIGHTS[weightsIndex]];
		}
		else {
			while (difficulty >= this.RULE_TYPES_DIFFICULTY_RANGES_TUTORIAL[weightsIndex]) {
				weightsIndex += 1;
			}
			effectiveWeights = [...this.RULE_TYPES_WEIGHTS_TUTORIAL[weightsIndex]]
		}

		// prevent same rule type from being selected consecutively
		const lastRule = this.rules[this.ruleCount - 1];
		const lastRuleName = lastRule.constructor.name;
		if (lastRuleName != "Default") {
			let lastRuleIndex = 0
			while (lastRuleName != effectiveRuleTypes[lastRuleIndex].name) {
				lastRuleIndex += 1;
			}

			if (lastRuleIndex < effectiveWeights.length) {
				effectiveRuleTypes.splice(lastRuleIndex, 1);
				effectiveWeights.splice(lastRuleIndex, 1);
			}
		}


		const ruleType = weightedRandom(effectiveRuleTypes, effectiveWeights);
		const numAccept = this.getActionCount("accept");
		const numReject = this.getActionCount("reject");
		if (numReject == 0 || numAccept > numReject + 1) {
			return new ruleType("reject");
		}
		else if (numReject > numAccept + 1) {
			return new ruleType("accept");
		}
		else {
			return new ruleType();
		}
	}

	addRule(difficulty = 0) {
		const rule = this.getRule(difficulty);

		this.rules.push(rule);
		this.ruleCount += 1;
		this.ruleIndex += 1;
		this.ruleNums.push(this.ruleIndex);

		this.updateText();

		this.scrollToBottom();
	}

	spliceRule(index) {
		this.rules.splice(index, 1);
		this.ruleNums.splice(index, 1);
		this.ruleCount -= 1;

		this.updateText();
	}

	updateText() {
		this.textObject.text = this.text;
	}

	scrollToBottom() {
		this.targetPosY = this.textMinY;
		this.revealScrollBar();
	}

	get text() {
		let result

		if (!this.isTutorialMode) {
			if (this.ruleCount < 3) {
				result = "The timer starts after you choose correctly. Get a high score!\n\n";
			}
			else {
				result = "";
			}
		}
		else {
			result = "TUTORIAL MODE"
				+ "\n------------"
				+ "\nWelcome to the tutorial!"
				+ "\n1. Follow the first rule from bottom to top that applies."
				+ "\n2. New rules will be added to the bottom of this list."
				+ "\n3. In tutorial mode, there is no timer."
				+ "\n\nHold the back button once you're ready!\n\n";
		}

		for (let i = 0; i < this.ruleCount; i++) {
			if (i > 0) {
				result += "\n\n";
			}

			result += `RULE #${this.ruleNums[i]}\n---\n${this.rules[i].text}`;
		}

		return result;
	}

	getActionCount(action) {
		let result = 0;

		this.rules.forEach(rule => {
			if (rule.action == action) {
				result += 1;
			}
		});

		return result;
	}

	getCorrectAction(color, number, letter) {
		let result = "accept";

		this.rules.forEach(rule => {
			const action = rule.check(color, number, letter);
			if (action != "neutral") {
				result = action;
			}
		});

		return result;
	}

	generateItemProperties() {
		if (this.propertiesList.length == 0) {
			let attempts = this.MAX_REGENERATE_ATTEMPTS
			let accepts = 0;
			let rejects = 0;
			while (this.propertiesList.length < this.PROPERTIES_BATCH_SIZE) {
				const prefix = Phaser.Utils.Array.GetRandom(["dark", "light"]);
				const suffix = Phaser.Utils.Array.GetRandom(["Red", "Green", "Blue"]);
				const color = prefix + suffix;
				const number = Phaser.Math.Between(0, 9);
				const letter = Phaser.Utils.Array.GetRandom(["a", "b", "c", "d", "e", "f", "g", "h", "i"]);

				const correctAction = this.getCorrectAction(color, number, letter);

				if (attempts > 0) {
					if (correctAction == "accept") {
						if (accepts == this.TARGET_ACCEPT_COUNT && rejects < this.TARGET_REJECT_COUNT) {
							attempts -= 1;
							continue;
						}
						accepts += 1;
					}

					if (correctAction == "reject") {
						if (rejects == this.TARGET_REJECT_COUNT && accepts < this.TARGET_ACCEPT_COUNT) {
							attempts -= 1;
							continue;
						}
						rejects += 1;
					}
				}


				this.propertiesList.push([color, number, letter]);
			}
		}

		return this.propertiesList.pop();
	}
}