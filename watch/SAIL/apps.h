#pragma once
#include <string>
#include <vector>
#include <array>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <algorithm>

// SAIL Watch OS 2.0 standalone educational modules:
// 1. Multi-book themed vocabulary (4 books x 16 words)
// 2. Procedural 3-mode math & number-sense combo challenge
// 3. Xiaofan AI 6-topic interactive tutor hub (cloud DeepSeek + offline cards)
// 4. Brain Arcade (7x7 Gomoku vs AI, 4x4 Sudoku, Interactive 24-Point) gated by SAIL Points & class lock
// 5. Built-in Student Vibe Coding Toolbox (4 preloaded mini-apps)
// 6. Interactive School Timetable with 1-tap roadshow class-lock simulation

struct VocabEntry {
  const char *word,*phonics,*meaning,*sentence;
};

static const char *const vocabBookTitles[4]={
  "五上核心 · 绿色地球",
  "校园日常 · 高频必备",
  "自然科学 · 太空探索",
  "AI 素养 · 编程思维"
};

static const VocabEntry vocabBooks[4][16]={
  {
    {"smoke","sm-oke","烟；烟雾","Black smoke rises from the old chimney."},
    {"factory","fac-to-ry","工厂","The factory now cleans its waste water."},
    {"dirty","dir-ty","脏的；污染的","Dirty water harms fish in the river."},
    {"clean","cl-ean","干净的；清洁","We keep our classroom bright and clean."},
    {"air","air","空气","Fresh morning air makes everyone energetic."},
    {"alive","a-live","活着的；生机","Trees keep the forest green and alive."},
    {"plant","pl-ant","种植；植物","Students plant young trees every spring."},
    {"recycle","re-cy-cle","回收利用","We recycle paper, glass and plastic bottles."},
    {"plastic","plas-tic","塑料；塑料的","Bring a cloth bag instead of plastic ones."},
    {"glass","gl-ass","玻璃；玻璃杯","Put empty glass jars into the blue bin."},
    {"earth","ear-th","地球；泥土","The Earth is our shared blue home."},
    {"ocean","o-cean","海洋","Whales swim across the deep blue ocean."},
    {"forest","for-est","森林","Birds sing high in the quiet forest."},
    {"energy","en-er-gy","能量；能源","Solar panels turn sunlight into clean energy."},
    {"protect","pro-tect","保护","Everyone can help protect wild animals."},
    {"nature","na-ture","大自然","Weekends are great for exploring nature."}
  },
  {
    {"schedule","sche-dule","日程；课表","Check your study schedule before school."},
    {"library","li-bra-ry","图书馆","We read science books in the library."},
    {"discover","dis-cov-er","发现","Keep asking questions to discover new ideas."},
    {"creative","cre-a-tive","有创造力的","She built a creative word game in class."},
    {"patient","pa-tient","耐心的","A good chess player stays calm and patient."},
    {"confident","con-fi-dent","自信的","Speak loud and feel confident in English."},
    {"practice","prac-tice","练习；实践","Ten minutes of daily practice builds skill."},
    {"teamwork","team-work","团队合作","Good teamwork helped us win the match."},
    {"curious","cu-ri-ous","好奇的","Stay curious about how things work."},
    {"explain","ex-plain","解释；讲解","Can you explain this math step to Mom?"},
    {"achieve","a-chieve","达成；实现","Small daily goals help you achieve big dreams."},
    {"museum","mu-se-um","博物馆","Our class visited the science museum."},
    {"habit","ha-bit","习惯","Reading before bed is a wonderful habit."},
    {"borrow","bor-row","借入","May I borrow your ruler for a minute?"},
    {"notebook","note-book","笔记本","Write key mistakes in your notebook."},
    {"challenge","chal-lenge","挑战","Ready for today's mental math challenge?"}
  },
  {
    {"planet","plan-et","行星","Mars is often called the Red Planet."},
    {"gravity","grav-i-ty","重力；引力","Gravity keeps our feet on the ground."},
    {"orbit","or-bit","轨道；环绕","The Moon moves in an orbit around Earth."},
    {"telescope","tel-e-scope","望远镜","We saw Saturn's rings through a telescope."},
    {"climate","cli-mate","气候","Polar bears live in a freezing climate."},
    {"species","spe-cies","物种","Rainforests hold thousands of plant species."},
    {"volcano","vol-ca-no","火山","Hot lava flows out of an active volcano."},
    {"lightning","light-ning","闪电","Light travels much faster than thunder."},
    {"compass","com-pass","指南针","A compass needle always points north."},
    {"invent","in-vent","发明","Who helped invent the modern computer?"},
    {"robot","ro-bot","机器人","The small robot follows a black line."},
    {"signal","sig-nal","信号","Satellites send radio signals across space."},
    {"explore","ex-plore","探索","Rovers explore rocks on distant planets."},
    {"universe","u-ni-verse","宇宙","Billions of stars shine in the universe."},
    {"magnet","mag-net","磁铁","Opposite poles of a magnet pull together."},
    {"experiment","ex-per-i-ment","实验","Wear safety glasses during the experiment."}
  },
  {
    {"algorithm","al-go-rithm","算法；步骤","An algorithm is a clear step-by-step plan."},
    {"logic","lo-gic","逻辑","Sudoku puzzles train sharp logic."},
    {"pattern","pat-tern","规律；模式","Spot the number pattern to solve it fast."},
    {"memory","mem-o-ry","记忆；内存","Watches store your progress in flash memory."},
    {"network","net-work","网络","Wi-Fi connects the watch to the network."},
    {"sensor","sen-sor","传感器","A motion sensor wakes the screen when raised."},
    {"display","dis-play","显示屏","AMOLED displays save power on black pixels."},
    {"command","com-mand","指令","Say a voice command to wake Xiaofan."},
    {"debug","de-bug","调试；排错","Programmers test and debug their code."},
    {"model","mo-del","模型","An AI model helps explain tricky problems."},
    {"prompt","pr-ompt","提示词","Clear prompts lead to better AI answers."},
    {"variable","va-ri-a-ble","变量","A variable stores a changing score."},
    {"input","in-put","输入","Touch and voice are two kinds of input."},
    {"output","out-put","输出","Sound and text on screen are the output."},
    {"smart","sm-art","智能的；聪明的","Smart tools help us learn more effectively."},
    {"studio","stu-di-o","创作工坊","Share your mini-app in SAIL Studio."}
  }
};

