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
  int totalPts(const Study &s)const{return sailPoints+s.localPoints;}
  bool inClassLock(const Study &s)const{
    if(s.demoClassLock||blocked())return true;
    return calendar.valid()&&policy.inClassTime(calendar.seconds);
  }
  static Text fmtClock(int sec){
    if(sec<0)sec=0;
    char b[16];snprintf(b,sizeof(b),"%02d:%02d",sec/60,sec%60);
    return b;
  }
  void assistant(const Study &s){
    bool resume=s.suspended!=Page::Home;
    auto card=s.recommendation[0];
    Text q=card.subject?maths[card.row][0]:english[card.row][0];
    if(s.page==Page::Model){
      top("小帆 AI");
      label(s.aiCustomTitle.empty()?q:s.aiCustomTitle,126,29,blue,205,350);
      if(s.asking){
        orbAt(223,true);label("小帆正在想…",306,29,ink);
      }else{
        Text row;int y=172;
        int maxY=s.aiReturnPage!=Page::Guide?350:382;
        for(const char *p=s.explanation.c_str();*p;){
          auto from=p;decode(p);Text ch(from,p-from);
          if(run(row+ch,0,0,23,0,false)>342){
            label(row,y,23,ink);row.clear();y+=33;
            if(y>=maxY)break;
          }
          row+=ch;
        }
        if(y<maxY&&!row.empty())label(row,y,23,ink);
        if(s.aiReturnPage==Page::AiHub&&cloudAi){
          button(A::AiAgain,"再讲一个",394,196,soft,205,52,mint);
        }
      }
      label(cloudAi?"DeepSeek AI 生成 · 请核对":model?"电脑 AI 生成 · 请核对":"小帆精选知识卡 · 联网可无限生成",448,23,muted,205,360);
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
    tile(334,60,106,50,25,0x143330);
    label("导师舱",59,23,mint,334);
    add(A::OpenAiHub,334,60,110,60);
    orbAt(142,true);
    bool miss=card.reason==1||card.reason==2||card.reason==5;
    label(resume?"接着上次的题目吧":miss?"这道错题，我们一起看":card.reason==3?"到时间复习这道题了":card.subject?"今天先练小数乘法":"今天先练英语单词",209,29,ink);
    label(q,270,38,card.subject?blue:pink);
    button(A::Guide,"给我一个提示",350,318,soft);
    button(A::Guided,resume?"继续练习":"带我练三题",435,300,accent,205,72);
  }
  void home(const Study &s){
    down=A::Back;left=A::Apps;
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
    button(A::Apps,"百宝箱",449,104,0x152d2f,71,68,mint);
    button(A::Settings,"系统设置",449,146,soft,205,68,ink);
    if(!s.custom.cards.empty()){
      button(A::CustomDeck,"小工具",449,104,0x1a2c3d,339,68,blue);
      if(s.custom.hasProgress())disc(376,431,5,mint);
    }else if(hasInbox()){
      button(A::Inbox,!praiseId.empty()?"点赞":"消息",449,104,!praiseId.empty()?0x351e37:0x23203b,339,68,!praiseId.empty()?pink:lilac);
    }else{
      button(A::OpenArcade,"益智舱",449,104,0x352818,339,68,apricot);
    }
  }
  void appsLauncher(const Study &s){
    top("应用百宝箱",std::to_string(totalPts(s))+"分",mint);
    struct Entry{A act;const char *name,*sub;unsigned fill,tone;};
    const Entry items[6]={
      {A::OpenWordBook,"随身词书","4册主题 · 64词",0x2b1c38,pink},
      {A::OpenMath,"速算连击","巧算 · 数感闯关",0x15273e,blue},
      {A::OpenAiHub,"小帆导师","DeepSeek 问答",0x143330,mint},
      {A::OpenArcade,"益智棋院","五子棋 · 数独",0x352818,apricot},
      {A::OpenToolbox,"创客工坊","Vibe 共创工具",0x221f3a,lilac},
      {A::OpenSchedule,"课表专注","番茄钟 · 课堂锁",0x192b35,ink}
    };
    for(int i=0;i<6;i++){
      int x=(i&1)?296:114;
      int y=162+(i/2)*116;
      tile(x,y,172,104,28,items[i].fill);
      label(items[i].name,y-14,29,items[i].tone,x,154);
      label(items[i].sub,y+24,23,ink,x,154);
      add(items[i].act,x,y,172,104);
    }
    label("答题与专注可赚取航海积分",472,23,muted,205,340);
  }
  void wordBookPage(const Study &s){
    const auto &v=s.vocab;
    const auto &cur=v.current();
    top("随身词书",std::to_string(v.masteredCount(v.book))+"/16",pink);
    button(A::BookNext,vocabBookTitles[v.book&3],132,244,0x261d38,146,46,lilac);
    button(A::BookMode,v.quizMode?"切词卡":"切闯关",132,108,soft,332,46,ink);
    label(cur.word,188,38,white,205,356);
    label(Text("[ ")+cur.phonics+" ]",225,23,mint,205,340);
    if(v.quizMode&&!v.answered){
      for(int i=0;i<3;i++){
        int y=282+i*70;
        tile(205,y,352,60,24,soft);
        disc(72,y,20,0x43263e);
        label(Text(1,'A'+i),y,23,pink,72);
        label(v.choiceText(i),y,29,white,222,244);
        add(static_cast<A>(int(A::ChoiceA)+i),205,y,352,60);
      }
    }else{
      bool ok=!v.quizMode||v.order[v.selected]==0;
      if(v.quizMode){
        label(ok?"答对啦 · +2 积分":"再记一下 · "+Text(cur.meaning),276,29,ok?mint:apricot,205,356);
        example(cur.sentence,338);
      }else if(v.flipped){
        label(cur.meaning,276,29,pink,205,356);
        example(cur.sentence,338);
      }else{
        tile(205,314,344,102,26,0x171928);
        label("先根据音节拼读回忆词义",298,23,ink);
        label("再点右下角翻看释义与例句",332,23,muted);
      }
      button(A::BookAi,"AI 助记",434,168,0x143330,114,64,mint);
      if(!v.quizMode&&!v.flipped)button(A::Flip,"看释义",434,168,accent,296,64);
      else button(A::Next,"下一词",434,168,accent,296,64);
    }
  }
  void mathChallengePage(const Study &s){
    const auto &m=s.mathDrill;
    const char *tiers[3]={"巧算口算王","小数与数感","生活应用题"};
    top("速算连击",m.streak>0?"连击x"+std::to_string(m.streak):std::to_string(totalPts(s))+"分",blue);
    button(A::MathTier,Text("题型 · ")+tiers[m.tier%3]+" (点此切换)",132,348,0x16263b,205,46,blue);
    label(m.prompt,192,38,white,205,362);
    if(!m.answered){
      for(int i=0;i<3;i++){
        int y=272+i*74;
        tile(205,y,352,62,24,soft);
        disc(72,y,20,0x1d3954);
        label(Text(1,'A'+i),y,23,blue,72);
        label(m.options[m.order[i]],y,29,white,222,244);
        add(static_cast<A>(int(A::ChoiceA)+i),205,y,352,62);
      }
    }else{
      unsigned tone=m.correct?mint:apricot;
      label(m.correct?(m.streak>=3?"连击奖励 · +4 积分!":"答对啦 · +2 积分"):"正确答案 · "+m.options[0],258,29,tone,205,356);
      tile(205,334,352,88,24,0x151828);
      label(m.tip,334,23,ink,205,332);
      button(A::MathAi,"AI 讲思路",434,168,0x143330,114,64,mint);
      button(A::Next,"下一题",434,168,accent,296,64);
    }
  }
  void aiHubPage(const Study &s){
    top("小帆导师",cloudAi?"AI在线":"本地卡",mint);
    int base=(s.aiHubPage&1)*3;
    const unsigned fills[3]={0x14302f,0x19253d,0x2b1d38};
    const unsigned tones[3]={mint,blue,pink};
    for(int i=0;i<3;i++){
      const auto &tp=aiTopics[base+i];
      int y=156+i*96;
      tile(205,y,360,84,26,fills[i]);
      label(tp.title,y-14,29,tones[i],190,300);
      label(tp.subtitle,y+22,23,ink,190,300);
      chevron(356,y,1,muted,8);
      add(static_cast<A>(int(A::AiTopic0)+i),205,y,360,84);
    }
    button(A::AiPage,Text("换一批话题 ")+std::to_string((s.aiHubPage&1)+1)+"/2",438,252,soft,205,58);
  }
  void arcadePage(const Study &s){
    top("益智棋院",std::to_string(totalPts(s))+"分",apricot);
    if(inClassLock(s)){
      disc(205,172,44,0x3a2419);
      for(int x:{195,215})tile(x,172,10,36,4,apricot);
      label("上课专注时段",254,38,white);
      label("娱乐已自动锁止，下课后用积分开启",304,23,ink,205,348);
      button(A::OpenSchedule,"查看今日课表",416,286,soft,205,68);
      return;
    }
    tile(205,136,360,54,22,0x1c2135);
    label("剩余 "+fmtClock(s.playSecLeft),135,23,s.playSecLeft>0?mint:apricot,118,176);
    tile(308,136,144,44,22,totalPts(s)>=10?accent:soft);
    label("10分+5分钟",135,23,totalPts(s)>=10?white:muted,308,134);
    add(A::RedeemPlay,308,136,148,50);

    struct GItem{A act;const char *name;Text sub;unsigned fill,tone;};
    GItem games[3]={
      {A::OpenGomoku,"腕上五子棋",Text(s.gomoku.rankTitle())+" · 胜"+std::to_string(s.gomoku.wins)+"局",0x2b2218,apricot},
      {A::OpenSudoku,"四宫格数独","已通关 "+std::to_string(s.sudoku.solvedCount)+" 局",0x17283b,blue},
      {A::OpenGame24,"巧算 24 点","已解出 "+std::to_string(s.game24.solved)+" 题",0x241d38,lilac}
    };
    for(int i=0;i<3;i++){
      int y=216+i*88;
      tile(205,y,360,76,26,games[i].fill);
      label(games[i].name,y-13,29,games[i].tone,188,280);
      label(games[i].sub,y+21,23,ink,188,280);
      chevron(356,y,1,muted,8);
      add(games[i].act,205,y,360,76);
    }
    if(s.playSecLeft<=0)label("请先用 10 航海积分兑换时长",466,23,apricot);
  }
  void gomokuPage(const Study &s){
    const auto &g=s.gomoku;
    disc(54,48,25,soft);chevron(52,48,-1,white,9);
    add(A::Back,54,48,76,60);
    label("五子棋 "+fmtClock(s.playSecLeft),48,23,apricot,188,184);
    tile(346,48,96,46,23,soft);label("重开",47,23,ink,346);
    add(A::GameNew,346,48,96,48);

    const char *lvls[3]={"入门","标准","高手"};
    if(g.winner){
      label(g.winner==1?"五子连珠！你赢啦 +8分":g.winner==2?"小帆AI获胜，点重开再战":"旗鼓相当 · 平局",98,23,g.winner==1?mint:apricot);
    }else if(g.moves==0){
      tile(205,98,252,36,18,0x1d233a);
      label(Text("AI难度：")+lvls[g.level%3]+" (点此切换)",97,23,blue,205,240);
      add(A::GomokuLevel,205,98,252,36);
    }else{
      label("执绿子先行 · 连成五子获胜",98,23,muted);
    }

    tile(205,292,344,340,22,0x1a1e2e);
    for(int i=0;i<7;i++){
      int p=61+i*48,q=148+i*48;
      line(61,q,349,q,0x373e5a,1);
      line(p,148,p,436,0x373e5a,1);
    }
    disc(205,292,4,0x58628a);
    for(int r=0;r<7;r++){
      int y=148+r*48;
      for(int c=0;c<7;c++){
        int x=61+c*48,idx=r*7+c;
        uint8_t v=g.board[idx];
        if(v==1){
          disc(x,y,18,mint);
          if(g.lastMove==idx)disc(x,y,5,bg);
        }else if(v==2){
          disc(x,y,18,pink);
          if(g.lastMove==idx)disc(x,y,5,white);
        }
        add(static_cast<A>(int(A::Key00)+idx),x,y,44,44);
      }
    }
  }
  void sudokuPage(const Study &s){
    const auto &sd=s.sudoku;
    disc(54,48,25,soft);chevron(52,48,-1,white,9);
    add(A::Back,54,48,76,60);
    label("数独 "+fmtClock(s.playSecLeft),48,23,blue,188,184);
    tile(346,48,96,46,23,soft);label("新题",47,23,ink,346);
    add(A::GameNew,346,48,96,48);

    for(int r=0;r<4;r++){
      int y=134+r*64+(r>=2?6:0);
      for(int c=0;c<4;c++){
        int x=94+c*72+(c>=2?6:0),idx=r*4+c;
        bool sel=(sd.selected==idx)&&!sd.won;
        bool bad=sd.hasConflict(idx);
        unsigned fill=sel?accent:sd.given[idx]?0x182236:soft;
        if(bad)fill=0x481f2c;
        tile(x,y,64,56,14,fill);
        if(sd.grid[idx]){
          unsigned fg=bad?red:sd.given[idx]?blue:white;
          label(std::to_string(sd.grid[idx]),y,29,fg,x);
        }
        add(static_cast<A>(int(A::Key00)+idx),x,y,64,56);
      }
    }
    if(sd.won){
      label("恭喜通关！逻辑满分 +6 积分",408,29,mint,205,364);
    }else{
      for(int n=1;n<=4;n++){
        int x=68+(n-1)*91;
        tile(x,412,76,56,18,0x23263a);
        label(std::to_string(n),411,29,white,x);
        add(static_cast<A>(int(A::SudNum1)+n-1),x,412,76,56);
      }
      label(sd.conflict?"红字有重复，每行每列每宫需 1-4":"点空格，再点下方数字填入",468,23,sd.conflict?red:muted,205,356);
    }
  }
  void game24Page(const Study &s){
    const auto &tf=s.game24;
    disc(54,48,25,soft);chevron(52,48,-1,white,9);
    add(A::Back,54,48,76,60);
    label("24点 "+fmtClock(s.playSecLeft),48,23,lilac,188,184);
    tile(346,48,96,46,23,soft);label(tf.won?"下一题":"重置",47,23,tf.won?mint:ink,346);
    add(A::GameNew,346,48,96,48);

    for(int i=0;i<4;i++){
      int x=(i&1)?288:122,y=(i<2)?142:224;
      bool sel=(tf.picked==i)&&!tf.used[i];
      tile(x,y,148,70,22,tf.used[i]?0x12131d:sel?accent:soft);
      if(!tf.used[i])label(std::to_string(tf.nums[i]),y,38,white,x);
      add(static_cast<A>(int(A::TfCard0)+i),x,y,148,70);
    }
    const char *ops[4]={"+","-","×","÷"};
    for(int i=0;i<4;i++){
      int x=68+i*91;
      bool sel=(tf.op==i);
      tile(x,308,76,56,18,sel?accent:0x23263a);
      label(ops[i],307,29,white,x);
      add(static_cast<A>(int(A::TfOp0)+i),x,308,76,56);
    }
    label(tf.showHint?tf.hintText():tf.status,368,23,tf.won?mint:tf.showHint?blue:ink,205,360);
    button(A::GameHint,tf.showHint?"隐藏解法":"看解法提示",432,224,0x1d233a,205,58,blue);
  }
  void toolboxPage(const Study &s){
    top("创客小工具");
    const unsigned tones[4]={pink,mint,blue,apricot};
    for(int i=0;i<4;i++){
      const auto &app=builtinMiniApps[i];
      int y=146+i*76;
      tile(205,y,362,66,22,soft);
      label(app.title,y-12,29,tones[i],182,276);
      label(Text("作者 · ")+app.author,y+19,23,muted,182,276);
      chevron(356,y,1,muted,7);
      add(static_cast<A>(int(A::VibeApp0)+i),205,y,362,66);
    }
    if(!s.custom.cards.empty()){
      button(A::CustomDeck,"继续当前："+s.custom.title,452,296,0x1a2c3d,205,52,blue);
    }else{
      label("支持从 SAIL Studio 平板端同步新作品",454,23,muted,205,350);
    }
  }
  void schedulePage(const Study &s){
    top("今日课表");
    tile(338,60,102,50,25,0x152d2f);
    label("番茄钟",59,23,mint,338);
    add(A::Focus,338,60,104,56);

    int curMin=calendar.valid()?calendar.seconds/60:-1;
    for(int i=0;i<5;i++){
      const auto &ls=dailyLessons[i];
      bool now=(curMin>=ls.startMin&&curMin<ls.endMin)||
               (s.demoClassLock&&i==1);
      int y=136+i*54;
      tile(205,y,364,46,16,now?0x272046:soft);
      label(ls.timeStr,y,23,now?mint:muted,94,132);
      label(Text(ls.subject)+" · "+ls.topic,y,23,white,262,202);
    }
    button(A::ToggleClassDemo,
           s.demoClassLock?"上课锁止中 · 点此模拟下课":"路演演示：一键模拟上课锁止",
           434,332,s.demoClassLock?0x461e2e:accent,205,64,s.demoClassLock?red:white);
  }
  void focusPage(const Study &s){
    const auto &f=s.focus;
    top("腕上专注",totalPts(s)>0?std::to_string(totalPts(s))+"分":"");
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
    if(end<=start)return;
    bool full=(end-start)>=6.27f;
    int outer=radius+thickness+1;
    int inner=std::max(0,radius-thickness-1);
    int outer2=outer*outer,inner2=inner*inner;
    for(int j=-outer;j<=outer;j++){
      for(int i=-outer;i<=outer;i++){
        int r2=i*i+j*j;
        if(r2<inner2||r2>outer2)continue;
        if(!full){
          float a=atan2f(float(i),float(-j));
          if(a<0.f)a+=6.2831853f;
          if(a<start&&a+6.2831853f<=end)a+=6.2831853f;
          if(a<start||a>end)continue;
        }
        float d=std::fabs(std::sqrt(float(r2))-float(radius));
        int alpha=std::min(255,int((float(thickness)+0.85f-d)*255.f));
        if(alpha>0)dot(x+i,y+j,c,alpha);
      }
    }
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
        s.aiCustomTitle.clear();s.aiCustomPrompt.clear();s.aiReturnPage=Page::Guide;
        s.asking=true;s.explanation.clear();s.topic=action==A::Example;p=Page::Model;break;
      case A::Apps:p=Page::Apps;break;
      case A::OpenWordBook:s.vocab.prepareQuiz(seed);p=Page::WordBook;break;
      case A::BookNext:s.vocab.selectBook((s.vocab.book+1)&3,seed);break;
      case A::BookMode:s.vocab.quizMode=!s.vocab.quizMode;s.vocab.prepareQuiz(seed);break;
      case A::BookAi:{
        const auto &cur=s.vocab.current();
        s.aiCustomTitle=cur.word;
        s.aiCustomPrompt=Text("用自然拼读和有趣画面联想，教小学生秒记英语单词 ")+cur.word+"（"+cur.meaning+"），并附一个短例句。";
        s.aiReturnPage=Page::WordBook;
        if(cloudAi){s.asking=true;s.explanation.clear();}
        else{s.asking=false;s.explanation=Text("音节拆分：")+cur.phonics+" · "+cur.meaning+"。例句："+cur.sentence;}
        p=Page::Model;break;
      }
      case A::OpenMath:
        if(s.mathDrill.prompt.empty())s.mathDrill.generate(seed);
        p=Page::MathChallenge;break;
      case A::MathTier:
        s.mathDrill.tier=(s.mathDrill.tier+1)%3;
        s.mathDrill.generate(seed);break;
      case A::MathAi:
        s.aiCustomTitle=s.mathDrill.prompt;
        s.aiCustomPrompt=Text("用简单直观的数感巧算方法，给五年级学生一步步讲清 ")+s.mathDrill.prompt+"（答案 "+s.mathDrill.options[0]+"）。";
        s.aiReturnPage=Page::MathChallenge;
        if(cloudAi){s.asking=true;s.explanation.clear();}
        else{s.asking=false;s.explanation=s.mathDrill.tip;}
        p=Page::Model;break;
      case A::OpenAiHub:p=Page::AiHub;break;
      case A::AiPage:s.aiHubPage=(s.aiHubPage+1)&1;break;
      case A::AiTopic0:case A::AiTopic1:case A::AiTopic2:{
        int idx=(s.aiHubPage&1)*3+(int(action)-int(A::AiTopic0));
        const auto &tp=aiTopics[idx%6];
        s.aiCustomTitle=tp.title;
        s.aiCustomPrompt=tp.prompt;
        s.aiReturnPage=Page::AiHub;
        if(cloudAi){s.asking=true;s.explanation.clear();}
        else{s.asking=false;s.explanation=tp.offline;}
        p=Page::Model;break;
      }
      case A::AiAgain:
        if(cloudAi&&!s.aiCustomPrompt.empty()){
          s.asking=true;s.explanation.clear();
        }
        break;
      case A::OpenArcade:p=Page::Arcade;break;
      case A::RedeemPlay:
        if(s.localPoints>=10){s.localPoints-=10;s.playSecLeft=std::min(3600,s.playSecLeft+300);}
        else if(sailPoints>=10){sailPoints-=10;s.playSecLeft=std::min(3600,s.playSecLeft+300);}
        break;
      case A::OpenGomoku:
        if(!inClassLock(s)&&s.playSecLeft>0){p=Page::Gomoku;}
        break;
      case A::OpenSudoku:
        if(!inClassLock(s)&&s.playSecLeft>0){
          if(s.sudoku.grid[0]==0&&s.sudoku.sol[0]==0)s.sudoku.newPuzzle(seed);
          p=Page::Sudoku;
        }
        break;
      case A::OpenGame24:
        if(!inClassLock(s)&&s.playSecLeft>0){
          if(s.game24.status.empty())s.game24.load(seed%10);
          p=Page::Game24;
        }
        break;
      case A::GomokuLevel:s.gomoku.level=(s.gomoku.level+1)%3;break;
      case A::GameNew:
        if(p==Page::Gomoku)s.gomoku.reset();
        else if(p==Page::Sudoku)s.sudoku.newPuzzle(seed);
        else if(p==Page::Game24){
          if(s.game24.won)s.game24.nextPuzzle();
          else s.game24.resetCurrent();
        }
        break;
      case A::GameHint:
        if(p==Page::Game24)s.game24.showHint=!s.game24.showHint;
        break;
      case A::SudNum1:case A::SudNum2:case A::SudNum3:case A::SudNum4:
        if(p==Page::Sudoku){
          bool wasWon=s.sudoku.won;
          s.sudoku.place(uint8_t(1+int(action)-int(A::SudNum1)));
          if(!wasWon&&s.sudoku.won)s.addPoints(6);
        }
        break;
      case A::TfCard0:case A::TfCard1:case A::TfCard2:case A::TfCard3:
        if(p==Page::Game24){
          bool wasWon=s.game24.won;
          s.game24.tapCard(int(action)-int(A::TfCard0));
          if(!wasWon&&s.game24.won)s.addPoints(5);
        }
        break;
      case A::TfOp0:case A::TfOp1:case A::TfOp2:case A::TfOp3:
        if(p==Page::Game24)s.game24.tapOp(int(action)-int(A::TfOp0));
        break;
      case A::OpenToolbox:p=Page::Toolbox;break;
      case A::VibeApp0:case A::VibeApp1:case A::VibeApp2:case A::VibeApp3:
        s.loadBuiltinMiniApp(int(action)-int(A::VibeApp0),seed);break;
      case A::OpenSchedule:p=Page::Schedule;break;
      case A::ToggleClassDemo:s.demoClassLock=!s.demoClassLock;break;
      case A::Back:
        if(p==Page::WakePanel){p=Page::Center;break;}
        if(p==Page::Overview){p=Page::Dial;break;}
        if(p==Page::Inbox){p=Page::Overview;break;}
        if(p==Page::Apps){p=Page::Home;break;}
        if(p==Page::WordBook||p==Page::MathChallenge||p==Page::AiHub||p==Page::Arcade||p==Page::Toolbox||p==Page::Schedule){p=Page::Apps;break;}
        if(p==Page::Gomoku||p==Page::Sudoku||p==Page::Game24){p=Page::Arcade;break;}
        if(p==Page::Focus||p==Page::Custom){p=Page::Home;break;}
        if(blocked()&&p!=Page::Network&&p!=Page::Settings&&p!=Page::Reset&&p!=Page::Center){
          s.asking=false;s.leave();p=Page::Dial;
          break;
        }
        if(p==Page::Network){p=s.networkParent;s.networkParent=Page::Settings;}
        else if(p==Page::WifiSetup||p==Page::WifiList){p=Page::Network;}
        else if(p==Page::WifiPass){s.wifiHint.clear();p=Page::WifiList;}
        else if(p==Page::Model){
          s.asking=false;
          p=s.aiReturnPage;
          s.aiCustomTitle.clear();s.aiCustomPrompt.clear();s.aiReturnPage=Page::Guide;
        }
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
      case A::Flip:
        if(p==Page::WordBook)s.vocab.flipped=true;
        else p=Page::Answer;
        break;
      case A::Next:
        if(p==Page::Custom){s.flagged=false;s.custom.nextCard(seed);}
        else if(p==Page::WordBook)s.vocab.next(seed);
        else if(p==Page::MathChallenge)s.mathDrill.generate(seed);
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
        if(p==Page::WifiPass&&action>=A::Key00&&action<=A::Key27){
          const char *tok=kbToken(s.kbMode,int(action)-int(A::Key00));
          s.wifiHint.clear();
          if(strcmp(tok,"123")==0)s.kbMode=0;
          else if(strcmp(tok,"abc")==0)s.kbMode=1;
          else if(strcmp(tok,"ABC")==0)s.kbMode=2;
          else if(strcmp(tok,"符")==0)s.kbMode=3;
          else if(strcmp(tok,"空")==0){if(s.wifiPass.size()<63)s.wifiPass+=' ';}
          else if(tok[0]&&!tok[1]&&s.wifiPass.size()<63)s.wifiPass+=tok[0];
        }else if(p==Page::Gomoku&&action>=A::Key00&&action<=A::Key48){
          int prevWins=s.gomoku.wins;
          s.gomoku.play(int(action)-int(A::Key00),seed);
          if(s.gomoku.wins>prevWins)s.addPoints(8);
        }else if(p==Page::Sudoku&&action>=A::Key00&&action<=A::Key15){
          int cell=int(action)-int(A::Key00);
          if(!s.sudoku.given[cell])s.sudoku.selected=cell;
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
    else if(s.page==Page::Apps)appsLauncher(s);
    else if(s.page==Page::WordBook)wordBookPage(s);
    else if(s.page==Page::MathChallenge)mathChallengePage(s);
    else if(s.page==Page::AiHub)aiHubPage(s);
    else if(s.page==Page::Arcade)arcadePage(s);
    else if(s.page==Page::Gomoku)gomokuPage(s);
    else if(s.page==Page::Sudoku)sudokuPage(s);
    else if(s.page==Page::Game24)game24Page(s);
    else if(s.page==Page::Toolbox)toolboxPage(s);
    else if(s.page==Page::Schedule)schedulePage(s);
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
    if(s.page!=Page::WifiPass&&s.page!=Page::Gomoku&&s.page!=Page::Sudoku&&right==A::None&&contains(A::Back))right=A::Back;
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
