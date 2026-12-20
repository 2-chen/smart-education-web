// Export a finite set of real firmware states, hit areas and transitions.
// No mock pairing, student data, network requests or device operations.
#include "../SAIL/face.h"
#include "../SAIL/generatedVoice.h"
#include <cstdio>
#include <map>
#include <vector>
#include <string>
#include <cassert>
using A=Action;
using Str=std::string;
static uint16_t frame[502*410];
static std::map<Str,int> nodes;
static std::map<size_t,int> images;

int snapshot(){
  auto bytes=std::string_view(reinterpret_cast<const char*>(frame),sizeof(frame));
  auto row=images.emplace(std::hash<std::string_view>{}(bytes),images.size());
  if(row.second){
    puts("image");
    fwrite(frame,sizeof(frame),1,stdout);
  }
  return row.first->second;
}

int visit(Study s,unsigned prefs){
  Face f{};f.pixels=frame;f.prefs.load(prefs&15);
  f.wakeEnabled=(prefs&16)!=0;
  if(f.wakeEnabled&&s.page==Page::Dial)f.mic=MicState::Listening;
  f.paired=f.online=s.available=true;
  f.calendar={20260520,30240};f.battery=86;f.time="08:24";f.status="演示模式";
  // The two flip-card entry points show one example each.
  bool preferences=s.page==Page::Settings||s.page==Page::Center;
  if(s.page==Page::Settings)prefs&=15;
  if(!preferences)prefs&=(s.page==Page::Dial||s.page==Page::WakePanel)?17:1;
  if(s.page==Page::Dial)s=Study{};
  s.journal.done=8;
  if(s.page==Page::Home){
    int mode=s.paused(2)?2:s.paused(1)?1:s.paused(0)?0:-1;
    if(mode<0){s=Study{};s.page=Page::Home;s.available=true;}
  }
  s.available=true;s.suggested={Card{0,5,1},Card{1,0,3},Card{0,3,0}};
  s.left[0]=s.left[1]=1;
  if(s.page!=Page::Switch)s.requested=0;
  if(s.page!=Page::Guide)s.step=0;
  if(s.page!=Page::Guide)s.fromQuestion=false;
  if(s.page!=Page::Question||s.revealed||s.subject||!s.quick)s.heard=false;
  if((s.page!=Page::Question&&s.page!=Page::Guide)||s.subject||!s.quick)s.revealed=false;
  if(s.page!=Page::Result){s.selected=-1;s.correct=false;s.flagged=false;}
  if(s.page!=Page::Teach){s.hint=false;s.taught=false;}
  if(s.page!=Page::Focus){s.focus=FocusTimer{};}
  if(s.page==Page::Finish&&s.quick){s.row=0;s.subject=0;}
  Str key;
  for(int n:std::vector<int>{int(s.page),int(prefs),s.subject,s.row,s.quick,s.done,s.right,
      s.retried,s.fixed,s.missed,s.selected,s.correct,s.revealed,s.heard,s.hint,s.flagged,s.taught,
      s.focus.minutes,int(s.focus.running),
      s.retry[0].row,s.retry[1].row,s.retry[2].row,s.corrected[0],s.corrected[1],s.corrected[2],
      int(s.suspended),s.requested,s.step,s.fromQuestion})key+=char(n+2);
  auto row=nodes.emplace(key,nodes.size());
  int id=row.first->second;
  if(!row.second)return id;
  assert(id<8000);
  f.draw(s);
  int img=snapshot();
  Str links;
  for(int i=0;i<f.count;i++){
    auto r=f.areas[i];
    auto a=r.action;
    Study next=s;Face ui=f;
    int dest=-1;
    Str kind="tap";
    if(a==A::Center)kind="center";
    else if(a==A::Overview)kind="overview";
    else if(a==A::Resume)kind="resume";
    else if(a==A::Back&&s.page==Page::Overview)kind="backDial";
    else if(a==A::Back&&s.page==Page::WakePanel)kind="voiceBack";
    else if(a==A::Settings)kind=s.page==Page::Center?"centerSettings":"settings";
    else if(a==A::Back&&s.page==Page::Settings)kind="home";
    else if(a==A::Back&&s.page==Page::Network)kind="networkBack";
    else if(a==A::Back&&s.page==Page::Center)kind="dialUp";
    else if(a==A::Back&&s.page==Page::Home)kind="dialDown";
    else if(a==A::Erase)kind="safe";
    else if(a==A::Back&&(s.page==Page::Question||s.page==Page::Answer||s.page==Page::Result)){
      kind="pause";
      Study home;home.page=Page::Home;
      home.quick=s.quick;home.subject=s.quick?0:s.subject;home.suspended=Page::Question;
      dest=visit(home,prefs);
    }else if(s.page==Page::Home&&((s.paused(2)&&a==A::Quick)||(s.paused(1)&&a==A::Times)||(s.paused(0)&&a==A::Words)))kind="resume";
    else{
      if(a>=A::ChoiceA&&a<=A::ChoiceC){
        if(ui.quiet())next.revealed=true;
        next.choose(int(a)-int(A::ChoiceA),"demo");next.accept();
      }else if(a==A::Miss||a==A::Know){
        next.grade(a==A::Know,"demo");next.accept();
      }else{
        ui.navigate(next,a,626);
        if(a==A::Help)kind="help";
        if(a==A::AI)kind="assistant";
        if(a==A::Quick&&s.page==Page::Overview)kind="sprint";
        if(a==A::ToggleWake)kind=ui.wakeEnabled?"voiceOn":"voiceOff";
        if(a==A::Learn)kind="learn";
        if(a==A::Focus)kind="focus";
        if(a==A::Guided)kind="guided";
        if(a==A::Network)kind=s.page==Page::Center?"centerNetwork":"network";
        if(a==A::Speak)kind="audio"+std::to_string(s.row);
        if(a==A::Back)kind=s.page==Page::Assistant?"backDial":"back";
        if(a==A::Replace)kind="replace";
        if(a==A::Repeat||a==A::Replace){next=Study{};next.available=true;next.suggested=s.suggested;next.left[0]=next.left[1]=1;next.open(a==A::Replace?s.requested:s.quick?2:s.subject,true,626);}
      }
      dest=visit(next,ui.prefs.packed()|(ui.wakeEnabled?16:0));
    }
    if(i)links+=",";
    links+="["+std::to_string(r.x)+","+std::to_string(r.y)+","+std::to_string(r.w)+","+std::to_string(r.h)+","+std::to_string(dest)+",\""+kind+"\"]";
  }
  int alternate=preferences?id:visit(s,prefs^1);
  // Use exactly the same directional actions as the watch, even on subpages.
  Str directions,previews;
  for(auto a:{f.left,f.right,f.up,f.down}){
    int index=-1,preview=-1;
    for(int i=0;i<f.count;i++)if(f.areas[i].action==a){index=i;break;}
    if(s.page==Page::Dial&&index>=0){
      f.dragHint=a;f.draw(s);preview=snapshot();
    }
    if(!directions.empty()){directions+=",";previews+=",";}
    directions+=std::to_string(index);previews+=std::to_string(preview);
  }
  printf("node %d [%d,%d,%d,[%s],[%s],[%s]]\n",id,img,alternate,preferences?int(prefs&15):-1,
    links.c_str(),directions.c_str(),previews.c_str());
  return id;
}
int main(){
  for(unsigned p=0;p<28;p++){
    if((p&15)>=12)continue;
    Study s;
    int home=visit(s,p);
    s.page=Page::Settings;
    int settings=visit(s,p);
    s.page=Page::Center;
    int center=visit(s,p);
    s.page=Page::Overview;
    int overview=visit(s,p);
    s.suspended=Page::Question;
    int resume=visit(s,p);
    printf("root %d %d %d %d %d %d\n",p,home,settings,center,overview,resume);
  }
  for(int i:{0,3,5}){
    auto length=pcmOffset[i+1]-pcmOffset[i];
    printf("pcm %d %u\n",i,unsigned(length));
    fwrite(pcm+pcmOffset[i],1,length,stdout);
  }
}