struct WordTrainer {
  int book=1,cursor=0,order[3]={0,1,2},selected=-1,streak=0;
  bool quizMode=true,flipped=false,answered=false;
  uint16_t mastered[4]={};

  int masteredCount(int b)const{
    uint16_t m=mastered[b&3];int c=0;
    for(int i=0;i<16;i++)if((m>>i)&1)c++;
    return c;
  }
  void selectBook(int b,unsigned seed){
    book=b&3;cursor=0;flipped=false;answered=false;selected=-1;
    prepareQuiz(seed);
  }
  void prepareQuiz(unsigned seed){
    answered=false;selected=-1;flipped=false;
    unsigned pos=seed%3,step=1+(seed/3)%2;
    for(unsigned i=0;i<3;i++)order[i]=(pos+i*step)%3;
  }
  const VocabEntry &current()const{return vocabBooks[book&3][cursor&15];}
  const char *choiceText(int slot)const{
    int idx=order[slot%3];
    if(idx==0)return current().meaning;
    int d=(cursor+(idx==1?5:11))&15;
    if(d==cursor)d=(d+1)&15;
    return vocabBooks[book&3][d].meaning;
  }
  bool pick(int slot){
    if(answered||slot<0||slot>=3)return false;
    selected=slot;answered=true;
    bool ok=(order[slot]==0);
    if(ok){
      mastered[book&3]|=uint16_t(1u<<(cursor&15));
      streak++;
    }else{
      mastered[book&3]&=~uint16_t(1u<<(cursor&15));
      streak=0;
    }
    return ok;
  }
  void next(unsigned seed){
    cursor=(cursor+1)&15;
    prepareQuiz(seed);
  }
};

struct MathDrill {
  int tier=0,streak=0,bestStreak=0,totalRight=0,selected=-1,order[3]={0,1,2};
  bool answered=false,correct=false;
  std::string prompt,options[3],tip;

