// Waveshare ESP32-S3-Touch-AMOLED-2.06 / 2.06-EN, 32 MB flash + 8 MB OPI.
#include <Arduino.h>
#include <Arduino_GFX_Library.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <Update.h>
#include <ESP_I2S.h>
#include <Wire.h>
#include <esp_log.h>
#include "es8311.h"
#include "face.h"
#include "watch_network.h"
#include "watch_update.h"
#include "wifi_portal.h"
#include "generatedVoice.h"
#include "wake.h"
#include "imu.h"

Arduino_ESP32QSPI bus(12,11,4,5,6,7);
Arduino_CO5300 display(&bus,8,0,410,502,22,0,0,0);
I2SClass audio;
WakeListener listener;
ImuWake imu;
bool touching=false;
WatchNetwork host;
WirelessUpdate updater;
WifiPortal portal;
Study study;
Face face{};
bool dirty=true,awake=true,audioReady=false;
uint32_t lastTap=0,lastFocusTick=0,lastEyeTick=0,lastBtnEdge=0,questionAt=0;
int activeScreenSec=0;
bool lastBtnState=HIGH;

uint16_t *spare=nullptr;
int slide=0;

void initTouch(bool active){
  Wire.beginTransmission(0x38);Wire.write(0x86);Wire.write(active?0x00:0x01);Wire.endTransmission();
  Wire.beginTransmission(0x38);Wire.write(0xA5);Wire.write(0x00);Wire.endTransmission();
}
void resetTouchChip(){
  digitalWrite(9,LOW);delay(6);digitalWrite(9,HIGH);delay(45);
  initTouch(true);
}

void paint(){
  // Optional second PSRAM surface. A slow panel skips intermediate frames.
  // Never keep the update code or a paused exercise in the transition.
  bool animate=spare&&slide&&!face.prefs.reduced&&!face.blocked()&&study.page!=Page::Update&&study.page!=Page::WifiSetup&&study.page!=Page::WifiList&&study.page!=Page::WifiPass;
  if(animate)std::swap(face.pixels,spare);
  face.draw(study);
  if(animate){
    uint32_t start=millis();
    int prior=0;
    for(int i=1;i<=4;i++){
      int t=std::max(i*26,int(millis()-start));
      if(t>=122)break;
      float rem=1.f-t/135.f;
      int distance=int((abs(slide)==2?502:410)*(1-rem*rem*rem));
      if(distance<=prior)continue;
      int step=distance-prior;
      if(abs(slide)==2){
        int stride=410;
        if(slide>0){
          memmove(spare,spare+step*stride,(502-step)*stride*2);
          memcpy(spare+(502-step)*stride,face.pixels+prior*stride,step*stride*2);
        }else{
          memmove(spare+step*stride,spare,(502-step)*stride*2);
          memcpy(spare,face.pixels+(502-distance)*stride,step*stride*2);
        }
      }else for(int y=0;y<502;y++){
        auto old=spare+y*410,frame=face.pixels+y*410;
        if(slide>0){
          memmove(old,old+step,(410-step)*2);
          memcpy(old+410-step,frame+prior,step*2);
        }else{
          memmove(old+step,old,(410-step)*2);
          memcpy(old,frame+410-distance,step*2);
        }
      }
      display.draw16bitRGBBitmap(0,0,spare,410,502);
      prior=distance;
    }
  }
  slide=0;
  display.draw16bitRGBBitmap(0,0,face.pixels,410,502);
  dirty=false;
}

bool startAudio(){
  audio.setPins(41,45,40,42,16);
  if(!audio.begin(I2S_MODE_STD,16000,I2S_DATA_BIT_WIDTH_16BIT,I2S_SLOT_MODE_STEREO,I2S_STD_SLOT_BOTH))return false;
  auto dev=es8311_create(0,ES8311_ADDRESS_0);
  es8311_clock_config_t clock={false,false,true,16000*256,16000};
  bool ok=dev&&es8311_init(dev,&clock,ES8311_RESOLUTION_16,ES8311_RESOLUTION_16)==ESP_OK&&
    es8311_sample_frequency_config(dev,clock.mclk_frequency,16000)==ESP_OK&&
    es8311_microphone_config(dev,false)==ESP_OK&&es8311_voice_volume_set(dev,72,nullptr)==ESP_OK;
  listener.attach(audio.rxChan(),ok&&es8311_microphone_gain_set(dev,ES8311_MIC_GAIN_18DB)==ESP_OK);
  return ok;
}

