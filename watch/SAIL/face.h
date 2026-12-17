#pragma once
#include "controls.h"
#include <cmath>
#include <algorithm>

// Draw the same RGB565 surface on the panel and in the desktop preview.
struct Face : Controls {
  using A=Action;
  PreferencesUI prefs;
  bool sound=true;
  using Text=std::string;
  static constexpr int W=410,H=502;
  static constexpr unsigned bg=0x080911, white=0xffffff, pink=0xff96bf,
    soft=0x20212e, ink=0xdfe3fa, accent=0x5641cb, muted=0xadb0c7,
    mint=0x65efd0, apricot=0xffbb73, blue=0x85ceff, lilac=0xb2a7ff, red=0xff7979;
  uint16_t *pixels;
  Text time="--:--",ip,lock,status="离线体验",code;
  bool online=false,paired=false,playing=false;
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
  void home(const Study &s){
    for(int y=0;y<36;y++)std::copy_n(sailMark+y*28,28,pixels+(y+26)*W+62);
    label(online?time:"SAIL",44,29,white,144);
    if(online)wifi(258,46,mint);else disc(254,46,5,muted);
    label(online?"已连接":"离线体验",45,23,online?mint:muted,320);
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
    gear(140,447,muted);
    label("系统设置",446,23,ink,216);
    chevron(289,447,1,muted,6);
    add(A::Settings,205,449,278,75);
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
    tile(205,199,362,172,34,soft);
    unsigned c=ip.empty()?muted:mint;
    wifi(205,151,c);
    label(ip.empty()?"Wi-Fi 未连接":ip,196,29,white);
    label(status,244,23,c);
    if(!ip.empty())button(A::Update,"无线更新",342);
    else label("用电脑配对台通过 USB 绑定",340,23,muted);
    button(A::Clear,"清除连接",431,262,0x361e2b,205,70,red);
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
    top(retry?"再试一次":s.quick?source[s.reason]:s.subject?"小数乘法":"每日单词",
        std::to_string(current)+" / "+std::to_string(total),tone,s.pending.empty());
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
  void ring(int x,int y,float start,float end,unsigned c){
    for(float angle=start;angle<end;angle+=.012f)
      disc(x+int(std::round(73*sinf(angle))),y-int(std::round(73*cosf(angle))),8,c);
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
    button(A::Hint,s.hint?"收起提示":"看提示",434,280,accent,205,72);
  }
  bool blocked()const{return paired&&(!online||!lock.empty());}
  // Shared between the board and the desktop interaction tests. Actions with
  // hardware side effects are handled by the caller, after checking visibility.
  void navigate(Study &s,A action,unsigned seed){
    if(!contains(action))return;
    auto &p=s.page;
    switch(action){
      case A::Back:
        if(p==Page::Network){p=s.networkParent;s.networkParent=Page::Settings;}
        else if(p==Page::Reset)p=Page::Network;
        else if(p==Page::Teach)p=Page::Finish;
        else if(p!=Page::Update)s.leave();
        break;
      case A::Network:s.networkParent=p;p=Page::Network;break;
      case A::Clear:p=Page::Reset;break;
      case A::Settings:p=Page::Settings;break;
      case A::Silent:prefs.silent=!prefs.silent;break;
      case A::Brightness:prefs.light=(prefs.light+1)%3;break;
      case A::Motion:prefs.reduced=!prefs.reduced;break;
      case A::Quick:s.open(2,paired,seed);break;
      case A::Words:s.open(0,paired,seed);break;
      case A::Times:s.open(1,paired,seed);break;
      case A::Replace:s.open(s.requested,paired,seed);break;
      case A::Repeat:s.open(s.quick?2:s.subject,paired,seed);break;
      case A::Speak:s.heard=true;break;
      case A::Reveal:s.revealed=true;break;
      case A::Flip:p=Page::Answer;break;
      case A::Next:s.advance(paired);break;
      case A::Teach:s.teach();break;
      case A::Hint:s.hint=!s.hint;break;
      default:break;
    }
  }
  void draw(const Study &s){
    count=0;
    std::fill_n(pixels,W*H,color(bg));
    if(s.page==Page::Update)update();
    else if(s.page==Page::Reset)confirm(true);
    else if(s.page==Page::Settings)settings();
    else if(s.page==Page::Network)network();
    else if(blocked()){
      disc(205,124,48,soft);
      for(int x:{195,215})tile(x,124,12,40,5,apricot);
      label("练习已暂停",218,38);
      label(online?lock:status,276,29,ink);
      button(A::Network,"连接与更新",394,280,soft);
    }else if(s.page==Page::Switch)confirm(false);
    else if(s.page==Page::Home)home(s);
    else if(s.page==Page::Teach)teach(s);
    else if(s.page==Page::Finish)summary(s);
    else{
      header(s);
      if(!s.pending.empty())label("正在同步…",264,29,blue);
      else if(!s.quick)card(s);
      else if(s.page==Page::Question)question(s);
      else if(s.page==Page::Result)feedback(s);
    }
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