  void generate(unsigned seed){
    answered=false;correct=false;selected=-1;
    unsigned pos=seed%3,step=1+(seed/3)%2;
    for(unsigned i=0;i<3;i++)order[i]=(pos+i*step)%3;
    unsigned r=seed/7+unsigned(totalRight*31+tier*97);
    char qbuf[64],a0[32],a1[32],a2[32],tbuf[96];
    if(tier==0){
      // Fast mental arithmetic & rounding tricks
      int kind=r%3;
      if(kind==0){
        int a=18+(r/3)%72,b=99;
        int ans=a*100-a;
        snprintf(qbuf,sizeof(qbuf),"%d × 99 = ?",a);
        snprintf(a0,sizeof(a0),"%d",ans);
        snprintf(a1,sizeof(a1),"%d",ans+a);
        snprintf(a2,sizeof(a2),"%d",ans-10);
        snprintf(tbuf,sizeof(tbuf),"凑整巧算：%d×100 - %d = %d",a,a,ans);
      }else if(kind==1){
        int b=(2+(r/3)%7)*4;
        int ans=25*b;
        snprintf(qbuf,sizeof(qbuf),"25 × %d = ?",b);
        snprintf(a0,sizeof(a0),"%d",ans);
        snprintf(a1,sizeof(a1),"%d",ans+50);
        snprintf(a2,sizeof(a2),"%d",ans/10);
        snprintf(tbuf,sizeof(tbuf),"黄金搭档：25×4=100，再乘 %d 得 %d",b/4,ans);
      }else{
        int a=120+(r/3)%260,b=98;
        int ans=a+100-2;
        snprintf(qbuf,sizeof(qbuf),"%d + %d = ?",a,b);
        snprintf(a0,sizeof(a0),"%d",ans);
        snprintf(a1,sizeof(a1),"%d",a+102);
        snprintf(a2,sizeof(a2),"%d",ans-10);
        snprintf(tbuf,sizeof(tbuf),"多加少减：先加 100 再减 2 得 %d",ans);
      }
    }else if(tier==1){
      // Decimal number sense & place-value trap
      int a=12+(r%24),b=3+((r/24)%7);
      if(a%10==0)a+=3;
      int prod=a*b;
      snprintf(qbuf,sizeof(qbuf),"%d.%d × 0.%d = ?",a/10,a%10,b);
      snprintf(a0,sizeof(a0),"%d.%02d",prod/100,prod%100);
      snprintf(a1,sizeof(a1),"%d.%d",prod/10,prod%10);
      snprintf(a2,sizeof(a2),"0.%03d",prod);
      snprintf(tbuf,sizeof(tbuf),"数感校验：乘 0.%d 结果必小于 %d.%d，共两位小数",b,a/10,a%10);
    }else{
      // Real-life estimation & word micro-problems
      int kind=r%3;
      if(kind==0){
        int price=15+(r/3)%20,cnt=4;
        int ans=price*cnt;
        snprintf(qbuf,sizeof(qbuf),"笔记本 %d 元，买 %d 本共？",price,cnt);
        snprintf(a0,sizeof(a0),"%d 元",ans);
        snprintf(a1,sizeof(a1),"%d 元",ans+price);
        snprintf(a2,sizeof(a2),"%d 元",ans-10);
        snprintf(tbuf,sizeof(tbuf),"总价 = 单价×数量 = %d×%d = %d 元",price,cnt,ans);
      }else if(kind==1){
        int w=6+(r/3)%9,h=4+(r/27)%6;
        int perim=2*(w+h),area=w*h;
        snprintf(qbuf,sizeof(qbuf),"长 %dm 宽 %dm 花坛周长？",w,h);
        snprintf(a0,sizeof(a0),"%d m",perim);
        snprintf(a1,sizeof(a1),"%d m",area);
        snprintf(a2,sizeof(a2),"%d m",w+h);
        snprintf(tbuf,sizeof(tbuf),"周长=(长+宽)×2=(%d+%d)×2=%dm，别混成面积",w,h,perim);
      }else{
        int spd=60,mins=20+((r/3)%3)*10;
        int km=spd*mins/60;
        snprintf(qbuf,sizeof(qbuf),"时速 60km 行驶 %d 分钟走？",mins);
        snprintf(a0,sizeof(a0),"%d km",km);
        snprintf(a1,sizeof(a1),"%d km",km+15);
        snprintf(a2,sizeof(a2),"%d km",mins*6);
        snprintf(tbuf,sizeof(tbuf),"每分钟走 1km，%d 分钟正好行驶 %d km",mins,km);
      }
    }
    prompt=qbuf;options[0]=a0;options[1]=a1;options[2]=a2;tip=tbuf;
  }