void speak(){
  if(!audioReady){
    face.label("音频未就绪",328,23,Face::pink);
    display.draw16bitRGBBitmap(0,0,face.pixels,410,502);
    delay(850);return;
  }
  face.playing=true;paint();digitalWrite(46,HIGH);delay(20);
  uint8_t samples[1024]={};
  uint32_t offset=pcmOffset[study.row],end=pcmOffset[study.row+1];
  while(offset<end){
    size_t used=0;
    while(used<sizeof(samples)&&offset<end){
      samples[used]=samples[used+2]=pcm[offset++];
      samples[used+1]=samples[used+3]=pcm[offset++];
      used+=4;
    }
    audio.write(samples,used);
  }
  memset(samples,0,sizeof(samples));
  for(int i=0;i<8;i++)audio.write(samples,sizeof(samples));
  delay(80);digitalWrite(46,LOW);face.playing=false;
}

void activate(Action a){
  if(a==Action::None||!face.contains(a))return;
  auto old=study.page;
  if(a==Action::Update)updater.start(study,face);
  else if(a==Action::Back&&old==Page::Update)updater.stop(study,face);
  else if(a==Action::WifiSetup)portal.start(study,face,host.savedSsid(),host.savedModel(),host.hasAiKey());
  else if(a==Action::Back&&old==Page::WifiSetup){portal.stop(study,face);host.resumeWifi();}
  else if(a==Action::WifiScan){
    study.page=Page::WifiList;study.wifiPage=0;
    host.startWifiScan(study,face);
  }
  else if(a==Action::Back&&old==Page::WifiList){
    face.navigate(study,a,esp_random());
    if(WiFi.status()!=WL_CONNECTED)host.resumeWifi();
  }
  else if(a==Action::WifiJoin){
    if(!study.wifiPass.empty()&&study.wifiPass.size()<8){
      study.wifiHint="密码至少 8 位（免密请删空）";
    }else{
      study.wifiHint.clear();
      host.connectDirect(study,face,study.wifiTarget.c_str(),study.wifiPass.c_str());
    }
  }
  else if(a==Action::Erase)host.reset();
  else if(a==Action::Miss||a==Action::Know){
    study.lastConf=a==Action::Know?(millis()-questionAt>8000?1:2):0;
    host.submit(study,face,a==Action::Know);
    if(a==Action::Know){study.addPoints(2);host.saveOS(study);}
  }
  else if(a==Action::FlagTablet){
    if(study.page==Page::Custom)host.enqueue(study,face,String("{\"type\":\"flag\",\"deck\":\"custom\",\"row\":")+study.custom.index+"}");
    else host.enqueue(study,face,String("{\"type\":\"flag\",\"deck\":\"")+(study.subject?"decimal":"earth")+"\",\"row\":"+study.row+"}");
    face.navigate(study,a,esp_random());
  }else if(a==Action::TeachDone){
    if(!study.taught){
      if(study.page==Page::Custom){
        int focusIdx=study.custom.retryIndices.empty()?0:study.custom.retryIndices[0];
        host.enqueue(study,face,String("{\"type\":\"teachDone\",\"deck\":\"custom\",\"row\":")+focusIdx+"}");
      }else{
        host.enqueue(study,face,String("{\"type\":\"teachDone\",\"deck\":\"")+(study.subject?"decimal":"earth")+"\",\"row\":"+study.row+"}");
      }
    }
    face.navigate(study,a,esp_random());
  }else if(a==Action::AckNotice&&!face.noticeId.empty()){
    host.enqueue(study,face,String("{\"type\":\"ackNotice\",\"id\":\"")+face.noticeId.c_str()+"\"}");
    face.navigate(study,a,esp_random());
  }else if(a==Action::DoneTask&&!face.taskId.empty()){
    host.enqueue(study,face,String("{\"type\":\"done\",\"id\":\"")+face.taskId.c_str()+"\",\"done\":true}");
    face.navigate(study,a,esp_random());
  }else if(a==Action::SeenPraise&&!face.praiseId.empty()){
    host.enqueue(study,face,String("{\"type\":\"seenPraise\",\"id\":\"")+face.praiseId.c_str()+"\"}");
    face.navigate(study,a,esp_random());
  }else if(a>=Action::ChoiceA&&a<=Action::ChoiceC){
    int slot=int(a)-int(Action::ChoiceA);
    if(study.page==Page::WordBook){
      if(study.vocab.pick(slot)){
        study.addPoints(2);
        if(!face.paired||face.portableOffline()){study.journal.done++;host.saveDaily(study);}
      }
      host.saveOS(study);
    }else if(study.page==Page::MathChallenge){
      if(study.mathDrill.pick(slot)){
        study.addPoints(study.mathDrill.streak>=3?4:2);
        if(!face.paired||face.portableOffline()){study.journal.done++;host.saveDaily(study);}
      }
      host.saveOS(study);
    }else if(study.page==Page::Custom){
      if(study.custom.pick(slot)){
        if(study.custom.correct){study.addPoints(2);host.saveOS(study);}
        if(!face.paired||face.portableOffline()){
          study.journal.done++;
          host.saveDaily(study);
        }
        host.enqueue(study,face,String("{\"type\":\"customAttempt\",\"deckVer\":\"")+study.custom.version.c_str()+"\",\"index\":"+study.custom.index+",\"ok\":"+(study.custom.correct?"true":"false")+"}");
      }
    }else{
      if(!study.subject&&face.quiet())study.revealed=true;
      bool willBeOk=study.order[slot]==0;
      study.lastConf=!willBeOk?0:(study.assisted||millis()-questionAt>8000)?1:2;
      host.submit(study,face,slot);
      if(willBeOk){study.addPoints(2);host.saveOS(study);}
    }
  }else{
    int prevPts=study.localPoints,prevPlay=study.playSecLeft;
    face.navigate(study,a,esp_random());
    if(study.localPoints!=prevPts||study.playSecLeft!=prevPlay)host.saveOS(study);
    if(a==Action::Speak)speak();
    if(a==Action::Brightness||a==Action::Silent||a==Action::Motion||a==Action::RaiseWake){
      host.saveUI(face);
      if(a==Action::Brightness)display.setBrightness(face.prefs.brightness());
    }
    if(old!=study.page&&study.page==Page::Question)questionAt=millis();
    if(old!=study.page&&study.pending.empty()){
      slide=a==Action::Overview||(a==Action::Back&&old!=Page::Overview)?-1:1;
      if(a==Action::Learn||(old==Page::Center&&study.page==Page::Dial))slide=2;
      if(a==Action::Center||(old==Page::Home&&study.page==Page::Dial))slide=-2;
    }
  }
  dirty=true;
}

