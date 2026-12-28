#pragma once
#include "generated.h"
#include "apps.h"
#include <string>
#include <array>
#include <vector>

enum class Page {
  Dial, Overview, Inbox, Focus, Custom, EyeRest, Center, WakePanel,
  Assistant, Guide, Model, Home, Question, Answer, Result, Finish, Teach,
  Settings, Network, WifiSetup, WifiList, WifiPass, Switch, Reset, Update,
  Apps, WordBook, MathChallenge, AiHub, Arcade, Gomoku, Sudoku, Game24, Toolbox, Schedule
};
struct Card {
  int subject=0,row=0,reason=0;
};
using Plan=std::array<Card,3>;

// Stored in NVS only for unpaired practice. No names, audio or timestamps.
struct Notebook {
  uint64_t errors[2]={};
  uint8_t cursor[2]={},first=0;
  bool valid()const{
    return cursor[0]<16&&cursor[1]<64&&first<2&&!(errors[0]>>16);
  }
};
// Bayesian knowledge tracing. Use the last 12 outcomes of each skill,
// oldest first. Leading 1 is a sentinel, not a correct answer.
struct Coach {
  uint16_t evidence[2]={1,1};
  void observe(int d,bool ok){
    evidence[d]=(evidence[d]<<1)|ok;
    if(evidence[d]>=8192)evidence[d]=4096|(evidence[d]&4095);
  }
  float mastery(int d)const{
    float prior=.35f;
    int mask=4096;
    while(mask>1&&mask>evidence[d])mask>>=1;
    for(mask>>=1;mask;mask>>=1){
      bool ok=evidence[d]&mask;
      float known=prior*(ok?.9f:.1f),unknown=(1-prior)*(ok?.3f:.7f);
      float posterior=known/(known+unknown);
      prior=.12f+.88f*posterior;
    }
    return prior;
  }
  Plan rank(Plan cards)const{
    auto score=[&](Card c){
      int tier=c.reason==1||c.reason==2||c.reason==5?0:c.reason==3?1:2;
      return tier+mastery(c.subject);
    };
    for(int i=1;i<3;i++)if(score(cards[i])<score(cards[0]))std::swap(cards[0],cards[i]);
    return cards;
  }
};
struct Journal{
  Coach coach;
  int day=0;
  unsigned done=0;
  void changeDay(int date){
    if(date>0&&day!=date){day=date;done=0;}
  }
};
struct CustomCard {
  std::string q,a,d1,d2,hint;
  const char *option(int slot)const{return slot==0?a.c_str():slot==1?d1.c_str():d2.c_str();}
};
struct CustomDeck {
  std::string version,title,wanted;
  std::vector<CustomCard> cards;
  std::vector<int> retryIndices,priorSlots;
  int index=0,cursor=0,right=0,retried=0,fixed=0,selected=-1,order[3]={0,1,2};
  bool started=false,answered=false,correct=false,retrying=false,done=false;
  void resetProgress(){
    index=0;cursor=0;right=0;retried=0;fixed=0;selected=-1;
    retryIndices.clear();priorSlots.clear();
    started=false;answered=false;correct=false;retrying=false;done=false;
  }
  bool inProgress()const{return started&&!done&&!cards.empty();}
  bool hasProgress()const{return inProgress()&&(cursor>0||answered||retrying);}
  void start(unsigned seed){
    if(cards.empty())return;
    resetProgress();
    started=true;
    shuffle(seed,-1);
  }
  void shuffle(unsigned seed,int avoidCorrectPos=-1){
    answered=false;correct=false;selected=-1;
    unsigned pos=seed%3,step=1+(seed/3)%2;
    for(unsigned i=0;i<3;i++)order[i]=(pos+i*step)%3;
    if(avoidCorrectPos>=0&&avoidCorrectPos<3&&order[avoidCorrectPos]==0){
      std::swap(order[avoidCorrectPos],order[(avoidCorrectPos+step)%3]);
    }
  }
  bool pick(int i){
    if(answered||done||i<0||i>=3||index<0||index>=int(cards.size()))return false;
    selected=order[i];correct=(selected==0);answered=true;
    if(retrying){
      if(correct)fixed++;
    }else{
      if(correct)right++;
      else{
        int oldPos=0;
        for(int k=0;k<3;k++)if(order[k]==0)oldPos=k;
        retryIndices.push_back(index);
        priorSlots.push_back(oldPos);
      }
    }
    return true;
  }
  int currentStep()const{return retrying?retried+1:cursor+1;}
  int totalSteps()const{return retrying?int(retryIndices.size()):int(cards.size());}
  bool entersRetryNext()const{
    return !retrying&&cursor+1>=int(cards.size())&&!retryIndices.empty();
  }
  bool isLastStep()const{
    if(retrying)return retried+1>=int(retryIndices.size());
    return cursor+1>=int(cards.size())&&retryIndices.empty();
  }
  void nextCard(unsigned seed){
    if(done)return;
    if(!retrying){
      if(cursor+1<int(cards.size())){
        cursor++;index=cursor;
        shuffle(seed,-1);
        return;
      }
      if(!retryIndices.empty()){
        retrying=true;retried=0;
        index=retryIndices[0];
        shuffle(seed,priorSlots[0]);
        return;
      }
      done=true;
      return;
    }
    if(retried+1<int(retryIndices.size())){
      retried++;
      index=retryIndices[retried];
      shuffle(seed,priorSlots[retried]);
      return;
    }
    done=true;
  }
};
struct FocusTimer {
  int minutes=10,remaining=600;
  bool running=false,finished=false,reported=false;
  void cycle(){
    if(running)return;
    minutes=minutes==5?10:minutes==10?15:5;
    remaining=minutes*60;finished=false;reported=false;
  }
  void toggle(){
    if(finished){reset();return;}
    running=!running;
  }
  void reset(){
    running=false;finished=false;reported=false;remaining=minutes*60;
  }
  bool tickSecond(){
    if(!running||remaining<=0)return false;
    remaining--;
    if(remaining==0){running=false;finished=true;return true;}
    return true;
  }
};
struct QueuedAction {
  std::string id,json;
};
struct Study {
  Page page=Page::Dial,settingParent=Page::Home,eyeReturnPage=Page::Dial;
  Journal journal;
  CustomDeck custom;
  FocusTimer focus;
  std::vector<QueuedAction> offlineQueue;
  int eyeRestSec=0,lastWrongSlot=0,lastConf=2;
  std::string wifiTarget,wifiPass,wifiHint;
  int wifiPage=0,kbMode=0;
  bool wifiOpen=false;
  WordTrainer vocab;
  MathDrill mathDrill;
  GomokuGame gomoku;
  Sudoku4 sudoku;
  TwentyFourGame game24;
  int localPoints=20,playSecLeft=300,aiHubPage=0;
  bool demoClassLock=false;
  std::string aiCustomTitle,aiCustomPrompt;
  Page aiReturnPage=Page::Guide;
  void addPoints(int pts){if(pts>0)localPoints=std::min(9999,localPoints+pts);}
  void loadBuiltinMiniApp(int idx,unsigned rseed){
    const auto &app=builtinMiniApps[idx&3];
    custom=CustomDeck{};
    custom.version=app.ver;
    custom.title=app.title;
    custom.wanted=custom.version;
    for(const auto &r:app.rows)custom.cards.push_back({r.q,r.a,r.d1,r.d2,r.hint});
    flagged=false;taught=false;
    custom.start(rseed);
    page=Page::Custom;
  }
  SailOSPersistence exportOSState()const{
    SailOSPersistence st;
    st.localPoints=localPoints;
    st.playSecLeft=playSecLeft;
    st.gomokuWins=gomoku.wins;
    st.sudokuSolved=sudoku.solvedCount;
    st.tfSolved=game24.solved;
    st.mathBest=mathDrill.bestStreak;
    for(int i=0;i<4;i++)st.wordMastered[i]=vocab.mastered[i];
    return st;
  }
  void importOSState(const SailOSPersistence &st){
    if(st.magic!=0x53414932)return;
    localPoints=std::max(0,std::min(9999,st.localPoints));
    playSecLeft=std::max(0,std::min(3600,st.playSecLeft));
    gomoku.wins=std::max(0,st.gomokuWins);
    sudoku.solvedCount=std::max(0,st.sudokuSolved);
    game24.solved=std::max(0,st.tfSolved);
    mathDrill.bestStreak=std::max(0,st.mathBest);
    for(int i=0;i<4;i++)vocab.mastered[i]=st.wordMastered[i];
  }
  void pushOffline(const std::string &id,const std::string &json){
    if(id.empty()||json.empty())return;
    for(const auto &q:offlineQueue)if(q.id==id)return;
    if(offlineQueue.size()>=24)offlineQueue.erase(offlineQueue.begin());
    offlineQueue.push_back({id,json});
  }
  void ackOffline(const std::string &id){
    for(auto it=offlineQueue.begin();it!=offlineQueue.end();++it){
      if(it->id==id){offlineQueue.erase(it);return;}
    }
  }
  std::string serializeOfflineQueue()const{
    std::string out;
    for(const auto &q:offlineQueue){out+=q.id;out+='\t';out+=q.json;out+='\n';}
    return out;
  }
  void loadOfflineQueue(const std::string &raw){
    offlineQueue.clear();
    size_t pos=0;
    while(pos<raw.size()&&offlineQueue.size()<24){
      size_t nl=raw.find('\n',pos);
      if(nl==std::string::npos)nl=raw.size();
      size_t tab=raw.find('\t',pos);
      if(tab!=std::string::npos&&tab<nl){
        std::string id=raw.substr(pos,tab-pos),js=raw.substr(tab+1,nl-tab-1);
        if(id.size()==16&&!js.empty())offlineQueue.push_back({id,js});
      }
      pos=nl+1;
    }
  }
  std::string serializeCustomDeck()const{
    if(custom.version.empty()||custom.cards.empty())return "";
    std::string out=custom.version+"\t"+custom.title+"\n";
    for(const auto &c:custom.cards){
      out+=c.q+"\t"+c.a+"\t"+c.d1+"\t"+c.d2+"\t"+c.hint+"\n";
    }
    return out;
  }
  void loadCustomDeck(const std::string &raw){
    custom=CustomDeck{};
    size_t nl=raw.find('\n');
    if(nl==std::string::npos)return;
    size_t tab=raw.find('\t');
    if(tab==std::string::npos||tab>=nl)return;
    custom.version=raw.substr(0,tab);
    custom.title=raw.substr(tab+1,nl-tab-1);
    custom.wanted=custom.version;
    size_t pos=nl+1;
    while(pos<raw.size()&&custom.cards.size()<16){
      size_t end=raw.find('\n',pos);
      if(end==std::string::npos)end=raw.size();
      std::string line=raw.substr(pos,end-pos);
      std::string fields[5];int k=0;size_t s=0;
      for(;k<4;k++){
        size_t t=line.find('\t',s);
        if(t==std::string::npos)break;
        fields[k]=line.substr(s,t-s);s=t+1;
      }
      if(k==4){
        fields[4]=line.substr(s);
        if(!fields[0].empty()&&!fields[1].empty())custom.cards.push_back({fields[0],fields[1],fields[2],fields[3],fields[4]});
      }
      pos=end+1;
    }
    if(custom.cards.empty())custom=CustomDeck{};
  }
  Plan recommendation{};
  int step=0,topic=0;
  std::string explanation;
  bool asking=false,fromQuestion=false,assisted=false,sawGuide=false;
  void consult(bool bound){
    fromQuestion=false;sawGuide=false;
    recommendation=journal.coach.rank(bound?suggested:localPlan());
    if(suspended!=Page::Home)recommendation[0]={subject,row,4};
    step=0;page=Page::Assistant;
  }
  void help(){
    suspended=Page::Question;fromQuestion=true;
    recommendation[0]={subject,row,reason};
    step=0;assisted=true;
    if(!subject)revealed=true;
    page=Page::Guide;
  }
  void guided(bool bound,unsigned randomSeed){
    if(suspended!=Page::Home){open(quick?2:subject,bound,randomSeed);return;}
    if(bound&&!available)return;
    auto keep=suggested;
    suggested=recommendation;
    available=true;
    startQuick(true,randomSeed);
    assisted=sawGuide;
    if(!subject)revealed=true;
    suggested=keep;
    available=bound;
  }
  Page suspended=Page::Home,networkParent=Page::Settings;
  int requested=0;
  bool paused(int mode)const{
    return suspended!=Page::Home&&mode==(quick?2:subject);
  }
  void leave(){
    if(!pending.empty())return;
    if(page==Page::Question||page==Page::Answer||page==Page::Result)suspended=page;
    page=Page::Home;
  }
  void open(int mode,bool bound,unsigned randomSeed){
    if(!pending.empty()||(mode==2&&bound&&!available))return;
    if(paused(mode)){
      page=suspended;
      suspended=Page::Home;
    }else if(suspended!=Page::Home&&page!=Page::Switch){
      requested=mode;
      page=Page::Switch;
    }else{
      suspended=Page::Home;
      if(mode==2)startQuick(bound,randomSeed);
      else begin(mode,bound);
    }
  }
  int subject=0,row=0,done=0,right=0,limit=6;
  int next[2]={0,0},left[2]={6,8};
  bool correct=false;
  std::string pending;
  Notebook book;
  Plan suggested{},round{},retry{};
  bool available=false,quick=false,heard=false,revealed=false;
  int missed=0,retried=0,fixed=0,reason=0,selected=-1;
  unsigned seed=0;
  int order[3]={},priorPosition[3]={};
  bool corrected[3]={},hint=false,flagged=false,taught=false;
  static int length(int s) {
    return s ? sizeof(maths)/sizeof(*maths) : sizeof(english)/sizeof(*english);
  }
  const char *side(int i) const {return subject ? maths[row][i] : english[row][i];}
  const char *quiz(int i) const {return subject ? timesQuiz[row][i] : wordsQuiz[row][i];}
  bool practicing() const {
    return page==Page::Assistant||page==Page::Guide||page==Page::Model||page==Page::Question||page==Page::Answer||page==Page::Result||page==Page::Teach||page==Page::Custom||page==Page::WordBook||page==Page::MathChallenge||page==Page::AiHub;
  }
  bool playingGame() const {
    return page==Page::Gomoku||page==Page::Sudoku||page==Page::Game24;
  }
  Plan localPlan()const{
    Plan plan;
    int first=book.first;
    uint64_t used[2]={};
    for(auto &card:plan){
      int s=first;
      if(!(book.errors[s]&~used[s])&&(book.errors[1-s]&~used[1-s]))s=1-s;
      bool wrong=book.errors[s]&~used[s];
      int r=book.cursor[s];
      while((used[s]>>r&1)||(wrong&&!(book.errors[s]>>r&1)))r=(r+1)%length(s);
      used[s]|=uint64_t(1)<<r;
      card={s,r,wrong?2:4};
      first=1-s;
    }
    return plan;
  }
  void startQuick(bool bound,unsigned randomSeed){
    if(bound&&!available)return;
    quick=true;
    seed=randomSeed;
    round=bound?suggested:localPlan();
    done=right=missed=retried=fixed=0;
    limit=3;
    advance(bound);
  }
  void begin(int s,bool bound) {
    quick=false;
    subject=s;
    limit=bound ? left[s] : (s ? 8 : 6);
    done=right=0;
    advance(bound);
  }
  bool correcting()const{return quick&&done==3;}
  bool listen()const{return quick&&!subject&&!revealed&&heard;}
  void advance(bool bound) {
    if(done>=limit&&(!quick||retried>=missed)){page=Page::Finish;return;}
    assisted=false;
    if(quick){
      Card card=correcting()?retry[retried]:round[done];
      subject=card.subject;row=card.row;reason=card.reason;
      heard=revealed=flagged=false;selected=-1;lastWrongSlot=0;
      unsigned pos=seed%3,step=1+(seed/3)%2;
      seed=seed/6;
      for(unsigned i=0;i<3;i++)order[i]=(pos+i*step)%3;
      if(correcting()){
        int old=priorPosition[retried];
        if(order[old]==0)std::swap(order[old],order[(old+step)%3]);
      }
    }else row=bound?next[subject]:book.cursor[subject];
    page=Page::Question;
  }
  void teach(){
    if(!quick||page!=Page::Finish)return;
    Card focus=missed?retry[0]:round[0];
    for(int i=0;i<missed;i++)if(!corrected[i]){focus=retry[i];break;}
    subject=focus.subject;row=focus.row;hint=false;taught=false;
    page=Page::Teach;
  }
  void choose(int i,const std::string &id){
    if(!quick||page!=Page::Question||!pending.empty()||i<0||i>=3||(!subject&&!heard&&!revealed))return;
    selected=order[i];
    lastWrongSlot=selected==0?0:selected;
    page=Page::Answer;
    grade(selected==0,id);
  }
  void grade(bool ok,const std::string &id) {
    if(page!=Page::Answer||!pending.empty())return;
    correct=ok;
    pending=id;
    if(id.empty()){
      journal.done++;if(!assisted||!ok)journal.coach.observe(subject,ok);
      uint64_t mask=uint64_t(1)<<row;
      if(ok)book.errors[subject]&=~mask;
      else book.errors[subject]|=mask;
      book.cursor[subject]=(row+1)%length(subject);
      book.first=1-subject;
      accept();
    }
  }
  void accept(){
    if(page!=Page::Answer&&pending.empty())return;
    pending.clear();
    if(correcting()){
      corrected[retried++]=correct;
      if(correct)fixed++;
    }else{
      if(quick&&!correct){
        for(int i=0;i<3;i++)if(order[i]==0)priorPosition[missed]=i;
        retry[missed++]=round[done];
      }
      done++;
      if(correct)right++;
    }
    if(page==Page::Answer)page=Page::Result;
    else if(networkParent==Page::Answer)networkParent=Page::Result;
  }
};
