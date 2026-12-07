// The keeper's lines. Every line is picked from the story state, so the keeper
// remembers what the player already did: the same click says something new after
// each milestone, and a wrong-order try gets a hint instead of silence.
import { ITEMS } from './config.js';

export const KEEPER_NAME = '守塔人老周';

/**
 * The line the keeper says when talked to, given the world's flags.
 * `flags` is the world's story state; `said` is the set of one-off lines already used.
 */
export function keeperLine(flags, said) {
  if (flags.bellAnswered) return '它听见了——归雁号回来了。雾散了，船进港了。';
  if (flags.lampLit) return '亮了！亮了！你看，海面上有船影了——归雁号！快拉雾钟，告诉它咱们在这儿。';
  if (flags.catPetted && flags.catPets >= 3 && !said.has('cat-praise')) {
    said.add('cat-praise');
    return keeperCatLine();
  }
  if (flags.hasMatches && flags.hasOil) return '有油有火了，去点灯吧。灯一亮，船就看得见咱们了。';
  if (flags.hasOil) return '油拿到了？好。火柴在抽屉里，我早上才放进去的。';
  if (flags.hasMatches) return '火柴有了？油壶在架子上，先把油倒进灯里。';
  if (said.has('intro-repeat')) return '别愣着，年轻人：油壶在架子上，火柴在抽屉里。';
  return '雾起来了，归雁号今晚进港，可灯灭了。油壶在架子上，抽屉里还有火柴——帮我一把，年轻人。';
}

/** The keeper's lines about the cat, one per petting streak milestone. */
export const PET_LINES = [
  '阿橘眯起眼睛，尾巴轻轻扫了扫你的手。它也在值班呢。',
  '再摸一下，阿橘的喉咙里响起了呼噜——雾夜的灯房，就该有这样的声音。',
  '阿橘翻了个身，把肚皮亮给你。守塔人说，猫肯露肚皮，这一夜就是平安夜。',
];

/** The keeper's lines when the cat is happy and you talk to him. */
export function keeperCatLine() {
  return '阿橘跟你亲？稀奇。它十年没让第二个人摸过肚皮了。';
}

/** One-off lines for actions that are not the keeper talking. */
export const LINES = {
  oilTaken: '你拿起了煤油壶，沉甸甸的，还剩大半壶。',
  oilAlready: '油壶已经在你手里了。',
  drawerMatches: '抽屉里躺着一盒火柴，旁边还有一股樟脑味。',
  drawerEmpty: '抽屉里只剩一股樟脑味了。',
  lampNoOil: '灯里是空的，先拿油壶来。',
  lampNoMatches: '油倒进去了，还差一把火。',
  lampLit: '火柴划亮了——灯亮了！光柱划开雾，照向海面。',
  bellEarly: '钟响了，可船看不见灯，不会靠过来。先点灯。',
  bellAnswered: '雾钟三声，远处传来汽笛——归雁号答应了！',
  cat: '阿橘眯起眼睛，尾巴轻轻扫了扫你的手。它也在值班呢。',
  lampAlready: '灯亮着呢，光柱正扫过海面。',
};

/** The dialogue box shows the keeper's name for his lines, or nothing for narration. */
export function lineSpeaker(kind) {
  return kind === 'keeper' ? KEEPER_NAME : '';
}

/** The two inventory objects, for the strip at the bottom of the screen. */
export function inventoryItems(flags) {
  return ITEMS.map((item) => ({
    ...item,
    held: item.id === 'oil' ? flags.hasOil : flags.hasMatches,
  }));
}