// FT3168: press shows feedback, release commits. A second contact, wake tap,
// cancelled drag or stale control after a network change can never submit.
void touch(){
  static Gesture g;
  static bool ignore=false;
  static uint32_t began=0;
  static int i2cErrors=0;
  Wire.beginTransmission(0x38);Wire.write(0x02);
  if(Wire.endTransmission(false)!=0||Wire.requestFrom(0x38,5)!=5){
    if(awake&&++i2cErrors>=35){i2cErrors=0;resetTouchChip();}
    return;
  }
  i2cErrors=0;
  int count=Wire.read()&15;
  int x=(Wire.read()&15)<<8;x|=Wire.read();
  int y=(Wire.read()&15)<<8;y|=Wire.read();
  touching=count!=0||g.down;
  if(!count){
    ignore=false;
    if(g.down){
      Action a=g.release(face);
      dirty=true;
      if(millis()-began<2500){
        activate(a);
        if(study.page!=Page::Dial)listener.poll(false);
        if(slide&&abs(g.dx)>=72&&abs(g.dy)<68)slide=g.dx>0?-1:1;
      }
      lastTap=millis();
    }
    return;
  }
  if(ignore)return;
  if(!awake||count!=1||x>=410||y>=502){
    if(!awake){
      initTouch(true);
      paint();
      display.setBrightness(face.prefs.brightness());awake=true;
    }
    ignore=true;g.down=false;face.pressed=face.dragHint=Action::None;
    lastTap=millis();dirty=true;return;
  }
  auto prior=face.pressed,priorHint=face.dragHint;
  if(!g.down){
    began=millis();g.start(face,x,y);
  }else g.move(face,x,y);
  lastTap=millis();
  dirty|=prior!=face.pressed||priorHint!=face.dragHint;
}