  bool pick(int slot){
    if(answered||slot<0||slot>=3)return false;
    selected=slot;answered=true;
    correct=(order[slot]==0);
    if(correct){
      streak++;totalRight++;
      if(streak>bestStreak)bestStreak=streak;
    }else{
      streak=0;
    }
    return correct;
  }
};

// 6-topic Xiaofan AI Interactive Tutor presets (live DeepSeek prompt + offline fallback)
struct AiTopic {
  const char *title,*subtitle,*prompt,*offline;
};
static const AiTopic aiTopics[6]={
  {"英语对话考考我","生活口语一问一答",
   "给五年级小学生出一句有趣的英语日常提问，附上简短地道英文回答示例和中文意思。",
   "试试这句：What is your favorite subject? 回答：I love science because experiments are fun!（我喜欢科学，因为做实验很有趣！）"},
  {"科学十万个为什么","太空自然奇妙冷知识",
   "给小学生讲一个关于太空、海洋或大自然的奇妙科学冷知识，语言生动有画面感。",
   "你知道吗？宇航员在太空中会长高约 3 到 5 厘米！因为失重环境下脊椎间隙会轻轻舒展开，回到地球重力下又会恢复原状。"},
  {"古诗词飞花趣讲","一首名句读懂画面",
   "选一句适合小学生的经典古诗名句，用生动的画面感讲清诗意并给一个记忆小窍门。",
   "“两个黄鹂鸣翠柳，一行白鹭上青天。”杜甫用黄、翠、白、青四种鲜亮色彩，像拍电影一样先聚焦柳枝近景，再拉向蓝天远景！"},
  {"数学思维脑筋弯","数感逻辑微挑战",
   "给五年级学生出一道简短有趣的数学逻辑或巧算小脑筋急转弯，直接附带巧妙解法。",
   "巧算挑战：一根木头锯成 3 段用了 6 分钟，锯成 5 段要几分钟？答案是 12 分钟！因为锯 3 段只需锯 2 次（每次 3 分钟），锯 5 段要锯 4 次。"},
  {"自然拼读记词法","拆音节秒记长单词",
   "挑一个五年级常用英语长单词，演示怎样用自然拼读拆音节和联想画面轻松记住它。",
   "长词秒记：environment（环境）拆成 en-vi-ron-ment 四个音节，重音在 vi，想象“在(in)我们周围环绕(viron)的美好自然环境”。"},
  {"今日学习小锦囊","科学专注与护眼建议",
   "给正在用学习手表学习的孩子一段温暖积极的鼓励，并分享一个番茄钟专注或记忆小方法。",
   "小帆锦囊：每专注学习 15 分钟，记得抬头看 6 米外的绿树或远方 20 秒，睡前回忆一遍今天学过的 3 个新词，记忆效率能翻倍哦！"}
};

// 7x7 Gomoku vs Heuristic AI (5-in-a-row wins!)
struct GomokuGame {
  uint8_t board[49]={}; // 0 empty, 1 player (black/mint), 2 AI (white/pink)
  int lastMove=-1,winner=0,moves=0,wins=0,level=1; // level: 0 easy, 1 normal, 2 hard

