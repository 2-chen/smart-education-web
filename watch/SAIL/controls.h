#pragma once
#include "study.h"
#include <cstdlib>
#include <cmath>

enum class Action {
  None,Back,Quick,Words,Times,Settings,Network,Silent,Motion,Brightness,
  Update,Clear,Erase,Replace,Speak,Reveal,ChoiceA,ChoiceB,ChoiceC,Flip,
  Miss,Know,Next,Teach,Hint,Repeat,Learn,Center,AI,Guide,Guided,Step,Ask,Example,Help,WakePanel,ToggleWake,Overview,Resume,ReturnDial,
  Inbox,AckNotice,DoneTask,SeenPraise,FlagTablet,TeachDone,Focus,FocusMin,FocusToggle,FocusReset,CustomDeck,EyeDone,RaiseWake,WifiSetup,
  WifiScan,WifiPage,WifiPick0,WifiPick1,WifiPick2,WifiPick3,WifiJoin,KeyBack,
  Apps,OpenWordBook,OpenMath,OpenAiHub,OpenArcade,OpenToolbox,OpenSchedule,
  BookNext,BookMode,BookAi,MathTier,MathAi,
  AiPage,AiTopic0,AiTopic1,AiTopic2,AiAgain,
  RedeemPlay,OpenGomoku,OpenSudoku,OpenGame24,GomokuLevel,GameNew,GameHint,
  SudNum1,SudNum2,SudNum3,SudNum4,
  TfCard0,TfCard1,TfCard2,TfCard3,TfOp0,TfOp1,TfOp2,TfOp3,
  VibeApp0,VibeApp1,VibeApp2,VibeApp3,ToggleClassDemo,
  Key00,Key01,Key02,Key03,Key04,Key05,Key06,
  Key07,Key08,Key09,Key10,Key11,Key12,Key13,
  Key14,Key15,Key16,Key17,Key18,Key19,Key20,
  Key21,Key22,Key23,Key24,Key25,Key26,Key27,
  Key28,Key29,Key30,Key31,Key32,Key33,Key34,
  Key35,Key36,Key37,Key38,Key39,Key40,Key41,
  Key42,Key43,Key44,Key45,Key46,Key47,Key48
};

struct PreferencesUI {
  bool silent=false,reduced=false,raiseWake=true;
  int light=1;
  uint8_t brightness()const{return light==0?65:light==1?160:240;}
  unsigned packed()const{return (raiseWake?0u:16u)+light*4+int(reduced)*2+silent;}
  void load(unsigned v){
    if(v>=32)return;
    unsigned base=v&15;
    if(base>=12)return;
    raiseWake=(v&16)==0;
    light=base/4;reduced=(base&2);silent=(base&1);
  }
};

struct RaiseDetector {
  bool armed=false;
  uint32_t lastWakeMs=0;
  bool update(float ax,float ay,float az,uint32_t nowMs){
    if(az<0.45f){armed=true;return false;}
    if(armed&&az>=0.72f&&std::fabs(ax)<0.55f&&std::fabs(ay)<0.65f&&
       (lastWakeMs==0||nowMs-lastWakeMs>=1200)){
      armed=false;lastWakeMs=nowMs;return true;
    }
    return false;
  }
};

// Hit areas are registered by the same draw calls that create their controls.
struct Controls {
  static constexpr int MAX_AREAS=64;
  struct Area{Action action;int x,y,w,h;};
  Area areas[MAX_AREAS];
  int count=0;
  Action up=Action::None,down=Action::None,left=Action::None,right=Action::None;
  Action pressed=Action::None,dragHint=Action::None;
  void add(Action a,int x,int y,int w,int h){
    if(a!=Action::None&&count<MAX_AREAS)areas[count++]={a,x,y,w,h};
  }
  Action at(int x,int y)const{
    for(int i=0;i<count;i++){
      auto &r=areas[i];
      if(abs(x-r.x)*2<=r.w&&abs(y-r.y)*2<=r.h)return r.action;
    }
    return Action::None;
  }
  bool contains(Action a)const{
    for(int i=0;i<count;i++)if(areas[i].action==a)return true;
    return false;
  }
};

struct Gesture {
  bool down=false,cancelled=false;
  int x=0,y=0,dx=0,dy=0;
  Action target=Action::None;
  void start(Controls &ui,int px,int py){
    down=true;cancelled=false;x=px;y=py;dx=dy=0;
    target=ui.pressed=ui.at(x,y);
  }
  void move(Controls &ui,int px,int py){
    dx=px-x;dy=py-y;
    if(ui.at(px,py)!=target||abs(dx)>44||abs(dy)>44)cancelled=true;
    if(cancelled)ui.pressed=Action::None;
    ui.dragHint=ui.contains(Action::Overview)?swipe(ui):Action::None;
  }
  Action swipe(const Controls &ui)const{
    if(abs(dy)>=64&&abs(dy)>abs(dx)*3/2){
      auto direction=dy<0?ui.up:ui.down;
      if(ui.contains(direction))return direction;
      return Action::None;
    }
    if(abs(dx)>=72&&abs(dy)<68){
      auto direction=dx<0?ui.left:ui.right;
      return ui.contains(direction)?direction:Action::None;
    }
    return Action::None;
  }
  Action release(Controls &ui){
    down=false;ui.pressed=ui.dragHint=Action::None;
    auto action=swipe(ui);
    if(action!=Action::None)return action;
    if(cancelled||ui.at(x,y)!=target)return Action::None;
    return target;
  }
};

