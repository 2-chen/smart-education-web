// Exercise every first-pass and correction outcome without hardware.
#include "../SAIL/study.h"
#include <cassert>
#include <cstring>

static int position(const Study &s,int slot){
  for(int i=0;i<3;i++)if(s.order[i]==slot)return i;
  assert(false);
  return -1;
}

int main(){
  Study legacy;
  legacy.startQuick(true,0);
  assert(legacy.page==Page::Dial);
  for(unsigned mask=0;mask<64;mask++){
    Study s;
    s.available=true;
    s.suggested={Card{0,15,1},Card{1,63,3},Card{0,0,0}};
    s.startQuick(true,mask*134633);
    s.suggested={}; // Polls must not change the active round.
    int first=0,fixed=0,tries=0,original[3]={};
    while(s.page==Page::Question){
      assert(tries<6);
      if(!s.subject){
        s.choose(0,"blocked");
        assert(s.page==Page::Question);
        s.heard=true;
        assert(s.listen());
      }
      bool ok=(mask>>tries)&1;
      if(tries<3){
        assert(s.row==(tries==0?15:tries==1?63:0));
        if(ok)first++;
        else original[tries-first]=position(s,0);
      }else{
        assert(position(s,0)!=original[tries-3]);
        if(ok)fixed++;
      }
      s.choose(position(s,ok?0:1),"abc");
      assert(s.page==Page::Answer&&s.pending=="abc");
      s.choose(0,"duplicate");
      assert(s.pending=="abc");
      s.accept();s.accept();
      assert(s.done+s.retried==++tries);
      s.advance(true);
    }
    assert(tries==6-first&&s.page==Page::Finish);
    assert(s.right==first&&s.fixed==fixed&&s.done==3);
    s.teach();
    assert(s.page==Page::Teach&&s.practicing());
    assert(s.book.errors[0]==0&&s.book.errors[1]==0);
  }
  Study a;
  a.book.cursor[1]=63;
  a.begin(1,false);a.page=Page::Answer;a.grade(false,"");
  assert(a.book.errors[1]==(uint64_t(1)<<63));
  Study b;
  memcpy(&b.book,&a.book,sizeof(Notebook));
  assert(b.book.valid());
  b.startQuick(false,0);
  assert(b.subject==1&&b.row==63&&b.reason==2);
  b.choose(position(b,0),"");
  assert(!b.book.errors[1]);
  b.book.errors[0]=0xffff;b.book.errors[1]=~uint64_t(0);
  auto plan=b.localPlan();
  assert(plan[0].subject!=plan[1].subject&&plan[0].row!=plan[2].row);
  b.book.errors[0]|=1u<<16;assert(!b.book.valid());
}