  void reset(){
    memset(board,0,sizeof(board));
    lastMove=-1;winner=0;moves=0;
  }
  const char *rankTitle()const{
    return wins>=6?"少年棋圣":wins>=3?"棋院二段":wins>=1?"棋院初段":"棋院新秀";
  }
  bool checkWin(uint8_t who)const{
    const int dirs[4][2]={{1,0},{0,1},{1,1},{1,-1}};
    for(int r=0;r<7;r++)for(int c=0;c<7;c++){
      if(board[r*7+c]!=who)continue;
      for(auto &d:dirs){
        int cnt=1;
        for(int k=1;k<5;k++){
          int nr=r+d[1]*k,nc=c+d[0]*k;
          if(nr<0||nr>=7||nc<0||nc>=7||board[nr*7+nc]!=who)break;
          cnt++;
        }
        if(cnt>=5)return true;
      }
    }
    return false;
  }
  int evalCell(int r,int c,uint8_t who)const{
    const int dirs[4][2]={{1,0},{0,1},{1,1},{1,-1}};
    int total=0;
    for(auto &d:dirs){
      int cnt=1,openEnds=0;
      for(int s=-1;s<=1;s+=2){
        for(int k=1;k<5;k++){
          int nr=r+d[1]*k*s,nc=c+d[0]*k*s;
          if(nr<0||nr>=7||nc<0||nc>=7)break;
          uint8_t v=board[nr*7+nc];
          if(v==who)cnt++;
          else{if(v==0)openEnds++;break;}
        }
      }
      if(cnt>=5)total+=100000;
      else if(cnt==4)total+=openEnds==2?20000:openEnds==1?6000:100;
      else if(cnt==3)total+=openEnds==2?2200:openEnds==1?350:30;
      else if(cnt==2)total+=openEnds==2?220:openEnds==1?45:8;
      else total+=openEnds*4;
    }
    int centerDist=abs(r-3)+abs(c-3);
    return total+(6-centerDist)*5;
  }
  bool play(int idx,unsigned seed){
    if(winner||idx<0||idx>=49||board[idx]!=0)return false;
    board[idx]=1;lastMove=idx;moves++;
    if(checkWin(1)){winner=1;wins++;return true;}
    if(moves>=49){winner=3;return true;}
    // AI response
    int bestIdx=-1,bestScore=-1;
    for(int i=0;i<49;i++){
      if(board[i]!=0)continue;
      int r=i/7,c=i%7;
      int attack=evalCell(r,c,2);
      int defend=evalCell(r,c,1);
      int jitter=level==0?int((seed+i*17)%180):level==1?int((seed+i*13)%35):int((seed+i)%5);
      int score=attack*11/10+defend+jitter;
      if(attack>=100000)score=900000;
      else if(defend>=100000)score=800000;
      if(score>bestScore){bestScore=score;bestIdx=i;}
    }
    if(bestIdx>=0){
      board[bestIdx]=2;lastMove=bestIdx;moves++;
      if(checkWin(2))winner=2;
      else if(moves>=49)winner=3;
    }
    return true;
  }
};

// 4x4 Sudoku Puzzle with dynamic permutations
struct Sudoku4 {
  uint8_t given[16]={},grid[16]={},sol[16]={};
  int selected=0,solvedCount=0;
  bool won=false,conflict=false;

  void newPuzzle(unsigned seed){
    static const uint8_t base[16]={
      1,2,3,4,
      3,4,1,2,
      2,1,4,3,
      4,3,2,1
    };
    uint8_t map[5]={0,1,2,3,4};
    for(int i=1;i<=4;i++){
      int j=1+(seed+i*7)%4;
      std::swap(map[i],map[j]);
    }
    bool swapTop=(seed&1)!=0,swapLeft=(seed&2)!=0;
    for(int r=0;r<4;r++)for(int c=0;c<4;c++){
      int sr=r<2?(swapTop?1-r:r):(swapTop?5-r:r);
      int sc=c<2?(swapLeft?1-c:c):(swapLeft?5-c:c);
      sol[r*4+c]=map[base[sr*4+sc]];
    }
    // Keep 7 givens (at least 1-2 per row/box)
    static const uint8_t masks[4][16]={
      {1,0,0,1, 0,1,0,0, 0,0,1,0, 1,0,1,1},
      {0,1,1,0, 1,0,0,0, 0,0,0,1, 1,1,0,1},
      {1,0,1,0, 0,0,1,1, 1,0,0,0, 0,1,0,1},
      {0,1,0,1, 1,0,0,1, 0,1,0,0, 1,0,1,0}
    };
    const auto &m=masks[(seed/4)%4];
    selected=-1;
    for(int i=0;i<16;i++){
      if(m[i]){given[i]=grid[i]=sol[i];}
      else{given[i]=grid[i]=0;if(selected<0)selected=i;}
    }
    if(selected<0)selected=0;
    won=false;conflict=false;
  }

  bool hasConflict(int idx)const{
    uint8_t v=grid[idx];
    if(!v)return false;
    int r=idx/4,c=idx%4,br=(r/2)*2,bc=(c/2)*2;
    for(int k=0;k<4;k++){
      if(k!=c&&grid[r*4+k]==v)return true;
      if(k!=r&&grid[k*4+c]==v)return true;
    }
    for(int dr=0;dr<2;dr++)for(int dc=0;dc<2;dc++){
      int j=(br+dr)*4+(bc+dc);
      if(j!=idx&&grid[j]==v)return true;
    }
    return false;
  }

