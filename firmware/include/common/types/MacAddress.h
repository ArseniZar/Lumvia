#pragma once
#ifndef MAC_ADDRESS_H
#define MAC_ADDRESS_H

#include <Arduino.h>
#include <StringN.h>

using String5 = StringN<5>;
using String18 = StringN<18>;

class MacAddress
{
public:
    String18 getEUI48Str() const;
    const uint8_t *getEUI48Bytes() const;
    void getEUI48Bytes(uint8_t *mac) const;

    void getEUI64Str() const;
    void getEUI64Bytes(byte *bytes) const;

    String5 getShortMacStr() const;
    uint16_t getShortMacAddress() const;
    void getShortMacBytes(uint8_t *macAddress) const;

    String5 getShortBroadcastStr() const;
    void getShortBroadcastBytes(uint8_t *broadcast) const;
    uint16_t getShortBroadcastAddress() const;

    static uint16_t fromLEShortMacBytes(const uint8_t *shortMacBytes);
    static void toLEShortMacBytes(uint8_t *outShortMacBytes, uint16_t shortAddress);
    static String5 getShortMacStr(uint16_t shortAddress);

    bool isBroadcast() const;

    bool equals(const char *eui48Str) const;
    bool equals(const MacAddress &other) const;

    bool operator==(const MacAddress &other) const;
    bool operator!=(const MacAddress &other) const;

    MacAddress &operator=(const MacAddress &other);
    MacAddress &operator=(MacAddress &&other) noexcept;

    MacAddress();
    MacAddress(const char *eui48Str);
    MacAddress(const byte eui64Bytes[]);

    MacAddress(const MacAddress &other);
    MacAddress(MacAddress &&other) noexcept;

private:
    uint8_t mac[6];

    uint8_t toNibble(const char c) const;
    bool convertToByte(const char *eui48Str, byte *bytes) const;
};

#endif // MAC_ADDRESS_H
