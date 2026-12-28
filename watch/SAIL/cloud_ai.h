#pragma once
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <cJSON.h>
#include <memory>
#include "study.h"

// Non-blocking HTTPS DeepSeek client running on a FreeRTOS worker task so
// watch touch & screen animations stay responsive during cloud inference.
class CloudAI {
  portMUX_TYPE mux=portMUX_INITIALIZER_UNLOCKED;
  bool busy=false,ready=false;
  uint32_t seq=0,activeSeq=0;
  std::string reply;

  struct Job {
    CloudAI *self;
    uint32_t id;
    String url,key,model,sysPrompt,userPrompt;
  };

  static void cleanReply(std::string &s){
    std::string out;
    out.reserve(s.size());
    bool space=true;
    for(char ch:s){
      unsigned char c=static_cast<unsigned char>(ch);
      if(c=='\r'||c=='\n'||c=='\t'||c=='*'||c=='#'||c=='`'){
        if(!space){out+=' ';space=true;}
        continue;
      }
      if(c==' '){
        if(!space){out+=' ';space=true;}
        continue;
      }
      out+=ch;space=false;
    }
    while(!out.empty()&&out.back()==' ')out.pop_back();
    if(out.size()>216){
      size_t cut=210;
      while(cut>0&&(static_cast<unsigned char>(out[cut])&0xC0)==0x80)cut--;
      out.resize(cut);
      out+="…";
    }
    s=std::move(out);
  }

  static void worker(void *arg){
    std::unique_ptr<Job> job(static_cast<Job*>(arg));
    std::string answer="DeepSeek 连接超时，请检查热点网络。";
    cJSON *root=cJSON_CreateObject();
    cJSON *msgs=cJSON_CreateArray();
    auto addMsg=[&](const char *role,const String &content){
      cJSON *m=cJSON_CreateObject();
      cJSON_AddStringToObject(m,"role",role);
      cJSON_AddStringToObject(m,"content",content.c_str());
      cJSON_AddItemToArray(msgs,m);
    };
    cJSON_AddStringToObject(root,"model",job->model.c_str());
    addMsg("system",job->sysPrompt);
    addMsg("user",job->userPrompt);
    cJSON_AddItemToObject(root,"messages",msgs);
    cJSON_AddNumberToObject(root,"max_tokens",110);
    cJSON_AddNumberToObject(root,"temperature",0.4);
    cJSON_AddBoolToObject(root,"stream",false);
    char *raw=cJSON_PrintUnformatted(root);
    cJSON_Delete(root);
    if(raw){
      WiFiClientSecure client;
      client.setInsecure();
      client.setTimeout(12);
      HTTPClient http;
      if(http.begin(client,job->url)){
        http.setConnectTimeout(5000);
        http.setTimeout(12000);
        http.setReuse(false);
        http.addHeader("Content-Type","application/json");
        http.addHeader("Authorization","Bearer "+job->key);
        int code=http.POST((uint8_t*)raw,strlen(raw));
        if(code==200){
          String body=http.getString();
          cJSON *resp=cJSON_Parse(body.c_str());
          if(resp){
            cJSON *choices=cJSON_GetObjectItemCaseSensitive(resp,"choices");
            cJSON *first=cJSON_IsArray(choices)?cJSON_GetArrayItem(choices,0):nullptr;
            cJSON *msg=first?cJSON_GetObjectItemCaseSensitive(first,"message"):nullptr;
            const char *txt=msg?cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(msg,"content")):nullptr;
            if(txt&&*txt){
              answer=txt;
              cleanReply(answer);
            }else{
              answer="AI 回复为空，请稍后重试。";
            }
            cJSON_Delete(resp);
          }else{
            answer="AI 回复解析失败，请重试。";
          }
        }else if(code==401||code==403){
          answer="API 密钥无效，请在手机配网中检查。";
        }else if(code==402||code==429){
          answer="AI 额度不足或请求太快，请稍后再试。";
        }
        http.end();
      }
      free(raw);
    }
    CloudAI *self=job->self;
    uint32_t id=job->id;
    portENTER_CRITICAL(&self->mux);
    if(self->activeSeq==id){
      self->reply=std::move(answer);
      self->ready=true;
    }
    self->busy=false;
    portEXIT_CRITICAL(&self->mux);
    vTaskDelete(nullptr);
  }

public:
  bool isBusy(){
    portENTER_CRITICAL(&mux);
    bool b=busy;
    portEXIT_CRITICAL(&mux);
    return b;
  }

  void cancel(){
    portENTER_CRITICAL(&mux);
    activeSeq++;
    ready=false;
    portEXIT_CRITICAL(&mux);
  }

  bool consume(std::string &out){
    portENTER_CRITICAL(&mux);
    if(!ready){portEXIT_CRITICAL(&mux);return false;}
    out=std::move(reply);
    reply.clear();
    ready=false;
    portEXIT_CRITICAL(&mux);
    return true;
  }

  bool start(const Study &s,const String &url,const String &key,const String &model){
    if(!key.length()||!url.length()||WiFi.status()!=WL_CONNECTED)return false;
    portENTER_CRITICAL(&mux);
    if(busy){portEXIT_CRITICAL(&mux);return false;}
    uint32_t id=++seq;
    activeSeq=id;
    busy=true;
    ready=false;
    portEXIT_CRITICAL(&mux);

    String user;
    if(!s.aiCustomPrompt.empty()){
      user=s.aiCustomPrompt.c_str();
    }else{
      Card q=s.recommendation[0];
      if(q.subject<0||q.subject>1||q.row<0||q.row>=Study::length(q.subject)){
        portENTER_CRITICAL(&mux);busy=false;portEXIT_CRITICAL(&mux);return false;
      }
      bool isExample=s.topic!=0;
      if(q.subject){
        String expr=maths[q.row][0],ans=maths[q.row][1];
        if(isExample){
          user="用贴近小学生的购物或生活场景，给小数乘法 "+expr+" 举一个简短例子并说清怎么点小数点。";
        }else{
          user="换一种简单直观的方法，教五年级学生算 "+expr+"（答案"+ans+"），提醒小数点位置。";
          if(s.lastWrongSlot==1||s.lastWrongSlot==2)user+="刚才选错了小数点位数。";
        }
      }else{
        String word=english[q.row][0],meaning=english[q.row][1];
        if(isExample){
          user="给五年级小学生造一个包含英文单词 "+word+"（"+meaning+"）的简短生活例句并附中文意思。";
        }else{
          user="用自然拼读或联想记忆法，换一种有趣方式教五年级小学生记住单词 "+word+"（"+meaning+"）。";
        }
      }
    }
    Job *job=new Job{
      this,id,url,key,model.length()?model:String("deepseek-flash"),
      "你是小学生学习手表上的AI老师小帆。只用纯中文简短回答，不超过58个字，不换行，不用Markdown或表情符号，温暖鼓励。",
      user
    };
    BaseType_t ok=xTaskCreatePinnedToCore(worker,"sail_ai",12288,job,1,nullptr,0);
    if(ok!=pdPASS){
      delete job;
      portENTER_CRITICAL(&mux);
      busy=false;
      portEXIT_CRITICAL(&mux);
      return false;
    }
    return true;
  }
};