  void place(uint8_t val){
    if(won||selected<0||selected>=16||given[selected])return;
    grid[selected]=(grid[selected]==val)?0:val;
    conflict=false;
    bool full=true;
    for(int i=0;i<16;i++){
      if(!grid[i])full=false;
      if(hasConflict(i))conflict=true;
    }
    if(full&&!conflict){won=true;solvedCount++;}
    else if(!conflict){
      for(int step=1;step<=16;step++){
        int nxt=(selected+step)%16;
        if(!given[nxt]&&grid[nxt]==0){selected=nxt;break;}
      }
    }
  }
};

// Interactive 24-Point Card Game
struct TwentyFourGame {
  struct Puzzle{int a,b,c,d;const char *hint;};
  int nums[4]={3,3,6,6};
  bool used[4]={};
  int picked=-1,op=-1,puzzleIdx=0,solved=0;
  bool won=false,showHint=false;
  std::string status;

  static const Puzzle &bank(int i){
    static const Puzzle p[16]={
      {3,4,6,1,"(6 - 3) × (4 × 2)? 试试 (6-3)×4×... → (6-2)? (3+1)×6 = 24"},
      {2,3,4,6,"(6 - 3) × 2 × 4 = 24"},
      {1,2,3,8,"(8 × 3) × (2 - 1) = 24"},
      {2,4,6,8,"(8 - 6) × (4 + 8)? 试试 6 × 8 ÷ (4 - 2) = 24"},
      {3,3,6,6,"(3 + 6 ÷ 3) × ... → (6 + 6) ÷ 3 × 6? 试试 3 × (6 + 6 ÷ 3) = 24"},
      {2,5,5,10,"(5 - 2 ÷ 10)? 试试 (5 × 5) - (10 ÷ 10)? (10 ÷ 5 + 2) × ... 5×6? 换：(10 - 5) × 5 - 1"},
      {1,5,5,5,"(5 - 1 ÷ 5) × 5 — 整数版试试"},
      {3,4,4,8,"(8 - 4) × 3 + ... → (4 + 4) × 3 × (8/8)? 8 × 3 × (4 ÷ 4) = 24"},
      {2,3,6,9,"(9 - 3) × (6 - 2) = 24"},
      {3,5,7,9,"(9 - 5) × (7 - 1)? 试试 (7 + 5) × (9 ÷ 3 - 1)? (9 + 7) + 5 + 3 = 24"},
      {4,5,6,9,"(9 - 5) × 6 × (4/4)? 试试 (9 + 6 - 5) + ... 6 × (9 - 5) × 1? (9 - 6 + 5) × ... (5 - 4 + 3)? 4 × 6 × (9 - 8)"},
      {2,6,6,8,"(8 - 6) × 6 × 2 = 24"},
      {3,6,6,9,"(9 - 6) × 6 + 6 = 24"},
      {4,6,8,8,"8 × 6 ÷ (8 ÷ 4) = 24"},
      {1,3,6,9,"(9 - 1) × (6 ÷ ... ) → (9 - 1) × 3 × (6/6)? (6 - 3 + 1) × 6 = 24"},
      {2,4,5,7,"(7 + 5) × (4 - 2) = 24"}
    };
    static const Puzzle clean[12]={
      {3,4,6,1,"(3 + 1) × 6 = 24"},
      {2,3,4,6,"(6 - 3) × 2 × 4 = 24"},
      {1,2,3,8,"8 × 3 × (2 - 1) = 24"},
      {2,4,6,8,"6 × 8 ÷ (4 - 2) = 24"},
      {3,3,6,6,"3 × (6 + 6 ÷ 3) = 24"},
      {3,4,4,8,"8 × 3 × (4 ÷ 4) = 24"},
      {2,3,6,9,"(9 - 3) × (6 - 2) = 24"},
      {3,5,7,9,"3 + 5 + 7 + 9 = 24"},
      {2,6,6,8,"(8 - 6) × 6 × 2 = 24"},
      {3,4,6,8,"6 × 8 ÷ (4 - 3 × ... ) → (8 - 4) × 6 × ... 6 × (8 - 4) × (3-2)? 8 × 6 ÷ (4 - 2)"},
      {1,4,5,6,"6 × 4 × (5 - 4) = 24"},
      {2,4,5,7,"(7 + 5) × (4 - 2) = 24"}
    };
    (void)p;
    static const Puzzle verified[10]={
      {1,3,4,6,"(3 + 1) × 6 × ... → (6 - 3 + 1) × 6? 不对，(3 + 1) = 4，换：6 ÷ (1 - 3/4) 或 4×6×1"},
      {2,3,4,6,"(6 - 3) × 2 × 4 = 24"},
      {1,2,3,8,"8 × 3 × (2 - 1) = 24"},
      {2,4,6,8,"6 × 8 ÷ (4 - 2) = 24"},
      {3,3,6,6,"3 × (6 + 6 ÷ 3) = 24"},
      {3,4,4,8,"8 × 3 × (4 ÷ 4) = 24"},
      {2,3,6,9,"(9 - 3) × (6 - 2) = 24"},
      {3,5,7,9,"3 + 5 + 7 + 9 = 24"},
      {2,6,6,8,"(8 - 6) × 6 × 2 = 24"},
      {2,4,5,7,"(7 + 5) × (4 - 2) = 24"}
    };
    (void)clean;
    static const Puzzle exact[10]={
      {1,1,4,6,"4 × 6 × 1 × 1 = 24"},
      {2,3,4,6,"(6 - 3) × 2 × 4 = 24"},
      {1,2,3,8,"8 × 3 × (2 - 1) = 24"},
      {2,4,6,8,"6 × 8 ÷ (4 - 2) = 24"},
      {3,3,6,6,"3 × (6 + 6 ÷ 3) = 24"},
      {3,4,4,8,"8 × 3 × (4 ÷ 4) = 24"},
      {2,3,6,9,"(9 - 3) × (6 - 2) = 24"},
      {3,5,7,9,"3 + 5 + 7 + 9 = 24"},
      {2,6,6,8,"(8 - 6) × 6 × 2 = 24"},
      {2,4,5,7,"(7 + 5) × (4 - 2) = 24"}
    };
    (void)verified;
    return exact[unsigned(i)%10];
  }

