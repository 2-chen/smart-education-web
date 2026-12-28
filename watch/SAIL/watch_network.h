#pragma once
#include <cJSON.h>
#include <memory>
#include <time.h>
#include "face.h"
#include "cloud_ai.h"

// A provisioning frame arrives over native USB only. Never echo credentials.
class WatchNetwork {
  Preferences prefs;
  CloudAI cloud;
  String ssid,pass,origin,ticket,token,line,opId,opJson;
  String aiKey,aiModel="deepseek-flash",aiUrl="https://api.deepseek.com/chat/completions";
  uint32_t started=0,lastPoll=0;
  int failStreak=0;
  bool waiting=false,expired=false,ntpStarted=false,ntpSynced=false,hostModel=false;
  using Json=std::unique_ptr<cJSON,decltype(&cJSON_Delete)>;
  static const char *field(cJSON *o,const char *key){
    auto value=cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(o,key));
    return value?value:"";
  }
  static bool keyOK(const String &s){
    if(s.length()!=32)return false;
    for(size_t i=0;i<s.length();i++)if(!isalnum((unsigned char)s[i])&&s[i]!='_'&&s[i]!='-')return false;
    return true;
  }
  void connectWifi(){
    started=millis();
    if(ssid.length()){
      WiFi.mode(WIFI_STA);
      WiFi.setSleep(true);
      WiFi.setAutoReconnect(true);
      WiFi.begin(ssid.c_str(),pass.c_str());
    }
  }
  void result(const char *message){
    if(waiting)Serial.printf("SAIL/1 %s\n",message);
    waiting=false;
  }
  uint32_t tickAt=0,sampleAt=0,rtcAt=0;
  bool synced=false;
  static bool readReg(int address,int reg,uint8_t *buffer,int n){
    Wire.beginTransmission(address);Wire.write(reg);
    if(Wire.endTransmission(false)||Wire.requestFrom(address,n)!=n)return false;
    for(int i=0;i<n;i++)buffer[i]=Wire.read();
    return true;
  }
  static bool writeReg(int address,int reg,uint8_t *buffer,int n){
    Wire.beginTransmission(address);Wire.write(reg);Wire.write(buffer,n);
    return Wire.endTransmission()==0;
  }
  static Calendar readCalendar(){
    uint8_t control,r[7];
    if(!readReg(0x51,0,&control,1)||(control&0x22)||!readReg(0x51,4,r,7))return {};
    return Calendar::decode(r);
  }
  bool syncClock(Face &f,Calendar c,bool force=false){
    if(!c.valid())return false;
    bool write=force||!synced||millis()-rtcAt>=3600000;
    f.calendar=c;tickAt=millis();
    if(!write)return true;
    uint8_t control,r[7];
    if(!readReg(0x51,0,&control,1))return false;
    control&=~0x22;
    c.encode(r);
    if(!writeReg(0x51,0,&control,1)||!writeReg(0x51,4,r,7))return false;
    synced=true;rtcAt=millis();return true;
  }
  void instruments(Study &s,Face &f){
    uint32_t now=millis(),elapsed=(now-tickAt)/1000;
    if(elapsed){tickAt+=elapsed*1000;f.calendar.advance(elapsed);}
    if(now-sampleAt>=15000){
      sampleAt=now;
      uint8_t status[2],level;
      f.battery=-1;f.charging=false;
      if(readReg(0x34,0,status,2)&&(status[0]&8)&&readReg(0x34,0xa4,&level,1)&&level<=100){
        f.battery=level;f.charging=(status[1]>>5)==1;
      }
      if(!f.online){
        auto c=readCalendar();
        if(c.valid()){f.calendar=c;tickAt=now;}
      }
    }
    if(f.calendar.valid()){
      s.journal.changeDay(f.calendar.date);
      char stamp[10];int sec=f.calendar.seconds;
      snprintf(stamp,sizeof(stamp),"%02d:%02d",sec/3600,sec/60%60);
      f.time=stamp;
    }
  }
  bool configure(Study &s,Face &face){
    Json root(cJSON_Parse(line.c_str()),cJSON_Delete);
    auto obj=root.get();
    if(!obj)return false;
    String hello=field(obj,"hello");
    if(hello.length()==36){Serial.printf("SAIL/1 %s\n",hello.c_str());return false;}
    auto date=cJSON_GetObjectItemCaseSensitive(obj,"date");
    auto secondsUSB=cJSON_GetObjectItemCaseSensitive(obj,"seconds");
    if(cJSON_IsNumber(date)&&cJSON_IsNumber(secondsUSB)){
      bool ok=syncClock(face,{date->valueint,secondsUSB->valueint},true);
      Serial.printf("SAIL/1 %s\n",ok?"TIME":"RTC");
      return true;
    }
    if(cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(obj,"wifiOnly"))){
      String user=field(obj,"ssid"),pw=field(obj,"pass"),ak=field(obj,"aiKey"),
             am=field(obj,"aiModel"),au=field(obj,"aiUrl");
      if(user.length()>32||pw.length()>63||ak.length()>128||am.length()>48||au.length()>128){
        Serial.println("SAIL/1 WIFI");return false;
      }
      bool reconnect=false;
      if(user.length()){
        ssid=user;pass=pw;
        prefs.putString("ssid",ssid);prefs.putString("pw",pass);
        reconnect=true;
      }
      if(ak.length()){aiKey=ak;prefs.putString("ai_key",aiKey);}
      if(am.length()){aiModel=am;prefs.putString("ai_model",aiModel);}
      if(au.length()&&au.startsWith("https://")){aiUrl=au;prefs.putString("ai_url",aiUrl);}
      if(reconnect){
        WiFi.disconnect(false,false);
        failStreak=0;ntpStarted=false;ntpSynced=false;
        connectWifi();
        if(!face.paired)face.status="正在连接 Wi-Fi";
      }
      Serial.println("SAIL/1 CLOUD");
      return true;
    }
    IPAddress host;
    auto port=cJSON_GetObjectItemCaseSensitive(obj,"port");
    String user=field(obj,"ssid"),pw=field(obj,"pass"),key=field(obj,"ticket");
    if(!keyOK(key)||!host.fromString(field(obj,"host"))||
       !(host[0]==10||(host[0]==192&&host[1]==168)||(host[0]==172&&host[1]>=16&&host[1]<=31))||
       !cJSON_IsNumber(port)||port->valueint<1||port->valueint>65535||
       user.length()>32||pw.length()>63||(!user.length()&&!ssid.length())){
      Serial.println("SAIL/1 WIFI");return false;
    }
    if(user.length()){
      WiFi.disconnect(false,false);
      ssid=user;pass=pw;
    }
    origin=String("http://")+host.toString()+":"+String(port->valueint);
    ticket=key;token="";
    expired=false;waiting=true;
    s=Study{};face.wakeEnabled=false;face.goal=0;face.model=false;
    face.paired=true;face.online=false;face.lock.clear();face.status="正在连接";
    started=millis();
    if(user.length()||WiFi.status()!=WL_CONNECTED)connectWifi();
    lastPoll=millis()-2500;
    return true;
  }

  // Only small, versioned watch packets. Never request the entire student history.
  int exchange(Study &s,Face &face,bool awake){
    WiFiClient tcp;
    HTTPClient http;
    if(!http.begin(tcp,origin+"/sync"))return -1;
    http.setConnectTimeout(1100);http.setTimeout(1600);http.setReuse(false);
    http.addHeader("Origin",origin);
    http.addHeader("Content-Type","application/json");
    String body="{\"watch\":1,\"active\":";
    body+=(awake&&s.practicing()&&face.online&&face.lock.empty())?"true":"false";
    body+=",\"dial\":1";
    body+=String(",\"tel\":[")+face.battery+","+(face.charging?1:0)+","+int(s.offlineQueue.size())+"]";
    if(!s.custom.wanted.empty()&&s.custom.wanted!=s.custom.version&&face.lock.empty())body+=",\"wantDeck\":1";
    if(s.asking&&s.page==Page::Model&&hostModel&&face.lock.empty()){
      Card q=s.recommendation[0];
      body+=String(",\"ask\":[")+q.subject+","+q.row+","+s.topic;
      if(s.topic==0&&(s.lastWrongSlot==1||s.lastWrongSlot==2))body+=String(",")+s.lastWrongSlot;
      body+="]";
    }
    if(ticket.length())body+=",\"ticket\":\""+ticket+"\"";
    else http.addHeader("Authorization","Bearer "+token);
    if(!s.pending.empty()){
      body+=String(",\"version\":\"")+deckVersion+"\",\"id\":\""+s.pending.c_str()+"\",\"action\":{\"type\":\"attempt\",";
      if(s.assisted)body+="\"hint\":true,";
      if(s.quick)body+=String("\"self\":false,\"answer\":\"")+s.quiz(s.selected)+"\",";
      else body+="\"self\":true,";
      body+=s.subject?"\"deck\":\"decimal\",\"mode\":\"times\"":
           s.listen()?"\"deck\":\"earth\",\"mode\":\"listen\"":"\"deck\":\"earth\",\"mode\":\"meaning\"";
      body+=String(",\"row\":")+s.row+",\"ok\":"+(s.correct?"true":"false")+",\"conf\":"+s.lastConf+"}";
    }else if(opId.length()&&opJson.length()){
      body+=String(",\"version\":\"")+deckVersion+"\",\"id\":\""+opId+"\",\"action\":"+opJson;
    }
    if(!s.offlineQueue.empty()&&face.lock.empty()){
      body+=",\"batch\":[";
      int n=std::min(6,int(s.offlineQueue.size()));
      for(int i=0;i<n;i++){
        if(i)body+=",";
        body+=String("{\"id\":\"")+s.offlineQueue[i].id.c_str()+"\",\"version\":\""+deckVersion+"\",\"action\":"+s.offlineQueue[i].json.c_str()+"}";
      }
      body+="]";
    }
    int status=http.POST(body+"}");
    if(status!=200||http.getSize()>6144){http.end();return status==200?400:status;}
    String reply=http.getString();
    http.end();
    Json root(cJSON_Parse(reply.c_str()),cJSON_Delete);
    auto obj=root.get();
    if(!obj)return -1;
    if(strcmp(field(obj,"version"),deckVersion))return 409;
    auto now=cJSON_GetObjectItemCaseSensitive(obj,"time");
    auto next=cJSON_GetObjectItemCaseSensitive(obj,"next");
    std::string lock=field(obj,"lock");
    if(!cJSON_IsNumber(now)||now->valueint<0||now->valueint>=86400)return 400;
    if(lock.empty())for(int i=0;i<2;i++){
      auto pair=cJSON_GetArrayItem(next,i);
      auto index=cJSON_GetArrayItem(pair,0),left=cJSON_GetArrayItem(pair,1);
      if(!cJSON_IsNumber(index)||index->valueint<0||index->valueint>=Study::length(i)||
         !cJSON_IsNumber(left)||left->valueint<1||left->valueint>100)return 400;
      s.next[i]=index->valueint;s.left[i]=left->valueint;
    }
    auto plan=cJSON_GetObjectItemCaseSensitive(obj,"sprint");
    s.available=false;
    if(lock.empty()&&plan){
      if(!cJSON_IsArray(plan)||cJSON_GetArraySize(plan)!=3)return 400;
      for(int i=0;i<3;i++){
        auto item=cJSON_GetArrayItem(plan,i);
        auto d=cJSON_GetArrayItem(item,0),r=cJSON_GetArrayItem(item,1),why=cJSON_GetArrayItem(item,2);
        if(!cJSON_IsNumber(d)||d->valueint<0||d->valueint>1||!cJSON_IsNumber(r)||
           r->valueint<0||r->valueint>=Study::length(d->valueint)||!cJSON_IsNumber(why)||
           why->valueint<0||why->valueint>5)return 400;
        s.suggested[i]={d->valueint,r->valueint,why->valueint};
      }
      s.available=true;
    }
    if(ticket.length()){
      token=field(obj,"token");
      if(!keyOK(token))return 400;
      ticket="";
      prefs.putString("ssid",ssid);prefs.putString("pw",pass);
      prefs.putString("url",origin);prefs.putString("token",token);
    }
    if(!s.pending.empty()){
      if(cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(obj,"accepted")))s.accept();
      else if(!lock.empty()){
        s.pending.clear();
        if(s.page==Page::Answer)s.page=Page::Question;
        else if(s.networkParent==Page::Answer)s.networkParent=Page::Question;
      }
      else return 400;
    }else if(opId.length()){
      if(cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(obj,"accepted"))||!lock.empty()){opId="";opJson="";}
    }
    auto date=cJSON_GetObjectItemCaseSensitive(obj,"date");
    if(cJSON_IsNumber(date))syncClock(face,{date->valueint,now->valueint});
    auto stats=cJSON_GetObjectItemCaseSensitive(obj,"progress");
    if(cJSON_IsArray(stats)&&cJSON_GetArraySize(stats)==4){
      int v[4];
      for(int i=0;i<4;i++){
        auto n=cJSON_GetArrayItem(stats,i);
        if(!cJSON_IsNumber(n)||n->valueint<0||n->valueint>8191)return 400;
        v[i]=n->valueint;
      }
      s.journal.changeDay(face.calendar.date);
      s.journal.done=v[0];face.goal=v[1];
      for(int i=0;i<2;i++)s.journal.coach.evidence[i]=v[i+2];
    }
    auto parseTriple=[](cJSON *arr,std::string &a,std::string &b,std::string &c){
      a.clear();b.clear();c.clear();
      if(!cJSON_IsArray(arr)||cJSON_GetArraySize(arr)<3)return;
      auto s0=cJSON_GetStringValue(cJSON_GetArrayItem(arr,0));
      auto s1=cJSON_GetStringValue(cJSON_GetArrayItem(arr,1));
      auto s2=cJSON_GetStringValue(cJSON_GetArrayItem(arr,2));
      if(s0&&s1&&s2){a=s0;b=s1;c=s2;}
    };
    parseTriple(cJSON_GetObjectItemCaseSensitive(obj,"notice"),face.noticeId,face.noticeTitle,face.noticeBody);
    parseTriple(cJSON_GetObjectItemCaseSensitive(obj,"task"),face.taskId,face.taskFrom,face.taskTitle);
    parseTriple(cJSON_GetObjectItemCaseSensitive(obj,"praise"),face.praiseId,face.praiseFrom,face.praiseText);
    auto cver=field(obj,"cver");
    if(*cver){
      s.custom.wanted=cver;
      if(s.custom.title.empty())s.custom.title=field(obj,"ctitle");
    }else{
      s.custom.wanted.clear();
    }
    auto cdeck=cJSON_GetObjectItemCaseSensitive(obj,"cdeck");
    if(cJSON_IsObject(cdeck)){
      auto v=field(cdeck,"v"),t=field(cdeck,"t");
      auto arr=cJSON_GetObjectItemCaseSensitive(cdeck,"cards");
      if(*v&&*t&&cJSON_IsArray(arr)){
        std::vector<CustomCard> nextCards;
        int n=std::min(16,cJSON_GetArraySize(arr));
        for(int i=0;i<n;i++){
          auto row=cJSON_GetArrayItem(arr,i);
          if(!cJSON_IsArray(row)||cJSON_GetArraySize(row)<4)continue;
          auto g=[&](int k){auto x=cJSON_GetStringValue(cJSON_GetArrayItem(row,k));return x?std::string(x):std::string();};
          nextCards.push_back({g(0),g(1),g(2),g(3),cJSON_GetArraySize(row)>4?g(4):""});
        }
        if(!nextCards.empty()){
          bool changedVer=s.custom.version!=v;
          s.custom.version=v;s.custom.title=t;s.custom.cards=std::move(nextCards);s.custom.wanted=v;
          if(changedVer||s.custom.index>=int(s.custom.cards.size())){
            s.custom.resetProgress();s.flagged=false;s.taught=false;
            if(s.page==Page::Custom)s.custom.start(millis());
          }
          prefs.putString("cd1",s.serializeCustomDeck().c_str());
        }
      }
    }
    auto flags=cJSON_GetObjectItemCaseSensitive(obj,"flags");
    face.flagCount=cJSON_IsNumber(flags)?flags->valueint:0;
    auto pts=cJSON_GetObjectItemCaseSensitive(obj,"pts");
    face.sailPoints=cJSON_IsNumber(pts)?pts->valueint:0;
    auto ackArr=cJSON_GetObjectItemCaseSensitive(obj,"batchAck");
    if(cJSON_IsArray(ackArr)){
      int n=cJSON_GetArraySize(ackArr);
      for(int i=0;i<n;i++){
        auto item=cJSON_GetStringValue(cJSON_GetArrayItem(ackArr,i));
        if(item)s.ackOffline(item);
      }
      if(n>0)prefs.putString("oq1",s.serializeOfflineQueue().c_str());
    }
    auto streak=cJSON_GetObjectItemCaseSensitive(obj,"streak");
    if(cJSON_IsArray(streak)&&cJSON_GetArraySize(streak)>=3){
      face.streakDays=cJSON_GetArrayItem(streak,0)->valueint;
      face.streakToday=cJSON_GetArrayItem(streak,1)->valueint!=0;
      face.streakFreezes=cJSON_GetArrayItem(streak,2)->valueint;
    }
    auto pol=cJSON_GetObjectItemCaseSensitive(obj,"policy");
    if(cJSON_IsArray(pol)&&cJSON_GetArraySize(pol)>=3){
      face.policy.bedMin=cJSON_GetArrayItem(pol,0)->valueint;
      face.policy.wakeMin=cJSON_GetArrayItem(pol,1)->valueint;
      face.policy.leftScreenSec=cJSON_GetArrayItem(pol,2)->valueint;
      auto cwin=cJSON_GetObjectItemCaseSensitive(obj,"cwin");
      if(cJSON_IsArray(cwin)&&cJSON_GetArraySize(cwin)>=2){
        face.policy.classStartMin=cJSON_GetArrayItem(cwin,0)->valueint;
        face.policy.classEndMin=cJSON_GetArrayItem(cwin,1)->valueint;
      }else{
        face.policy.classStartMin=face.policy.classEndMin=-1;
      }
      face.policy.known=true;
      prefs.putBytes("pol2",&face.policy,sizeof(face.policy));
    }
    face.offlineReady=true;
    hostModel=cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(obj,"model"));
    face.model=hostModel||(WiFi.status()==WL_CONNECTED&&aiKey.length()>0);
    if(s.asking&&hostModel){
      std::string answer=field(obj,"reply");
      if(!lock.empty()||answer.size()>220)answer="连接不可用，请返回使用本机提示。";
      if(!answer.empty()){s.explanation=answer;s.asking=false;}
    }
    face.lock=lock;face.online=true;face.status="已连接 · 学习手表";
    result("OK");
    return 200;
  }
