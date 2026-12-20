#pragma once
#include <Wire.h>
#include "controls.h"

// Minimal low-power QMI8658 accelerometer driver (I2C 0x6B on Waveshare 2.06).
// Keeps gyroscope off and samples at 120 ms only while the AMOLED is asleep.
class ImuWake {
  uint8_t addr=0;
  uint32_t lastPoll=0;
  RaiseDetector detector;
  bool writeReg(uint8_t reg,uint8_t val){
    Wire.beginTransmission(addr);Wire.write(reg);Wire.write(val);
    return Wire.endTransmission()==0;
  }
  bool readRegs(uint8_t reg,uint8_t *buf,int n){
    Wire.beginTransmission(addr);Wire.write(reg);
    if(Wire.endTransmission(false)||Wire.requestFrom(int(addr),n)!=n)return false;
    for(int i=0;i<n;i++)buf[i]=Wire.read();
    return true;
  }
public:
  bool ready=false;
  bool begin(){
    for(uint8_t candidate:{uint8_t(0x6B),uint8_t(0x6A)}){
      addr=candidate;
      uint8_t who=0;
      if(readRegs(0x00,&who,1)&&who==0x05){
        // CTRL1 auto-inc, CTRL2 +/-4g low ODR, CTRL7 accel-only (gyro disabled).
        ready=writeReg(0x02,0x60)&&writeReg(0x03,0x15)&&writeReg(0x08,0x01);
        return ready;
      }
    }
    addr=0;ready=false;return false;
  }
  bool pollRaise(uint32_t nowMs){
    if(!ready||nowMs-lastPoll<120)return false;
    lastPoll=nowMs;
    uint8_t raw[6];
    if(!readRegs(0x35,raw,6))return false;
    auto axis=[&](int i){
      int16_t v=int16_t((uint16_t(raw[i+1])<<8)|raw[i]);
      return float(v)/8192.f;
    };
    return detector.update(axis(0),axis(2),axis(4),nowMs);
  }
};
