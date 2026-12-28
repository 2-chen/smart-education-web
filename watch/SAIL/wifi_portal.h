#pragma once
#include <WebServer.h>
#include <DNSServer.h>
#include <vector>
#include "face.h"

// Phone-first SoftAP captive portal so the watch connects to any 2.4 GHz Wi-Fi
// or phone hotspot and configures DeepSeek cloud AI without needing a PC.
class WifiPortal {
  WebServer server{80};
  DNSServer dns;
  bool active=false,pendingSave=false;
  uint32_t opened=0,saveAt=0;
  String curSsid,curModel;
  bool hasKey=false;
  std::vector<String> scanned;

  static String escHtml(const String &s){
    String out;
    out.reserve(s.length()+8);
    for(size_t i=0;i<s.length();i++){
      char c=s[i];
      if(c=='&')out+="&amp;";
      else if(c=='<')out+="&lt;";
      else if(c=='>')out+="&gt;";
      else if(c=='"')out+="&quot;";
      else if(c=='\'')out+="&#39;";
      else out+=c;
    }
    return out;
  }

  void scanNetworks(){
    scanned.clear();
    int n=WiFi.scanNetworks(false,false,false,180);
    if(n<=0)return;
    std::vector<int> idx(n);
    for(int i=0;i<n;i++)idx[i]=i;
    std::sort(idx.begin(),idx.end(),[](int a,int b){return WiFi.RSSI(a)>WiFi.RSSI(b);});
    for(int i:idx){
      String name=WiFi.SSID(i);
      if(!name.length()||name=="SAIL-Watch")continue;
      bool dup=false;
      for(const auto &e:scanned)if(e==name){dup=true;break;}
      if(!dup)scanned.push_back(name);
      if(scanned.size()>=10)break;
    }
    WiFi.scanDelete();
  }

  String renderForm()const{
    String h="<!doctype html><html lang='zh-CN'><head><meta charset='utf-8'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'>"
      "<title>SAIL 手表配网</title>"
      "<style>body{margin:0;padding:18px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;"
      "background:#0b0d18;color:#eef1ff}main{max-width:440px;margin:0 auto}"
      "h1{font-size:22px;margin:6px 0 4px}p{color:#9ca3c4;font-size:13px;line-height:1.5;margin:4px 0 14px}"
      ".card{background:#16192a;border:1px solid #282d47;border-radius:16px;padding:16px;margin-bottom:14px}"
      "label{display:block;font-size:13px;color:#cfd4f2;margin:10px 0 6px}"
      "input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #323859;"
      "background:#0d101d;color:#fff;font-size:15px}input:focus{outline:none;border-color:#65efd0}"
      ".chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}"
      ".chip{padding:7px 12px;border-radius:999px;background:#222742;color:#dce1ff;border:1px solid #363d63;"
      "font-size:13px;cursor:pointer}.chip:active{background:#5641cb}"
      "button.go{width:100%;margin-top:14px;padding:14px;border:0;border-radius:14px;"
      "background:#5641cb;color:#fff;font-size:16px;font-weight:600;cursor:pointer}"
      ".row{display:flex;justify-content:space-between;align-items:center}"
      "a.re{color:#85ceff;font-size:13px;text-decoration:none}</style></head><body><main>"
      "<h1>SAIL 手表独立配网</h1>"
      "<p>选择 2.4 GHz Wi-Fi 或手机热点（iPhone 请在个人热点中开启「最大兼容性」），保存后手表即可独立联网调用 DeepSeek AI。</p>"
      "<div class='card'><div class='row'><strong style='font-size:14px'>附近 2.4 GHz 网络</strong>"
      "<a class='re' href='/scan'>重新扫描</a></div><div class='chips'>";
    if(scanned.empty()){
      h+="<span style='color:#8b92b5;font-size:13px'>未扫到网络，可直接手动输入名称</span>";
    }else{
      for(const auto &s:scanned){
        String e=escHtml(s);
        h+="<button type='button' class='chip' onclick=\"document.getElementById('ssid').value=this.textContent\">"+e+"</button>";
      }
    }
    h+="</div></div><form class='card' method='POST' action='/save'>"
      "<label for='ssid'>Wi-Fi 名称 (2.4 GHz)</label>"
      "<input id='ssid' name='ssid' maxlength='32' placeholder='输入 Wi-Fi 或热点名' value='"+escHtml(curSsid)+"'>"
      "<label for='pass'>Wi-Fi 密码</label>"
      "<input id='pass' name='pass' type='password' maxlength='63' placeholder='开放热点可留空；未改 Wi-Fi 留空沿用'>"
      "<label for='aiKey'>DeepSeek API Key</label>"
      "<input id='aiKey' name='aiKey' type='password' maxlength='128' placeholder='";
    h+=hasKey?"已保存（留空沿用原密钥）":"sk-...";
    h+="'><label for='aiModel'>AI 模型</label>"
      "<input id='aiModel' name='aiModel' maxlength='48' value='"+escHtml(curModel.length()?curModel:String("deepseek-flash"))+"'>"
      "<button class='go' type='submit'>保存并连接手表</button></form></main></body></html>";
    return h;
  }