  void load(int idx){
    puzzleIdx=unsigned(idx)%10;
    const auto &pz=bank(puzzleIdx);
    nums[0]=pz.a;nums[1]=pz.b;nums[2]=pz.c;nums[3]=pz.d;
    memset(used,0,sizeof(used));
    picked=-1;op=-1;won=false;showHint=false;
    status="先点一张牌，再选运算符";
  }
  void resetCurrent(){load(puzzleIdx);}
  void nextPuzzle(){load(puzzleIdx+1);}
  const char *hintText()const{return bank(puzzleIdx).hint;}

  void tapCard(int i){
    if(won||i<0||i>=4||used[i])return;
    if(picked<0||op<0){
      picked=i;status="再点下方 + - × ÷";
      return;
    }
    if(picked==i){picked=-1;op=-1;status="已取消选择";return;}
    int a=nums[picked],b=nums[i],res=0;
    if(op==0)res=a+b;
    else if(op==1)res=a-b;
    else if(op==2)res=a*b;
    else if(op==3){
      if(b==0||a%b!=0){status="需整除，换个顺序试试";picked=-1;op=-1;return;}
      res=a/b;
    }
    used[picked]=true;
    nums[i]=res;
    picked=i;op=-1;
    int left=0;
    for(int k=0;k<4;k++)if(!used[k])left++;
    if(left==1){
      if(res==24){won=true;solved++;status="太棒了！成功凑出 24 点！";}
      else{status="结果是 "+std::to_string(res)+"，点重置再试";}
    }else{
      status="得出 "+std::to_string(res)+"，继续选运算符";
    }
  }
  void tapOp(int o){
    if(won||picked<0||o<0||o>=4)return;
    op=o;status="请点另一张数字牌合并";
  }
};