public:
  void begin(Study &s,Face &face){
    prefs.begin("sail",false);
    sampleAt=millis()-15000;tickAt=millis();
    face.calendar=readCalendar();
    ssid=prefs.getString("ssid","");pass=prefs.getString("pw","");
    origin=prefs.getString("url","");token=prefs.getString("token","");
    aiKey=prefs.getString("ai_key","");
    aiModel=prefs.getString("ai_model","deepseek-flash");
    aiUrl=prefs.getString("ai_url","https://api.deepseek.com/chat/completions");
    face.paired=token.length()>0;
    if(!face.paired)face.status=ssid.length()?"正在连接 Wi-Fi":"离线体验 · 可手机配网";
    face.prefs.load(prefs.getUInt("ui3",4));
    if(!face.paired&&prefs.getBytesLength("daily4")==sizeof(Journal)){
      Journal j{};
      if(prefs.getBytes("daily4",&j,sizeof(j))==sizeof(j)&&j.day>0&&j.day==face.calendar.date)s.journal=j;
    }
    if(prefs.getBytesLength("os2")==sizeof(SailOSPersistence)){
      SailOSPersistence osSt{};
      if(prefs.getBytes("os2",&osSt,sizeof(osSt))==sizeof(osSt))s.importOSState(osSt);
    }
    instruments(s,face);
    if(face.paired){
      face.goal=0;face.status="正在连接";
      if(prefs.getBytesLength("pol2")==sizeof(PolicyCache)){
        PolicyCache savedPol{};
        if(prefs.getBytes("pol2",&savedPol,sizeof(savedPol))==sizeof(savedPol)){
          face.policy=savedPol;face.offlineReady=true;
        }
      }
      String savedDeck=prefs.getString("cd1","");
      if(savedDeck.length())s.loadCustomDeck(savedDeck.c_str());
      String savedQ=prefs.getString("oq1","");
      if(savedQ.length())s.loadOfflineQueue(savedQ.c_str());
    }
    else if(prefs.getBytesLength("quiz2")==sizeof(Notebook)){
      Notebook saved{};
      if(prefs.getBytes("quiz2",&saved,sizeof(saved))==sizeof(saved)&&saved.valid())s.book=saved;
    }
    WiFi.persistent(false);
    connectWifi();
  }
  const String &savedSsid()const{return ssid;}
  const String &savedModel()const{return aiModel;}
  bool hasAiKey()const{return aiKey.length()>0;}
  void resumeWifi(){if(ssid.length()){failStreak=0;connectWifi();}}
  void startWifiScan(Study &s,Face &face){
    face.wifiList.clear();
    s.wifiPage=0;
    face.wifiScanning=true;
    WiFi.mode(WIFI_STA);
    WiFi.disconnect(false,false);
    WiFi.scanDelete();
    int r=WiFi.scanNetworks(true,false,false,150);
    if(r!=WIFI_SCAN_RUNNING&&r<0)face.wifiScanning=false;
  }
  bool pollWifiScan(Study &s,Face &face){
    if(!face.wifiScanning)return false;
    int n=WiFi.scanComplete();
    if(n==WIFI_SCAN_RUNNING)return false;
    if(n>0){
      std::vector<int> idx(n);
      for(int i=0;i<n;i++)idx[i]=i;
      std::sort(idx.begin(),idx.end(),[](int a,int b){return WiFi.RSSI(a)>WiFi.RSSI(b);});
      for(int i:idx){
        String name=WiFi.SSID(i);
        if(!name.length())continue;
        std::string nm=name.c_str();
        bool dup=false;
        for(const auto &e:face.wifiList)if(e.ssid==nm){dup=true;break;}
        if(!dup)face.wifiList.push_back({nm,int(WiFi.RSSI(i)),WiFi.encryptionType(i)==WIFI_AUTH_OPEN});
        if(face.wifiList.size()>=12)break;
      }
    }
    WiFi.scanDelete();
    s.wifiPage=0;
    face.wifiScanning=false;
    if(ssid.length()&&s.page!=Page::WifiList&&s.page!=Page::WifiPass)connectWifi();
    return true;
  }
  void connectDirect(Study &s,Face &face,const String &ns,const String &np){
    if(!ns.length()||ns.length()>32||np.length()>63)return;
    ssid=ns;pass=np;
    prefs.putString("ssid",ssid);
    prefs.putString("pw",pass);
    failStreak=0;ntpStarted=false;ntpSynced=false;
    WiFi.disconnect(false,false);
    connectWifi();
    face.status="正在连接 Wi-Fi";
    s.page=Page::Network;
  }
  void applyPortal(Study &s,Face &face,const String &ns,bool setSsid,const String &np,bool setPass,const String &nk,bool setKey,const String &nm,bool setModel){
    if(setSsid){ssid=ns;prefs.putString("ssid",ssid);}
    if(setPass){pass=np;prefs.putString("pw",pass);}
    if(setKey){aiKey=nk;prefs.putString("ai_key",aiKey);}
    if(setModel&&nm.length()){aiModel=nm;prefs.putString("ai_model",aiModel);}
    if(ssid.length()){
      failStreak=0;ntpStarted=false;ntpSynced=false;
      connectWifi();
      if(!face.paired)face.status="正在连接 Wi-Fi";
    }
  }
  void saveUI(const Face &face){prefs.putUInt("ui3",face.prefs.packed());}
  void saveDaily(const Study &s){prefs.putBytes("daily4",&s.journal,sizeof(s.journal));}
  void saveOS(const Study &s){auto st=s.exportOSState();prefs.putBytes("os2",&st,sizeof(st));}
  void savePolicy(const Face &face){if(face.policy.known)prefs.putBytes("pol2",&face.policy,sizeof(face.policy));}
  void reset(){
    prefs.clear();prefs.end();
    WiFi.disconnect(true,true);delay(100);ESP.restart();
  }
  void enqueue(Study &s,const Face &face,const String &json){
    if(!token.length())return;
    char id[17]={};
    snprintf(id,sizeof(id),"%08lx%08lx",(unsigned long)esp_random(),(unsigned long)esp_random());
    if(face.portableOffline()){
      s.pushOffline(id,json.c_str());
      prefs.putString("oq1",s.serializeOfflineQueue().c_str());
      return;
    }
    opId=id;opJson=json;
    lastPoll=millis()-2500;
  }
  void submit(Study &s,Face &face,int choice){
    char id[17]={};
    if(face.paired)snprintf(id,sizeof(id),"%08lx%08lx",(unsigned long)esp_random(),(unsigned long)esp_random());
    bool offlineMode=face.portableOffline();
    if(s.quick)s.choose(choice,offlineMode?"":id);
    else s.grade(choice!=0,offlineMode?"":id);
    if(offlineMode&&s.page==Page::Result){
      String act="{\"type\":\"attempt\",";
      if(s.assisted)act+="\"hint\":true,";
      if(s.quick)act+=String("\"self\":false,\"answer\":\"")+s.quiz(s.selected)+"\",";
      else act+="\"self\":true,";
      act+=s.subject?"\"deck\":\"decimal\",\"mode\":\"times\"":
           s.listen()?"\"deck\":\"earth\",\"mode\":\"listen\"":"\"deck\":\"earth\",\"mode\":\"meaning\"";
      act+=String(",\"row\":")+s.row+",\"ok\":"+(s.correct?"true":"false")+",\"conf\":"+s.lastConf+"}";
      s.pushOffline(id,act.c_str());
      prefs.putString("oq1",s.serializeOfflineQueue().c_str());
    }
    if((!face.paired||offlineMode)&&s.page==Page::Result){
      prefs.putBytes("quiz2",&s.book,sizeof(s.book));
      prefs.putBytes("daily4",&s.journal,sizeof(s.journal));
    }
    lastPoll=millis()-2500;
  }
  bool tick(Study &s,Face &face,bool awake){
    auto oldStatus=face.status,oldIP=face.ip,oldLock=face.lock,oldTime=face.time;
    auto oldNotice=face.noticeId,oldTask=face.taskId,oldPraise=face.praiseId,oldCustomVer=s.custom.version;
    size_t oldQueue=s.offlineQueue.size();
    bool changed=false,available=s.available,charging=face.charging,model=face.model,cloudAi=face.cloudAi,asking=s.asking;
    int battery=face.battery,goal=face.goal,date=face.calendar.date,oldPoints=face.sailPoints;
    unsigned done=s.journal.done;
    while(Serial.available()){
      char c=Serial.read();
      if(c=='\n'){
        if(configure(s,face))changed=true;
        line="";
      }else if(line.length()<768)line+=c;
    }
    if(s.page==Page::WifiSetup||s.page==Page::WifiList||s.page==Page::WifiPass){
      bool scanDone=pollWifiScan(s,face);
      instruments(s,face);
      return changed||scanDone||face.battery!=battery||face.charging!=charging||oldTime!=face.time||oldStatus!=face.status;
    }
    if(face.wifiScanning)changed|=pollWifiScan(s,face);
    bool wifi=WiFi.status()==WL_CONNECTED;
    face.ip=wifi?WiFi.localIP().toString().c_str():"";
    if(wifi&&!face.paired&&!ntpSynced){
      if(!ntpStarted){
        configTzTime("CST-8","ntp.aliyun.com","pool.ntp.org");
        ntpStarted=true;
      }
      time_t nowSec=time(nullptr);
      if(nowSec>1700000000){
        struct tm tm{};
        localtime_r(&nowSec,&tm);
        if(syncClock(face,{(tm.tm_year+1900)*10000+(tm.tm_mon+1)*100+tm.tm_mday,
                           tm.tm_hour*3600+tm.tm_min*60+tm.tm_sec},false))ntpSynced=true;
      }
    }
    if(!face.paired){
      if(wifi){
        failStreak=0;
        face.status=aiKey.length()?"DeepSeek AI 已就绪":"Wi-Fi 已连接 · 独立模式";
      }else if(ssid.length()){
        uint32_t waitMs=PowerPolicy::pollIntervalMs(awake,false,false,failStreak);
        if(millis()-started>waitMs){
          started=millis();if(failStreak<4)failStreak++;
          WiFi.reconnect();
          face.status="请检查 2.4G 网络";
        }else if(face.status!="请检查 2.4G 网络"){
          face.status="正在连接 Wi-Fi";
        }
      }else{
        face.status="离线体验 · 可手机配网";
      }
    }
    if(face.paired&&!expired){
      if(!wifi){
        face.online=false;face.status="正在连接 Wi-Fi";
        uint32_t waitMs=PowerPolicy::pollIntervalMs(awake,false,false,failStreak);
        if(millis()-started>waitMs){
          result("WIFI");started=millis();if(failStreak<4)failStreak++;
          WiFi.reconnect();
          face.status="请检查网络或密码";
        }
      }else{
        bool urgent=!s.pending.empty()||opId.length()>0||(s.asking&&hostModel)||!s.offlineQueue.empty();
        uint32_t interval=PowerPolicy::pollIntervalMs(awake,face.online,urgent,failStreak);
        if(millis()-lastPoll>=interval){
          bool grading=!s.pending.empty();
          int status=exchange(s,face,awake);
          lastPoll=millis();
          if(status==200){
            failStreak=0;
          }else{
            face.online=false;if(failStreak<4)failStreak++;
            expired=status==400||status==401||status==409||status==403;
            face.status=status==409?"请更新题库固件":expired?"请重新绑定手表":"正在重连配对台";
            if(expired||millis()-started>22000)result(status==409?"VERSION":"LINK");
          }
          changed|=grading&&s.pending.empty();
        }
      }
    }
    bool useCloudAi=wifi&&aiKey.length()>0&&(!face.paired||!hostModel);
    face.cloudAi=useCloudAi;
    if(!face.paired)face.model=useCloudAi;
    else if(useCloudAi)face.model=true;
    if(useCloudAi){
      if(s.asking&&s.page==Page::Model&&face.lock.empty()){
        std::string ans;
        if(cloud.consume(ans)){s.explanation=ans;s.asking=false;changed=true;}
        else if(!cloud.isBusy()){
          if(!cloud.start(s,aiUrl,aiKey,aiModel)){
            s.explanation="无法发起 AI 请求，请检查网络。";
            s.asking=false;changed=true;
          }
        }
      }else if(!s.asking){
        cloud.cancel();
      }
    }else{
      cloud.cancel();
    }
    instruments(s,face);
    if(PowerPolicy::lowBatteryGuard(face.battery,face.charging)){
      if(face.wakeEnabled){face.wakeEnabled=false;changed=true;}
      if(face.prefs.light>0){face.prefs.light=0;changed=true;}
    }
    changed|=face.battery!=battery||face.charging!=charging||s.asking!=asking||model!=face.model||cloudAi!=face.cloudAi||
             face.goal!=goal||date!=face.calendar.date||done!=s.journal.done||face.sailPoints!=oldPoints||
             s.custom.version!=oldCustomVer||s.offlineQueue.size()!=oldQueue;
    return changed||available!=s.available||oldStatus!=face.status||oldIP!=face.ip||oldLock!=face.lock||oldTime!=face.time||
           oldNotice!=face.noticeId||oldTask!=face.taskId||oldPraise!=face.praiseId;
  }
};