struct PolicyCache {
  int bedMin=-1,wakeMin=-1,leftScreenSec=2700,classStartMin=-1,classEndMin=-1;
  bool known=false;
  bool inBedtime(int secOfDay)const{
    if(bedMin<0||wakeMin<0||secOfDay<0||secOfDay>=86400)return false;
    int m=secOfDay/60;
    return bedMin>wakeMin?(m>=bedMin||m<wakeMin):(m>=bedMin&&m<wakeMin);
  }
  bool inClassTime(int secOfDay)const{
    if(classStartMin<0||classEndMin<=classStartMin||secOfDay<0||secOfDay>=86400)return false;
    int m=secOfDay/60;
    return m>=classStartMin&&m<classEndMin;
  }
  bool quotaExhausted()const{return known&&leftScreenSec<=0;}
};

struct PowerPolicy {
  static uint32_t pollIntervalMs(bool awake,bool online,bool urgent,int failStreak){
    if(urgent)return 1400u;
    if(online)return awake?1500u:12000u;
    uint32_t backoff=10000u<<(failStreak<0?0:failStreak>3?3:failStreak);
    return backoff>60000u?60000u:backoff;
  }
  static bool lowBatteryGuard(int battery,bool charging){
    return battery>0&&battery<=15&&!charging;
  }
};

// Local wall time, shared by USB sync, pairing service and PCF85063.
struct Calendar{
  int date=0,seconds=0;
  static int length(int year,int month){
    const int days[]={0,31,28,31,30,31,30,31,31,30,31,30,31};
    if(month<1||month>12)return 0;
    return days[month]+(month==2&&year%4==0);
  }
  bool valid()const{
    return date>=20000101&&date<=20991231&&date%100>0&&date%100<=length(date/10000,date/100%100)&&seconds>=0&&seconds<86400;
  }
  int weekday()const{
    const int shift[]={0,3,2,5,0,3,5,1,4,6,2,4};
    int m=date/100%100,y=date/10000-(m<3);
    return valid()?(y+y/4-y/100+y/400+shift[m-1]+date%100)%7:0;
  }
  void advance(unsigned delta){
    if(!valid())return;
    seconds+=delta;
    while(seconds>=86400){
      seconds-=86400;
      int m=date/100%100,y=date/10000;
      if(date%100<length(y,m))date++;
      else date=m==12?(y+1)*10000+101:(date/100+1)*100+1;
    }
  }
  static int decimal(int b){return b/16*10+b%16;}
  static uint8_t bcd(int n){return n/10*16+n%10;}
  static Calendar decode(const uint8_t *r){
    if(r[0]&0x80)return {};
    Calendar c{20000000+10000*decimal(r[6])+100*decimal(r[5]&31)+decimal(r[3]&63),
        decimal(r[2]&63)*3600+decimal(r[1]&127)*60+decimal(r[0]&127)};
    return c.valid()?c:Calendar{};
  }
  void encode(uint8_t *r)const{
    r[0]=bcd(seconds%60);r[1]=bcd(seconds/60%60);r[2]=bcd(seconds/3600);
    r[3]=bcd(date%100);r[4]=weekday();r[5]=bcd(date/100%100);r[6]=bcd(date/10000-2000);
  }
};


// The recognition task never navigates. The UI checks the page and policy
// again before consuming an event, even when the panel is dark.
enum class MicState {Off,Starting,Listening,Failed};
inline bool canListen(const Study &s,bool optedIn,bool blocked,bool playing){
  return optedIn&&!blocked&&!playing&&s.page==Page::Dial&&s.pending.empty();
}
inline bool canVoiceCommand(const Study &s,bool optedIn,bool blocked,bool playing){
  if(!optedIn||blocked||playing||!s.pending.empty())return false;
  return s.page==Page::Dial||s.page==Page::Question||s.page==Page::Result||s.page==Page::Custom;
}
inline int voiceCommand(int id,float score){
  return id>=1&&id<=5&&score>=0.90f&&score<=1.f?id:0;
}
inline bool wakeMatch(int id,float score){
  return id==1&&score>=0.90f&&score<=1.f;
}
inline void monoFrame(const int16_t *in,int16_t *out,int samples){
  // Some boards have an empty right slot. Never halve the active signal.
  int64_t energy[2]={};
  for(int i=0;i<samples*2;i++)energy[i&1]+=abs(int(in[i]));
  int slot=energy[1]>energy[0]?1:0;
  for(int i=0;i<samples;i++)out[i]=in[2*i+slot];
}