void setup(){
  Serial.setTxTimeoutMs(0);
  Serial.setRxBufferSize(1024);
  Serial.begin(115200);
  esp_log_level_set("*",ESP_LOG_NONE);
  pinMode(46,OUTPUT);digitalWrite(46,LOW);
  pinMode(0,INPUT_PULLUP);
  face.pixels=(uint16_t*)ps_malloc(Face::W*Face::H*2);
  if(!face.pixels||!display.begin()){
    while(true){Serial.println("SAIL: check OPI PSRAM and CO5300");delay(2000);}
  }
  spare=(uint16_t*)ps_malloc(Face::W*Face::H*2);
  Wire.begin(15,14,400000);
  Wire.setTimeOut(15);
  pinMode(9,OUTPUT);digitalWrite(9,LOW);delay(20);digitalWrite(9,HIGH);delay(120);
  initTouch(true);
  host.begin(study,face);
  imu.begin();
  display.setBrightness(face.prefs.brightness());
  face.sound=audioReady=startAudio();paint();
  lastTap=millis();
}
void checkWake(){
  bool allowed=face.sound&&canVoiceCommand(study,face.wakeEnabled,face.blocked(),face.playing);
  int cmd=listener.pollCommand(allowed);
  if(cmd&&!touching){
    // The panel may have gone dark on a different page. Its last drawn
    // touch areas are stale, so use the current page and policy instead.
    if(cmd==1&&study.page==Page::Dial){
      face.openAssistant(study);
    }else if(cmd==2&&(study.page==Page::Result||(study.page==Page::Custom&&study.custom.answered))){
      activate(Action::Next);
    }else if(cmd==3&&study.page==Page::Question&&!study.subject&&!face.quiet()){
      activate(Action::Speak);
    }else if(cmd==4&&study.page==Page::Question){
      activate(Action::Help);
    }else if(cmd==5&&(study.page==Page::Result||(study.page==Page::Custom&&study.custom.answered))){
      activate(Action::FlagTablet);
    }
    lastTap=millis();dirty=true;
    if(!awake){
      paint();display.setBrightness(face.prefs.brightness());awake=true;
    }
  }
  auto next=listener.status();
  if(next!=face.mic){face.mic=next;dirty=true;}
}

void checkButton(){
  bool state=digitalRead(0);
  if(state!=lastBtnState&&millis()-lastBtnEdge>=40){
    lastBtnEdge=millis();
    lastBtnState=state;
    if(state==LOW&&study.page!=Page::Update){
      if(!awake){
        initTouch(true);
        paint();display.setBrightness(face.prefs.brightness());awake=true;lastTap=millis();
      }else if(study.page==Page::WifiSetup){
        portal.stop(study,face);host.resumeWifi();dirty=true;lastTap=millis();
      }else if(study.page==Page::WifiList||study.page==Page::WifiPass){
        study.wifiHint.clear();study.page=Page::Network;
        if(WiFi.status()!=WL_CONNECTED)host.resumeWifi();
        dirty=true;lastTap=millis();
      }else if(study.page==Page::Dial){
        display.setBrightness(0);awake=false;initTouch(false);
      }else if(study.pending.empty()){
        study.asking=false;study.leave();study.page=Page::Dial;dirty=true;lastTap=millis();
      }
    }
  }
}

