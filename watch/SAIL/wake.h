#pragma once
#include <atomic>
#include <esp_mn_models.h>
#include <esp_mn_speech_commands.h>
#include <model_path.h>
#include "generatedWake.h"
#include "controls.h"

// One owner of the RX channel and model. The loop owns the display, pairing,
// touch and TX. An epoch invalidates inference in flight when the page changes.
class WakeListener {
  i2s_chan_handle_t rx=nullptr;
  TaskHandle_t task=nullptr;
  std::atomic<unsigned> session{0},match{0};
  std::atomic<int> matchedCmd{0};
  std::atomic<MicState> state{MicState::Off};
  const esp_mn_iface_t *mn=nullptr;
  model_iface_data_t *data=nullptr;
  int frame=0;
  int16_t *input=nullptr,*mono=nullptr;
  bool failed=false;

  bool prepare(){
    if(ESP.getFreePsram()<4800000)return false;
    auto models=srmodel_load(sail_wake);
    if(!models)return false;
    char *name=esp_srmodel_filter(models,"mn6","cn");
    if(!name||!(mn=esp_mn_handle_from_name(name)))return false;
    if(!mn->clean||!mn->set_det_threshold)return false;
    data=mn->create(name,6000);
    if(!data||mn->get_samp_rate(data)!=16000)return false;
    frame=mn->get_samp_chunksize(data);
    if(frame<=0||frame>2048)return false;
    if(esp_mn_commands_alloc(mn,data)!=ESP_OK)return false;
#ifdef SAIL_VOICE_COMMANDS
    for(int i=0;i<SAIL_VOICE_COMMANDS;i++){
      if(esp_mn_commands_add(i+1,wakePhrases[i])!=ESP_OK)return false;
    }
#else
    if(esp_mn_commands_add(1,wakePhrase)!=ESP_OK)return false;
#endif
    if(esp_mn_commands_update()!=nullptr)return false;
    mn->set_det_threshold(data,0.90f);
    input=static_cast<int16_t*>(ps_malloc(frame*4));
    mono=static_cast<int16_t*>(ps_malloc(frame*2));
    return input&&mono;
  }

  void run(){
    if(!prepare()){state=MicState::Failed;return;}
    for(;;){
      unsigned active=session.load();
      if(!(active&1)){
        state=MicState::Off;
        ulTaskNotifyTake(pdTRUE,portMAX_DELAY);
        continue;
      }
      mn->clean(data);
      if(i2s_channel_enable(rx)!=ESP_OK){state=MicState::Failed;return;}
      int discard=6,errors=0,recognized=0;
      while(session.load()==active){
        size_t received=0;
        auto err=i2s_channel_read(rx,input,frame*4,&received,180);
        if(err!=ESP_OK||received!=size_t(frame)*4){
          if(++errors>=3)break;
          continue;
        }
        errors=0;
        if(discard>0){discard--;continue;}
        state=MicState::Listening;
        monoFrame(input,mono,frame);
        auto result=mn->detect(data,mono);
        if(result==ESP_MN_STATE_DETECTED){
          auto r=mn->get_results(data);
          int cmd=r&&r->num?voiceCommand(r->command_id[0],r->prob[0]):0;
          if(cmd){
            recognized=cmd;break;
          }
        }
        if(result!=ESP_MN_STATE_DETECTING)mn->clean(data);
      }
      auto stopped=i2s_channel_disable(rx);
      memset(input,0,frame*4);memset(mono,0,frame*2);
      mn->clean(data);
      if(stopped!=ESP_OK||errors>=3){state=MicState::Failed;return;}
      state=MicState::Off;
      if(recognized&&session.load()==active){
        matchedCmd=recognized;
        match=active;
        // Wait for the UI to acknowledge this exact request.
        while(session.load()==active)vTaskDelay(pdMS_TO_TICKS(20));
      }
    }
  }
  static void entry(void *arg){
    static_cast<WakeListener*>(arg)->run();
    // Keep the handle valid if a peripheral fault coincides with a UI change.
    vTaskSuspend(nullptr);
  }
public:
  void attach(i2s_chan_handle_t handle,bool codec){
    rx=handle;
    if(!rx||i2s_channel_disable(rx)!=ESP_OK||!codec)failed=true;
  }
  MicState status()const{return failed?MicState::Failed:state.load();}
  int pollCommand(bool allowed){
    if(failed||state==MicState::Failed)return 0;
    unsigned id=session.load();
    if(allowed!=bool(id&1)){
      session=++id;
      if(allowed){
        if(!task){
          state=MicState::Starting;
          if(xTaskCreatePinnedToCore(entry,"Xiaofan",12288,this,3,&task,0)!=pdPASS)failed=true;
        }else xTaskNotifyGive(task);
      }
    }
    if(allowed&&match.exchange(0)==id){
      int cmd=matchedCmd.exchange(0);
      session=id+1;
      return cmd;
    }
    return 0;
  }
  bool poll(bool allowed){return pollCommand(allowed)==1;}
};