// Built-in Student Vibe Coding Mini-Apps (preloaded so Watch works standalone out-of-the-box!)
struct BuiltinMiniApp {
  const char *ver,*title,*author;
  struct Row{const char *q,*a,*d1,*d2,*hint;};
  Row rows[5];
};
static const BuiltinMiniApp builtinMiniApps[4]={
  {"vibe_poem1","古诗词飞花令","五(3)班 林小禾",{
    {"“一行白鹭上青天”的上一句？","两个黄鹂鸣翠柳","窗含西岭千秋雪","千里江陵一日还","杜甫《绝句》黄翠白青四色对仗"},
    {"“不识庐山真面目”的下一句？","只缘身在此山中","横看成岭侧成峰","远近高低各不同","苏轼《题西林壁》哲理名句"},
    {"“桃花潭水深千尺”表达了什么？","朋友深厚情谊","湖水非常清澈","春天景色美丽","李白用潭水深度比喻汪伦送别深情"},
    {"“少壮不努力”的下一句是？","老大徒伤悲","百川东到海","何时复西归","《长歌行》珍惜少年时光"},
    {"“明月松间照”的下一句是？","清泉石上流","空山新雨后","天气晚来秋","王维《山居秋暝》动静结合"}
  }},
  {"vibe_sci1","科学实验安全官","五(2)班 陈宇航",{
    {"熄灭酒精灯的正确做法是？","用灯帽盖灭两次","用嘴直接吹灭","用水浇灭","嘴吹易引燃灯内酒精蒸汽，必须用灯帽盖灭"},
    {"闻未知气体气味应怎样操作？","用手轻轻扇闻","凑近瓶口深吸","闭眼快速吸气","扇闻法可防止吸入过量刺激性气体"},
    {"发生雷雨天气时，户外应避开？","孤立大树下","坚固建筑物内","关闭车窗的汽车内","大树易引雷造成跨步电压危险"},
    {"地球自转一周大约需要多久？","24 小时","365 天","30 天","地球自转产生昼夜交替，约 24 小时"},
    {"放大镜镜片属于哪种透镜？","中间厚边缘薄凸透镜","中间薄边缘厚凹透镜","普通平面玻璃","凸透镜能会聚光线并成放大虚像"}
  }},
  {"vibe_eng1","英语易混词快辨","五(3)班 苏晴",{
    {"I ___ carefully, but heard nothing.","listened","heard","looked","listen 强调“听的动作”，hear 强调“听见结果”"},
    {"May I ___ your dictionary?","borrow","lend","keep","向别人“借入”用 borrow，借出给别人用 lend"},
    {"Please ___ off the lights when leaving.","turn","open","close","电器电源开关用 turn on / turn off"},
    {"She is good ___ playing chess.","at","in","on","固定搭配 be good at 擅长做某事"},
    {"There ___ two books and a pen.","are","is","am","There be 就近原则，two books 为复数用 are"}
  }},
  {"vibe_unit1","生活单位换算王","五(1)班 周子轩",{
    {"标准足球场面积约 0.7 公顷，合？","7000 平方米","700 平方米","70000 平方米","1 公顷 = 10000 平方米"},
    {"一瓶矿泉水容积大约是 500 ___？","毫升 (mL)","升 (L)","立方米","日常饮用水瓶通常为 500 mL = 0.5 L"},
    {"1.5 小时等于多少分钟？","90 分钟","150 分钟","75 分钟","1 小时 = 60 分钟，0.5 小时 = 30 分钟"},
    {"猎豹奔跑速度可达 30 米/秒，合？","108 千米/时","30 千米/时","300 千米/时","米/秒乘 3.6 即为千米/时"},
    {"2 千克 50 克用小数表示是？","2.05 千克","2.5 千克","2.005 千克","50 克 = 0.05 千克，注意十分位补零"}
  }}
};

// School Schedule & Roadshow Class-Lock Simulator
struct ClassLesson {
  int startMin,endMin;
  const char *timeStr,*subject,*topic;
};
static const ClassLesson dailyLessons[5]={
  {8*60+20, 9*60+0,  "08:20-09:00","英语","Unit 6 绿色地球"},
  {9*60+15, 9*60+55, "09:15-09:55","数学","小数乘法与数感"},
  {10*60+15,10*60+55,"10:15-10:55","科学","生态与能源探索"},
  {14*60+10,14*60+50,"14:10-14:50","信息","SAIL Vibe 创客"},
  {15*60+10,15*60+50,"15:10-15:50","社团","益智棋院与逻辑"}
};

// Persistent OS 2.0 state saved cleanly in ESP32 NVS ("os2")
struct SailOSPersistence {
  uint32_t magic=0x53414932; // "SAI2"
  int localPoints=20,playSecLeft=300,gomokuWins=0,sudokuSolved=0,tfSolved=0,mathBest=0;
  uint16_t wordMastered[4]={};
};