void loop(){
  checkButton();
  if(!awake&&face.prefs.raiseWake&&study.page!=Page::Update&&study.page!=Page::WifiSetup&&imu.pollRaise(millis())){
    initTouch(true);
    paint();display.setBrightness(face.prefs.brightness());awake=true;lastTap=millis();
  }
  touch();
  if(study.page==Page::Update){
    dirty|=updater.tick(study,face,paint);lastTap=millis();
  }else if(study.page==Page::WifiSetup){
    bool saved=portal.tick(study,face);
    lastTap=millis();
    if(saved){
      host.applyPortal(study,face,portal.outSsid,portal.setSsid,portal.outPass,portal.setPass,portal.outAiKey,portal.setKey,portal.outAiModel,portal.setModel);
      dirty=true;
    }else if(!portal.isActive()){
      host.resumeWifi();dirty=true;
    }
    dirty|=host.tick(study,face,awake);
  }else{
    if(study.focus.running&&millis()-lastFocusTick>=1000){
      lastFocusTick=millis();
      if(study.focus.tickSecond()){
        dirty=true;
        if(study.focus.finished&&!study.focus.reported){
          study.focus.reported=true;
          study.addPoints(10);host.saveOS(study);
          host.enqueue(study,face,String("{\"type\":\"focus\",\"minutes\":")+study.focus.minutes+"}");
          if(!awake){initTouch(true);paint();display.setBrightness(face.prefs.brightness());awake=true;lastTap=millis();}
        }
      }
    }else if(!study.focus.running){lastFocusTick=millis();}
    if(millis()-lastEyeTick>=1000){
      lastEyeTick=millis();
      if(study.page==Page::EyeRest&&study.eyeRestSec>0){
        study.eyeRestSec--;dirty=true;
      }else if(awake&&study.playingGame()){
        if(face.inClassLock(study)){
          study.page=Page::Arcade;dirty=true;
        }else if(study.playSecLeft>0){
          study.playSecLeft--;
          if(study.playSecLeft==0){study.page=Page::Arcade;host.saveOS(study);}
          else if(study.playSecLeft%15==0)host.saveOS(study);
          dirty=true;
        }else{
          study.page=Page::Arcade;dirty=true;
        }
      }else if(awake&&study.practicing()&&!face.blocked()){
        if(face.portableOffline()&&face.policy.known&&face.policy.leftScreenSec>0){
          face.policy.leftScreenSec--;
          if(face.policy.leftScreenSec==0||face.policy.leftScreenSec%30==0)host.savePolicy(face);
        }
        if(++activeScreenSec>=600&&study.pending.empty()){
          activeScreenSec=0;
          if(study.page==Page::Custom)study.eyeReturnPage=Page::Custom;
          else{study.leave();study.eyeReturnPage=Page::Dial;}
          study.eyeRestSec=20;
          study.page=Page::EyeRest;
          dirty=true;
        }
      }else if(!awake&&activeScreenSec>0){
        activeScreenSec=std::max(0,activeScreenSec-5);
      }
    }
    uint32_t sleepTimeout=(study.page==Page::WifiPass||study.playingGame())?180000u:60000u;
    if(awake&&!study.focus.running&&study.page!=Page::EyeRest&&millis()-lastTap>=sleepTimeout){
      display.setBrightness(0);awake=false;initTouch(false);
      if(study.pending.empty()){
        if(study.page==Page::WifiList||study.page==Page::WifiPass){
          if(WiFi.status()!=WL_CONNECTED)host.resumeWifi();
        }
        study.asking=false;
        study.leave();study.page=Page::Dial;
        dirty=true;
      }
    }
    uint8_t priorBright=face.prefs.brightness();
    dirty|=host.tick(study,face,awake);
    if(awake&&face.prefs.brightness()!=priorBright)display.setBrightness(face.prefs.brightness());
  }
  checkWake();
  if(dirty&&awake)paint();
  delay(12);
}
