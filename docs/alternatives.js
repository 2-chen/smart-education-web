// Offline, prewritten alternatives for two common requests.
export const alternatives=[
 {title:'同学闪光卡',icon:'💌',theme:'berry',lines:[
  'page|start|同学闪光卡','hero|💌|今天我发现了…|想一想，有哪件小事让你觉得很温暖？不用写名字。','button|有人愿意听我说话|go listen','button|有人帮我解开了难题|go learn','button|有人邀请我一起玩|go play',
  'page|listen|谢谢你倾听','hero|🎧|谢谢你听我说完|我有点紧张的时候，你愿意等我慢慢讲。','talk|Thank you for listening to me.','button|我也想试一试|go me',
  'page|learn|谢谢你帮忙','hero|📐|你的提示帮了我|你让我自己想出了解题方法。','talk|Thank you for helping me.','button|我也想试一试|go me',
  'page|play|谢谢你邀请我','hero|🪁|和你一起玩很开心|谢谢你给我留了一个位置。','talk|Thank you for inviting me.','button|我也想试一试|go me',
  'page|me|轮到我啦','text|用自己的话说说你发现的优点，见面时告诉对方吧。','check|kind|我也想为别人做一件小事','button|选另一张卡|go start']},
 {title:'概率小实验',icon:'🎲',theme:'ocean',lines:[
  'var|red|3','page|start|概率小实验','hero|🔵|哪种球更容易摸到？|袋子里一共有 10 个大小一样的球，只有红色和蓝色。每次随机摸一个。','slider|red|红球数量|0|10','stat|蓝球数量|10-red|个','ask|如果有 {red} 个红球，摸到红球的概率是百分之几？只写数字。|=red*10|用红球个数除以 10，再乘 100。','bar|摸到红球的可能性（%）|red*10|100','card|什么时候两种球的机会一样？|红蓝各 5 个的时候。','text|现在放下屏幕，用两种颜色的纸片自己试一试。']}
]
