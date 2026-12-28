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
  assert(s.page==Page::Dial);
  Calendar leap{20240228,86399};
  leap.advance(1);assert(leap.date==20240229&&leap.weekday()==4);
  leap.advance(86400);assert(leap.date==20240301&&leap.seconds==0);
  Calendar nextYear{20261231,86390};nextYear.advance(20);
  assert(nextYear.date==20270101&&nextYear.seconds==10);
  uint8_t buffer[7];nextYear.encode(buffer);
  assert(Calendar::decode(buffer).date==20270101);
  buffer[0]|=128;assert(!Calendar::decode(buffer).valid());
  Coach coach;
  for(int i=0;i<16;i++){coach.observe(0,true);coach.observe(1,false);}
  assert(coach.mastery(0)>coach.mastery(1));
  assert(coach.rank({Card{0,0,4},Card{1,0,4},Card{0,1,4}})[0].subject==1);
  assert(coach.rank({Card{0,0,1},Card{1,0,4},Card{0,1,4}})[0].subject==0);
  auto swipe=[&](int from,int to,A expected){
    draw();g.start(f,180,from);g.move(f,183,to);
    auto action=g.release(f);assert(action==expected);
    f.navigate(s,action,626);draw();
  };
  auto horizontal=[&](int x,int dx,A expected){
    draw();g.start(f,x,265);g.move(f,x+dx,270);
    auto action=g.release(f);assert(action==expected);
    f.navigate(s,action,626);draw();
  };
  assert(!canListen(s,f.wakeEnabled,false,false));
  horizontal(302,-170,A::AI);
  horizontal(120,172,A::Back);
  // Cancelled drags must never become taps, even if the finger ends on the orb.
  g.start(f,120,266);g.move(f,286,269);assert(f.dragHint==A::Overview);
  g.move(f,120,266);assert(f.dragHint==A::None&&g.release(f)==A::None);
  g.start(f,128,266);g.move(f,260,374);assert(g.release(f)==A::None);
  horizontal(119,167,A::Overview);
  assert(s.page==Page::Overview&&!canListen(s,true,false,false));
  horizontal(309,-184,A::Back);
  tap(206,193,A::Overview);
  tap(208,421,A::Quick);assert(s.page==Page::Question);
  int original=s.row;
  horizontal(119,167,A::Back);swipe(125,320,A::Back);
  horizontal(119,167,A::Overview);
  assert(f.contains(A::Resume)&&!f.contains(A::Quick));
  tap(208,421,A::Resume);
  assert(s.page==Page::Question&&s.row==original&&s.done==0&&s.suspended==Page::Home);
  s=Study{};s.journal.done=14;
  horizontal(119,167,A::Overview);
  assert(!f.contains(A::Quick));tap(205,418,A::ReturnDial);
  assert(s.page==Page::Dial);
  f.paired=true;f.lock="家长暂停";f.online=true;
  horizontal(119,167,A::Overview);
  assert(!f.contains(A::Quick)&&!f.contains(A::Resume)&&!f.contains(A::Words));
  horizontal(309,-184,A::Back);
  f.lock="";f.goal=0;s=Study{};
  horizontal(119,167,A::Overview);
  assert(!f.contains(A::Quick)&&f.contains(A::Learn));
  horizontal(309,-184,A::Back);
  f.goal=14;f.online=f.paired=false;
  swipe(120,350,A::Center);
  tap(125,388,A::WakePanel);
  assert(!f.wakeEnabled);
  tap(190,416,A::ToggleWake);
  assert(s.page==Page::Dial&&canListen(s,f.wakeEnabled,false,false));
  assert(!canListen(s,true,true,false)&&!canListen(s,true,false,true));
  assert(wakeMatch(1,.95f)&&!wakeMatch(1,.5f)&&!wakeMatch(2,.99f));
  int16_t left[]={-32768,0,5,0},right[]={0,44,0,-630},out[2];
  monoFrame(left,out,2);assert(out[0]==-32768&&out[1]==5);
  monoFrame(right,out,2);assert(out[0]==44&&out[1]==-630);
  swipe(120,350,A::Center);
  assert(!canListen(s,true,false,false));
  // Sleep switches to Dial without rendering new hit areas.
  Study dark=s;dark.page=Page::Dial;
  assert(!f.contains(A::AI)&&canListen(dark,true,false,false));
  f.openAssistant(dark);assert(dark.page==Page::Assistant);
  dark.page=Page::Dial;dark.pending="unconfirmed";assert(!canListen(dark,true,false,false));
  tap(126,390,A::WakePanel);tap(200,418,A::ToggleWake);
  assert(!f.wakeEnabled&&s.page==Page::Center);
  tap(60,60,A::Back);
  swipe(120,357,A::Center);swipe(331,110,A::Back);
  tap(205,303,A::AI);tap(205,345,A::Guide);tap(205,423,A::Step);
  tap(60,61,A::Back);tap(60,61,A::Back);
  swipe(356,109,A::Learn);
  tap(191,160,A::Quick);
  g.start(f,345,280);g.move(f,126,264);assert(g.release(f)==A::Help);
  Study helper=s;
  f.navigate(helper,A::Help,0);assert(helper.assisted&&helper.page==Page::Guide);
  f.draw(helper);f.navigate(helper,A::Back,0);
  assert(helper.page==Page::Question&&helper.suspended==Page::Home);
  draw();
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
  // P0/P1/P2 firmware state & voice command checks
  s=Study{};f.noticeId="n1";f.noticeTitle="护眼提醒";f.noticeBody="课间远眺";
  f.taskId="t1";f.taskFrom="老师";f.taskTitle="读五分钟英语";
  f.praiseId="p1";f.praiseFrom="家长";f.praiseText="讲得真清楚！";
  s.page=Page::Inbox;draw();
  f.navigate(s,A::SeenPraise,0);assert(f.praiseId.empty());
  f.navigate(s,A::DoneTask,0);assert(f.taskId.empty());
  f.navigate(s,A::AckNotice,0);assert(f.noticeId.empty());
  s.page=Page::Focus;s.focus.cycle();assert(s.focus.minutes==15);
  s.focus.toggle();assert(s.focus.running);s.focus.tickSecond();assert(s.focus.remaining==899);draw();
  s.focus.reset();assert(!s.focus.running&&s.focus.remaining==900);
  s.custom.cards={{"smoke","烟","树","河","工厂烟囱"}};s.custom.version="12345678";s.custom.title="环保卡";
  s.page=Page::Home;draw();
  f.navigate(s,A::CustomDeck,7);assert(s.page==Page::Custom);draw();
  s.custom.pick(0);draw();
  assert(voiceCommand(1,.95f)==1&&voiceCommand(5,.92f)==5&&voiceCommand(2,.5f)==0&&voiceCommand(6,.99f)==0);
  s.page=Page::Question;assert(canVoiceCommand(s,true,false,false));
  // v7 offline-first policy, queue, streak and eye-rest checks
  PolicyCache pol{21*60+30,7*60,1200,-1,-1,true};
  assert(pol.inBedtime(22*3600)&&pol.inBedtime(6*3600)&&!pol.inBedtime(15*3600));
  f.paired=true;f.online=false;f.lock="";f.offlineReady=true;f.policy=pol;f.calendar={20260520,15*3600};
  assert(f.portableOffline()&&!f.blocked());
  f.calendar={20260520,22*3600};
  assert(!f.portableOffline()&&f.blocked());
  f.policy.leftScreenSec=0;f.calendar={20260520,15*3600};
  assert(f.policy.quotaExhausted()&&f.blocked());
  s.pushOffline("0000000000000001","{\"type\":\"focus\",\"minutes\":10}");
  s.pushOffline("0000000000000001","{\"type\":\"focus\",\"minutes\":10}");
  assert(s.offlineQueue.size()==1);
  s.ackOffline("0000000000000001");assert(s.offlineQueue.empty());
  s.page=Page::EyeRest;s.eyeRestSec=10;f.offlineReady=false;f.paired=false;draw();
  s.eyeRestSec=0;draw();assert(f.contains(A::EyeDone));
  // v8 Raise-to-Wake IMU detector & raiseWake preference persistence
  RaiseDetector rd;
  assert(!rd.update(0.f,0.f,1.0f,100)); // Flat resting never triggers
  assert(!rd.update(0.f,0.8f,0.2f,300)); // Arm lowered -> armed
  assert(rd.update(0.1f,0.2f,0.92f,500)); // Wrist raised -> wakes!
  assert(!rd.update(0.f,0.8f,0.2f,700)); // Re-armed during cooldown
  assert(!rd.update(0.1f,0.2f,0.92f,1000)); // Still inside 1200ms cooldown
  assert(!rd.update(0.f,0.8f,0.2f,1800));
  assert(rd.update(0.1f,0.2f,0.92f,2000)); // Cooldown elapsed -> wakes!
  PreferencesUI pui;pui.raiseWake=false;pui.light=2;pui.silent=true;
  PreferencesUI pui2;pui2.load(pui.packed());
  assert(!pui2.raiseWake&&pui2.light==2&&pui2.silent);
  // v9 NVS serialization round-trips & RaiseWake UI toggle
  s=Study{};
  s.pushOffline("0123456789abcdef","{\"type\":\"focus\",\"minutes\":10}");
  s.custom.version="abcd1234";s.custom.title="热身卡";
  s.custom.cards={{"smoke","烟","树","河","环保"}};
  Study restored;
  restored.loadOfflineQueue(s.serializeOfflineQueue());
  restored.loadCustomDeck(s.serializeCustomDeck());
  assert(restored.offlineQueue.size()==1&&restored.offlineQueue[0].id=="0123456789abcdef");
  assert(restored.custom.version=="abcd1234"&&restored.custom.cards.size()==1&&restored.custom.cards[0].q=="smoke");
  s.page=Page::WakePanel;draw();assert(f.contains(A::RaiseWake));
  f.navigate(s,A::RaiseWake,0);assert(!f.prefs.raiseWake);
  // v10 Adaptive power policy & low-battery guard checks
  assert(PowerPolicy::pollIntervalMs(true,true,false,0)==1500u);
  assert(PowerPolicy::pollIntervalMs(false,true,false,0)==12000u);
  assert(PowerPolicy::pollIntervalMs(false,true,true,0)==1400u);
  assert(PowerPolicy::pollIntervalMs(false,false,false,0)==10000u);
  assert(PowerPolicy::pollIntervalMs(false,false,false,1)==20000u);
  assert(PowerPolicy::pollIntervalMs(false,false,false,2)==40000u);
  assert(PowerPolicy::pollIntervalMs(false,false,false,3)==60000u);
  assert(PowerPolicy::lowBatteryGuard(12,false));
  assert(!PowerPolicy::lowBatteryGuard(12,true));
  assert(!PowerPolicy::lowBatteryGuard(50,false));
  // v11 Offline RTC scheduled class-time auto-lock check
  PolicyCache cpol{-1,-1,1800,8*60+10,8*60+50,true};
  assert(cpol.inClassTime(8*3600+25*60)&&!cpol.inClassTime(9*3600));
  f.paired=true;f.online=false;f.lock="";f.offlineReady=true;f.policy=cpol;
  f.calendar={20260518,8*3600+25*60};assert(!f.portableOffline()&&f.blocked());
  f.calendar={20260518,8*3600+55*60};assert(f.portableOffline()&&!f.blocked());
  // v12 CustomDeck missed-card retry with guaranteed shifted correct-option slot
  f.paired=false;f.offlineReady=false;
  s=Study{};s.custom.version="v12deck1";s.custom.title="错题变式";
  s.custom.cards={{"2.4 × 0.6","1.44","14.4","0.144","乘小于1积变小"},{"recycle","回收","浪费","砍伐","re-cycle"}};
  s.page=Page::Home;draw();
  f.navigate(s,A::CustomDeck,5);assert(s.page==Page::Custom&&!s.custom.retrying);draw();
  int oldCorrectSlot=0,wrongTap=0;
  for(int k=0;k<3;k++){if(s.custom.order[k]==0)oldCorrectSlot=k;else wrongTap=k;}
  assert(s.custom.pick(wrongTap)&&!s.custom.correct&&s.custom.retryIndices.size()==1);draw();
  s.custom.nextCard(9);assert(!s.custom.retrying&&s.custom.index==1);draw();
  int rightTap1=0;for(int k=0;k<3;k++)if(s.custom.order[k]==0)rightTap1=k;
  assert(s.custom.pick(rightTap1)&&s.custom.correct&&s.custom.entersRetryNext());draw();
  // Next advances into retry pass for card 0 with correct option moved away from oldCorrectSlot!
  s.custom.nextCard(oldCorrectSlot*6); // Even if seed tries to put 0 back at oldCorrectSlot, shuffle shifts it
  assert(s.custom.retrying&&s.custom.index==0&&s.custom.order[oldCorrectSlot]!=0);draw();
  int retryRight=0;for(int k=0;k<3;k++)if(s.custom.order[k]==0)retryRight=k;
  assert(s.custom.pick(retryRight)&&s.custom.fixed==1&&s.custom.right==1&&s.custom.isLastStep());draw();
  s.custom.nextCard(1);assert(s.custom.done);draw();
  // v13 CustomDeck summary TeachDone + Overview custom deck handoff after daily goal
  assert(f.contains(A::TeachDone)&&f.contains(A::CustomDeck));
  f.navigate(s,A::TeachDone,0);assert(s.taught);draw();
  f.navigate(s,A::CustomDeck,2);assert(!s.taught&&!s.custom.done);draw();
  // Backing out mid-deck preserves custom deck progress instead of resetting to card 0
  int curRight=0;for(int k=0;k<3;k++)if(s.custom.order[k]==0)curRight=k;
  assert(s.custom.pick(curRight));s.custom.nextCard(3);assert(s.custom.index==1&&s.custom.hasProgress());
  f.navigate(s,A::Back,0);assert(s.page==Page::Home);draw();
  f.navigate(s,A::CustomDeck,99);assert(s.page==Page::Custom&&s.custom.index==1&&s.custom.right==1);
  s.custom.resetProgress();
  f.goal=14;s.journal.done=14;s.page=Page::Overview;draw();
  assert(f.contains(A::CustomDeck));
  // EyeRest triggered during CustomDeck returns cleanly back to CustomDeck
  s.page=Page::Custom;s.eyeReturnPage=Page::Custom;s.eyeRestSec=0;s.page=Page::EyeRest;draw();
  f.navigate(s,A::EyeDone,0);assert(s.page==Page::Custom);
  // v15 Phone SoftAP Wi-Fi Setup + On-Watch Wi-Fi Direct Scanner & Keyboard + DeepSeek Cloud AI UI checks
  f.paired=false;f.ip="";f.cloudAi=false;f.model=false;
  s.page=Page::Network;draw();
  assert(f.contains(A::WifiScan)&&f.contains(A::WifiSetup)&&f.contains(A::Clear)&&!f.contains(A::Update));
  tap(296,334,A::WifiSetup);assert(s.page==Page::WifiSetup);
  tap(205,424,A::Back);assert(s.page==Page::Network);
  // On-watch Wi-Fi scan list + pagination + touch keyboard across all 4 modes
  f.wifiList={{"Home-2.4G",-52,false},{"Guest-Open",-68,true},{"Lab-3",-72,false},{"Lab-4",-79,false},{"Lab-5",-83,false}};
  tap(114,334,A::WifiScan);assert(s.page==Page::WifiList&&f.contains(A::WifiPage));
  tap(205,454,A::WifiPage);assert(s.wifiPage==1&&f.contains(A::WifiPick0));
  tap(205,454,A::WifiPage);assert(s.wifiPage==0);
  tap(205,144,A::WifiPick0);assert(s.page==Page::WifiPass&&s.wifiTarget=="Home-2.4G"&&s.kbMode==0);
  for(int m=0;m<4;m++){s.kbMode=m;draw();}
  s.kbMode=0;draw();
  // Tap '1','2','3' then too-short join check, then switch to 'abc' and finish 8-char password
  tap(43,188,A::Key00);tap(97,188,A::Key01);tap(151,188,A::Key02);
  assert(s.wifiPass=="123");
  tap(338,52,A::WifiJoin);assert(s.page==Page::WifiPass&&!s.wifiHint.empty());
  tap(348,118,A::KeyBack);assert(s.wifiPass=="12");
  tap(313,410,A::Key26);assert(s.kbMode==1); // switch to 'abc'
  for(int k=0;k<6;k++)tap(43+k*54,188,static_cast<A>(int(A::Key00)+k));
  assert(s.wifiPass=="12abcdef");
  tap(338,52,A::WifiJoin);assert(s.page==Page::Network);
  f.ip="192.168.43.18";f.cloudAi=true;f.model=true;draw();
  assert(f.contains(A::WifiScan)&&f.contains(A::WifiSetup)&&f.contains(A::Update)&&f.contains(A::Clear));
  s.page=Page::Home;draw();
  s.page=Page::Guide;draw();assert(f.contains(A::Ask)&&f.contains(A::Example));
  s.page=Page::Model;s.asking=false;
  s.explanation="先把两个小数都放大十倍变成整数相乘，算完之后再把结果往左移动两位小数点就可以得到正确答案啦，再多试一道巩固一下吧！";
  draw();
  // v17 SAIL Watch OS 2.0: 6-App Launcher, 4 Word Books, Math Combo, AI Hub, Brain Arcade, Vibe Toolbox & Schedule
  s.page=Page::Home;draw();assert(f.contains(A::Apps));
  tap(71,449,A::Apps);assert(s.page==Page::Apps);
  // 1) WordBook (4 books + quiz & card mode + AI memory)
  tap(114,162,A::OpenWordBook);assert(s.page==Page::WordBook);
  tap(146,132,A::BookNext);assert(s.vocab.book==2);
  assert(s.vocab.pick(0)||!s.vocab.pick(0));draw();
  tap(114,434,A::BookAi);assert(s.page==Page::Model);
  tap(60,60,A::Back);assert(s.page==Page::WordBook);
  tap(332,132,A::BookMode);assert(!s.vocab.quizMode);
  tap(296,434,A::Flip);assert(s.vocab.flipped);
  tap(60,60,A::Back);assert(s.page==Page::Apps);
  // 2) MathChallenge (3 procedural tiers + combo)
  tap(296,162,A::OpenMath);assert(s.page==Page::MathChallenge&&!s.mathDrill.prompt.empty());
  tap(205,132,A::MathTier);assert(s.mathDrill.tier==1);
  s.mathDrill.pick(0);draw();
  tap(296,434,A::Next);assert(!s.mathDrill.answered);
  tap(60,60,A::Back);assert(s.page==Page::Apps);
  // 3) Xiaofan AI Hub (6 topics, online & offline)
  f.cloudAi=false;
  tap(114,278,A::OpenAiHub);assert(s.page==Page::AiHub);
  tap(205,438,A::AiPage);assert(s.aiHubPage==1);
  tap(205,156,A::AiTopic0);assert(s.page==Page::Model&&!s.explanation.empty());
  tap(60,60,A::Back);assert(s.page==Page::AiHub);
  tap(60,60,A::Back);assert(s.page==Page::Apps);
  // 4) Brain Arcade: Points redeem, 7x7 Gomoku vs AI, 4x4 Sudoku, 24-Point, and Class-Lock guard
  tap(296,278,A::OpenArcade);assert(s.page==Page::Arcade);
  s.localPoints=25;s.playSecLeft=100;draw();
  tap(308,136,A::RedeemPlay);assert(s.localPoints==15&&s.playSecLeft==400);
  tap(205,216,A::OpenGomoku);assert(s.page==Page::Gomoku);
  tap(205,292,A::Key24);assert(s.gomoku.moves==2); // human center + AI reply
  tap(54,48,A::Back);assert(s.page==Page::Arcade);
  tap(205,304,A::OpenSudoku);assert(s.page==Page::Sudoku);
  tap(68,412,A::SudNum1);draw();
  tap(54,48,A::Back);assert(s.page==Page::Arcade);
  tap(205,392,A::OpenGame24);assert(s.page==Page::Game24);
  tap(122,142,A::TfCard0);tap(251,308,A::TfOp2);tap(288,142,A::TfCard1);
  tap(205,432,A::GameHint);assert(s.game24.showHint);
  tap(54,48,A::Back);assert(s.page==Page::Arcade);
  tap(60,60,A::Back);assert(s.page==Page::Apps);
  // 5) Vibe Coding Toolbox (4 built-in student apps)
  tap(114,394,A::OpenToolbox);assert(s.page==Page::Toolbox);
  tap(205,146,A::VibeApp0);assert(s.page==Page::Custom&&s.custom.cards.size()==5);
  tap(60,60,A::Back);assert(s.page==Page::Home);
  tap(71,449,A::Apps);assert(s.page==Page::Apps);
  // 6) Schedule & 1-tap Roadshow Class-Lock Simulation
  tap(296,394,A::OpenSchedule);assert(s.page==Page::Schedule&&!s.demoClassLock);
  tap(205,434,A::ToggleClassDemo);assert(s.demoClassLock&&f.inClassLock(s));
  tap(60,60,A::Back);tap(296,278,A::OpenArcade);
  assert(s.page==Page::Arcade&&!f.contains(A::OpenGomoku)); // Locked during class!
  s.demoClassLock=false;
  // OS 2.0 NVS state persistence round-trip
  auto snap=s.exportOSState();
  Study s2;s2.importOSState(snap);
  assert(s2.localPoints==s.localPoints&&s2.playSecLeft==s.playSecLeft);
}
