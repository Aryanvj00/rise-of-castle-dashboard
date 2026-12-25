import { buildings } from './math.js';

// Level, materials in key order, then military (time, unit, power),
// institute (speed, power, population), or warehouse (capacity, power).
// Null means unreported. Never count it as a cost of zero.
// prettier-ignore
const reference={
 barracks: {keys:["Gold","Food","Marble","Charcoal"], rows:[
   [1,null,null,100,null,":10","Shielder",55],
   [2,1100,2800,630,440,"2:00","Pikeman",59],
   [3,3800,8500,1900,1300,"10:30",null,63],
   [4,5700,26000,5700,2000,"15:40",null,69],
   [5,8500,38000,8500,2900,"23:30","Light Shield Guard",78],
   [6,13000,41000,19000,4400,null,null,96],
   [7,20000,43000,38000,6600,"1:33:40",null,132],
   [8,35000,60000,53000,9900,"3:07:20",null,203],
   [9,62000,84000,75000,15000,"4:22:10",null,302],
   [10,null,null,null,null,null,"Heavy Shield Guard",430],
   [11,170000,160000,150000,33000,"7:23:00",null,597],
   [12,250000,490000,110000,50000,"9:32:58",null,813],
   [13,360000,450000,400000,75000,"12:28:39","Halberdier",1094],
   [14,500000,710000,630000,110000,"16:13:09",null,1459],
   [15,670000,1300000,1100000,170000,"22:29:08",null,1970],
   [16,null,null,null,null,null,"Court Guard",2686],
   [17,1500000,6900000,1500000,380000,"1d 15:44:04",null,3688],
   [18,2600000,12000000,2700000,550000,"2d 07:37:47",null,5090],
   [19,4600000,21000000,4700000,780000,"3d 08:45:50","Royal Footman",7053],
   [20,7600000,35000000,7900000,1100000,"4d 12:04:04",null,9801],
   [21,9900000,57000000,13000000,1500000,"5d 23:39:54",null,13373],
   [22,12000000,85000000,19000000,1900000,"7d 00:28:09","Heavy Pikeman",18017],
   [23,null,111000000,27000000,2300000,null,null,24054],
   [24,17000000,150000000,33000000,2700000,"13d 13:11:50",null,32506],
   [25,18000000,162000000,36000000,2790000,"12d 21:19:07","Heavy Pike Guard",44338]
 ]},
 stable: {keys:["Gold","Lumber","Iron","Charcoal"], rows:[
   [1,null,null,null,null,null,"Horsemen",55],
   [2,2500,2800,480,870,"2:00","Bow Rider",59],
   [3,3800,8500,1400,1300,"5:00",null,63],
   [4,5700,26000,4300,2000,"10:00",null,69],
   [5,8500,38000,6400,2900,"20:00","Light Cavalry",78],
   [6,13000,54000,8900,4400,"46:50",null,96],
   [7,19000,43000,29000,5600,"1:33:40",null,132],
   [8,32000,60000,40000,8400,"3:07:20",null,203],
   [9,57000,84000,56000,13000,"4:22:10",null,302],
   [10,97000,120000,78000,19000,"5:40:50","Heavy Cavalry",430],
   [11,160000,160000,110000,28000,"7:23:00",null,597],
   [12,230000,280000,190000,42000,"9:32:58",null,813],
   [13,330000,450000,300000,64000,"12:28:39","Elite Bow Rider",1094],
   [14,460000,710000,470000,95000,"16:13:09",null,1459],
   [15,620000,2300000,540000,140000,"22:29:08",null,1970],
   [16,940000,3900000,650000,250000,"28:46:05","Heavy Bow Rider",2686],
   [17,1500000,6900000,1100000,380000,"1d 15:44:04",null,3688],
   [18,2600000,12000000,2000000,550000,"2d 07:08:15",null,5090],
   [19,4600000,21000000,3500000,780000,"3d 14:21:41","Arcane Knight",7053],
   [20,7600000,35000000,5900000,1100000,"4d 12:04:04",null,9801],
   [21,9900000,57000000,9400000,1500000,"5d 19:15:15",null,13373],
   [22,12000000,85000000,14000000,1900000,"7d 17:55:24","Crusader",18017],
   [23,15000000,111000000,19000000,2400000,"9d 3:00:32",null,24054],
   [24,17000000,150000000,25000000,2700000,"10d 16:23:02",null,32506],
   [25,20000000,180000000,30000000,3100000,"15d 06:26:24","Paladin",44338]
 ]},
 archery: {keys:["Gold","Food","Iron","Charcoal"], rows:[
   [1,null,220,200,150,":20","Bowman",55],
   [2,1100,1600,1400,440,"2:00","Crossbowman",59],
   [3,3800,2800,null,1300,"10:30",null,63],
   [4,5700,8500,13000,2000,"15:40",null,69],
   [5,8500,13000,19000,2900,"23:30","Light Bolter",78],
   [6,13000,18000,27000,4400,"46:50",null,96],
   [7,20000,25000,38000,6600,"1:33:40",null,132],
   [8,35000,35000,53000,9900,"3:07:20",null,203],
   [9,62000,49000,74000,15000,"4:22:10",null,302],
   [10,null,null,null,null,null,"Long Bowman",430],
   [11,180000,160000,150000,32000,"7:23:00",null,597],
   [12,280000,280000,250000,47000,"9:32:58",null,813],
   [13,390000,450000,400000,71000,"12:28:39","Heavy Bolter",1094],
   [14,540000,710000,630000,110000,"16:13:09",null,1459],
   [15,730000,1300000,1100000,160000,"22:29:08",null,1970],
   [16,null,null,null,null,null,"Elite Bowman",2686],
   [17,1500000,2300000,null,380000,"1d 15:44:04",null,3688],
   [18,2600000,4000000,6000000,550000,"2d 07:37:47",null,5090],
   [19,4600000,7000000,11000000,780000,"3d 04:30:47","Falconer",7053],
   [20,7600000,12000000,18000000,1100000,"4d 13:01:57",null,9801],
   [21,9900000,19000000,28000000,1500000,"5d 20:29:12",null,13373],
   [22,12000000,28000000,42000000,1900000,"7d 18:45:42","Elite Bolter",18017],
   [23,null,null,null,null,null,null,24054],
   [24,17000000,50000000,74000000,2700000,"10d 16:23:02",null,32506],
   [25,18000000,54000000,80100000,2790000,"12d 21:19:07","Royal Bowman",44338]
 ]},
 institute: {keys:["Gold","Marble","Charcoal"], rows:[
   [1,700,1700,150,null,54,null],
   [2,2100,5000,440,"+5%",57,null],
   [3,5700,11000,980,"+10%",60,null],
   [4,null,null,null,"+15%",65,null],
   [5,14000,51000,3700,"+20%",72,null],
   [6,null,null,null,"+25%",86,null],
   [7,34000,100000,8200,"+30%",113,null],
   [8,58000,140000,12000,"+35%",166,null],
   [9,100000,200000,18000,"+40%",240,null],
   [10,180000,270000,28000,"+45%",336,null],
   [11,280000,380000,null,"+50%",461,null],
   [12,420000,650000,62000,"+55%",623,null],
   [13,590000,1000000,93000,"+60%",834,null],
   [14,830000,1700000,140000,"+65%",1108,null],
   [15,null,null,null,"+70%",1492,null],
   [16,1600000,5200000,320000,"+75%",2029,null],
   [17,2500000,9200000,470000,"+80%",2780,null],
   [18,4400000,16000000,690000,"+85%",3832,null],
   [19,7700000,18400000,784000,"+90%",5304,null],
   [20,13000000,31000000,1400000,"+95%",7365,160000],
   [21,17000000,50000000,2700000,"+100%",10044,null],
   [22,21000000,75000000,2400000,"+100%",13527,null],
   [23,25000000,100000000,4500000,"+100%",18055,null],
   [24,29000000,130000000,6300000,"+100%",24394,null],
   [25,34000000,160000000,3900000,"+100%",33268,350000]
 ]},
 food2: {keys:["Gold","Marble","Iron"], rows:[
   [1,230000,110000,210000,1000000,162],
   [2,330000,180000,340000,2000000,211],
   [3,460000,280000,530000,3000000,274],
   [4,620000,500000,940000,4000000,384],
   [5,null,null,null,6000000,537],
   [6,1400000,1600000,2900000,9000000,751],
   [7,null,null,null,13000000,1052],
   [8,4200000,4800000,9000000,17000000,1472],
   [9,7000000,8100000,15000000,21000000,2061],
   [10,9100000,13000000,24000000,25000000,2679]
 ]},
 food3: {keys:["Gold","Marble","Iron"], rows:[
   [1,null,4300000,8000000,10000000,1472],
   [2,7000000,7200000,13000000,20000000,2061],
   [3,9100000,11000000,21208000,30000000,2679],
   [4,11000000,17000000,32000000,40000000,3483],
   [5,14000000,23000000,44000000,60000000,4528],
   [6,16000000,30000000,57000000,80000000,6339],
   [7,19000000,36000000,68000000,100000000,8874],
   [8,21000000,42000000,78000000,120000000,12423],
   [9,24000000,45000000,85000000,140000000,17393],
   [10,null,null,null,160000000,24350]
 ]},
 iron2: {keys:["Gold","Marble","Lumber"], rows:[
   [1,null,null,null,2000000,162],
   [2,null,null,null,4000000,211],
   [3,null,null,null,6000000,274],
   [4,null,null,null,8000000,384],
   [5,800000,900000,3400000,10000000,537],
   [6,1300000,1600000,5900000,12000000,751],
   [7,2200000,2700000,10000000,14000000,1052],
   [8,3900000,4800000,18000000,16000000,1472],
   [9,6500000,8100000,30000000,18000000,2061],
   [10,8400000,13000000,48000000,20000000,2679]
 ]},
 iron3: {keys:["Gold","Marble","Lumber"], rows:[
   [1,3900000,4300000,16000000,10000000,1472],
   [2,6500000,7200000,27000000,20000000,2061],
   [3,8400000,11000000,43000000,30000000,2679],
   [4,11000000,17000000,65000000,40000000,3483],
   [5,13000000,23000000,87000000,55000000,4528],
   [6,15000000,30000000,110000000,70000000,6339],
   [7,17000000,36000000,140000000,85000000,8874],
   [8,20000000,42000000,154240000,100000000,12423],
   [9,null,null,null,115000000,17393],
   [10,null,null,null,130000000,24350]
 ]},
 marble1: {keys:["Gold","Lumber","Iron"], rows:[
   [1,null,null,null,30000,54],
   [2,3200,1400,6500,50000,57],
   [3,null,null,null,100000,60],
   [4,null,null,null,200000,65],
   [5,11000,4900,22000,300000,72],
   [6,null,null,null,400000,86],
   [7,26000,9500,43000,500000,113],
   [8,43000,13000,60000,700000,166],
   [9,78000,null,84000,1000000,240],
   [10,96000,26000,120000,2000000,336]
 ]},
 marble2: {keys:["Gold","Lumber","Iron"], rows:[
   [1,null,null,null,2000000,162],
   [2,null,null,null,4000000,211],
   [3,450000,1100000,210000,6000000,274],
   [4,640000,1900000,380000,8000000,384],
   [5,850000,3400000,670000,10000000,537],
   [6,1400000,5900000,1200000,15000000,751],
   [7,2400000,10000000,2100000,25000000,1052],
   [8,4200000,18000000,3600000,35000000,1472],
   [9,6900000,30000000,6100000,45000000,2061],
   [10,8900000,48000000,9700000,55000000,2679]
 ]},
 marble3: {keys:["Gold","Lumber","Iron"], rows:[
   [1,null,16000000,3200000,20000000,1472],
   [2,6900000,27000000,5400000,40000000,2061],
   [3,8900000,43000000,8600000,60000000,2679],
   [4,11000000,65000000,13000000,80000000,3483],
   [5,13000000,84000000,17000000,100000000,4528],
   [6,null,null,null,120000000,6339],
   [7,null,null,null,140000000,8874],
   [8,21000000,160000000,31000000,160000000,12423],
   [9,null,null,null,180000000,17393],
   [10,null,null,null,200000000,24350]
 ]}
};
// Additional costs are attached to the relevant Castle level, outside its direct costs.
// prettier-ignore
export const dependencies={
 27:[
  ["Trading House",26,{"Orichalcum":840,"Gold":42500000,"Charcoal":17473790,"Iron":143873520}],
  ["Stable",26,{"Orichalcum":2800,"Gold":24000000,"Food":205553328,"Charcoal":3329900,"Marble":45024000}],
  ["Iron Storage IV",1,{"Orichalcum":784,"Gold":30000000,"Lumber":207460000,"Marble":75440000}],
  ["Iron Storage IV",2,{"Orichalcum":1176,"Gold":39000000,"Lumber":246889104,"Marble":84044800}],
  ["Tavern",26,{"Orichalcum":1680,"Gold":36000000,"Food":199010720,"Marble":45660060}],
  ["Food Storage IV",1,{"Orichalcum":784,"Gold":30000000,"Marble":75440000,"Iron":141450000}],
  ["Iron Mine",26,{"Orichalcum":210,"Gold":2400000,"Food":4200000,"Charcoal":1100000}]
 ],
 28:[
  ["Training Ground I",26,{"Orichalcum":1400,"Gold":30000000,"Lumber":116093992,"Marble":26207720}],
  ["Training Ground I",27,{"Orichalcum":2240,"Gold":36000000,"Lumber":134019896,"Marble":30929850}],
  ["Tavern",27,{"Orichalcum":2520,"Gold":40000000,"Food":216030784,"Marble":47753580}],
  ["Food Storage IV",2,{"Orichalcum":1176,"Gold":39000000,"Marble":97552000,"Iron":182910000}],
  ["Farm",26,{"Orichalcum":210,"Gold":1100000,"Food":2504460}]
 ],
 29:[
  ["Barracks",26,{"Orichalcum":2800,"Gold":24000000,"Food":205553328,"Charcoal":3329900,"Marble":45024000}],
  ["Barracks",27,{"Orichalcum":4480,"Gold":28800000,"Food":229565392,"Charcoal":3862200,"Marble":52117380}],
  ["Marble Storage IV",1,{"Orichalcum":784,"Gold":30000000,"Lumber":207240000,"Iron":58404000}],
  ["Marble Storage IV",2,{"Orichalcum":1176,"Gold":39000000,"Lumber":232848000,"Iron":65620800}],
  ["Quarry",26,{"Orichalcum":210,"Gold":2300000,"Lumber":6365950}],
  ["Marble Storage IV",3,{"Orichalcum":1568,"Gold":43700000,"Lumber":259992000,"Iron":73287600}],
  ["Lumber Storage",1,{"Orichalcum":784,"Gold":30000000,"Marble":168840000,"Iron":60970000}],
  ["Marble Storage IV",4,{"Orichalcum":1960,"Gold":49000000,"Lumber":291266400,"Iron":82142400}],
  ["Lumber Storage",2,{"Orichalcum":1176,"Gold":39000000,"Marble":189100800,"Iron":68286400}],
  ["Lumber Yard",26,{"Orichalcum":210,"Gold":2100000,"Food":7053760}],
  ["Barracks",28,{"Orichalcum":5040,"Gold":36000000,"Food":270432000,"Charcoal":4507200,"Marble":60847200}],
  ["Tavern",28,{"Orichalcum":4900,"Gold":52800000,"Food":267143744,"Marble":60109920}],
  ["Food Storage IV",3,{"Orichalcum":1568,"Gold":43700000,"Marble":109743000,"Iron":192921600}],
  ["Iron Storage IV",3,{"Orichalcum":784,"Gold":30000000,"Lumber":207460000,"Marble":75440000}]
 ],
 30:[
  ["Arena",26,{"Orichalcum":1638,"Gold":30000000,"Food":165141936,"Marble":37888652}],
  ["Bar",26,{"Orichalcum":1638,"Gold":33600000,"Marble":77366424,"Iron":58259100}],
  ["Arena",27,{"Orichalcum":2730,"Gold":37500000,"Food":202739488,"Marble":44818472}],
  ["Bar",27,{"Orichalcum":2730,"Gold":42000000,"Marble":94867168,"Iron":70349880}],
  ["Arena",28,{"Orichalcum":3260,"Gold":52500000,"Food":268478832,"Marble":71955568}],
  ["Bar",28,{"Orichalcum":3276,"Gold":58800000,"Marble":126201600,"Iron":107665736}],
  ["Arena",29,{"Orichalcum":4074,"Gold":73500000,"Food":293433568,"Marble":78425032}],
  ["Bar",29,{"Orichalcum":4095,"Gold":74160000,"Marble":147794752,"Iron":142256256}],
  ["Tavern",29,{"Orichalcum":5600,"Gold":71300000,"Food":359252032,"Marble":80021584}],
  ["Food Storage IV",4,{"Orichalcum":1960,"Gold":49000000,"Marble":122539504,"Iron":165618624}],
  ["Food Storage IV",5,{"Orichalcum":2060,"Gold":54900000,"Marble":137281808,"Iron":208082400}],
  ["Farm",27,{"Orichalcum":350,"Gold":1400000,"Marble":2995410}],
  ["Food Storage IV",6,{"Orichalcum":2352,"Gold":55350000,"Marble":137592000,"Iron":191772000}],
  ["Food Storage IV",7,{"Orichalcum":2548,"Gold":50400000,"Marble":125826000,"Iron":216770784}],
  ["Farm",28,{"Orichalcum":385,"Gold":1700000,"Marble":3455520}],
  ["Iron Storage IV",4,{"Orichalcum":1960,"Gold":49000000,"Lumber":328286976,"Marble":103996800}],
  ["Food Storage IV",8,{"Orichalcum":2644,"Gold":55500000,"Marble":138408608,"Iron":238516912}],
  ["Iron Storage IV",5,{"Orichalcum":2060,"Gold":54900000,"Lumber":330518624,"Marble":104707888}],
  ["Iron Storage IV",6,{"Orichalcum":2352,"Gold":61500000,"Lumber":333823904,"Marble":105759568}]
 ],
 31:[
  ["Tavern",30,{"Orichalcum":7000,"Gold":96300000,"Food":369949216,"Marble":100003344}]
 ],
 32:[
  ["Trading House",31,{"Dragonbone Steel":1190,"Gold":107406000,"Charcoal":35277884,"Iron":250714096}],
  ["Archer Range",31,{"Dragonbone Steel":4170,"Gold":43351000,"Food":87277632,"Charcoal":4128464,"Iron":134272800}],
  ["Tavern",31,{"Dragonbone Steel":4170,"Gold":74151000,"Food":228080704,"Marble":67297128}]
 ],
 33:[
  ["Training Ground I",31,{"Dragonbone Steel":1970,"Gold":70614600,"Lumber":236133520,"Marble":45506052}],
  ["Tavern",32,{"Dragonbone Steel":6260,"Gold":81566096,"Food":232642320,"Marble":74026832}]
 ],
 34:[
  ["Stable",31,{"Dragonbone Steel":4170,"Gold":41911800,"Lumber":250359264,"Charcoal":3991861,"Iron":42653888}],
  ["Stable",32,{"Dragonbone Steel":6260,"Gold":42750036,"Lumber":255366448,"Charcoal":4071698,"Iron":43506964}],
  ["Stable",33,{"Dragonbone Steel":9390,"Gold":43605036,"Lumber":260473792,"Charcoal":4153133,"Iron":44377104}],
  ["Tavern",33,{"Dragonbone Steel":9390,"Gold":89722704,"Food":237295168,"Marble":81429520}]
 ],
 35:[
  ["Arena",31,{"Dragonbone Steel":3480,"Gold":62974800,"Food":235121232,"Marble":68586376}],
  ["Bar",31,{"Dragonbone Steel":2390,"Gold":88858000,"Marble":153868816,"Iron":100600168}],
  ["Arena",32,{"Dragonbone Steel":5220,"Gold":64234296,"Food":242334912,"Marble":70690656}],
  ["Bar",32,{"Dragonbone Steel":3590,"Gold":97743800,"Marble":169255712,"Iron":102612168}],
  ["Arena",33,{"Dragonbone Steel":7820,"Gold":65518980,"Food":247181600,"Marble":72104464}],
  ["Bar",33,{"Dragonbone Steel":5380,"Gold":107518184,"Marble":185856368,"Iron":104481768}],
  ["Arena",34,{"Dragonbone Steel":11740,"Gold":66829364,"Food":252125248,"Marble":73546560}],
  ["Bar",34,{"Dragonbone Steel":8074,"Gold":118269992,"Marble":206943920,"Iron":107551960}],
  ["Tavern",34,{"Dragonbone Steel":14080,"Gold":98694984,"Food":242041072,"Marble":89572472}],
  ["Mint",31,{"Dragonbone Steel":420,"Charcoal":1512719,"Marble":14118719}],
  ["Mint",32,{"Dragonbone Steel":630,"Charcoal":1681416,"Marble":15693216}],
  ["Mint",33,{"Dragonbone Steel":950,"Charcoal":1849557,"Marble":17262538}],
  ["Mint",34,{"Dragonbone Steel":1420,"Charcoal":2013430,"Marble":18792014}]
 ]
};
function records(id) {
  const { keys, rows } = reference[id];
  return rows.map(([level, ...values]) => {
    const cost = Object.fromEntries(keys.flatMap((k, i) => (values[i] === null ? [] : [[k, values[i]]])));
    const [a, b, c] = values.slice(keys.length);
    const details =
      id === 'institute'
        ? { speed: a, power: b, pop: c }
        : keys.length === 4
          ? { time: a, unlock: b, power: c }
          : { capacity: a, power: b };
    return {
      level,
      cost,
      ...details,
      partial: (level > 1 && keys.some((k) => !cost[k])) || (level === 1 && id === 'marble3'),
    };
  });
}
const titles = {
  barracks: 'Barracks',
  stable: 'Stable',
  archery: 'Archery Range',
  institute: 'Institute',
  food2: 'Food Storage II',
  food3: 'Food Storage III',
  iron2: 'Iron Storage II',
  iron3: 'Iron Storage III',
  marble1: 'Marble Storage I',
  marble2: 'Marble Storage II',
  marble3: 'Marble Storage III',
};
const symbols = {
  castle: 'castle',
  institute: 'book',
  barracks: 'footmen',
  stable: 'cavalry',
  archery: 'archer',
  workshop: 'hammer',
  assault: 'swords',
  guardian: 'shield',
};
export const sections = {
  City: ['castle', 'institute'],
  Military: ['barracks', 'stable', 'archery'],
  Storage: ['food', 'food2', 'food3', 'iron2', 'iron3', 'marble1', 'marble2', 'marble3'],
  Eden: ['workshop', 'assault', 'guardian', 'camp1', 'camp2', 'camp3', 'camp4'],
};
export const atlas = {};
for (const [group, ids] of Object.entries(sections)) {
  for (const id of ids) {
    const b = buildings[id];
    const rows = b ? [...(b.min === 1 ? [{ level: 1, cost: {}, start: true }] : []), ...b.steps] : records(id);
    atlas[id] = {
      id,
      name: b?.name || titles[id],
      group,
      rows,
      icon:
        symbols[id] ||
        (group === 'Eden'
          ? 'tent'
          : id.startsWith('iron')
            ? 'iron'
            : id.startsWith('marble')
              ? 'brick'
              : 'grain'),
    };
  }
}
export function restoreAtlas(raw, legacy) {
  const id = raw?.id ?? legacy?.active;
  const levels = {},
    targets = {};
  for (const [key, b] of Object.entries(atlas)) {
    const n = raw?.levels?.[key] ?? legacy?.ranges?.[key]?.to;
    levels[key] =
      Number.isInteger(n) && n >= startLevel(b) && n <= b.rows.length
        ? n
        : key === 'castle'
          ? 24
          : startLevel(b);
    const goal = raw?.targets?.[key];
    if (Number.isInteger(goal) && goal > levels[key] && goal <= b.rows.length) targets[key] = goal;
  }
  return { id: typeof id === 'string' && Object.hasOwn(atlas, id) ? id : 'castle', levels, targets };
}
export function levelRows(id, legacy) {
  return atlas[id].rows.map((row) => {
    if (row.start || atlas[id].group !== 'Eden') return row;
    const percent = id.startsWith('camp')
      ? legacy.campDiscount && row.level >= 16
        ? 40
        : 0
      : legacy.reduction;
    return {
      ...row,
      cost: Object.fromEntries(
        Object.entries(row.cost).map(([k, n]) => [k, Math.round((n * (100 - percent)) / 100)]),
      ),
    };
  });
}

export function startLevel(b) {
  return b.rows[0].start ? 1 : 0;
}
export function journey(state, discounts) {
  const id = state.id,
    level = state.levels[id],
    goal = state.targets[id] ?? atlas[id].rows.length;
  return levelRows(id, discounts).filter((r) => r.level > level && r.level <= goal);
}

function timeSeconds(time) {
  if (!time) return null;
  const units={d:86400,h:3600,m:60,s:1};
  const seconds=[...time.matchAll(/(\d+)([dhms])/g)].reduce((total,[,n,unit])=>total+Number(n)*units[unit],0);
  if(!time.includes(':')) return seconds || null;
  const clock=time.split(' ').at(-1).split(':').reverse();
  return seconds + clock.reduce((total,n,i)=>total+Number(n)*60**i,0);
}
export function journeySummary(steps) {
  const cost={}, incomplete=[];
  let seconds=0, timed=0;
  for (const row of steps) {
    if(row.partial || !Object.keys(row.cost).length) incomplete.push(row.level);
    for(const [key,n] of Object.entries(row.cost)) cost[key]=(cost[key]||0)+n;
    const t=timeSeconds(row.time);
    if(t!==null){seconds+=t; timed++;}
  }
  return {cost,incomplete,seconds,timed};
}
