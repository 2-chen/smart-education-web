#pragma once
#include "controls.h"
#include <cmath>
#include <cstring>
#include <algorithm>

// Draw the same RGB565 surface on the panel and in the desktop preview.
struct Face : Controls {
  using A=Action;
  PreferencesUI prefs;
  bool sound=true,wakeEnabled=false;
  MicState mic=MicState::Off;
  using Text=std::string;
  static constexpr int W=410,H=502;
  static constexpr unsigned bg=0x080911, white=0xffffff, pink=0xff96bf,
    soft=0x20212e, ink=0xdfe3fa, accent=0x5641cb, muted=0xadb0c7,
    mint=0x65efd0, apricot=0xffbb73, blue=0x85ceff, lilac=0xb2a7ff, red=0xff7979;
  uint16_t *pixels;
  Text time="--:--",ip,lock,status="离线体验",code;
  bool online=false,paired=false,playing=false,wifiScanning=false;
  struct WifiEntry{Text ssid;int rssi=0;bool open=false;};
  std::vector<WifiEntry> wifiList;
  int percent=-1;
  static uint16_t color(unsigned c){
    return ((c>>8)&0xf800)|((c>>5)&0x7e0)|((c>>3)&31);
  }
  void dot(int x,int y,unsigned c,int a=255){
    if(x<0||y<0||x>=W||y>=H||a<=0)return;
    uint16_t &p=pixels[y*W+x];
    if(a>=255){p=color(c);return;}
    int r=(((c>>16)&255)*a+((p>>8)&248)*(255-a))/255;
    int g=(((c>>8)&255)*a+((p>>3)&252)*(255-a))/255;
    int b=((c&255)*a+((p<<3)&248)*(255-a))/255;
    p=color((r<<16)|(g<<8)|b);
  }
  void line(int x,int y,int u,int v,unsigned c,int radius=2){
    int dx=u-x,dy=v-y,n=std::max(abs(dx),abs(dy));
    for(int i=0;i<=n;i++)
      for(int a=-radius;a<=radius;a++)for(int b=-radius;b<=radius;b++)
        if(a*a+b*b<=radius*radius)dot(x+a+i*dx/std::max(1,n),y+b+i*dy/std::max(1,n),c);
  }
  void arc(int x,int y,int r,float angle,unsigned c){
    for(int i=-r-3;i<=r+3;i++)for(int j=-r-3;j<=r+3;j++){
      if(angle<3.14f && (i<0||abs(j)>i*angle))continue;
      float d=std::fabs(std::sqrt(float(i*i+j*j))-r);
      dot(x+i,y+j,c,int((2.6f-d)*255));
    }
  }
  static uint32_t decode(const char *&p){
    unsigned a=uint8_t(*p++);
    if(a<128)return a;
    int n=a>=240?3:a>=224?2:1;
    a&=0x7f>>(n+1);
    while(n-- && (*p&0xc0)==0x80)a=a*64+(uint8_t(*p++)&63);
    return a;
  }
  int run(const Text &s,int x,int y,int size,unsigned c,bool paint){
    const auto *font=size==23?glyphs23:size==29?glyphs29:size==38?glyphs38:glyphs48;
    const auto *mask=size==23?mask23:size==29?mask29:size==38?mask38:mask48;
    const auto *end=font+sizeof(glyphs23)/sizeof(Glyph);
    int w=0;
    for(const char *p=s.c_str();*p;){
      unsigned codepoint=decode(p);
      auto g=std::lower_bound(font,end,codepoint,[](const Glyph& a,unsigned b){return a.code<b;});
      if((g==end||g->code!=codepoint)&&size==23&&codepoint>=0x4e00&&codepoint<0xa000){
        auto last=hanCodes+sizeof(hanCodes)/sizeof(*hanCodes);
        auto k=std::lower_bound(hanCodes,last,codepoint);
        if(k!=last&&*k==codepoint){
          const char *bits=hanBits+72*(k-hanCodes);
          if(paint)for(int j=0;j<24;j++)for(int i=0;i<24;i++)
            if(bits[j*3+i/8]&(128>>(i%8)))dot(x+w+i,y-12+j,c);
          w+=24;continue;
        }
      }
      if(g==end||g->code!=codepoint)g=font+('?'-32);
      if(paint)for(int j=0;j<g->h;j++)for(int i=0;i<g->w;i++)
        dot(x+w+g->x+i,y+size*37/100+g->y+j,c,mask[g->offset+j*g->w+i]);
      w+=g->advance;
    }
    return w;
  }
  void label(const Text &s,int y,int size=29,unsigned c=white,int x=205,int maxWidth=370){
    int w=run(s,0,0,size,c,false);
    if(w>maxWidth&&size>23){label(s,y,size==48?38:size==38?29:23,c,x,maxWidth);return;}
    run(s,x-w/2,y,size,c,true);
  }
  void tile(int x,int y,int w,int h,int r,unsigned fill){
    for(int j=-h/2;j<h/2;j++){
      float dy=std::max(0.f,std::fabs(j+.5f)-h/2+r);
      float span=w/2-r+std::sqrt(r*r-dy*dy);
      int b=int(span);
      std::fill_n(pixels+(y+j)*W+x-b,2*b,color(fill));
      dot(x-b-1,y+j,fill,int((span-b)*255));
      dot(x+b,y+j,fill,int((span-b)*255));
    }
  }
  void example(Text text,int center=304){
    auto gap=text.find(' ');
    size_t best=0;
    while(gap!=Text::npos){
      if(!best||abs(int(gap*2)-int(text.size()))<abs(int(best*2)-int(text.size())))best=gap;
      gap=text.find(' ',gap+1);
    }
    if(run(text,0,0,23,white,false)<=348||!best)label(text,center,23,ink);
    else{
      label(text.substr(0,best),center-17,23,ink);
      label(text.substr(best+1),center+17,23,ink);
    }
  }
  void disc(int x,int y,int r,unsigned c){
    tile(x,y,2*r,2*r,r,c);
  }
  void chevron(int x,int y,int d,unsigned c,int size=9){
    line(x-d*size/2,y-size,x+d*size/2,y,c,3);
    line(x+d*size/2,y,x-d*size/2,y+size,c,3);
  }
  void tick(int x,int y,unsigned c,int u=5){
    line(x-u*2,y,x-u/2,y+u*3/2,c,3);
    line(x-u/2,y+u*3/2,x+u*2,y-u*3/2,c,3);
  }
  void wave(int x,int y,unsigned c){
    for(int i=-2;i<=2;i++){
      int h=(i==0?15:abs(i)==2?4:9)+(playing?(i%2?6:-3):0);
      line(x+i*8,y-h,x+i*8,y+h,c,2);
    }
  }
  void gear(int x,int y,unsigned c){
    arc(x,y,12,3.15,c);disc(x,y,4,c);
    for(int i=0;i<8;i++){
      float a=i*.7854f;
      line(x+int(12*cosf(a)),y+int(12*sinf(a)),x+int(17*cosf(a)),y+int(17*sinf(a)),c,2);
    }
  }
  void wifi(int x,int y,unsigned c){
    disc(x,y+9,4,c);
    for(int r:{12,21})for(int i=-16;i<=16;i++){
      float a=i*.05f;
      disc(x+int(sinf(a)*r),y+9-int(cosf(a)*r),2,c);
    }
  }
  void button(A a,const Text &s,int y,int w=306,unsigned fill=accent,int x=205,int h=78,unsigned fg=white){
    tile(x,y,w,h,h/2,fill);
    label(s,y,29,fg,x,w-20);
    add(a,x,y,w,h);
  }
  void top(const Text &title,const Text &detail="",unsigned tone=white,bool enabled=true){
    if(enabled){
      disc(63,62,31,soft);chevron(61,62,-1,white,11);
      add(A::Back,63,60,92,90);
    }
    label(title,61,29,tone,205,detail.empty()?204:185);
    if(!detail.empty())label(detail,61,23,muted,333,84);
  }
  Calendar calendar;
  PolicyCache policy;
  int battery=-1,goal=14,flagCount=0,sailPoints=0,streakDays=0,streakFreezes=0;
  bool charging=false,model=false,cloudAi=false,streakToday=false,offlineReady=false;
  Text noticeId,noticeTitle,noticeBody;
  Text taskId,taskFrom,taskTitle;
  Text praiseId,praiseFrom,praiseText;
  bool hasInbox()const{return !praiseId.empty()||!noticeId.empty()||!taskId.empty();}
  bool portableOffline()const{
    int sec=calendar.valid()?calendar.seconds:-1;
    return paired&&!online&&offlineReady&&lock.empty()&&!policy.inBedtime(sec)&&!policy.inClassTime(sec)&&!policy.quotaExhausted();
  }
  void orbAt(int y,bool small){
    int w=small?82:196;
    const auto *art=small?miniOrb:orb;
    for(int j=0;j<w;j++){
      int cut=small?0:9;
      if(j>=cut&&j<w-cut)std::copy_n(art+j*w,w,pixels+W*(y-w/2+j)+205-w/2);
    }
  }
  void charge(int x,int y){
    unsigned c=battery<0?muted:charging?mint:battery<=15?red:white;
    tile(x,y,48,24,7,c);tile(x,y,44,20,5,bg);
    tile(x+27,y,4,10,2,c);
    if(battery>0){
      int w=std::max(4,battery*40/100)&~1;
      tile(x-20+w/2,y,w,16,std::min(4,w/2),c);
    }
    label(battery<0?"--%":std::to_string(battery)+"%",y,23,c,x-63);
    if(charging){
      disc(x,y,9,bg);
      line(x+2,y-7,x-3,y,mint,1);line(x-3,y,x+3,y,mint,1);line(x+3,y,x-2,y+7,mint,1);
    }
  }
  void dial(const Study &s){
    const char *days[]={"日","一","二","三","四","五","六"};
    int date=calendar.date;
    Text day=calendar.valid()?std::to_string(date/100%100)+"月"+std::to_string(date%100)+"日 周"+days[calendar.weekday()]:"请用 USB 校时";
    label(day,47,23,ink,134,184);
    charge(316,47);
    int shift=calendar.valid()?((calendar.seconds/60)%5-2):0;
    int x=72+shift;
    for(char ch:time){
      int index=ch==':'?10:ch=='-'?11:ch-'0';
      int advance=ch==':'?30:59;
      for(int j=0;j<100;j++)for(int i=0;i<64;i++)
        dot(x+(advance-64)/2+i,66+j,0xffffff-0x010100*(std::max(0,j-38)/3),digits[j*768+index*64+i]);
      x+=advance;
    }
    bool progress=goal>0&&!blocked();
    orbAt(307,false);
    tile(205,194,274,44,22,0x16192a);
    arc(100,194,11,3.15f,0x394356);
    if(progress){
      float angle=6.283f*std::min(s.journal.done,unsigned(goal))/goal;
      for(float a=0;a<angle;a+=.05f)disc(100+int(std::round(11*sinf(a))),194-int(std::round(11*cosf(a))),2,mint);
    }
    label(progress?(calendar.valid()?"今日学习":"本次学习"):blocked()?"练习暂停":"等待同步",193,23,ink,171);
    add(A::Overview,205,192,282,58);
    chevron(321,194,1,muted,5);
    if(hasInbox()&&!blocked())disc(332,194,5,!praiseId.empty()?pink:mint);
    label(progress?std::to_string(std::min(s.journal.done,unsigned(goal)))+" / "+std::to_string(goal):"--",193,23,mint,267,96);
    if(dragHint!=A::None){
      const char *dest=dragHint==A::Overview?"学习一览":dragHint==A::AI?"小帆 AI":dragHint==A::Learn?"学习":"控制中心";
      tile(205,398,248,46,23,0x173333);
      label(Text("松开进入 · ")+dest,397,23,mint);
      if(mic==MicState::Listening)disc(65,398,5,mint);
    }else{
      label(mic==MicState::Listening?"小帆同学":"小帆 AI",401,29,white);
      if(mic==MicState::Listening)disc(129,403,5,mint);
      if(mic==MicState::Failed)disc(136,403,5,apricot);
    }
    add(A::AI,205,321,340,198);
    for(int i=0;i<2;i++){
      int center=i?274:136,sign=i?1:-1;
      tile(center,455,126,54,27,soft);
      line(center-40,455-4*sign,center-32,455+4*sign,i?blue:lilac);
      line(center-32,455+4*sign,center-24,455-4*sign,i?blue:lilac);
      label(i?"控制":"学习",454,23,ink,center+13);
      add(i?A::Center:A::Learn,center,455,132,68);
    }
    up=A::Learn;down=A::Center;left=A::AI;right=A::Overview;
  }
  void overview(const Study &s){
    top("学习一览",hasInbox()?"":time);
    if(hasInbox()&&!blocked()){
      tile(333,61,96,50,25,!praiseId.empty()?0x3f233f:0x1b3337);
      label(!praiseId.empty()?"点赞":"消息",60,23,!praiseId.empty()?pink:mint,333);
      add(A::Inbox,333,61,106,66);
    }
    bool known=goal>0;
    unsigned done=known?std::min(s.journal.done,unsigned(goal)):0;
    bool complete=known&&done==unsigned(goal);
    bool resume=s.suspended!=Page::Home;
    tile(205,190,364,170,42,0x112529);
    // Mint ring with a contrasting end point. Never round an incomplete day to 100%.
    disc(113,190,68,0x284444);disc(113,190,54,0x112529);
    if(done){
      float angle=6.2831853f*done/goal;
      ring(113,190,0,angle,mint,61,7);
      if(!complete)disc(113+int(std::round(61*sinf(angle))),190-int(std::round(61*cosf(angle))),5,white);
    }
    if(complete)tick(113,190,mint,11);
    else label(known?std::to_string(100*done/goal)+"%":"--",189,38,mint,113,104);
    label(calendar.valid()?"今日进度":"本次进度",141,23,mint,274);
    label(known?std::to_string(done)+" / "+std::to_string(goal):"--",188,38,white,274,168);
    Text sub=!known?"等待同步":complete?"目标达成":"还差 "+std::to_string(goal-done)+" 题";
    if(streakDays>0&&!complete)sub="连航 "+std::to_string(streakDays)+" 天 · "+sub;
    else if(streakDays>0&&complete)sub="连航 "+std::to_string(streakDays)+" 天 · 目标达成";
    if(!s.offlineQueue.empty())sub="离线待传 "+std::to_string(s.offlineQueue.size())+" 条";
    label(sub,235,23,ink,274,176);
    tile(205,377,364,180,42,0x211e37);
    bool ready=!paired||s.available;
    bool rest=complete&&!resume;
    bool hasCustomRest=rest&&!s.custom.cards.empty()&&!s.custom.done;
    Text title=resume?"练习还在这里":hasCustomRest?"专属微练":rest?"今天辛苦啦":"小帆建议";
    Text detail=resume?"从上次停下的地方继续":hasCustomRest?s.custom.title:rest?"放松一下眼睛吧":"先热身，练三题";
    if(!resume&&!rest&&ready){
      auto card=(paired?s.suggested:s.localPlan())[0];
      if(card.reason==1)detail="先订正平板错题";
      else if(card.reason==2||card.reason==5)detail="先复习一道错题";
      else if(card.reason==3)detail="先复习到期的题";
    }
    if(!ready&&!rest&&!resume)detail="从单科练习开始";
    label(title,321,23,lilac);
    label(detail,360,29,white,205,340);
    if(hasCustomRest)button(A::CustomDeck,"打开小工具",421,282,accent,205,64);
    else if(rest)button(A::ReturnDial,"回到表盘",421,282,soft,205,64);
    else if(resume)button(A::Resume,"继续练习",421,282,accent,205,64);
    else if(ready)button(A::Quick,"开始三题",421,282,accent,205,64);
    else button(A::Learn,"打开学习",421,282,accent,205,64);
  }
  void inbox(){
    top("家校动态");
    int y=148;
    if(!praiseId.empty()){
      tile(205,y,364,96,28,0x351e37);
      label(praiseFrom+"点赞鼓励",y-22,23,pink,132,210);
      label(praiseText,y+16,29,white,146,230);
      button(A::SeenPraise,"收下",y,92,accent,332,56);
      y+=112;
    }
    if(!taskId.empty()&&y<420){
      tile(205,y,364,96,28,0x1d233a);
      label(taskFrom+"任务",y-22,23,blue,120,190);
      label(taskTitle,y+16,23,white,146,230);
      button(A::DoneTask,"完成",y,92,accent,332,56);
      y+=112;
    }
    if(!noticeId.empty()&&y<420){
      tile(205,y,364,96,28,0x152d2f);
      label("学校通知 · "+noticeTitle,y-22,23,mint,146,230);
      label(noticeBody,y+16,23,ink,146,230);
      button(A::AckNotice,"收到",y,92,soft,332,56);
      y+=112;
    }
    if(y==148){
      label("暂时没有新消息",242,29,ink);
      label("老师任务、通知和家人鼓励会在这里出现",286,23,muted,205,350);
    }
  }
  void center(){
    top("控制中心");
    down=A::None;up=A::Back;
    tile(205,149,358,82,29,soft);
    wifi(68,149,ip.empty()?muted:mint);
    label(ip.empty()?"未连接":"已联网",149,23,ink,143);
    charge(329,149);add(A::Network,205,149,358,82);
    for(int i=0;i<2;i++){
      int x=i?297:113;
      bool on=i?prefs.silent:false;
      tile(x,267,172,126,34,on?0xf4e4ff:i?0x372438:0x373023);
      unsigned tone=on?0x4a1f58:i?pink:apricot;
      if(i){
        wave(x,245,tone);
        if(on)line(x-18,227,x+18,263,tone);
      }else{
        disc(x,245,12,apricot);
        for(int j=0;j<8;j++)disc(x+int(21*cosf(j*.7854f)),245+int(21*sinf(j*.7854f)),2,apricot);
      }
      const char* levels[]={"低","中","高"};
      label(i?(on?"静音开启":"声音开启"):Text("亮度 · ")+levels[prefs.light],296,23,on?bg:white,x);
      add(i?A::Silent:A::Brightness,x,267,172,126);
    }
    unsigned c=wakeEnabled?mint:lilac;
    tile(114,388,172,86,30,wakeEnabled?0x14362f:0x28223a);
    label("语音唤醒",387,29,c,114);
    add(A::WakePanel,114,388,172,86);
    button(A::Settings,"系统设置",388,172,soft,297,86);
    tile(205,466,92,6,3,muted);
  }
  void wakePanel(){
    top("语音与唤醒");
    orbAt(136,true);
    label("小帆同学",198,38);
    if(!sound||mic==MicState::Failed){
      label("麦克风或模型未就绪",248,23,apricot);
      label("请重启或检查固件",280,23,muted);
    }else{
      label("唤醒：小帆同学 · 练题支持离线指令",248,23,ink,205,360);
      label("下一题 / 再听一遍 / 给个提示 / 留到平板",280,23,muted,205,360);
    }
    button(A::RaiseWake,prefs.raiseWake?"抬腕亮屏 · 开启":"抬腕亮屏 · 关闭",338,298,prefs.raiseWake?0x14362f:soft,205,54,prefs.raiseWake?mint:ink);
    if(sound||wakeEnabled)
      button(A::ToggleWake,wakeEnabled?"关闭语音唤醒":"开启语音唤醒",416,298,wakeEnabled?soft:accent,205,66);
  }
  void assistant(const Study &s){
    bool resume=s.suspended!=Page::Home;
    auto card=s.recommendation[0];
    Text q=card.subject?maths[card.row][0]:english[card.row][0];
    if(s.page==Page::Model){
      top("小帆 AI");
      label(q,131,29,blue);
      if(s.asking){
        orbAt(223,true);label("小帆正在想…",306,29,ink);
      }else{
        Text row;int y=182;
        for(const char *p=s.explanation.c_str();*p;){
          auto from=p;decode(p);Text ch(from,p-from);
          if(run(row+ch,0,0,23,0,false)>340){
            label(row,y,23,ink);row.clear();y+=34;
            if(y>=380)break;
          }
          row+=ch;
        }
        if(y<380&&!row.empty())label(row,y,23,ink);
      }
      label(cloudAi?"DeepSeek AI 生成 · 请核对":"电脑 AI 生成 · 请核对",429,23,muted);
      return;
    }
    top("小帆 AI");
    if(s.page==Page::Guide){
      label(q,127,38);
      if(card.subject){
        label(s.step?"算出整数积，再除以 100":"先把两个因数都乘 10",196,29,mint);
        Text expr=timesQuiz[card.row][3];
        label(s.step?expr:expr.substr(0,expr.find('='))+"= ?",253,29,white);
      }else{
        label(s.step?Text("词义 · ")+english[card.row][1]:"从例句里猜一猜",185,29,mint);
        example(wordsQuiz[card.row][3],246);
      }
      if(model){
        button(A::Ask,"换种讲法",333,168,soft,114,68);
        button(A::Example,"举个例子",333,168,soft,296,68);
      }
      button(s.step?A::Guided:A::Step,s.step?"去练习":"下一步",424);
      return;
    }
    orbAt(142,true);
    bool miss=card.reason==1||card.reason==2||card.reason==5;
    label(resume?"接着上次的题目吧":miss?"这道错题，我们一起看":card.reason==3?"到时间复习这道题了":card.subject?"今天先练小数乘法":"今天先练英语单词",209,29,ink);
    label(q,270,38,card.subject?blue:pink);
    button(A::Guide,"给我一个提示",350,318,soft);
    button(A::Guided,resume?"继续练习":"带我练三题",435,300,accent,205,72);
  }
  void home(const Study &s){
    down=A::Back;
    for(int y=0;y<36;y++)std::copy_n(sailMark+y*28,28,pixels+(y+26)*W+62);
    label(calendar.valid()?time:"SAIL",44,29,white,144);
    line(194,40,204,49,muted);line(204,49,214,40,muted);
    bool netLive=online||!ip.empty();
    if(netLive)wifi(258,46,mint);else disc(248,46,5,muted);
    label(online?"已连接":cloudAi?"AI 在线":!ip.empty()?"已联网":"离线体验",45,23,netLive?mint:muted,320);
    for(int y=0;y<192;y++)std::copy_n(sailSea+y*370,370,pixels+W*(78+y)+20);
    for(int y=0;y<124;y++)std::copy_n(subjectsArt+y*370,370,pixels+W*(283+y)+20);
    label("腕上三题",138,38,white,129);
    if(s.available||!paired){
      tile(120,206,146,56,28,0xffe8f1);
      for(int i=0;i<15;i++)line(78+i,197+i*2/3,78+i,215-i*2/3,0x462054,1);
      label(s.paused(2)?"继续":"开始",205,29,0x3b1b4b,137);
      add(A::Quick,205,174,370,192);
    }else label("需新版配对台",202,23,ink,129);
    for(int i=0;i<2;i++){
      int x=109+i*192;
      label(i?"小数乘法":"每日单词",376,29,white,x);
      if(s.paused(i)){
        disc(x+58,311,12,mint);
        for(int j=0;j<8;j++)line(x+55+j,306+j*2/3,x+55+j,316-j*2/3,bg,1);
      }
      add(i?A::Times:A::Words,x,345,178,124);
    }
    add(A::Back,205,41,282,64);
    button(A::Focus,"专注",449,104,0x152d2f,71,68,mint);
    button(A::Settings,"系统设置",449,146,soft,205,68,ink);
    if(!s.custom.cards.empty()){
      button(A::CustomDeck,"小工具",449,104,0x1a2c3d,339,68,blue);
      if(s.custom.hasProgress())disc(376,431,5,mint);
    }else if(hasInbox()){
      button(A::Inbox,!praiseId.empty()?"点赞":"消息",449,104,!praiseId.empty()?0x351e37:0x23203b,339,68,!praiseId.empty()?pink:lilac);
    }
  }
  void focusPage(const Study &s){
    const auto &f=s.focus;
    top("腕上专注",sailPoints>0?std::to_string(sailPoints)+"分":"");
    int total=f.minutes*60;
    float pct=total>0?float(total-f.remaining)/total:0.f;
    ring(205,205,0,6.283f,soft,76,8);
    if(pct>0.f)ring(205,205,0,6.283f*pct,f.finished?mint:blue,76,8);
    char buf[16];
    snprintf(buf,sizeof(buf),"%02d:%02d",f.remaining/60,f.remaining%60);
    label(f.finished?"完成!":buf,192,38,f.finished?mint:white);
    label(f.finished?"远眺护眼 20 秒":f.running?"专注学习中…":"准备专注 "+std::to_string(f.minutes)+" 分钟",240,23,f.finished?mint:ink);
    if(!f.running&&!f.finished){
      button(A::FocusMin,"切换时长 · "+std::to_string(f.minutes)+" 分钟",332,296,soft,205,64);
    }else if(f.finished){
      label("已记录专注并累加航海积分",332,23,lilac);
    }else{
      label("完成后可兑换益智时长",332,23,muted);
    }
    button(A::FocusToggle,f.finished?"再来一次":f.running?"暂停":"开始专注",422,190,accent,126,72);
    button(A::FocusReset,"重置",422,124,soft,302,72);
  }
  void eyeRest(const Study &s){
    top("护眼休息");
    disc(205,176,58,0x112d2a);
    label(s.eyeRestSec>0?std::to_string(s.eyeRestSec)+"s":"OK",176,38,mint);
    label("小屏已连续使用 10 分钟",268,29,white,205,350);
    label("抬头看看远处，放松一下眼睛吧",312,23,ink,205,350);
    if(s.eyeRestSec<=0)button(A::EyeDone,"眼睛休息好啦",414,296,accent,205,72);
    else button(A::ReturnDial,"先回表盘",414,264,soft,205,68);
  }
  void customStudy(const Study &s){
    const auto &c=s.custom;
    if(c.cards.empty()){top("我的小工具");label("在 SAIL Studio 同步作品到手表",240,23,muted);return;}
    if(c.done){
      top(c.title);
      int total=std::max(1,int(c.cards.size()));
      ring(205,196,0,6.29f,soft);
      if(c.right+c.fixed>0)ring(205,196,0,6.29f*std::min(total,c.right+c.fixed)/total,lilac);
      if(c.right>0)ring(205,196,0,6.29f*c.right/total,mint);
      label(std::to_string(c.right)+"/"+std::to_string(c.cards.size()),178,38);
      label(c.retryIndices.empty()?"小工具完成":"首答正确",221,23,c.retryIndices.empty()?mint:muted);
      if(!c.retryIndices.empty()){
        disc(72,304,6,lilac);label("补对 "+std::to_string(c.fixed)+" 题",303,23,ink,141);
        disc(231,304,6,apricot);label("待练 "+std::to_string(int(c.retryIndices.size())-c.fixed)+" 题",303,23,ink,300);
      }
      button(A::TeachDone,s.taught?"已打卡":"讲给家人听",366,288,s.taught?0x14362f:accent,205,64,s.taught?mint:white);
      button(A::CustomDeck,"再练一遍",440,252,soft,205,60);
      return;
    }
    const auto &card=c.cards[c.index];
    unsigned headTone=c.retrying?apricot:blue;
    top(c.retrying?"错题再试":c.title,std::to_string(c.currentStep())+" / "+std::to_string(c.totalSteps()),headTone);
    bar(112,c.currentStep(),std::max(1,c.totalSteps()),headTone);
    if(!c.answered){
      label(card.q,170,29,white,205,360);
      for(int i=0;i<3;i++){
        int y=261+84*i;
        tile(205,y,352,74,28,soft);
        disc(72,y,22,c.retrying?0x412b1f:0x1d3954);
        label(Text(1,'A'+i),y,23,headTone,72);
        label(card.option(c.order[i]),y,29,white,222,244);
        add(static_cast<A>(int(A::ChoiceA)+i),205,y,352,74);
      }
    }else{
      unsigned tone=c.correct?mint:apricot;
      disc(205,170,33,c.correct?0x123731:0x412b1f);
      if(c.correct)tick(205,170,tone,8);
      else label("!",168,38,tone);
      tile(327,170,124,52,26,s.flagged?0x14362f:0x23203b);
      label(s.flagged?"已留平板":"留到平板",169,23,s.flagged?mint:lilac,327,114);
      if(!s.flagged)add(A::FlagTablet,327,170,128,60);
      label(c.correct?"答对了":"正确答案 · "+card.a,238,29,tone);
      label(card.hint.empty()?"核对思路再试下一题":card.hint,312,23,ink,205,346);
      button(A::Next,c.isLastStep()?"看结果":c.entersRetryNext()?"错题再试":"下一题",434,280,accent,205,72);
    }
  }
  void groupRow(A a,int y,const Text &text,unsigned c,bool on=false){
    tile(205,y,366,82,26,soft);
    tile(65,y,50,50,15,c);
    if(a==A::Network)wifi(65,y+1,bg);
    if(a==A::Silent){
      wave(65,y,bg);line(49,y-16,81,y+16,c,4);line(49,y-16,81,y+16,bg,2);
    }
    if(a==A::Motion){
      line(48,y,61,y,bg);line(55,y-9,63,y-9,bg);line(55,y+9,63,y+9,bg);
      chevron(74,y,1,bg,10);
    }
    if(a==A::Brightness){
      disc(65,y,9,bg);
      for(int i=0;i<8;i++)disc(65+int(17*cosf(i*.7854f)),y+int(17*sinf(i*.7854f)),2,bg);
    }
    label(text,y,29,white,106+run(text,0,0,29,0,false)/2);
    if(a==A::Network)chevron(349,y,1,muted);
    else if(a==A::Brightness){
      const char* levels[]={"低","中","高"};
      label(levels[prefs.light],y,23,ink,302);
      chevron(349,y,1,muted);
    }else{
      tile(330,y,80,46,23,on?0x31cc89:0x505266);
      disc(330+(on?17:-17),y,19,white);
    }
    add(a,205,y,366,82);
  }
  void settings(){
    top("系统设置");
    groupRow(A::Network,146,"连接与更新",blue);
    groupRow(A::Brightness,237,"屏幕亮度",apricot);
    groupRow(A::Silent,328,"静音练习",pink,prefs.silent);
    groupRow(A::Motion,419,"减弱动效",lilac,prefs.reduced);
  }
  void network(){
    top("连接与更新");
    tile(205,186,362,148,32,soft);
    unsigned c=ip.empty()?muted:mint;
    wifi(205,141,c);
    label(ip.empty()?"Wi-Fi 未连接":ip,185,29,white);
    label(status,228,23,c,205,340);
    button(A::WifiScan,"手表连网",334,172,accent,114,68);
    button(A::WifiSetup,"手机配网",334,172,0x1a2c3d,296,68,blue);
    if(!ip.empty()){
      button(A::Update,"无线更新",431,172,soft,114,68);
      button(A::Clear,"清除连接",431,172,0x361e2b,296,68,red);
    }else{
      button(A::Clear,"清除连接",431,262,0x361e2b,205,70,red);
    }
  }
  static const char *kbToken(int mode,int idx){
    static const char *const m0[28]={
      "1","2","3","4","5","6","7",
      "8","9","0","@",".","_","-",
      "!","#","$","%","&","*","+",
      "?","/","=",":","符","abc","ABC"
    };
    static const char *const m1[28]={
      "a","b","c","d","e","f","g",
      "h","i","j","k","l","m","n",
      "o","p","q","r","s","t","u",
      "v","w","x","y","z","ABC","123"
    };
    static const char *const m2[28]={
      "A","B","C","D","E","F","G",
      "H","I","J","K","L","M","N",
      "O","P","Q","R","S","T","U",
      "V","W","X","Y","Z","abc","123"
    };
    static const char *const m3[28]={
      "~","^","(",")","[","]","{",
      "}","<",">","|","\\","'","\"",
      ",",";","`","空",".","_","-",
      "!","@","#","$","123","abc","ABC"
    };
    if(idx<0||idx>=28)return "";
    return mode==1?m1[idx]:mode==2?m2[idx]:mode==3?m3[idx]:m0[idx];
  }
  void wifiListPage(const Study &s){
    top("选择 Wi-Fi");
    if(!wifiScanning){
      tile(338,61,96,50,25,0x1a2c3d);
      label("刷新",60,23,blue,338);
      add(A::WifiScan,338,61,104,64);
    }
    if(wifiScanning){
      wifi(205,210,blue);
      label("正在搜索 2.4G 网络…",272,29,ink);
      label("请稍候 1-2 秒",316,23,muted);
      return;
    }
    if(wifiList.empty()){
      wifi(205,204,muted);
      label("未找到 2.4G 网络",264,29,ink);
      label("请开启 2.4G 路由器或手机热点后点刷新",308,23,muted,205,356);
      return;
    }
    int total=int(wifiList.size());
    int start=(s.wifiPage*4>=total)?0:s.wifiPage*4;
    int shown=std::min(4,total-start);
    for(int i=0;i<shown;i++){
      const auto &item=wifiList[start+i];
      int y=144+i*76;
      tile(205,y,364,66,24,soft);
      unsigned sig=item.rssi>=-65?mint:item.rssi>=-78?blue:apricot;
      wifi(58,y,sig);
      label(item.ssid,y,29,white,186,200);
      label(item.open?"免密":"密码",y,23,item.open?mint:muted,318);
      chevron(358,y,1,muted,7);
      add(static_cast<A>(int(A::WifiPick0)+i),205,y,364,66);
    }
    if(total>4){
      button(A::WifiPage,"换一页 "+std::to_string(start/4+1)+"/"+std::to_string((total+3)/4),454,200,0x1d233a,205,54,blue);
    }else{
      label("仅支持 2.4 GHz 普通密码网络",456,23,muted,205,350);
    }
  }
  void wifiPassPage(const Study &s){
    disc(54,52,26,soft);chevron(52,52,-1,white,10);
    add(A::Back,54,52,80,72);
    label(s.wifiTarget.empty()?"输入密码":s.wifiTarget,52,23,blue,186,170);
    tile(338,52,108,54,27,accent);
    label("连接",51,23,white,338);
    add(A::WifiJoin,338,52,108,54);

    tile(162,118,268,52,20,0x16192a);
    if(s.wifiPass.empty()){
      label(s.wifiOpen?"免密网络，直接点连接":"点下方键盘输入密码",117,23,muted,162,246);
    }else{
      Text shown=s.wifiPass;
      while(shown.size()>1&&run(shown,0,0,23,0,false)>242)shown.erase(0,1);
      label(shown,117,29,white,162,246);
    }
    tile(348,118,78,52,20,0x361e2b);
    label("退格",117,23,red,348);
    add(A::KeyBack,348,118,78,52);

    for(int r=0;r<4;r++){
      int y=188+r*74;
      for(int c=0;c<7;c++){
        int idx=r*7+c;
        int x=43+c*54;
        const char *tok=kbToken(s.kbMode,idx);
        bool fn=strlen(tok)>1;
        tile(x,y,48,64,16,fn?0x28223a:soft);
        label(tok,y,fn?23:29,fn?lilac:white,x,44);
        add(static_cast<A>(int(A::Key00)+idx),x,y,48,64);
      }
    }
    const char *hints[]={
      "数字与符号 · 点 abc 切字母",
      "小写字母 · 点 123 切数字",
      "大写字母 · 点 abc 切小写",
      "更多符号 · 点 123 返回"
    };
    label(s.wifiHint.empty()?hints[s.kbMode&3]:s.wifiHint,472,23,s.wifiHint.empty()?muted:apricot,205,340);
  }
  void wifiSetup(){
    top("手机配网");
    tile(205,214,364,218,34,0x142433);
    wifi(205,142,blue);
    label("1. 手机连接手表热点",188,23,ink);
    label("SAIL-Watch",226,38,mint);
    label("2. 打开浏览器访问 192.168.4.1",272,23,white,205,344);
    label("选择 2.4G Wi-Fi 或手机热点",304,23,muted,205,344);
    button(A::Back,"停止配网",424,264,soft,205,72);
  }
  void update(){
    top("无线更新","",white,percent<0);
    label(ip,147,29,blue);
    if(percent<0){
      label("在电脑上输入更新码",207,23,muted);
      tile(205,274,366,86,26,soft);
      label(code,273,38,white,205,344);
      label("等待连接 · 3 分钟内有效",351,23,muted);
      button(A::Back,"取消",428,250,soft);
    }else{
      label(std::to_string(percent)+"%",238,48);
      bar(300,percent,100,blue);
      label("更新中，请保持供电",386,23,ink);
    }
  }
  void confirm(bool reset){
    unsigned tone=reset?red:apricot;
    disc(205,83,36,reset?0x381c2c:0x3e291c);
    label("!",81,48,tone);
    label(reset?"清除连接？":"切换练习？",164,38);
    label(reset?"将清除 Wi-Fi、学生绑定":"当前这一组将结束",220,23,ink);
    label(reset?"和本机离线记录":"已提交的成绩会保留",254,23,ink);
    button(reset?A::Erase:A::Replace,reset?"确认清除":"开始新练习",337,310,
           reset?0x461e2e:accent,205,76,reset?red:white);
    button(A::Back,"取消",428,264,soft);
  }
  void bar(int y,int n,int total,unsigned tone){
    tile(205,y,326,8,4,0x303044);
    if(n>0){
      int w=std::max(8,326*n/total)&~1;
      tile(42+w/2,y,w,8,4,tone);
    }
  }
  void header(const Study &s){
    bool result=s.page==Page::Result;
    int n=s.quick?s.done+s.retried-int(result):s.done-int(result);
    bool retry=s.quick&&n>=3;
    int total=retry?s.missed:s.limit;
    int current=(retry?n-3:n)+1;
    unsigned tone=retry?apricot:s.subject?blue:pink;
    const char *source[]={"新题","平板错题","手表错题","到期复习","巩固练习","错题回顾"};
    bool help=s.page==Page::Question;
    Text title=retry?"再试一次":s.quick?source[s.reason]:s.subject?"小数乘法":"每日单词";
    top(help?"":title,std::to_string(current)+" / "+std::to_string(total),tone,s.pending.empty());
    if(help){
      tile(203,61,172,58,29,0x242039);
      label("AI",60,23,lilac,147);
      label(title,60,23,tone,228);
      add(A::Help,203,61,176,80);
    }
    if(s.quick){
      int w=((326-(total-1)*10)/total)&~1;
      for(int i=0;i<total;i++)tile(205+(2*i+1-total)*(w+10)/2,112,w,8,4,i<current?tone:0x303044);
    }else bar(112,current,total,tone);
  }
  bool quiet()const{return prefs.silent||!sound;}
  void question(const Study &s){
    if(s.subject)label(s.side(0),169,48);
    else if(s.revealed||quiet()){
      label(s.side(0),169,38,white,quiet()?205:174,quiet()?365:285);
      if(!quiet()){
        disc(350,171,30,0x382239);
        wave(350,171,playing?mint:pink);
        add(A::Speak,350,171,84,85);
      }
    }else{
      tile(122,170,186,76,38,0x49213f);
      wave(69,170,playing?mint:pink);
      label(playing?"播放中":s.heard?"再听":"听发音",169,29,white,149);
      add(A::Speak,122,170,186,76);
      button(A::Reveal,"看单词",170,154,soft,304,76);
    }
    bool ready=s.subject||s.heard||s.revealed||quiet();
    for(int i=0;i<3;i++){
      int y=261+84*i;
      tile(205,y,352,74,28,ready?soft:0x161722);
      unsigned c=s.subject?blue:pink;
      disc(72,y,22,!ready?soft:s.subject?0x1d3954:0x43263e);
      label(Text(1,'A'+i),y,23,ready?c:muted,72);
      label(s.quiz(s.order[i]),y,29,ready?white:muted,222,244);
      if(ready)add(static_cast<A>(int(A::ChoiceA)+i),205,y,352,74);
    }
  }
  void feedback(const Study &s){
    unsigned c=s.correct?mint:apricot;
    disc(205,170,33,s.correct?0x123731:0x412b1f);
    if(s.correct)tick(205,170,c,8);
    else label("!",168,38,c);
    tile(327,170,124,52,26,s.flagged?0x14362f:0x23203b);
    label(s.flagged?"已留平板":"留到平板",169,23,s.flagged?mint:lilac,327,114);
    if(!s.flagged)add(A::FlagTablet,327,170,128,60);
    label(s.correct?(s.retried?"这次答对了":"答对了"):Text("你选了  ")+s.quiz(s.selected),231,23,c);
    if(s.subject){
      label(Text(s.side(0))+" = "+s.side(1),278,38);
      label(s.quiz(3),331,29,ink);
      label(s.selected==1?"别少移一位，积要除以 100":"再将积除以 100",368,23,muted);
    }else{
      label(s.side(0),271,38);
      label(s.side(1),312,29,c);
      example(s.quiz(3),361);
    }
    bool end=s.done==3&&s.retried==s.missed;
    button(A::Next,end?"看小结":s.done==3&&!s.retried?"错题再试":"下一题",436,280,accent,205,72);
  }
  void card(const Study &s){
    label(s.side(0),203,38);
    if(s.page==Page::Question){
      if(!s.subject&&!quiet()){
        disc(205,304,45,0x42213e);wave(205,304,playing?mint:pink);
        add(A::Speak,205,304,130,100);
      }else label("想好答案再翻卡",304,23,muted);
      button(A::Flip,"查看答案",419);
    }else{
      label(s.side(1),286,38,s.subject?blue:pink);
      if(s.page==Page::Result)button(A::Next,s.correct?"正确 · 继续":"待复习 · 继续",419);
      else{
        button(A::Miss,"再练一次",413,174,soft,113);
        button(A::Know,"记住了",413,174,accent,297);
      }
    }
  }
  void ring(int x,int y,float start,float end,unsigned c,int radius=73,int thickness=8){
    for(float angle=start;angle<end;angle+=.012f)
      disc(x+int(std::round(radius*sinf(angle))),y-int(std::round(radius*cosf(angle))),thickness,c);
  }
  void summary(const Study &s){
    top(s.quick?"本轮小结":"练习完成");
    if(s.quick){
      for(int i=0;i<3;i++){
        unsigned c=mint;
        for(int j=0;j<s.missed;j++)
          if(s.retry[j].subject==s.round[i].subject&&s.retry[j].row==s.round[i].row)c=s.corrected[j]?lilac:apricot;
        ring(205,196,i*2.0944f+.16f,(i+1)*2.0944f-.16f,c);
      }
    }else{
      ring(205,196,0,6.29,soft);
      ring(205,196,0,6.29f*s.right/s.limit,mint);
    }
    label(std::to_string(s.right)+"/"+std::to_string(s.limit),178,38);
    label(s.quick?"首答正确":"答对题数",221,23,muted);
    if(s.quick){
      if(s.missed){
        disc(72,312,6,lilac);label("补对 "+std::to_string(s.fixed)+" 题",311,23,ink,141);
        disc(231,312,6,apricot);label("待练 "+std::to_string(s.missed-s.fixed)+" 题",311,23,ink,300);
      }else label("三题全对，休息一下吧",311,23,mint);
      button(A::Teach,"讲给家人听",379,302,accent,205,68);
    }else label("本组练习已完成",334,29,mint);
    label(s.quick?"再练三题":"再练一组",445,23,lilac);
    add(A::Repeat,205,445,248,62);
  }
  void teach(const Study &s){
    top("讲给家人听");
    unsigned tone=s.subject?blue:pink;
    tile(205,205,364,190,35,s.subject?0x112338:0x311d30);
    label(s.subject?"生活数学":"读一读",146,23,tone);
    if(s.subject){
      Text q=s.side(0);
      auto i=q.find(" × ");
      label("彩带每米 "+q.substr(0,i)+" 元",201,29);
      label("买 "+q.substr(i+4)+" 米要付多少钱？",247,29);
      if(s.hint){
        label(s.quiz(3),335,23,ink);
        label(Text("再除以 100，付 ")+s.side(1)+" 元",369,23,mint);
      }else label("说说小数点应该放在哪儿",352,23,muted);
    }else{
      label(s.side(0),194,38,white,205,345);
      example(s.quiz(3),253);
      label(s.hint?Text("词义 · ")+s.side(1):"读读例句，解释这个词",352,29,s.hint?mint:muted);
    }
    button(A::Hint,s.hint?"收起提示":"看提示",434,174,soft,113,72);
    button(A::TeachDone,s.taught?"已打卡":"我讲完啦",434,174,s.taught?0x14362f:accent,297,72,s.taught?mint:white);
  }
  bool blocked()const{
    if(!paired)return false;
    if(online)return !lock.empty();
    if(portableOffline())return false;
    return true;
  }
  // Shared between the board and the desktop interaction tests. Actions with
  // hardware side effects are handled by the caller, after checking visibility.
  void openAssistant(Study &s){
    if(s.page!=Page::Dial)return;
    if(blocked()||(paired&&!s.available))s.page=Page::Home;
    else s.consult(paired);
  }
  void navigate(Study &s,A action,unsigned seed){
    if(!contains(action))return;
    auto &p=s.page;
    switch(action){
      case A::Overview:p=Page::Overview;break;
      case A::Inbox:p=Page::Inbox;break;
      case A::ReturnDial:p=Page::Dial;break;
      case A::Resume:
        if(!blocked()&&s.suspended!=Page::Home&&s.pending.empty()){
          p=s.suspended;s.suspended=Page::Home;
        }
        break;
      case A::Learn:p=Page::Home;break;
      case A::Center:p=Page::Center;break;
      case A::WakePanel:p=Page::WakePanel;break;
      case A::ToggleWake:wakeEnabled=!wakeEnabled;p=wakeEnabled?Page::Dial:Page::Center;break;
      case A::AI:openAssistant(s);break;
      case A::Help:s.help();break;
      case A::Guide:p=Page::Guide;s.step=0;s.sawGuide=true;
        if(s.suspended==Page::Question){s.assisted=true;if(!s.subject)s.revealed=true;}
        break;
      case A::Step:s.step=1;break;
      case A::Guided:s.guided(paired,seed);break;
      case A::Ask:case A::Example:
        s.asking=true;s.explanation.clear();s.topic=action==A::Example;p=Page::Model;break;
      case A::Back:
        if(p==Page::WakePanel){p=Page::Center;break;}
        if(p==Page::Overview){p=Page::Dial;break;}
        if(p==Page::Inbox){p=Page::Overview;break;}
        if(p==Page::Focus||p==Page::Custom){p=Page::Home;break;}
        if(blocked()&&p!=Page::Network&&p!=Page::Settings&&p!=Page::Reset&&p!=Page::Center){
          s.asking=false;s.leave();p=Page::Dial;
          break;
        }
        if(p==Page::Network){p=s.networkParent;s.networkParent=Page::Settings;}
        else if(p==Page::WifiSetup||p==Page::WifiList){p=Page::Network;}
        else if(p==Page::WifiPass){s.wifiHint.clear();p=Page::WifiList;}
        else if(p==Page::Model){s.asking=false;p=Page::Guide;}
        else if(p==Page::Guide){
          if(s.fromQuestion){p=Page::Question;s.suspended=Page::Home;}
          else p=Page::Assistant;
        }
        else if(p==Page::Home||p==Page::Center||p==Page::Assistant)p=Page::Dial;
        else if(p==Page::Settings)p=s.settingParent;
        else if(p==Page::Reset)p=Page::Network;
        else if(p==Page::Teach)p=Page::Finish;
        else if(p!=Page::Update)s.leave();
        break;
      case A::Network:s.networkParent=p;p=Page::Network;break;
      case A::WifiSetup:p=Page::WifiSetup;break;
      case A::WifiScan:s.wifiPage=0;p=Page::WifiList;break;
      case A::WifiPage:
        if(!wifiList.empty())s.wifiPage=(s.wifiPage+1)%((int(wifiList.size())+3)/4);
        break;
      case A::WifiPick0:case A::WifiPick1:case A::WifiPick2:case A::WifiPick3:{
        int start=(s.wifiPage*4>=int(wifiList.size()))?0:s.wifiPage*4;
        int idx=start+(int(action)-int(A::WifiPick0));
        if(idx>=0&&idx<int(wifiList.size())){
          s.wifiTarget=wifiList[idx].ssid;
          s.wifiOpen=wifiList[idx].open;
          s.wifiPass.clear();s.wifiHint.clear();s.kbMode=0;
          p=Page::WifiPass;
        }
        break;
      }
      case A::KeyBack:
        s.wifiHint.clear();
        if(!s.wifiPass.empty())s.wifiPass.pop_back();
        break;
      case A::WifiJoin:
        if(!s.wifiPass.empty()&&s.wifiPass.size()<8)s.wifiHint="密码至少 8 位（免密请删空）";
        else{s.wifiHint.clear();p=Page::Network;}
        break;
      case A::Clear:p=Page::Reset;break;
      case A::Settings:s.settingParent=p;p=Page::Settings;break;
      case A::Silent:prefs.silent=!prefs.silent;break;
      case A::Brightness:prefs.light=(prefs.light+1)%3;break;
      case A::Motion:prefs.reduced=!prefs.reduced;break;
      case A::RaiseWake:prefs.raiseWake=!prefs.raiseWake;break;
      case A::Quick:s.open(2,paired,seed);break;
      case A::Words:s.open(0,paired,seed);break;
      case A::Times:s.open(1,paired,seed);break;
      case A::CustomDeck:
        if(!s.custom.inProgress()){s.flagged=false;s.taught=false;s.custom.start(seed);}
        p=Page::Custom;break;
      case A::Focus:p=Page::Focus;break;
      case A::FocusMin:s.focus.cycle();break;
      case A::FocusToggle:s.focus.toggle();break;
      case A::FocusReset:s.focus.reset();break;
      case A::EyeDone:
        if(s.eyeReturnPage==Page::Custom&&!s.custom.cards.empty())p=Page::Custom;
        else p=s.suspended!=Page::Home?s.suspended:Page::Dial;
        s.suspended=Page::Home;s.eyeReturnPage=Page::Dial;break;
      case A::Replace:s.open(s.requested,paired,seed);break;
      case A::Repeat:s.open(s.quick?2:s.subject,paired,seed);break;
      case A::Speak:s.heard=true;break;
      case A::Reveal:s.revealed=true;break;
      case A::Flip:p=Page::Answer;break;
      case A::Next:
        if(p==Page::Custom){s.flagged=false;s.custom.nextCard(seed);}
        else s.advance(paired);
        break;
      case A::Teach:s.teach();break;
      case A::TeachDone:s.taught=true;break;
      case A::FlagTablet:s.flagged=true;break;
      case A::SeenPraise:praiseId.clear();praiseFrom.clear();praiseText.clear();break;
      case A::AckNotice:noticeId.clear();noticeTitle.clear();noticeBody.clear();break;
      case A::DoneTask:taskId.clear();taskFrom.clear();taskTitle.clear();break;
      case A::Hint:s.hint=!s.hint;break;
      default:
        if(action>=A::Key00&&action<=A::Key27){
          const char *tok=kbToken(s.kbMode,int(action)-int(A::Key00));
          s.wifiHint.clear();
          if(strcmp(tok,"123")==0)s.kbMode=0;
          else if(strcmp(tok,"abc")==0)s.kbMode=1;
          else if(strcmp(tok,"ABC")==0)s.kbMode=2;
          else if(strcmp(tok,"符")==0)s.kbMode=3;
          else if(strcmp(tok,"空")==0){if(s.wifiPass.size()<63)s.wifiPass+=' ';}
          else if(tok[0]&&!tok[1]&&s.wifiPass.size()<63)s.wifiPass+=tok[0];
        }
        break;
    }
  }
  void draw(const Study &s){
    count=0;up=down=left=right=A::None;
    unsigned clearColor=(s.page==Page::Dial||s.page==Page::Focus)?0x000000:bg;
    std::fill_n(pixels,W*H,color(clearColor));
    if(s.page==Page::Dial)dial(s);
    else if(s.page==Page::Center)center();
    else if(s.page==Page::WakePanel)wakePanel();
    else if(s.page==Page::Update)update();
    else if(s.page==Page::Reset)confirm(true);
    else if(s.page==Page::Settings)settings();
    else if(s.page==Page::Network)network();
    else if(s.page==Page::WifiSetup)wifiSetup();
    else if(s.page==Page::WifiList)wifiListPage(s);
    else if(s.page==Page::WifiPass)wifiPassPage(s);
    else if(blocked()){
      disc(205,124,48,soft);
      for(int x:{195,215})tile(x,124,12,40,5,apricot);
      label("练习已暂停",218,38);
      label(online?lock:status,276,29,ink);
      button(A::Network,"连接与更新",370,280,soft);
      label("回到表盘",448,23,ink);add(A::Back,205,448,260,66);
    }else if(!s.pending.empty()&&s.page!=Page::Answer)label("正在同步…",250,29,blue);
    else if(s.page==Page::Switch)confirm(false);
    else if(s.page==Page::Overview)overview(s);
    else if(s.page==Page::Inbox)inbox();
    else if(s.page==Page::Focus)focusPage(s);
    else if(s.page==Page::EyeRest)eyeRest(s);
    else if(s.page==Page::Custom)customStudy(s);
    else if(s.page==Page::Home)home(s);
    else if(s.page==Page::Assistant||s.page==Page::Guide||s.page==Page::Model)assistant(s);
    else if(s.page==Page::Teach)teach(s);
    else if(s.page==Page::Finish)summary(s);
    else{
      header(s);
      if(!s.pending.empty())label("正在同步…",264,29,blue);
      else if(!s.quick)card(s);
      else if(s.page==Page::Question)question(s);
      else if(s.page==Page::Result)feedback(s);
    }
    if(s.page==Page::Overview)left=A::Back;
    if(contains(A::Help))left=A::Help;
    if(s.page!=Page::WifiPass&&right==A::None&&contains(A::Back))right=A::Back;
    if(pressed!=A::None)for(int i=0;i<count;i++){
      auto r=areas[i];
      if(r.action!=pressed)continue;
      int radius=std::min(r.h/2,36);
      for(int j=-r.h/2;j<r.h/2;j++){
        float dy=std::max(0.f,std::fabs(j+.5f)-r.h/2+radius);
        int span=r.w/2-radius+int(std::sqrt(radius*radius-dy*dy));
        for(int k=-span;k<span;k++)dot(r.x+k,r.y+j,white,43);
      }
      break;
    }
  }
};
