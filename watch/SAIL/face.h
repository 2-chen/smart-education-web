#pragma once
#include "study.h"
#include <cmath>
#include <algorithm>

// Draw the same RGB565 surface on the panel and in the desktop preview.
struct Face {
  using Text=std::string;
  static constexpr int W=410,H=502;
  static constexpr unsigned bg=0x190e1c, white=0xffffff, pink=0xf6a3d8,
    soft=0x422e46, ink=0xfbe1f8, accent=0x8e3489, muted=0xd4b9d6;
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
    const auto *font=size==23?glyphs23:size==29?glyphs29:glyphs38;
    const auto *mask=size==23?mask23:size==29?mask29:mask38;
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
    if(w>maxWidth&&size>23){label(s,y,size==38?29:23,c,x,maxWidth);return;}
    run(s,x-w/2,y,size,c,true);
  }
  void pill(const Text &s,int y,int width=258,unsigned fill=accent,int x=205,int h=76){
    int r=h/2;
    for(int j=-r;j<r;j++){
      float span=width/2-r+std::sqrt(r*r-(j+0.5f)*(j+0.5f));
      int b=int(span);
      std::fill_n(pixels+(y+j)*W+x-b,2*b,color(fill));
      dot(x-b-1,y+j,fill,int((span-b)*255));
      dot(x+b,y+j,fill,int((span-b)*255));
    }
    label(s,y,29,fill==soft?ink:white,x,width-24);
  }
  void speaker(){
    pill("",270,86,soft,205,86);
    for(int i=0;i<22;i++){
      int b=i<9?7:i-2;
      line(181+i,270-b,181+i,270+b,white,1);
    }
    arc(206,270,12,1.1f,white);
    arc(206,270,23,1.1f,playing?pink:white);
  }
  void header(const Study &s){
    label(std::to_string(s.done)+" / "+std::to_string(s.limit),62,23,pink,86);
    label(time,62,23,pink,321);
    line(194,58,205,69,muted); line(205,69,216,58,muted);
  }
  static constexpr unsigned mint=0x86e2c9,apricot=0xffc490,lilac=0xc6b5ff;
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
  void home(const Study &s){
    line(91,50,91,50,online?mint:muted,5);
    label(online?"已连接":"离线体验",50,23,online?mint:muted,156);
    label(online?time:"SAIL",50,23,white,288);
    for(int y=0;y<180;y++)std::copy_n(sailSea+y*364,364,pixels+W*(86+y)+23);
    label("腕上三题",143,38,white,128);
    if(!paired||s.available){
      pill("",205,151,0xffe3ed,127,54);
      label("开始",205,29,0x641d52,111);
      line(162,197,170,205,0x641d52);line(170,205,162,213,0x641d52);
    }else label("需新版配对台",205,23,ink,129);
    tile(112,341,172,118,30,0x3a2540);
    tile(298,341,172,118,30,0x2e2648);
    label("Aa",318,38,pink,112);
    label("每日单词",366,29,white,112);
    label("×",318,38,lilac,298);
    line(266,317,266,317,lilac,4);line(330,317,330,317,lilac,4);
    label("小数乘法",366,29,white,298);
    label("连接与更新",447,23,muted,197);
    line(277,441,283,447,muted);line(283,447,277,453,muted);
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
  void challenge(const Study &s){
    const char *source[]={"新题","平板错题","手表错题","到期复习","巩固练习","错题回顾"};
    const bool answered=s.page==Page::Result;
    int n=s.done+s.retried-(answered?1:0);
    bool again=n>=3;
    int current=again?n-3:n,total=again?s.missed:3;
    label(again?"再试一次":source[s.reason],54,23,again?apricot:pink,111);
    line(194,49,205,60,muted);line(205,60,216,49,muted);
    label(std::to_string(current+1)+" / "+std::to_string(total),54,23,white,306);
    for(int i=0;i<total;i++)tile(205+(2*i+1-total)*49,94,88,8,4,i<=current?(again?apricot:pink):soft);
    if(s.page==Page::Question){
      if(s.subject)label(s.side(0),151,38);
      else if(s.revealed){
        label(s.side(0),150,38,white,180,282);
        for(int i=-2;i<=2;i++){
          int h=16-abs(i)*5;
          line(351+7*i,151-h,351+7*i,151+h,playing?mint:pink);
        }
      }else{
        pill("",154,184,accent,127,72);
        for(int i=-2;i<=2;i++){
          int h=17-abs(i)*5;
          line(76+7*i,154-h,76+7*i,154+h,playing?mint:white);
        }
        label(playing?"播放中":s.heard?"再听":"听发音",154,29,white,152);
        pill("看单词",154,144,soft,303,72);
      }
      for(int i=0;i<3;i++){
        int y=249+i*85;
        bool ready=s.subject||s.heard||s.revealed;
        tile(205,y,340,74,28,ready?0x3a263f:0x2c1f30);
        pill("",y,46,ready?0x624068:soft,76,46);
        label(Text(1,'A'+i),y,23,ready?ink:muted,76);
        label(s.quiz(s.order[i]),y,29,ready?white:muted,226,240);
      }
    }else if(!s.pending.empty())label("正在同步…",238,29,pink);
    else{
      unsigned tone=s.correct?mint:apricot;
      label(s.correct?(again?"这次答对了":"答对了"):Text("你选了  ")+s.quiz(s.selected),145,23,tone);
      if(!s.subject){
        label(s.side(0),199,38);
        label(s.side(1),244,29,tone);
        example(s.quiz(3));
      }else{
        label(Text(s.side(0))+" = "+s.side(1),207,38);
        label(s.quiz(3),278,29,ink);
        label(s.selected==1?"别少移一位，积要除以 100":"再将积除以 100",324,23,muted);
      }
      pill(n+1==3+s.missed?"看小结":n==2?"错题再试":"下一题",421,264);
    }
  }
  void summary(const Study &s){
    label("腕上三题",62,29,pink);
    for(int i=0;i<3;i++){
      int x=205+(i-1)*88;
      int error=-1;
      for(int j=0;j<s.missed;j++)if(s.retry[j].subject==s.round[i].subject&&s.retry[j].row==s.round[i].row)error=j;
      unsigned c=error<0?mint:s.corrected[error]?lilac:apricot;
      arc(x,146,34,3.15f,c);
      if(error<0){
        line(x-13,145,x-3,155,c,3);line(x-3,155,x+14,136,c,3);
      }else label(s.corrected[error]?"补":"练",146,29,c,x);
    }
    label("首答正确 "+std::to_string(s.right)+" / 3",229,38);
    label(!s.missed?"三题全对，休息一下吧":Text("再试答对 ")+std::to_string(s.fixed)+" 题 · 待复习 "+std::to_string(s.missed-s.fixed)+" 题",278,23,ink);
    pill("讲一讲",355,164,accent,119);
    pill("再练三题",355,164,soft,291);
    label("回到首页",435,23,ink);
  }
  void teach(const Study &s){
    label("讲给家人听",61,29,pink);
    if(s.subject){
      Text q=s.side(0);
      auto i=q.find(" × ");
      label("彩带每米 "+q.substr(0,i)+" 元",132,29);
      label("买 "+q.substr(i+4)+" 米要付多少钱？",178,29);
      if(s.hint){
        label(s.quiz(3),237,23,ink);
        label(Text("再除以 100，付 ")+s.side(1)+" 元",271,23,mint);
      }else label("说说小数点应该放在哪儿",252,23,muted);
    }else{
      label(s.side(0),127,38);
      example(s.quiz(3),202);
      label(s.hint?Text("词义 · ")+s.side(1):"读读例句，解释这个词",266,23,s.hint?mint:muted);
    }
    pill(s.hint?"收起提示":"看提示",337,248,accent,205,68);
    label("返回小结",424,23,ink);
  }
  void draw(const Study &s){
    std::fill_n(pixels,W*H,color(bg));
    if(s.page==Page::Update){
      label("无线更新",83,38);
      label(ip,155,29,pink);
      if(percent<0){
        label("电脑输入一次性更新码",220,23,muted);
        label(code,281,38);
        pill("取消",404,210,soft);
      }else{
        label(std::to_string(percent)+"%",245,38);
        label("更新中，请保持供电",342,23,pink);
      }
    }else if(s.page==Page::Reset){
      label("清除连接？",128,38);
      label("清除 Wi-Fi、绑定和离线记录",206,23,muted);
      pill("确认清除",302); pill("取消",397,230,soft);
    }else if(s.page==Page::Settings){
      label("连接与更新",64,29);
      label(ip.empty()?"Wi-Fi 未连接":ip,124,29,pink);
      label(status,176,23);
      label("用电脑配对台通过 USB 绑定",218,23,muted);
      if(!ip.empty())pill("无线更新",287,258,accent,205,66);
      pill("清除连接",368,258,soft,205,66);
      label("返回",444,23,ink);
    }else if(paired&&(!online||!lock.empty())){
      label("练习已暂停",142,38);
      label(online?lock:status,230,29,pink);
      pill("连接与更新",362,258,soft);
    }else if(s.page==Page::Home){
      home(s);
    }else if(s.page==Page::Teach){
      teach(s);
    }else if(s.quick&&s.page==Page::Finish){
      summary(s);
    }else if(s.quick){
      challenge(s);
    }else if(s.page==Page::Finish){
      arc(205,92,40,3.15f,pink);
      line(185,92,200,107,pink,3); line(200,107,225,78,pink,3);
      label("本组练习完成",188,38);
      label("共 "+std::to_string(s.done)+" 题，答对 "+std::to_string(s.right)+" 题",251,29,ink);
      pill("再练一组",346);label("回到首页",435,23);
    }else{
      header(s);
      label(s.side(0),164,38);
      if(s.page==Page::Question){
        if(!s.subject)speaker();
        else label("想好答案再翻卡",270,23,muted);
        pill("查看答案",399,234);
      }else{
        label(s.side(1),268,29);
        if(s.page==Page::Result)pill(s.correct?"正确 · 继续":"待复习 · 继续",399,276);
        else if(!s.pending.empty())label("正在同步…",399,29,pink);
        else {pill("再练一次",399,170,soft,111);pill("记住了",399,170,accent,299);}
      }
    }
  }
};
