#include "../SAIL/face.h"
#include <cassert>
using A=Action;
int main(){
  static uint16_t pixels[410*502];
  Face f{};f.pixels=pixels;
  Study s;
  Gesture g;
  auto draw=[&](){
    f.draw(s);
    for(int i=0;i<f.count;i++){
      auto r=f.areas[i];
      assert(f.at(r.x,r.y)==r.action);
      assert(r.x>=r.w/2&&r.x+r.w/2<=410&&r.y>=r.h/2&&r.y+r.h/2<=502);
    }
  };
  auto tap=[&](int x,int y,A expected){
    draw();g.start(f,x,y);assert(f.pressed==expected);
    Action a=g.release(f);assert(a==expected);
    f.navigate(s,a,626);draw();
  };
  tap(191,160,A::Quick);
  assert(f.at(207,260)==A::None);
  tap(301,170,A::Reveal);
  g.start(f,202,263);g.move(f,209,342);g.move(f,202,263);
  assert(g.release(f)==A::None);
  g.start(f,35,262);g.move(f,188,275);
  assert(g.release(f)==A::Back);
  f.navigate(s,A::Back,0);
  assert(s.paused(2)&&s.page==Page::Home);
  tap(106,337,A::Words);
  assert(s.page==Page::Switch);
  tap(208,426,A::Back);
  tap(200,442,A::Settings);
  tap(180,232,A::Brightness);tap(202,328,A::Silent);tap(208,422,A::Motion);
  PreferencesUI saved;saved.load(f.prefs.packed());
  assert(saved.light==2&&saved.silent&&saved.reduced);
  tap(231,145,A::Network);tap(202,444,A::Clear);
  assert(s.page==Page::Reset);
  tap(209,429,A::Back);
  tap(61,60,A::Back);tap(70,64,A::Back);tap(200,149,A::Quick);
  assert(s.page==Page::Question&&s.revealed&&s.row==0);
  assert(!f.contains(A::Speak)&&f.contains(A::ChoiceA));
  f.online=f.paired=true;
  s.choose(0,"once");draw();assert(f.count==0);
  f.online=false;
  tap(188,390,A::Network);f.online=true;s.accept();
  tap(60,61,A::Back);assert(s.page==Page::Result);
  tap(65,60,A::Back);tap(303,344,A::Times);
  tap(210,337,A::Replace);assert(s.subject==1&&!s.quick);
  g.start(f,218,405);f.lock="家长暂停";draw();
  assert(g.release(f)==A::None);
  s.page=Page::Update;f.percent=25;draw();assert(!f.count);
  f.percent=-1;draw();assert(f.contains(A::Back));
  f.paired=false;
  for(int d=0;d<2;d++)for(int i=0;i<s.length(d);i++){
    s=Study{};s.available=true;s.suggested[0]={d,i,3};s.startQuick(true,i);
    s.revealed=true;draw();
    s.choose(0,"");draw();
    s.page=Page::Finish;draw();
    s.teach();draw();s.hint=true;draw();
  }
}