  void redirectPortal(){
    server.sendHeader("Location","http://192.168.4.1/",true);
    server.send(302,"text/plain","");
  }

public:
  String outSsid,outPass,outAiKey,outAiModel;
  bool setSsid=false,setPass=false,setKey=false,setModel=false;

  void start(Study &s,Face &face,const String &savedSsid,const String &savedModel,bool keySaved){
    curSsid=savedSsid;curModel=savedModel;hasKey=keySaved;
    outSsid="";outPass="";outAiKey="";outAiModel="";
    setSsid=setPass=setKey=setModel=false;
    pendingSave=false;
    WiFi.disconnect(false,false);
    WiFi.mode(WIFI_AP_STA);
    WiFi.softAPConfig(IPAddress(192,168,4,1),IPAddress(192,168,4,1),IPAddress(255,255,255,0));
    WiFi.softAP("SAIL-Watch");
    scanNetworks();
    dns.setErrorReplyCode(DNSReplyCode::NoError);
    dns.start(53,"*",IPAddress(192,168,4,1));
    server.on("/",HTTP_GET,[this](){
      server.send(200,"text/html; charset=utf-8",renderForm());
    });
    server.on("/scan",HTTP_GET,[this](){
      scanNetworks();
      redirectPortal();
    });
    server.on("/save",HTTP_POST,[this](){
      String ns=server.arg("ssid");ns.trim();
      String np=server.arg("pass");
      String nk=server.arg("aiKey");nk.trim();
      String nm=server.arg("aiModel");nm.trim();
      if(ns.length()>0&&ns.length()<=32){
        outSsid=ns;setSsid=true;
        if(np.length()<=63&&(np.length()>0||ns!=curSsid)){outPass=np;setPass=true;}
      }
      if(nk.length()>0&&nk.length()<=128){outAiKey=nk;setKey=true;}
      if(nm.length()>0&&nm.length()<=48){outAiModel=nm;setModel=true;}
      pendingSave=true;saveAt=millis();
      server.send(200,"text/html; charset=utf-8",
        "<!doctype html><html lang='zh-CN'><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<style>body{background:#0b0d18;color:#eef1ff;font-family:sans-serif;text-align:center;padding:48px 20px}"
        "h2{color:#65efd0}</style></head><body><h2>配置已保存</h2>"
        "<p>手表正在退出配网热点并连接 Wi-Fi，请查看手表屏幕。</p></body></html>");
    });
    server.on("/generate_204",HTTP_GET,[this](){redirectPortal();});
    server.on("/hotspot-detect.html",HTTP_GET,[this](){redirectPortal();});
    server.on("/connecttest.txt",HTTP_GET,[this](){redirectPortal();});
    server.on("/ncsi.txt",HTTP_GET,[this](){redirectPortal();});
    server.on("/redirect",HTTP_GET,[this](){redirectPortal();});
    server.onNotFound([this](){redirectPortal();});
    server.begin();
    active=true;opened=millis();
    s.page=Page::WifiSetup;
  }

  void stop(Study &s,Face &face){
    if(!active)return;
    active=false;pendingSave=false;
    server.stop();
    dns.stop();
    WiFi.softAPdisconnect(true);
    WiFi.mode(WIFI_STA);
    WiFi.scanDelete();
    if(s.page==Page::WifiSetup)s.page=Page::Network;
  }

  bool isActive()const{return active;}

  bool tick(Study &s,Face &face){
    if(!active)return false;
    dns.processNextRequest();
    server.handleClient();
    if(pendingSave&&millis()-saveAt>=900){
      stop(s,face);
      return true;
    }
    if(!pendingSave&&millis()-opened>=300000){
      stop(s,face);
    }
    return false;
  }
};
