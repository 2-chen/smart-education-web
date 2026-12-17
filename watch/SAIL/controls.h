#pragma once
#include "study.h"
#include <cstdlib>

enum class Action {
  None,Back,Quick,Words,Times,Settings,Network,Silent,Motion,Brightness,
  Update,Clear,Erase,Replace,Speak,Reveal,ChoiceA,ChoiceB,ChoiceC,Flip,
  Miss,Know,Next,Teach,Hint,Repeat
};

struct PreferencesUI {
  bool silent=false,reduced=false;
  int light=1;
  uint8_t brightness()const{return light==0?65:light==1?160:240;}
  unsigned packed()const{return light*4+int(reduced)*2+silent;}
  void load(unsigned v){
    if(v>=12)return;
    light=v/4;reduced=(v&2);silent=(v&1);
  }
};

// Hit areas are registered by the same draw calls that create their controls.
struct Controls {
  struct Area{Action action;int x,y,w,h;};
  Area areas[12];
  int count=0;
  Action pressed=Action::None;
  void add(Action a,int x,int y,int w,int h){
    if(a!=Action::None&&count<12)areas[count++]={a,x,y,w,h};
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
    if(ui.at(px,py)!=target||abs(dx)>32||abs(dy)>32)cancelled=true;
    if(cancelled)ui.pressed=Action::None;
  }
  Action release(Controls &ui){
    down=false;ui.pressed=Action::None;
    if(x<55&&dx>108&&abs(dy)<68&&ui.contains(Action::Back))return Action::Back;
    if(cancelled||ui.at(x,y)!=target)return Action::None;
    return target;
  }
};
