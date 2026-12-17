#include "../SAIL/face.h"
#include <cstdio>
#include <cassert>
int main(){
  static uint16_t frame[Face::W*Face::H];
  Face f{};f.pixels=frame;
  Study s;
  auto shot=[&](){
    f.draw(s);
    for(auto p:frame){putchar((p>>8)&248);putchar((p>>3)&252);putchar((p<<3)&248);}
  };
  f.time="08:24";f.status="已连接 · 学习手表";f.paired=f.online=true;
  s.available=true;
  s.suggested={Card{0,5,1},Card{1,0,3},Card{0,3,0}};
  shot();
  auto answer=[&](int slot){
    int i=0;
    while(i<3&&s.order[i]!=slot)i++;
    s.choose(i,"abc");
    assert(s.selected==slot&&s.pending=="abc");
    s.choose(i,"def");
    assert(s.pending=="abc");
    s.accept();s.accept();
  };
  s.startQuick(true,626);s.heard=true;shot();
  answer(0);shot();
  s.advance(true);shot();answer(1);shot();
  s.advance(true);s.revealed=true;answer(0);
  s.advance(true);shot();answer(0);
  s.advance(true);assert(s.page==Page::Finish&&s.right==2&&s.fixed==1);shot();
  s.teach();shot();s.page=Page::Finish;
  s.begin(0,false);
  s.page=Page::Answer;s.grade(true,"");
  assert(s.done==1 && s.right==1 && s.page==Page::Result);
  s.advance(false);assert(s.row==1);
  s.page=Page::Answer;s.grade(false,"abc");s.grade(true,"def");
  assert(!s.correct && s.pending=="abc" && s.done==1);
  s.accept();s.accept();assert(s.right==1 && s.done==2);
  f.ip="192.168.1.101";s.page=Page::Settings;shot();
}
