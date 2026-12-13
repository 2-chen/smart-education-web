// Theme indexes and original exercises. References and edition notes in README.
export const earthTitle='Why should we take care of the Earth?'
export const editions={
 sh:{type:'words',name:'沪教版（深圳）· 英语五上',units:['周末计划','健康生活','认识各国','假期旅行','生物与环境',earthTitle,'节日庆祝','音乐与生活'],keys:['weekend','health','countries','holiday','living','earth','festival','sound']},
 pep:{type:'words',name:'人教 PEP · 英语五上',units:['不同的朋友','我的感受','学习与玩耍','健康习惯','食物','自然与我们'],keys:['friends','feelings','routines','health','food','wild']},
 rj:{type:'math',name:'人教版 · 数学五上',units:['观察简单组合体','小数乘法','小数除法','图形的运动','字母与数量关系','多边形的面积','可能性','复习与关联'],keys:['blocks','decimal:times','decimal:divide','move','symbol','area','chance','review5']},
 bs:{type:'math',name:'北师大版 · 数学五上',units:['小数的再认识和加减法','三角形的再认识','小数乘法','用字母表示','多边形的面积','图形的位置与运动','倍数与因数','可能性'],keys:['decimal:plus','triangle','decimal:times','symbol','area','move','factor','chance']}
}
export function unitName(book,i){return (book.type==='words'?'Unit '+(i+1):'第 '+(i+1)+' 单元')+' · '+book.units[i]}
const words={
 weekend:'weekend 周末|picnic 野餐|visit 拜访|plan 计划|kite 风筝|park 公园',
 health:'healthy 健康的|sleep 睡觉|exercise 锻炼|water 水|habit 习惯|enough 足够的',
 countries:'country 国家|China 中国|France 法国|capital 首都|flag 国旗|language 语言',
 holiday:'holiday 假期|mountain 山|train 火车|waterfall 瀑布|travel 旅行|beach 海滩',
 living:'plant 植物|animal 动物|root 根|seed 种子|grow 生长|leaf 叶子',
 festival:'festival 节日|lantern 灯笼|family 家庭|dumpling 饺子|celebrate 庆祝|moon 月亮',
 sound:'music 音乐|guitar 吉他|piano 钢琴|song 歌曲|drum 鼓|sing 唱歌',
 friends:'kind 友善的|clever 聪明的|quiet 安静的|strong 强壮的|young 年轻的|tall 高的',
 feelings:'happy 开心的|worried 担心的|angry 生气的|sad 难过的|excited 兴奋的|afraid 害怕的',
 routines:'Monday 星期一|Friday 星期五|read 阅读|homework 家庭作业|play 玩耍|busy 忙碌的',
 food:'bread 面包|tomato 番茄|milk 牛奶|potato 土豆|rice 米饭|fresh 新鲜的',
 wild:'river 河流|forest 森林|lake 湖泊|flower 花|bird 鸟|nature 大自然'
}
const examples={
 weekend:['The weekend starts tomorrow.','We can have a picnic.','I visit my uncle on Sundays.','What is your plan?','My kite is red.','Meet me in the park.'],
 health:['Fruit keeps us healthy.','I sleep for nine hours.','We exercise after class.','Drink some water.','Reading is a good habit.','Do we have enough food?'],
 countries:['Which country is this?','Shenzhen is in China.','Paris is in France.','Beijing is the capital of China.','The flag is on the wall.','What language do you speak?'],
 holiday:['Our holiday starts on Monday.','We climb a mountain.','The train is fast.','Look at the waterfall.','We travel by bus.','The beach is quiet.'],
 living:['This plant needs light.','A rabbit is an animal.','The root is under the soil.','I plant a seed.','Trees grow slowly.','A leaf falls from the tree.'],
 festival:['We enjoy the spring festival.','The lantern is bright.','My family eats together.','May I have a dumpling?','We celebrate together.','The moon looks round.'],
 sound:['I like music.','He plays the guitar.','My piano is black.','I know this song.','Can you play the drum?','We sing together.'],
 friends:['She is kind to me.','What a clever idea!','The room is quiet.','Her arms are strong.','The tree is young.','My brother is tall.'],
 feelings:['We feel happy.','Are you worried about the test?','He looks angry.','The ending is sad.','We are excited about the trip.','I am afraid of spiders.'],
 routines:['We play games on Monday.','I swim on Friday.','I read after dinner.','My homework is easy.','We play outside.','I am busy today.'],
 food:['I eat bread for breakfast.','The tomato is red.','Would you like some milk?','This potato is big.','We have rice for lunch.','The fruit is fresh.'],
 wild:['The river is wide.','We walk in the forest.','Fish live in this lake.','The flower is pink.','A bird is singing.','We learn about nature.']
}
function problems(k,i){
 const n=i+2,m=k==='chance'?n+(i+1):i+3
 switch(k){
  case 'blocks':return ['用小正方体摆成一排 '+n+' 个，再在最左边叠一块。从正上方看到几个正方形？',n,'从正上方看，同一列的方块会重叠。']
  case 'move':return ['方格纸上，一点从横坐标 '+n+' 向右平移 '+m+' 格。新的横坐标是多少？',n+m,'向右平移时，横坐标增加。']
  case 'symbol':return ['每盒彩笔有 a 支，买 '+m+' 盒再加 2 支。a = '+n+' 时共有几支？',n*m+2,'先算整盒的数量，再加散装的 2 支。']
  case 'area':return i%2?['三角形底 '+2*n+' 厘米，高 '+m+' 厘米，面积是多少平方厘米？',n*m,'底乘高，再除以 2。']:['平行四边形底 '+n+' 厘米，高 '+m+' 厘米，面积是多少平方厘米？',n*m,'用底乘对应的高。']
  case 'chance':return ['盒里有 '+n+' 个白球和 '+m+' 个红球。至少再放几个白球，才能让两种颜色被摸到的机会相同？',m-n,'两种球的数量相同时，摸到它们的机会相同。']
  case 'triangle':return ['三角形的两个内角是 50° 和 '+(30+n*5)+'°，第三个角是多少度？',100-n*5,'三个内角之和是 180°。']
  case 'factor':return ['从小到大数，'+n+' 的第 '+m+' 个正倍数是多少？',n*m,'第一个正倍数是它本身。']
  case 'review5':return ['每本练习本 2.5 元，买 '+n+' 本，付 30 元应找回多少元？',(300-25*n)/10,'先算总价，再用 30 减去总价。']
 }
}
export const themeDecks={}
for(const book of Object.values(editions)){
 book.keys.forEach((k,i)=>{
  if(k.includes(':')||k==='earth'||themeDecks[k])return
  const rows=book.type==='words'?words[k].split('|').map((s,n)=>[...s.split(' '),examples[k][n]]):
   Array.from({length:8},(_,index)=>problems(k,index).map(String))
  themeDecks[k]={name:book.units[i]+' · 主题练习',type:book.type,rows,topic:book.type==='math'}
 })
}
