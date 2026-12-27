// The levels. A wave is a list of groups: lane, letter, how many, and after how many seconds. "1t8@3" is eight turnips
// in the middle lane after three seconds. Letters are in rules.ts (LETTER). Left and right swap sides now and then.
import type { Pad } from "./rules";
export interface Level {
  id: string; name: string; /** what is new here, told before the first wave */ tip: string; purse: number; lanes: number[];
  /** f forks, b the king's bow, s the big spoon, m mending. Archers are always there. */ has: string;
  /** how tough everything is, and the boss */ tough: number; boss?: number; waves: string[]; first?: number; pause?: number; bonus?: number; fixed?: boolean; gift?: Pad[];
}
export const levels: Level[] = [
  { id: "greens", name: "Eat your greens", tip: "Tap a lane and the king shoots there. Tap a square to buy archers.", purse: 45, lanes: [0, 1, 2], has: "", tough: 1.7, waves: ["1t6", "0t8", "1t9 2t6@3", "0t9 2t9@2"] },
  { id: "radish", name: "Fast food", tip: "Radishes are quick. Archers only look after their own lane.", purse: 45, lanes: [0, 1, 2], has: "", tough: 1.5, waves: ["0t9", "1r12", "2t9 0r9@3", "1t12 2r9@2", "0r12 1t9@1 2t9@3"] },
  { id: "forks", name: "Knife and fork", tip: "New: guards with forks. They hold a lane while the others shoot.", purse: 60, lanes: [0, 1, 2], has: "f", tough: 1.4, waves: ["1t12", "0t12 2r9@2", "1t15 0r9@3", "2t18 1r12@3", "0t15 1t12@1 2r15@4"] },
  { id: "stone", name: "Rolling stone", tip: "Arrows bounce off the stone. Tap behind it to hit the pushers. Forks push back.", purse: 80, lanes: [0, 1, 2], has: "f", tough: 1.84, waves: ["1t12", "1s 1t12@0.5", "0t15 2r12@2", "2s 2t15@0.5 0r12@4", "0s 0t12@0.5 1t15@3 2r12@5"] },
  { id: "potato", name: "Hot potato", tip: "Potatoes are big and slow. All the king's bolts on one of them helps.", purse: 80, lanes: [0, 1, 2], has: "fm", tough: 1.73, waves: ["0t12 1r9@3", "1p1 2t12@2", "0s 0t15@0.5 2r12@4", "2p1 2t9@1 1t12@3", "0p1 1p1@4 2r18@6 0t12@5"] },
  { id: "bow", name: "A bigger bow", tip: "New: a better crossbow for the king. It works in every lane he goes to.", purse: 80, lanes: [0, 1, 2], has: "fbm", tough: 1.9, waves: ["1t15", "0r15 2t12@2", "1s 1t15@0.5 0t12@4", "2p1 0t15@2 1r15@5", "0p1 0t12@1 2s@3 2t15@3.5", "1p2 0r18@4 2r18@6"] },
  { id: "cabbage", name: "Tough leaves", tip: "Arrows hardly hurt a cabbage. The king's bolts do.", purse: 85, lanes: [0, 1, 2], has: "fbm", tough: 1.35, waves: ["1c4", "0t15 2c4@3", "1c6 0r15@3", "2s 2c6@0.5 1t12@4", "0c8 1t15@2 2r15@5", "1c8 0p1@3 2t18@3"] },
  { id: "spoon", name: "The big spoon", tip: "New: the big spoon throws meatballs at the thickest crowd, over any stone.", purse: 100, lanes: [0, 1, 2], has: "fbsm", tough: 1.85, waves: ["0t18", "1t24 2r12@3", "0s 0t18@0.5 2t18@3", "1c8 0r18@2 2p1@4", "2s 2c8@0.5 1t24@3", "0t24 1p2@2 2c8@4"] },
  { id: "carrot", name: "The gold carrot", tip: "A gold carrot runs off with your coins. Shoot it before it is gone.", purse: 80, lanes: [0, 1, 2], has: "fbsm", tough: 1.95, waves: ["1t15 2g@3", "0t18 1g@4 2r12@2", "1s 1t18@0.5 0g@5", "2c8 0t18@2 1g@6", "0p1 1r21@2 2g@3 2t15@5", "0s 0c6@0.5 2p2@2 1g@8 1t15@4"] },
  { id: "pumpkin", name: "The big pumpkin", tip: "The big pumpkin calls radishes to the other lanes. Don't look only at him.", purse: 100, lanes: [0, 1, 2], has: "fbsm", tough: 1.55, boss: 1.4, waves: ["0t12 2t10@7", "1c8 2r18@3", "0p1 2s@1 2t18@1.5", "1p2 0c6@3 2g@5", "1B 0t15@5 2t15@9"] },
  { id: "onion", name: "It ends in tears", tip: "Cut an onion and two small ones run on. The spoon likes that.", purse: 95, lanes: [0, 1, 2], has: "fbsm", tough: 1.5, waves: ["1o9", "0o12 2r15@3", "1s 1o12@0.5 2t15@3", "2o15 0c8@2 1g@5", "0p2 1o15@3 2r21@5", "2s 2o15@0.5 0o15@3 1c8@5"] },
  { id: "twins", name: "Two at once", tip: "Two stones. Forks can hold one while the king deals with the other.", purse: 105, lanes: [0, 1, 2], has: "fbsm", tough: 1.44, waves: ["0t18 2r15@2", "0s 0t15@0.5 2s@1 2t15@1.5", "1c10 0g@4 2o9@4", "1s 1o12@0.5 0s@4 0t18@4.5", "2p2 1r24@3 0c8@4", "0s 0p1@0.5 2s@3 2c8@3.5 1t24@5"] },
  { id: "chilli", name: "Extra hot", tip: "A chilli blows up. Hit it in the crowd, before it gets to your forks.", purse: 105, lanes: [0, 1, 2], has: "fbsm", tough: 2.2, waves: ["1t18 1h2@2", "0t18 0h2@1 2r18@3", "2c8 2h3@2 1o12@4", "0s 0t18@0.5 1h4@4 2g@5", "1p2 1h3@3 0c8@2 2h4@6", "2s 2p1@0.5 2h2@2 0o18@3 1h4@6 1t18@7"] },
  { id: "feast", name: "The whole market", tip: "Everything at once. Buy early, mend late.", purse: 110, lanes: [0, 1, 2], has: "fbsm", tough: 1.47, waves: ["0t18 1r18@2 2t18@4", "1s 1c8@0.5 0h4@4", "2p2 0o18@2 1g@5", "0s 0t24@0.5 2s@3 2o12@3.5", "1c12 1h3@3 0r24@4 2p1@3", "0p2 2s@2 2c10@2.5 1o18@5 1g@8", "1s 1p2@0.5 0c10@3 2h4@5 2t24@6"] },
  { id: "dessert", name: "No dessert", tip: "He is back, he is bigger, and this time he brings the stone.", purse: 120, lanes: [0, 1, 2], has: "fbsm", tough: 1.17, boss: 1.7, waves: ["0c8 2t24@2", "1s 1o15@0.5 0r24@4", "2p2 0h4@3 1t24@4 2g@6", "0s 0c10@0.5 1p2@4 2o15@5", "2s 2p2@0.5 0t24@2 1h4@5", "1s 1B@0.5 0o18@6 2c10@10 0p1@18 2t24@20"] },
];
/** The fake ad at the start. Its player is in ad.ts. */
export const adLevel: Level = { id: "ad", name: "Ad", tip: "", purse: 240, lanes: [0, 1, 2], has: "f", tough: 1.6, fixed: true, first: 0.01, gift: ["a1"], waves: ["1s 1t24@0.1 0r9@3 2t9@1.5"] };
